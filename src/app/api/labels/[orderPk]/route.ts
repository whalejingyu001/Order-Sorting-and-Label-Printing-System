import fs from "node:fs/promises";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ orderPk: string }> }
) {
  const { orderPk } = await params;
  const order = await prisma.order.findUnique({
    where: { id: orderPk }
  });

  if (!order?.labelFilePath) {
    return new NextResponse("Label not found", { status: 404 });
  }

  const bytes = await fs.readFile(order.labelFilePath);
  return new NextResponse(bytes, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${order.orderId || "label"}.pdf"`
    }
  });
}
