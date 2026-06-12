import { NotificationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logOperation } from "../operation-logs/service";
import { sendWecomWebhook } from "./wecom-client";
import { NotificationPayload } from "./notification-types";

export async function createNotificationLog(input: NotificationPayload) {
  const log = await prisma.notificationLog.create({
    data: {
      channel: input.channel ?? "INTERNAL",
      eventType: input.eventType,
      relatedOrderPk: input.relatedOrderPk,
      payloadJson: input.payloadJson
    }
  });

  await logOperation({
    action: `notification.${log.eventType.toLowerCase()}`,
    entityType: "notification_log",
    entityId: log.id,
    detailJson: {
      channel: log.channel,
      relatedOrderPk: log.relatedOrderPk
    }
  });

  return log;
}

export async function dispatchNotification(input: NotificationPayload) {
  const log = await createNotificationLog(input);

  if ((input.channel ?? "INTERNAL") !== "WECOM") {
    return log;
  }

  try {
    const response = await sendWecomWebhook(input.payloadJson);
    await prisma.notificationLog.update({
      where: { id: log.id },
      data: {
        status: response.delivered ? NotificationStatus.SENT : NotificationStatus.FAILED,
        responseJson: response
      }
    });
  } catch (error) {
    await prisma.notificationLog.update({
      where: { id: log.id },
      data: {
        status: NotificationStatus.FAILED,
        responseJson: {
          error: error instanceof Error ? error.message : "unknown"
        }
      }
    });
  }

  return log;
}
