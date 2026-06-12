import { notFound } from "next/navigation";
import { printLabelAction, scanSkuAction } from "@/app/actions";
import { ScanEntryForm } from "@/components/scan-entry-form";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { formatPercent } from "@/lib/utils";
import { Section } from "@/components/ui";

export default async function WaveScanPage({
  searchParams,
  params
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
  params: Promise<{ id: string }>;
}) {
  await ensureSystemBootstrap();
  const { id } = await params;
  const resolvedSearchParams = await searchParams;
  const activeOrderId = typeof resolvedSearchParams.orderPk === "string" ? resolvedSearchParams.orderPk : "";
  const error = typeof resolvedSearchParams.error === "string" ? resolvedSearchParams.error : "";
  const printed = resolvedSearchParams.printed === "1";
  const workstationId =
    typeof resolvedSearchParams.workstationId === "string" && resolvedSearchParams.workstationId
      ? resolvedSearchParams.workstationId
      : "windows-station-01";

  const waveGroup = await prisma.waveGroup.findUnique({
    where: { id },
    include: {
      orders: {
        include: { items: true },
        where: { id: activeOrderId || undefined }
      }
    }
  });

  if (!waveGroup) {
    notFound();
  }

  const activeOrder = waveGroup.orders[0];

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Section title="扫描打单页" description="扫描 SKU，匹配当前波次中的未完成订单并执行打印。">
        <div style={{ display: "grid", gap: 10 }}>
          <div>波次组：{waveGroup.name}</div>
          <div>总订单数：{waveGroup.totalOrders}</div>
          <div>已完成订单数：{waveGroup.completedOrders}</div>
          <div>未完成订单数：{Math.max(waveGroup.totalOrders - waveGroup.completedOrders, 0)}</div>
          <div>完成率：{formatPercent(waveGroup.completedOrders, waveGroup.totalOrders)}</div>
        </div>
      </Section>

      <Section title="SKU 扫描" description="首版通过表单模拟扫码枪输入。">
        <ScanEntryForm waveGroupId={waveGroup.id} workstationId={workstationId} action={scanSkuAction} />
        {error ? <p style={{ color: "var(--danger)", marginTop: 12 }}>{error}</p> : null}
        {printed ? <p style={{ color: "var(--success)", marginTop: 12 }}>打印完成，订单已更新为已完成。</p> : null}
        <p style={{ color: "var(--text-muted)", marginTop: 12 }}>
          当前扫描输入框会持续自动聚焦，适配 Windows 扫码枪作为键盘输入设备的实际使用方式。
        </p>
      </Section>

      <Section title="当前匹配订单" description="打印前再次确认订单和面单，避免误打。">
        {activeOrder ? (
          <div style={{ display: "grid", gap: 12 }}>
            <div>订单号：{activeOrder.orderId}</div>
            <div>渠道：{activeOrder.shippingChannel ?? "-"}</div>
            <div>运单号：{activeOrder.trackingNumber ?? "-"}</div>
            <div>
              SKU：
              {activeOrder.items
                .map((item: (typeof activeOrder.items)[number]) => `${item.sku} x ${item.quantity}`)
                .join(", ")}
            </div>
            <form action={printLabelAction} style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <input type="hidden" name="orderPk" value={activeOrder.id} />
              <input type="hidden" name="waveGroupId" value={waveGroup.id} />
              <input type="hidden" name="workstationId" value={workstationId} />
              <input type="hidden" name="sku" value={activeOrder.items[0]?.sku ?? ""} />
              <button type="submit" style={buttonStyle}>
                打印面单
              </button>
            </form>
            {activeOrder.labelFilePath ? (
              <a
                href={`/api/labels/${activeOrder.id}`}
                target="_blank"
                rel="noreferrer"
                style={{ color: "var(--accent)" }}
              >
                打开面单 PDF
              </a>
            ) : null}
          </div>
        ) : (
          <p style={{ color: "var(--text-muted)" }}>扫描后匹配的订单会显示在这里。</p>
        )}
      </Section>
    </div>
  );
}

const buttonStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 14,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer"
};
