import { requestHermesDailyReportAction } from "@/app/actions";
import { Grid, ProgressText, Section, StatCard, ActionLink, DataTable } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureSystemBootstrap();

  const [importBatches, ordersCount, completedCount, exceptionCount, waveGroups, outboundCount] =
    await Promise.all([
      prisma.importBatch.findMany({
        orderBy: { createdAt: "desc" },
        take: 5
      }),
      prisma.order.count(),
      prisma.order.count({
        where: { status: "COMPLETED" }
      }),
      prisma.exception.count({
        where: { status: "OPEN" }
      }),
      prisma.waveGroup.findMany({
        orderBy: { createdAt: "asc" }
      }),
      prisma.outboundLog.count()
    ]);

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Section title="首页 Dashboard" description="按日常仓库流程查看导入、波次、出库与异常。">
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            marginBottom: 18
          }}
        >
          <ActionLink href="/uploads">上传订单和面单</ActionLink>
          <ActionLink href="/waves">查看波次组</ActionLink>
          <ActionLink href="/rules">规则配置</ActionLink>
          <ActionLink href="/exceptions">异常订单</ActionLink>
          <ActionLink href="/settings">系统设置</ActionLink>
          <ActionLink href="/#today-data">今日处理数据</ActionLink>
          <ActionLink href="/test-guide">测试流程引导</ActionLink>
        </div>
        <Grid>
          <StatCard label="今日导入批次" value={importBatches.length} />
          <StatCard label="总订单数" value={ordersCount} />
          <StatCard label="已完成出库" value={completedCount} tone="success" />
          <StatCard label="未完成订单" value={Math.max(ordersCount - completedCount, 0)} tone="warning" />
          <StatCard label="异常订单数" value={exceptionCount} tone="danger" />
          <StatCard label="出库留痕数" value={outboundCount} />
        </Grid>
        <form action={requestHermesDailyReportAction} style={{ marginTop: 18 }}>
          <button type="submit" style={buttonStyle}>
            请求 Hermes 汇报今日进度
          </button>
        </form>
      </Section>

      <Section title="波次组概览" description="固定五类波次组，优先按数据库规则配置判定。">
        <div style={{ display: "grid", gap: 14 }}>
          {waveGroups.length === 0 ? (
            <p style={{ color: "var(--text-muted)" }}>还没有波次数据，请先上传订单和面单。</p>
          ) : (
            waveGroups.map((waveGroup: (typeof waveGroups)[number]) => (
              <div
                key={waveGroup.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 16,
                  padding: 18,
                  border: "1px solid var(--border)",
                  borderRadius: 18,
                  background: "var(--surface)"
                }}
              >
                <div>
                  <div style={{ fontSize: 20, fontWeight: 700 }}>{waveGroup.name}</div>
                  <div style={{ marginTop: 6, color: "var(--text-muted)" }}>
                    <ProgressText completed={waveGroup.completedOrders} total={waveGroup.totalOrders} />
                  </div>
                </div>
                <ActionLink href={`/waves/${waveGroup.id}`}>查看详情</ActionLink>
              </div>
            ))
          )}
        </div>
      </Section>

      <Section
        title="今日处理数据"
        description="人工上传也统一沉淀为 import batch，便于后续扩展 API/Hermes 自动导入。"
      >
        <div id="today-data" />
        <DataTable
          headers={["批次名", "来源", "状态", "订单数", "面单数", "匹配数", "未匹配面单"]}
          rows={importBatches.map((batch: (typeof importBatches)[number]) => [
            batch.sourceName,
            batch.sourceType,
            batch.status,
            batch.totalOrders,
            batch.totalLabels,
            batch.matchedOrders,
            batch.unmatchedLabels
          ])}
        />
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
