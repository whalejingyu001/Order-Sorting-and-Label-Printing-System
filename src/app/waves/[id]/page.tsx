import { notFound } from "next/navigation";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { ActionLink, DataTable, ProgressText, Section } from "@/components/ui";

export default async function WaveDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  await ensureSystemBootstrap();
  const { id } = await params;
  const waveGroup = await prisma.waveGroup.findUnique({
    where: { id },
    include: {
      orders: {
        include: { items: true },
        orderBy: { createdAt: "asc" }
      }
    }
  });

  if (!waveGroup) {
    notFound();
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

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Section title={waveGroup.name} description="订单列表、拣货单和 SKU 汇总。">
        <p style={{ color: "var(--text-muted)" }}>
          当前进度 <ProgressText completed={waveGroup.completedOrders} total={waveGroup.totalOrders} />
        </p>
        <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
          <ActionLink href={`/waves/${waveGroup.id}/scan`}>开始作业</ActionLink>
        </div>
      </Section>

      <Section title="拣货单" description="按 SKU 聚合需求数量与涉及订单数，库位字段先预留。">
        <DataTable
          headers={["SKU", "需求数量", "涉及订单数", "库位", "备注"]}
          rows={[...skuSummary.entries()].map(([sku, summary]) => [
            sku,
            summary.quantity,
            summary.orderCount,
            "预留",
            ""
          ])}
        />
      </Section>

      <Section title="波次组订单列表" description="用于人工核对订单与面单关联状态。">
        <DataTable
          headers={["订单号", "渠道", "状态", "运单号", "面单页", "SKU 明细"]}
          rows={waveGroup.orders.map((order: (typeof waveGroup.orders)[number]) => [
            order.orderId,
            order.shippingChannel ?? "-",
            order.status,
            order.trackingNumber ?? "-",
            order.labelPageNumber ?? "-",
            order.items
              .map((item: (typeof order.items)[number]) => `${item.sku} x ${item.quantity}`)
              .join(", ")
          ])}
        />
      </Section>
    </div>
  );
}
