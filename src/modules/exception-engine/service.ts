import { ExceptionType, Prisma } from "@prisma/client";
import { normalizeToken } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { logOperation } from "../operation-logs/service";
import { dispatchNotification } from "../notifications/notification-service";
import { rebuildWaveGroups } from "../wave-engine/service";

type CreateExceptionInput = {
  batchId: string;
  importBatchId?: string | null;
  orderPk?: string | null;
  labelPk?: string | null;
  type: ExceptionType;
  message: string;
  contextJson?: Prisma.InputJsonValue;
};

export async function createException(input: CreateExceptionInput) {
  const exceptionRecord = await prisma.exception.create({
    data: {
      batchId: input.batchId,
      importBatchId: input.importBatchId,
      orderPk: input.orderPk,
      labelPk: input.labelPk,
      type: input.type,
      message: input.message,
      contextJson: input.contextJson
    }
  });

  await logOperation({
    action: "exception.created",
    entityType: "exception",
    entityId: exceptionRecord.id,
    importBatchId: input.importBatchId,
    detailJson: {
      type: input.type,
      orderPk: input.orderPk,
      labelPk: input.labelPk,
      message: input.message
    }
  });

  await dispatchNotification({
    eventType: "EXCEPTION_CREATED",
    relatedOrderPk: input.orderPk,
    payloadJson: {
      type: input.type,
      message: input.message,
      labelPk: input.labelPk
    }
  });

  return exceptionRecord;
}

type ResolveExceptionInput = {
  exceptionId: string;
  manualOrderId?: string;
  trackingNumber?: string;
  shippingChannel?: string;
  hasCbt: boolean;
  note?: string;
};

function toContextRecord(value: Prisma.JsonValue | null | undefined) {
  if (!value || Array.isArray(value) || typeof value !== "object") {
    return {};
  }

  return value as Record<string, Prisma.JsonValue>;
}

export async function resolveExceptionManually(input: ResolveExceptionInput) {
  const exceptionRecord = await prisma.exception.findUnique({
    where: { id: input.exceptionId },
    include: {
      label: true,
      order: true
    }
  });

  if (!exceptionRecord) {
    throw new Error("异常记录不存在。");
  }

  const normalizedTracking = input.trackingNumber ? normalizeToken(input.trackingNumber) : undefined;
  const manualOrderId = input.manualOrderId?.trim();

  const matchedOrder =
    (manualOrderId
      ? await prisma.order.findFirst({
          where: {
            batchId: exceptionRecord.batchId,
            orderId: manualOrderId
          }
        })
      : null) ??
    (normalizedTracking
      ? await prisma.order.findFirst({
          where: {
            batchId: exceptionRecord.batchId,
            trackingNumber: normalizedTracking
          }
        })
      : null) ??
    exceptionRecord.order;

  const contextJson = toContextRecord(exceptionRecord.contextJson);

  await prisma.$transaction(async (tx) => {
    if (exceptionRecord.labelPk) {
      await tx.label.update({
        where: { id: exceptionRecord.labelPk },
        data: {
          orderPk: matchedOrder?.id ?? exceptionRecord.label?.orderPk ?? null,
          trackingNumber: normalizedTracking ?? exceptionRecord.label?.trackingNumber ?? null,
          shippingChannel: input.shippingChannel?.trim() || exceptionRecord.label?.shippingChannel || null,
          hasCbt: input.hasCbt,
          parseStatus: matchedOrder ? "PARSED" : "UNMATCHED",
          recognitionMethod: "MANUAL"
        }
      });
    }

    if (matchedOrder) {
      await tx.order.update({
        where: { id: matchedOrder.id },
        data: {
          trackingNumber: normalizedTracking ?? matchedOrder.trackingNumber,
          shippingChannel: input.shippingChannel?.trim() || matchedOrder.shippingChannel,
          isCbt: input.hasCbt,
          labelFilePath: exceptionRecord.label?.filePath ?? matchedOrder.labelFilePath,
          labelPageNumber: exceptionRecord.label?.pageNumber ?? matchedOrder.labelPageNumber
        }
      });

      await tx.exception.delete({
        where: { id: exceptionRecord.id }
      });
      return;
    }

    await tx.exception.update({
      where: { id: exceptionRecord.id },
      data: {
        orderPk: exceptionRecord.orderPk,
        status: "OPEN",
        message: `人工修正已保存，但仍未关联到订单。${input.note ? ` ${input.note}` : ""}`,
        contextJson: {
          ...contextJson,
          manualCorrection: {
            manualOrderId: manualOrderId || null,
            trackingNumber: normalizedTracking || null,
            shippingChannel: input.shippingChannel?.trim() || null,
            hasCbt: input.hasCbt,
            note: input.note?.trim() || null,
            resolvedAt: new Date().toISOString(),
            resolvedOrderId: null
          }
        }
      }
    });
  });

  await logOperation({
    action: "exception.manual_resolution",
    entityType: "exception",
    entityId: exceptionRecord.id,
    importBatchId: exceptionRecord.importBatchId,
    detailJson: {
      manualOrderId: manualOrderId || null,
      trackingNumber: normalizedTracking || null,
      shippingChannel: input.shippingChannel?.trim() || null,
      hasCbt: input.hasCbt,
      matchedOrderId: matchedOrder?.orderId || null
    }
  });

  if (matchedOrder) {
    await rebuildWaveGroups(exceptionRecord.batchId, exceptionRecord.importBatchId);
  }

  const refreshedOrder = matchedOrder
    ? await prisma.order.findUnique({
        where: { id: matchedOrder.id }
      })
    : null;

  return {
    resolved: Boolean(matchedOrder),
    orderId: matchedOrder?.orderId ?? null,
    waveGroupId: refreshedOrder?.waveGroupId ?? matchedOrder?.waveGroupId ?? null
  };
}

export async function returnOrderToException(input: { orderPk: string; note?: string }) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderPk },
    include: {
      waveGroup: true,
      labels: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });

  if (!order) {
    throw new Error("订单不存在。");
  }

  const latestLabel = order.labels[0] ?? null;

  const exceptionRecord = await prisma.$transaction(async (tx) => {
    if (latestLabel) {
      await tx.label.update({
        where: { id: latestLabel.id },
        data: {
          orderPk: null,
          parseStatus: "UNMATCHED",
          recognitionMethod: "MANUAL"
        }
      });
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        waveGroupId: null,
        status: "EXCEPTION"
      }
    });

    return tx.exception.create({
      data: {
        batchId: order.batchId,
        importBatchId: order.importBatchId,
        orderPk: order.id,
        labelPk: latestLabel?.id ?? null,
        type: "LABEL_NOT_MATCHED",
        message: `人工从波次组退回异常订单。${input.note ? ` ${input.note}` : ""}`,
        contextJson: {
          fromWaveGroupId: order.waveGroupId,
          fromWaveGroupName: order.waveGroup?.name ?? null,
          orderId: order.orderId,
          trackingNumber: order.trackingNumber,
          note: input.note?.trim() || null,
          returnedAt: new Date().toISOString()
        }
      }
    });
  });

  await logOperation({
    action: "exception.return_from_wave",
    entityType: "order",
    entityId: order.id,
    importBatchId: order.importBatchId,
    detailJson: {
      orderId: order.orderId,
      waveGroupId: order.waveGroupId,
      note: input.note?.trim() || null,
      exceptionId: exceptionRecord.id
    }
  });

  await rebuildWaveGroups(order.batchId, order.importBatchId);

  return {
    exceptionId: exceptionRecord.id
  };
}
