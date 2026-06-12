import { createHash } from "node:crypto";
import { ImportBatchStatus, ImportFileStatus, ImportFileType, ImportJobType, ImportSourceType, JobStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { logOperation } from "../operation-logs/service";

function hashFile(bytes: Buffer) {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function createImportBatch(input: {
  sourceType: ImportSourceType;
  sourceName: string;
}) {
  const batch = await prisma.importBatch.create({
    data: {
      sourceType: input.sourceType,
      sourceName: input.sourceName,
      status: ImportBatchStatus.PROCESSING
    }
  });

  await logOperation({
    action: "import.batch_created",
    entityType: "import_batch",
    entityId: batch.id,
    importBatchId: batch.id,
    detailJson: input
  });

  return batch;
}

export async function registerImportFile(input: {
  batchId: string;
  fileType: ImportFileType;
  fileName: string;
  filePath: string;
  bytes: Buffer;
}) {
  const record = await prisma.importFile.create({
    data: {
      batchId: input.batchId,
      fileType: input.fileType,
      fileName: input.fileName,
      filePath: input.filePath,
      fileHash: hashFile(input.bytes),
      status: ImportFileStatus.RECEIVED
    }
  });

  await logOperation({
    action: "import.file_registered",
    entityType: "import_file",
    entityId: record.id,
    importBatchId: input.batchId,
    detailJson: {
      fileType: input.fileType,
      fileName: input.fileName,
      fileHash: record.fileHash
    }
  });

  return record;
}

export async function markImportBatchCompleted(input: {
  batchId: string;
  totalOrders: number;
  totalLabels: number;
  matchedOrders: number;
  unmatchedLabels: number;
  exceptionCount: number;
}) {
  return prisma.importBatch.update({
    where: { id: input.batchId },
    data: {
      status: ImportBatchStatus.COMPLETED,
      totalOrders: input.totalOrders,
      totalLabels: input.totalLabels,
      matchedOrders: input.matchedOrders,
      unmatchedLabels: input.unmatchedLabels,
      exceptionCount: input.exceptionCount,
      completedAt: new Date()
    }
  });
}

export async function markImportBatchFailed(batchId: string) {
  return prisma.importBatch.update({
    where: { id: batchId },
    data: { status: ImportBatchStatus.FAILED }
  });
}

export async function createImportJob(input: {
  batchId?: string;
  type: ImportJobType;
  configJson?: unknown;
  status?: JobStatus;
}) {
  return prisma.importJob.create({
    data: {
      batchId: input.batchId,
      type: input.type,
      status: input.status,
      configJson: input.configJson as never
    }
  });
}
