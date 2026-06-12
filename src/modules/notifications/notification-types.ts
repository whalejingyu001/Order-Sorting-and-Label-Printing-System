import { NotificationChannel, NotificationEventType, Prisma } from "@prisma/client";

export type NotificationPayload = {
  channel?: NotificationChannel;
  eventType: NotificationEventType;
  relatedOrderPk?: string | null;
  payloadJson?: Prisma.InputJsonValue;
};
