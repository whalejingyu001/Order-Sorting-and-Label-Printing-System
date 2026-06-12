import { ExceptionType, OrderStatus, ScanAction, ScanResult, WaveGroupStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { summarizeOrderSkus } from "@/lib/utils";
import { createException } from "../exception-engine/service";
import { dispatchNotification } from "../notifications/notification-service";
import { logOperation } from "../operation-logs/service";
import { rebuildWaveGroups } from "../wave-engine/service";

export async function findOrderForScan(waveGroupId: string, sku: string) {
  const orders = await prisma.order.findMany({
    where: {
      waveGroupId,
      status: {
        in: [OrderStatus.PENDING, OrderStatus.PICKING, OrderStatus.READY_TO_PRINT]
      },
      items: {
        some: {
          sku
        }
      }
    },
    include: {
      items: true,
      waveGroup: true
    },
    orderBy: [{ status: "desc" }, { createdAt: "asc" }]
  });

  return orders[0] ?? null;
}

export async function handleSkuScan(waveGroupId: string, sku: string, workstationId?: string) {
  const waveGroup = await prisma.waveGroup.findUnique({
    where: { id: waveGroupId }
  });

  if (!waveGroup) {
    throw new Error("波次组不存在。");
  }

  const order = await findOrderForScan(waveGroupId, sku);
  if (!order) {
    await prisma.scanLog.create({
      data: {
        waveGroupId,
        sku,
        action: ScanAction.SCAN,
        result: ScanResult.FAILED,
        workstationId,
        message: "当前波次组没有可匹配的未完成订单。"
      }
    });

    await createException({
      batchId: waveGroup.batchId,
      importBatchId: waveGroup.importBatchId,
      type: ExceptionType.SKU_NOT_IN_WAVE,
      message: `SKU ${sku} 在当前波次组中没有可匹配订单。`,
      contextJson: { waveGroupId, sku, workstationId }
    });

    return { success: false, message: "当前波次组没有该 SKU 的可处理订单。" };
  }

  if (order.status === OrderStatus.READY_TO_PRINT || order.status === OrderStatus.PICKING) {
    await prisma.scanLog.create({
      data: {
        waveGroupId,
        orderPk: order.id,
        sku,
        action: ScanAction.SCAN,
        result: ScanResult.DUPLICATE,
        workstationId,
        message: "重复扫描到已匹配订单。"
      }
    });

    await createException({
      batchId: order.batchId,
      importBatchId: order.importBatchId,
      orderPk: order.id,
      type: ExceptionType.DUPLICATE_SCAN,
      message: "重复扫描被拦截。",
      contextJson: { sku, workstationId, status: order.status }
    });

    return { success: false, message: "该订单已经匹配待打印，请勿重复扫描。" };
  }

  await prisma.order.update({
    where: { id: order.id },
    data: { status: OrderStatus.READY_TO_PRINT }
  });

  await prisma.waveGroup.update({
    where: { id: waveGroupId },
    data: { status: WaveGroupStatus.IN_PROGRESS }
  });

  await prisma.scanLog.create({
    data: {
      waveGroupId,
      orderPk: order.id,
      sku,
      action: ScanAction.SCAN,
      result: ScanResult.SUCCESS,
      workstationId,
      message: "SKU 扫描匹配成功，订单进入待打印状态。"
    }
  });

  await logOperation({
    action: "scan.sku_matched",
    entityType: "order",
    entityId: order.id,
    importBatchId: order.importBatchId,
    detailJson: {
      sku,
      waveGroupId,
      workstationId
    }
  });

  return { success: true, order };
}

export async function confirmPrint(orderPk: string, sku: string, workstationId?: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderPk },
    include: { waveGroup: true, items: true }
  });

  if (!order || !order.waveGroupId || !order.waveGroup) {
    throw new Error("订单不存在或未分配波次。");
  }

  if (!order.labelFilePath) {
    await createException({
      batchId: order.batchId,
      importBatchId: order.importBatchId,
      orderPk: order.id,
      type: ExceptionType.LABEL_FILE_MISSING,
      message: "订单缺少可打印面单文件。",
      contextJson: { orderId: order.orderId }
    });
    throw new Error("面单文件缺失，无法打印。");
  }

  if (order.status === OrderStatus.COMPLETED || order.status === OrderStatus.PRINTED) {
    await prisma.scanLog.create({
      data: {
        waveGroupId: order.waveGroupId,
        orderPk: order.id,
        sku,
        action: ScanAction.PRINT,
        result: ScanResult.DUPLICATE,
        workstationId,
        message: "重复打印被拦截。"
      }
    });

    await createException({
      batchId: order.batchId,
      importBatchId: order.importBatchId,
      orderPk: order.id,
      type: ExceptionType.DUPLICATE_PRINT,
      message: "订单已经完成打印，不允许重复打印。",
      contextJson: { orderId: order.orderId, workstationId }
    });

    throw new Error("该订单已经完成出库。");
  }

  if (order.status !== OrderStatus.READY_TO_PRINT) {
    throw new Error("订单尚未进入待打印状态，不能直接出库。");
  }

  await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: {
        status: OrderStatus.COMPLETED
      }
    });

    await tx.scanLog.create({
      data: {
        waveGroupId: order.waveGroupId!,
        orderPk: order.id,
        sku,
        action: ScanAction.PRINT,
        result: ScanResult.SUCCESS,
        workstationId,
        message: "面单打印确认成功。"
      }
    });

    await tx.scanLog.create({
      data: {
        waveGroupId: order.waveGroupId!,
        orderPk: order.id,
        sku,
        action: ScanAction.OUTBOUND,
        result: ScanResult.SUCCESS,
        workstationId,
        message: "订单出库完成。"
      }
    });

    await tx.outboundLog.create({
      data: {
        importBatchId: order.importBatchId,
        orderPk: order.id,
        waveGroupId: order.waveGroupId!,
        skuSummary: summarizeOrderSkus(order.items),
        labelId: order.labelId,
        trackingNumber: order.trackingNumber,
        workstationId,
        status: "COMPLETED"
      }
    });
  });

  await logOperation({
    action: "order.outbound_completed",
    entityType: "order",
    entityId: order.id,
    importBatchId: order.importBatchId,
    detailJson: {
      waveGroupId: order.waveGroupId,
      workstationId,
      trackingNumber: order.trackingNumber
    }
  });

  await dispatchNotification({
    eventType: "ORDER_OUTBOUND_COMPLETED",
    relatedOrderPk: order.id,
    payloadJson: {
      orderId: order.orderId,
      trackingNumber: order.trackingNumber,
      waveGroupId: order.waveGroupId
    }
  });

  await rebuildWaveGroups(order.batchId, order.importBatchId);

  const refreshedWave = await prisma.waveGroup.findUnique({
    where: { id: order.waveGroupId }
  });

  if (refreshedWave?.status === "COMPLETED") {
    await dispatchNotification({
      eventType: "WAVE_COMPLETED",
      payloadJson: {
        waveGroupId: refreshedWave.id,
        waveGroupName: refreshedWave.name
      }
    });
  }

  return {
    success: true,
    labelFilePath: order.labelFilePath
  };
}
