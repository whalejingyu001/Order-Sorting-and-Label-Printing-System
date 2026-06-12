import { requestHermesExceptionAnalysisAction } from "@/app/actions";
import { DataTable, Section, StatusPill } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";

export default async function ExceptionsPage() {
  await ensureSystemBootstrap();

  const exceptions = await prisma.exception.findMany({
    include: {
      order: true,
      label: true
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <Section title="异常订单页" description="异常不会阻塞整体流程，但会被完整记录并支持后续人工处理与 Hermes 分析。">
      <form action={requestHermesExceptionAnalysisAction} style={{ marginBottom: 18 }}>
        <button type="submit" style={buttonStyle}>
          请求 Hermes 分析异常
        </button>
      </form>

      <DataTable
        headers={["异常原因", "状态", "订单信息", "SKU / 面单", "异常说明", "时间"]}
        rows={exceptions.map((item: (typeof exceptions)[number]) => [
          item.type,
          <StatusPill key={`${item.id}-status`}>{item.status}</StatusPill>,
          item.order?.orderId ?? "-",
          item.label?.trackingNumber ?? item.label?.labelId ?? "-",
          item.message,
          item.createdAt.toLocaleString("zh-CN", { hour12: false })
        ])}
      />
    </Section>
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
