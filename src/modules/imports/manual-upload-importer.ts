import fs from "node:fs/promises";
import path from "node:path";
import { ImportFileType, ImportJobType, ImportSourceType } from "@prisma/client";
import { createImportBatch, createImportJob, registerImportFile } from "./import-service";
import { completeImportJob, failImportJob } from "./import-jobs";
import { buildFileHash } from "@/lib/utils";

async function saveUploadedFile(targetDir: string, file: File) {
  await fs.mkdir(targetDir, { recursive: true });
  const bytes = Buffer.from(await file.arrayBuffer());
  const filePath = path.join(targetDir, file.name);
  await fs.writeFile(filePath, bytes);
  return {
    bytes,
    filePath,
    fileHash: buildFileHash(bytes)
  };
}

export async function prepareManualImportBatch(input: {
  batchName: string;
  orderFile: File;
  labelFile: File;
}) {
  const importBatch = await createImportBatch({
    sourceType: ImportSourceType.MANUAL_UPLOAD,
    sourceName: input.batchName
  });

  const importJob = await createImportJob({
    batchId: importBatch.id,
    type: ImportJobType.MANUAL_UPLOAD,
    configJson: {
      batchName: input.batchName
    }
  });

  const batchDir = path.join(process.cwd(), "storage", "uploads", importBatch.id);
  const orderDir = path.join(batchDir, "orders");
  const labelDir = path.join(batchDir, "labels");

  try {
    const orderSaved = await saveUploadedFile(orderDir, input.orderFile);
    const labelSaved = await saveUploadedFile(labelDir, input.labelFile);

    const orderRecord = await registerImportFile({
      batchId: importBatch.id,
      fileType: ImportFileType.ORDER,
      fileName: input.orderFile.name,
      filePath: orderSaved.filePath,
      bytes: orderSaved.bytes
    });

    const labelRecord = await registerImportFile({
      batchId: importBatch.id,
      fileType: ImportFileType.LABEL,
      fileName: input.labelFile.name,
      filePath: labelSaved.filePath,
      bytes: labelSaved.bytes
    });

    await completeImportJob(importJob.id, {
      orderFileId: orderRecord.id,
      labelFileId: labelRecord.id
    });

    return {
      importBatch,
      files: {
        order: orderSaved,
        label: labelSaved
      }
    };
  } catch (error) {
    await failImportJob(importJob.id, {
      error: error instanceof Error ? error.message : "unknown"
    });
    throw error;
  }
}
