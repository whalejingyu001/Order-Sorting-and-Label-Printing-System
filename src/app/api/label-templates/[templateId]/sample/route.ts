import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { getCurrentUserContext, hasPermission } from "@/modules/auth/service";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ templateId: string }> }
) {
  const currentUser = await getCurrentUserContext();
  if (!hasPermission(currentUser, PERMISSIONS.TEMPLATES_MANAGE)) {
    return new NextResponse("Forbidden", { status: currentUser ? 403 : 401 });
  }

  const { templateId } = await params;
  const template = await prisma.labelTemplate.findUnique({
    where: { id: templateId }
  });

  if (!template?.sampleFilePath) {
    return new NextResponse("Template sample not found", { status: 404 });
  }

  try {
    const bytes = await fs.readFile(template.sampleFilePath);
    const searchParams = new URL(request.url).searchParams;
    const download = searchParams.get("download") === "1";
    const fileName = template.sampleFileName || path.basename(template.sampleFilePath);

    return new NextResponse(bytes, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename=\"${fileName}\"`
      }
    });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return new NextResponse("Template sample file missing", { status: 404 });
    }

    throw error;
  }
}
