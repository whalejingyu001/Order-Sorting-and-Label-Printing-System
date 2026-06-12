import { DataTable, Section, StatCard, Grid } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { getHermesStatusSnapshot } from "@/modules/agent/agent-orchestrator";

export default async function SettingsPage() {
  await ensureSystemBootstrap();

  const hermesStatus = getHermesStatusSnapshot();
  const recentAgentLogs = await prisma.agentLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 10
  });
  const recentNotifications = await prisma.notificationLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 10
  });

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <Section title="系统设置" description="展示 Hermes 协同层状态、通知留痕与后续扩展接入口。">
        <Grid>
          <StatCard label="Hermes 开启状态" value={hermesStatus.enabled ? "开启" : "关闭"} />
          <StatCard label="Hermes 模式" value={hermesStatus.mode} />
          <StatCard label="Hermes 已配置地址" value={hermesStatus.configured ? "是" : "否"} />
        </Grid>
        <p style={{ marginTop: 16, color: "var(--text-muted)" }}>
          Hermes 当前仅作为建议层，不会自动修改规则、删除数据或自动完成出库。
        </p>
      </Section>

      <Section title="最近 Hermes 日志" description="所有 Hermes 请求与返回都集中记录在 agent_logs。">
        <DataTable
          headers={["任务类型", "动作", "状态", "说明", "时间"]}
          rows={recentAgentLogs.map((log: (typeof recentAgentLogs)[number]) => [
            log.taskType,
            log.action,
            log.status,
            log.message ?? "-",
            log.createdAt.toLocaleString("zh-CN", { hour12: false })
          ])}
        />
      </Section>

      <Section title="最近通知日志" description="初版默认只落库，不真实发送企微，不影响主流程。">
        <DataTable
          headers={["渠道", "事件", "状态", "关联订单", "时间"]}
          rows={recentNotifications.map((log: (typeof recentNotifications)[number]) => [
            log.channel,
            log.eventType,
            log.status,
            log.relatedOrderPk ?? "-",
            log.createdAt.toLocaleString("zh-CN", { hour12: false })
          ])}
        />
      </Section>
    </div>
  );
}
