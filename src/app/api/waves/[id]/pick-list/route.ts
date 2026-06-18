import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { getCurrentUserContext, hasPermission } from "@/modules/auth/service";
import { getSkuLocationMap } from "@/modules/inventory/service";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const currentUser = await getCurrentUserContext();
  if (!hasPermission(currentUser, PERMISSIONS.PICK_LIST_EXPORT)) {
    return new NextResponse("Forbidden", { status: currentUser ? 403 : 401 });
  }

  const { id } = await params;
  const waveGroup = await prisma.waveGroup.findUnique({
    where: { id },
    include: {
      orders: {
        include: {
          items: true
        },
        orderBy: { createdAt: "asc" }
      }
    }
  });

  if (!waveGroup) {
    return new NextResponse("Wave group not found", { status: 404 });
  }

  if (waveGroup.orders.length === 0) {
    return new NextResponse("No picking data available for export", { status: 404 });
  }

  const skuSummary = new Map<string, { quantity: number; orderCount: number }>();

  for (const order of waveGroup.orders) {
    for (const item of order.items) {
      const current = skuSummary.get(item.sku) ?? { quantity: 0, orderCount: 0 };
      current.quantity += item.quantity;
      current.orderCount += 1;
      skuSummary.set(item.sku, current);
    }
  }

  if (skuSummary.size === 0) {
    return new NextResponse("No picking items available for export", { status: 404 });
  }

  const skuLocationMap = await getSkuLocationMap([...skuSummary.keys()]);

  const escapeCsvField = (value: string | number) => `"${String(value).replace(/"/g, "\"\"")}"`;
  const csvRows = [
    ["SKU", "需求数量", "涉及订单数", "库位", "备注"],
    ...[...skuSummary.entries()].map(([sku, summary]) => [
      sku,
      String(summary.quantity),
      String(summary.orderCount),
      skuLocationMap.get(sku) ?? "未配置",
      ""
    ])
  ];
  const csvContent = `\uFEFF${csvRows.map((row) => row.map(escapeCsvField).join(",")).join("\n")}`;
  const asciiWaveType = waveGroup.type.toLowerCase();
  const fileName = `wave-${asciiWaveType}-pick-list.csv`;

  return new NextResponse(csvContent, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}"`
    }
  });
}
