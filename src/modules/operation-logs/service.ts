import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type LogOperationInput = {
  action: string;
  entityType: string;
  entityId: string;
  importBatchId?: string | null;
  operatorId?: string | null;
  detailJson?: Prisma.InputJsonValue;
};

export async function logOperation(input: LogOperationInput) {
  return prisma.operationLog.create({
    data: {
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      importBatchId: input.importBatchId,
      operatorId: input.operatorId,
      detailJson: input.detailJson
    }
  });
}
