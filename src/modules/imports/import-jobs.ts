import { JobStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function completeImportJob(id: string, resultSummary: unknown) {
  return prisma.importJob.update({
    where: { id },
    data: {
      status: JobStatus.COMPLETED,
      resultSummary: resultSummary as never
    }
  });
}

export async function failImportJob(id: string, resultSummary: unknown) {
  return prisma.importJob.update({
    where: { id },
    data: {
      status: JobStatus.FAILED,
      resultSummary: resultSummary as never
    }
  });
}
