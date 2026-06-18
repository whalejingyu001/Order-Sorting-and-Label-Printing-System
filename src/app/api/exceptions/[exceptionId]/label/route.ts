import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { getCurrentUserContext, hasPermission } from "@/modules/auth/service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ exceptionId: string }> }
) {
  const currentUser = await getCurrentUserContext();
  if (!hasPermission(currentUser, PERMISSIONS.EXCEPTIONS_MANAGE)) {
    return new NextResponse("Forbidden", { status: currentUser ? 403 : 401 });
  }

  const { exceptionId } = await params;
  const exceptionRecord = await prisma.exception.findUnique({
    where: { id: exceptionId },
    include: {
      label: true,
      order: true
    }
  });

  const filePath = exceptionRecord?.label?.filePath ?? exceptionRecord?.order?.labelFilePath;
  if (!filePath) {
    return new NextResponse("Label not found", { status: 404 });
  }

  try {
    const bytes = await fs.readFile(filePath);
    const searchParams = new URL(request.url).searchParams;
    const download = searchParams.get("download") === "1";
    const fileName = path.basename(filePath);

    return new NextResponse(bytes, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${fileName}"`
      }
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return new NextResponse("Label file missing", { status: 404 });
    }
    throw error;
  }
}
