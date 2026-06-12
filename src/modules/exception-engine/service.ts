import { ExceptionType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logOperation } from "../operation-logs/service";
import { dispatchNotification } from "../notifications/notification-service";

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
