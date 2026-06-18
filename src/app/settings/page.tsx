import { importInventoryAction } from "@/app/actions";
import { DataTable, Section, StatCard, Grid } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { getHermesStatusSnapshot } from "@/modules/agent/agent-orchestrator";
import { requirePagePermission } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  await ensureSystemBootstrap();
  await requirePagePermission(PERMISSIONS.SETTINGS_MANAGE, "/settings");

  const hermesStatus = getHermesStatusSnapshot();
  const recentAgentLogs = await prisma.agentLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 10
  });
  const recentNotifications = await prisma.notificationLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 10
  });
  const [inventoryRowCount, inventorySkuGroups, inventorySkuRows] = await Promise.all([
    prisma.inventory.count(),
    prisma.inventory.groupBy({
      by: ["sku"]
    }),
    prisma.inventory.findMany({
      distinct: ["sku"],
      select: { sku: true, location: true },
      take: 5,
      orderBy: { sku: "asc" }
    })
  ]);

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
        <div style={hintBoxStyle}>
          <div style={hintTitleStyle}>推荐本地测试配置</div>
          <code style={codeBlockStyle}>
            HERMES_ENABLED=true{"\n"}
            HERMES_BASE_URL=http://localhost:3000/api/hermes/mock{"\n"}
            HERMES_API_KEY={"<可留空>"}{"\n"}
            HERMES_MODE=advisory
          </code>
          <div style={hintTextStyle}>
            先用本地 mock 跑通链路。后续拿到正式 Hermes 地址后，只需要替换 `HERMES_BASE_URL`
            和 `HERMES_API_KEY`，异常页与上传解析页就会直接切到真实建议。
          </div>
        </div>
        <div style={{ marginTop: 16, display: "grid", gap: 10 }}>
          <div style={hintTitleStyle}>Hermes 返回格式约定</div>
          <code style={codeBlockStyle}>
            {`{
  "summary": "一句话摘要",
  "rootCause": "问题原因",
  "recommendedActions": ["建议动作1", "建议动作2"],
  "warnings": ["风险提示1"],
  "confidence": "low | medium | high"
}`}
          </code>
        </div>
      </Section>

      <Section title="SKU 库位主数据" description="按固定库存导出格式导入 SKU 与库位映射，支持一个 SKU 对应多个库位。">
        <Grid>
          <StatCard label="库存映射行数" value={inventoryRowCount} />
          <StatCard label="已覆盖 SKU 数" value={inventorySkuGroups.length} />
        </Grid>
        <form action={importInventoryAction} style={{ marginTop: 18, display: "grid", gap: 12, maxWidth: 420 }}>
          <input
            type="file"
            name="inventoryFile"
            accept=".xlsx,.xls"
            style={{
              padding: "10px 12px",
              borderRadius: 12,
              border: "1px solid var(--border)",
              background: "white"
            }}
          />
          <button type="submit" style={buttonStyle}>
            导入 SKU 库位表
          </button>
        </form>
        <div style={{ marginTop: 18 }}>
          <DataTable
            headers={["示例 SKU", "示例库位"]}
            rows={inventorySkuRows.map((row: (typeof inventorySkuRows)[number]) => [row.sku, row.location ?? "-"])}
          />
        </div>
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

const buttonStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 14,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer"
};

const hintBoxStyle: React.CSSProperties = {
  marginTop: 18,
  padding: "14px 16px",
  borderRadius: 16,
  border: "1px solid var(--border)",
  background: "rgba(255,255,255,0.82)",
  display: "grid",
  gap: 10
};

const hintTitleStyle: React.CSSProperties = {
  fontWeight: 600
};

const hintTextStyle: React.CSSProperties = {
  color: "var(--text-muted)",
  lineHeight: 1.6
};

const codeBlockStyle: React.CSSProperties = {
  display: "block",
  whiteSpace: "pre-wrap",
  padding: "12px 14px",
  borderRadius: 12,
  background: "white",
  border: "1px solid var(--border)",
  fontSize: 13
};
