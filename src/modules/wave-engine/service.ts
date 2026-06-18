import { OrderStatus, WaveGroupStatus, WaveGroupType } from "@prisma/client";
import { WAVE_GROUP_DEFINITIONS } from "@/lib/constants";
import { prisma } from "@/lib/prisma";
import { logOperation } from "../operation-logs/service";
import { detectShippingChannelByTrackingNumber } from "../shipping-channel/service";
import { resolveWaveRuleTarget } from "../wave-rules/service";

export async function rebuildWaveGroups(batchId: string, importBatchId?: string | null) {
  const orders = await prisma.order.findMany({
    where: { batchId },
    include: {
      items: true,
      labels: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });

  for (const type of Object.keys(WAVE_GROUP_DEFINITIONS) as WaveGroupType[]) {
    await prisma.waveGroup.upsert({
      where: {
        batchId_type: { batchId, type }
      },
      update: {
        name: WAVE_GROUP_DEFINITIONS[type].name,
        importBatchId: importBatchId ?? undefined
      },
      create: {
        batchId,
        importBatchId: importBatchId ?? undefined,
        name: WAVE_GROUP_DEFINITIONS[type].name,
        type
      }
    });
  }

  const waveGroups = await prisma.waveGroup.findMany({
    where: { batchId }
  });

  const waveGroupMap = new Map(waveGroups.map((item) => [item.type, item]));
  const counts = new Map<WaveGroupType, { total: number; completed: number }>();

  for (const type of Object.keys(WAVE_GROUP_DEFINITIONS) as WaveGroupType[]) {
    counts.set(type, { total: 0, completed: 0 });
  }

  for (const order of orders) {
    if (order.status === OrderStatus.EXCEPTION) {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          waveGroupId: null
        }
      });
      continue;
    }

    const linkedLabel = order.labels[0];
    const effectiveShippingChannel =
      detectShippingChannelByTrackingNumber(linkedLabel?.trackingNumber ?? order.trackingNumber) ??
      linkedLabel?.shippingChannel ??
      order.shippingChannel;
    const effectiveIsCbt = linkedLabel?.hasCbt ?? order.isCbt;
    const skuKinds = new Set(order.items.map((item) => item.sku)).size;
    const totalQuantity = order.items.reduce((sum, item) => sum + item.quantity, 0);
    const target = await resolveWaveRuleTarget({
      shippingChannel: effectiveShippingChannel,
      isCbt: effectiveIsCbt,
      skuKinds,
      totalQuantity
    });
    const waveGroup = waveGroupMap.get(target.type);
    if (!waveGroup) {
      continue;
    }

    await prisma.order.update({
      where: { id: order.id },
      data: {
        waveGroupId: waveGroup.id,
        shippingChannel: effectiveShippingChannel,
        isCbt: effectiveIsCbt
      }
    });

    const current = counts.get(target.type)!;
    current.total += 1;
    if (order.status === OrderStatus.COMPLETED) {
      current.completed += 1;
    }
  }

  for (const waveGroup of waveGroups) {
    const count = counts.get(waveGroup.type)!;
    const status =
      count.total > 0 && count.completed >= count.total
        ? WaveGroupStatus.COMPLETED
        : count.completed > 0
          ? WaveGroupStatus.IN_PROGRESS
          : WaveGroupStatus.NOT_STARTED;

    await prisma.waveGroup.update({
      where: { id: waveGroup.id },
      data: {
        totalOrders: count.total,
        completedOrders: count.completed,
        status
      }
    });

    await logOperation({
      action: "wave_group.rebuilt",
      entityType: "wave_group",
      entityId: waveGroup.id,
      importBatchId,
      detailJson: {
        totalOrders: count.total,
        completedOrders: count.completed,
        status
      }
    });
  }
}
