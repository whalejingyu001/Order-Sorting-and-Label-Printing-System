import { returnOrderToExceptionAction } from "./actions";
import { notFound } from "next/navigation";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { ActionAnchor, ActionLink, DataTable, ProgressText, Section } from "@/components/ui";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { hasPermission, requirePagePermission } from "@/modules/auth/service";
import { getSkuLocationMap } from "@/modules/inventory/service";

export default async function WaveDetailPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await ensureSystemBootstrap();
  const currentUser = await requirePagePermission(PERMISSIONS.WAVES_READ, "/waves");
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const resolved = resolvedSearchParams.resolved === "1";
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
  const skuLocationMap = await getSkuLocationMap([...skuSummary.keys()]);
  const exportableLabelCount = waveGroup.orders.filter((order) => Boolean(order.labelFilePath)).length;
  const exportablePickListCount = skuSummary.size;

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Section title={waveGroup.name} description="订单列表、拣货单和 SKU 汇总。">
        {resolved ? (
          <p style={{ color: "var(--success)", marginBottom: 12 }}>
            异常订单已人工处理并回流到当前波次组。
          </p>
        ) : null}
        <p style={{ color: "var(--text-muted)" }}>
          当前进度 <ProgressText completed={waveGroup.completedOrders} total={waveGroup.totalOrders} />
        </p>
        <div style={{ marginTop: 16, display: "flex", gap: 12 }}>
          {hasPermission(currentUser, PERMISSIONS.SCAN_OPERATE) ? (
            <ActionLink href={`/waves/${waveGroup.id}/scan`}>开始作业</ActionLink>
          ) : null}
          {hasPermission(currentUser, PERMISSIONS.LABELS_EXPORT) ? (
            <ActionAnchor
              href={`/api/waves/${waveGroup.id}/labels`}
              disabled={exportableLabelCount === 0}
              title={exportableLabelCount === 0 ? "当前波次组暂无已匹配面单可导出" : undefined}
            >
              导出当前波次面单
            </ActionAnchor>
          ) : null}
        </div>
      </Section>

      <Section title="拣货单" description="按 SKU 聚合需求数量与涉及订单数，并自动带出 SKU 对应库位。">
        <div style={{ marginTop: -4, marginBottom: 16, display: "flex", gap: 12, flexWrap: "wrap" }}>
          {hasPermission(currentUser, PERMISSIONS.PICK_LIST_EXPORT) ? (
            <ActionAnchor
              href={`/api/waves/${waveGroup.id}/pick-list`}
              disabled={exportablePickListCount === 0}
              title={exportablePickListCount === 0 ? "当前波次组暂无拣货单可导出" : undefined}
            >
              导出当前波次拣货单
            </ActionAnchor>
          ) : null}
        </div>
        <DataTable
          headers={["SKU", "需求数量", "涉及订单数", "库位", "备注"]}
          rows={[...skuSummary.entries()].map(([sku, summary]) => [
            sku,
            summary.quantity,
            summary.orderCount,
            skuLocationMap.get(sku) ?? "未配置",
            ""
          ])}
        />
      </Section>

      <Section title="波次组订单列表" description="用于人工核对订单与面单关联状态。">
        <DataTable
          headers={["订单号", "渠道", "状态", "运单号", "面单页", "SKU 明细", "操作"]}
          rows={waveGroup.orders.map((order: (typeof waveGroup.orders)[number]) => [
            order.orderId,
            order.shippingChannel ?? "-",
            order.status,
            order.trackingNumber ?? "-",
            order.labelPageNumber ?? "-",
            order.items
              .map((item: (typeof order.items)[number]) => {
                const location = skuLocationMap.get(item.sku);
                return `${item.sku} x ${item.quantity}${location ? ` [${location}]` : ""}`;
              })
              .join(", "),
            hasPermission(currentUser, PERMISSIONS.EXCEPTIONS_MANAGE) ? (
              <form key={`${order.id}-return-exception`} action={returnOrderToExceptionAction}>
                <input type="hidden" name="orderPk" value={order.id} />
                <input type="hidden" name="note" value="人工从波次组退回异常池" />
                <button type="submit" style={returnButtonStyle}>
                  返回异常订单
                </button>
              </form>
            ) : (
              "-"
            )
          ])}
        />
      </Section>
    </div>
  );
}

const returnButtonStyle: React.CSSProperties = {
  padding: "10px 14px",
  borderRadius: 14,
  border: "1px solid var(--border)",
  background: "var(--surface-muted)",
  color: "var(--text)",
  cursor: "pointer"
};
