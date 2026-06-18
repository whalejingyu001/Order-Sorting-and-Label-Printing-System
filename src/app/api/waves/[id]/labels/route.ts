import fs from "node:fs/promises";
import { NextResponse } from "next/server";
import { PDFDocument } from "pdf-lib";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { getCurrentUserContext, hasPermission } from "@/modules/auth/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const currentUser = await getCurrentUserContext();
  if (!hasPermission(currentUser, PERMISSIONS.LABELS_EXPORT)) {
    return new NextResponse("Forbidden", { status: currentUser ? 403 : 401 });
  }

  const { id } = await params;
  const waveGroup = await prisma.waveGroup.findUnique({
    where: { id },
    include: {
      orders: {
        where: {
          labelFilePath: {
            not: null
          }
        },
        orderBy: { createdAt: "asc" }
      }
    }
  });

  if (!waveGroup) {
    return new NextResponse("Wave group not found", { status: 404 });
  }

  if (waveGroup.orders.length === 0) {
    return new NextResponse("No labels available for export", { status: 404 });
  }

  const mergedPdf = await PDFDocument.create();
  let exportedCount = 0;

  for (const order of waveGroup.orders) {
    if (!order.labelFilePath) {
      continue;
    }

    try {
      const bytes = await fs.readFile(order.labelFilePath);
      const sourcePdf = await PDFDocument.load(bytes);
      const pages = await mergedPdf.copyPages(sourcePdf, sourcePdf.getPageIndices());
      for (const page of pages) {
        mergedPdf.addPage(page);
      }
      exportedCount += 1;
    } catch {
      continue;
    }
  }

  if (exportedCount === 0) {
    return new NextResponse("No existing label files available for export", { status: 404 });
  }

  const mergedBytes = await mergedPdf.save();
  const asciiWaveType = waveGroup.type.toLowerCase();
  const fileName = `wave-${asciiWaveType}-labels.pdf`;

  return new NextResponse(Buffer.from(mergedBytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${fileName}"`
    }
  });
}
