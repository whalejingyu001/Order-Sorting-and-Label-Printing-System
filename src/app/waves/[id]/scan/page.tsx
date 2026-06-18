import { notFound } from "next/navigation";
import { printLabelAction, scanSkuAction } from "./actions";
import { ScanEntryForm } from "@/components/scan-entry-form";
import { ScanPrintCoordinator } from "@/components/scan-print-coordinator";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { requirePagePermission } from "@/modules/auth/service";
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
  await requirePagePermission(PERMISSIONS.SCAN_OPERATE, "/waves");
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

      <Section title="当前匹配订单" description="打印环境自检通过后，扫码成功会直接触发对应面单打印。">
        <ScanPrintCoordinator
          waveGroupId={waveGroup.id}
          workstationId={workstationId}
          printed={printed}
          printAction={printLabelAction}
          order={
            activeOrder
              ? {
                  id: activeOrder.id,
                  orderId: activeOrder.orderId,
                  shippingChannel: activeOrder.shippingChannel,
                  trackingNumber: activeOrder.trackingNumber,
                  firstSku: activeOrder.items[0]?.sku ?? "",
                  labelUrl: activeOrder.labelFilePath ? `/api/labels/${activeOrder.id}` : null,
                  skuSummary: activeOrder.items
                    .map((item: (typeof activeOrder.items)[number]) => `${item.sku} x ${item.quantity}`)
                    .join(", ")
                }
              : null
          }
        />
      </Section>
    </div>
  );
}
