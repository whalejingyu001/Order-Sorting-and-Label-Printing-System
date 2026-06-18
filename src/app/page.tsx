import { requestHermesDailyReportAction } from "@/app/actions";
import Link from "next/link";
import { StatCard } from "@/components/dashboard/StatCard";
import { TaskPanel } from "@/components/dashboard/TaskPanel";
import { TrendCard } from "@/components/dashboard/TrendCard";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { hasPermission, requirePagePermission } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  await ensureSystemBootstrap();
  const currentUser = await requirePagePermission(PERMISSIONS.DASHBOARD_READ, "/");
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const sevenDaysAgo = new Date(todayStart);
  sevenDaysAgo.setDate(todayStart.getDate() - 6);

  const [
    recentImportBatches,
    todayImportCount,
    pendingPickingCount,
    pendingScanCount,
    completedCount,
    exceptionCount,
    waveGroups,
    outboundCount,
    trendImportBatches,
    trendOutboundLogs
  ] =
    await Promise.all([
      prisma.importBatch.findMany({
        orderBy: { createdAt: "desc" },
        take: 5
      }),
      prisma.importBatch.count({
        where: {
          createdAt: {
            gte: todayStart
          }
        }
      }),
      prisma.order.count({
        where: {
          status: "PENDING"
        }
      }),
      prisma.order.count({
        where: {
          status: {
            in: ["PICKING", "READY_TO_PRINT", "PRINTED"]
          }
        }
      }),
      prisma.order.count({
        where: { status: "COMPLETED" }
      }),
      prisma.exception.count({
        where: { status: "OPEN" }
      }),
      prisma.waveGroup.findMany({
        orderBy: { createdAt: "asc" }
      }),
      prisma.outboundLog.count(),
      prisma.importBatch.findMany({
        where: {
          createdAt: {
            gte: sevenDaysAgo
          }
        },
        select: {
          createdAt: true
        }
      }),
      prisma.outboundLog.findMany({
        where: {
          createdAt: {
            gte: sevenDaysAgo
          }
        },
        select: {
          createdAt: true
        }
      })
    ]);

  const trendMap = new Map<string, { imports: number; completed: number }>();
  for (let offset = 0; offset < 7; offset += 1) {
    const date = new Date(sevenDaysAgo);
    date.setDate(sevenDaysAgo.getDate() + offset);
    trendMap.set(formatShortDate(date), { imports: 0, completed: 0 });
  }

  for (const batch of trendImportBatches) {
    const key = formatShortDate(batch.createdAt);
    const entry = trendMap.get(key);
    if (entry) {
      entry.imports += 1;
    }
  }

  for (const log of trendOutboundLogs) {
    const key = formatShortDate(log.createdAt);
    const entry = trendMap.get(key);
    if (entry) {
      entry.completed += 1;
    }
  }

  const trendPoints = [...trendMap.entries()].map(([label, value]) => ({
    label,
    imports: value.imports,
    completed: value.completed
  }));

  const quickLinks = [
    hasPermission(currentUser, PERMISSIONS.UPLOADS_MANAGE)
      ? { label: "导入订单 CSV / Excel", href: "/uploads" }
      : null,
    hasPermission(currentUser, PERMISSIONS.UPLOADS_MANAGE)
      ? { label: "导入面单 PDF", href: "/uploads" }
      : null,
    hasPermission(currentUser, PERMISSIONS.WAVES_READ)
      ? { label: "创建 / 查看波次", href: "/waves" }
      : null,
    hasPermission(currentUser, PERMISSIONS.SCAN_OPERATE)
      ? { label: "打开扫码出库页", href: "/scan" }
      : null,
    hasPermission(currentUser, PERMISSIONS.EXCEPTIONS_MANAGE)
      ? { label: "查看异常订单", href: "/exceptions" }
      : null,
    hasPermission(currentUser, PERMISSIONS.DASHBOARD_READ)
      ? { label: "查看出库记录", href: "/records" }
      : null,
    hasPermission(currentUser, PERMISSIONS.RULES_MANAGE)
      ? { label: "配置分组规则", href: "/rules" }
      : null
  ].filter((item): item is { label: string; href: string } => item !== null);

  const todayTasks: Array<{
    title: string;
    description: string;
    tone: "pending" | "progress" | "success" | "danger";
  }> = [
    {
      title: "待拣货订单",
      description: `当前还有 ${pendingPickingCount} 单处于待拣货状态，建议先检查最新导入批次与波次创建结果。`,
      tone: pendingPickingCount > 0 ? "pending" : "success"
    },
    {
      title: "待扫描订单",
      description: `当前有 ${pendingScanCount} 单待扫码或待打印，可直接从扫描出库页继续作业。`,
      tone: pendingScanCount > 0 ? "progress" : "success"
    },
    {
      title: "异常订单",
      description: `当前有 ${exceptionCount} 单异常待人工介入，处理完成后会继续回到正常流程。`,
      tone: exceptionCount > 0 ? "danger" : "success"
    }
  ];

  const visibleActions = [
    hasPermission(currentUser, PERMISSIONS.UPLOADS_MANAGE) ? { href: "/uploads", label: "上传订单和面单" } : null,
    hasPermission(currentUser, PERMISSIONS.WAVES_READ) ? { href: "/waves", label: "创建 / 查看波次" } : null,
    hasPermission(currentUser, PERMISSIONS.SCAN_OPERATE) ? { href: "/scan", label: "打开扫码出库" } : null,
    hasPermission(currentUser, PERMISSIONS.EXCEPTIONS_MANAGE) ? { href: "/exceptions", label: "查看异常订单" } : null,
    hasPermission(currentUser, PERMISSIONS.DASHBOARD_READ) ? { href: "/records", label: "查看出库记录" } : null,
    hasPermission(currentUser, PERMISSIONS.RULES_MANAGE) ? { href: "/rules", label: "配置分组规则" } : null,
    hasPermission(currentUser, PERMISSIONS.SETTINGS_MANAGE) ? { href: "/settings", label: "系统设置" } : null,
    { href: "/test-guide", label: "测试流程引导" }
  ].filter((item): item is { href: string; label: string } => item !== null);

  return (
    <div style={dashboardShellStyle}>
      <div style={{ display: "grid", gap: 24, minWidth: 0 }}>
        <section style={panelStyle}>
          <div style={heroHeaderStyle}>
            <div>
              <div style={eyebrowStyle}>Dashboard</div>
              <h2 style={heroTitleStyle}>简约 B 端工作台</h2>
              <p style={heroDescriptionStyle}>
                首页先聚焦日常使用频率最高的导入、波次、扫码、异常和记录入口，后端逻辑继续沿用现有实现。
              </p>
            </div>
            {hasPermission(currentUser, PERMISSIONS.SETTINGS_MANAGE) ? (
              <form action={requestHermesDailyReportAction}>
                <button type="submit" style={primaryButtonStyle}>
                  请求 Hermes 今日汇报
                </button>
              </form>
            ) : null}
          </div>

          <div style={actionRowStyle}>
            {visibleActions.map((action) => (
              <Link key={`${action.href}-${action.label}`} href={action.href} style={secondaryButtonStyle}>
                {action.label}
              </Link>
            ))}
          </div>

          <div style={statsGridStyle}>
            <StatCard label="今日导入批次" value={todayImportCount} description="当天新建的导入批次数量。" tone="blue" />
            <StatCard label="待拣货订单" value={pendingPickingCount} description="仍在待拣货队列中的订单。" tone="amber" />
            <StatCard label="待扫描订单" value={pendingScanCount} description="已进入扫描 / 打印环节的订单。" tone="violet" />
            <StatCard label="已出库订单" value={completedCount} description="状态已完成的出库订单。" tone="green" />
            <StatCard label="异常订单" value={exceptionCount} description="待人工处理的异常订单数量。" tone="rose" />
          </div>
        </section>

        <TrendCard
          title="订单 / 波次趋势"
          description="先用最近 7 天导入批次与出库记录做趋势概览，后续如需更细维度可以再接真实统计图表。"
          points={trendPoints}
        />

        <section style={panelStyle}>
          <div style={sectionHeaderStyle}>
            <div>
              <h2 style={sectionTitleStyle}>波次概览</h2>
              <p style={sectionDescriptionStyle}>固定五类波次组继续沿用现有规则引擎，只调整展示层。</p>
            </div>
            <Link href="/waves" style={secondaryButtonStyle}>
              查看全部波次
            </Link>
          </div>

          <div style={waveGridStyle}>
            {waveGroups.length === 0 ? (
              <div style={emptyCardStyle}>
                还没有波次数据，请先去上传页导入订单与面单。
              </div>
            ) : (
              waveGroups.map((waveGroup) => (
                <Link
                  key={waveGroup.id}
                  href={`/waves/${waveGroup.id}`}
                  style={waveCardStyle}
                >
                  <div style={eyebrowStyle}>{waveGroup.type}</div>
                  <div style={waveTitleStyle}>{waveGroup.name}</div>
                  <div style={waveMetaStyle}>
                    <span>总数 {waveGroup.totalOrders}</span>
                    <span>完成 {waveGroup.completedOrders}</span>
                    <span>状态 {waveGroup.status}</span>
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        <section style={panelStyle} id="today-data">
          <div style={sectionHeaderStyle}>
            <div>
              <h2 style={sectionTitleStyle}>今日处理数据</h2>
              <p style={sectionDescriptionStyle}>人工上传、解析和出库日志继续沉淀在当前数据库结构中。</p>
            </div>
            <div style={outboundBadgeStyle}>
              出库留痕 {outboundCount}
            </div>
          </div>

          <div style={tableWrapStyle}>
            <table style={tableStyle}>
              <thead style={{ color: "var(--text-muted)" }}>
                <tr>
                  <th style={thStyle}>批次名</th>
                  <th style={thStyle}>来源</th>
                  <th style={thStyle}>状态</th>
                  <th style={thStyle}>订单数</th>
                  <th style={thStyle}>面单数</th>
                  <th style={thStyle}>匹配数</th>
                  <th style={thStyle}>未匹配面单</th>
                </tr>
              </thead>
              <tbody>
                {recentImportBatches.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={emptyTableCellStyle}>
                      暂无导入批次数据。
                    </td>
                  </tr>
                ) : (
                  recentImportBatches.map((batch, index) => (
                    <tr key={batch.id} style={trStyle(index)}>
                      <td style={tdStyle}>{batch.sourceName}</td>
                      <td style={tdStyle}>{batch.sourceType}</td>
                      <td style={tdStyle}>{batch.status}</td>
                      <td style={tdStyle}>{batch.totalOrders}</td>
                      <td style={tdStyle}>{batch.totalLabels}</td>
                      <td style={tdStyle}>{batch.matchedOrders}</td>
                      <td style={tdStyle}>{batch.unmatchedLabels}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <TaskPanel todayLabel={formatTodayLabel(new Date())} quickLinks={quickLinks} tasks={todayTasks} />
    </div>
  );
}

function formatShortDate(date: Date) {
  return `${date.getMonth() + 1}/${date.getDate()}`;
}

function formatTodayLabel(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(date);
}

const dashboardShellStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) 340px",
  gap: 24,
  alignItems: "start"
};

const panelStyle: React.CSSProperties = {
  borderRadius: 32,
  padding: 24,
  border: "1px solid var(--border)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(255,255,255,0.94) 100%), linear-gradient(180deg, var(--surface-strong) 0%, var(--surface-muted) 100%)",
  boxShadow: "var(--shadow), inset 0 1px 0 rgba(255,255,255,0.85)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))"
};

const heroHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-end",
  gap: 24,
  flexWrap: "wrap"
};

const eyebrowStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.24em",
  color: "var(--text-muted)"
};

const heroTitleStyle: React.CSSProperties = {
  margin: "12px 0 0",
  fontSize: 38,
  fontWeight: 700,
  letterSpacing: "-0.03em"
};

const heroDescriptionStyle: React.CSSProperties = {
  margin: "12px 0 0",
  maxWidth: 760,
  fontSize: 14,
  lineHeight: 1.8,
  color: "var(--text-muted)"
};

const primaryButtonStyle: React.CSSProperties = {
  padding: "12px 20px",
  borderRadius: 999,
  border: "1px solid rgba(255,255,255,0.45)",
  background: "linear-gradient(135deg, rgba(91,121,255,0.95) 0%, rgba(98,89,245,0.95) 100%)",
  boxShadow: "0 18px 34px rgba(88,112,201,0.22), inset 0 1px 0 rgba(255,255,255,0.45)",
  color: "#fff",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer"
};

const secondaryButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "10px 16px",
  borderRadius: 999,
  border: "1px solid rgba(255,255,255,0.52)",
  background: "rgba(255,255,255,0.6)",
  boxShadow: "0 18px 34px rgba(148,163,184,0.14), inset 0 1px 0 rgba(255,255,255,0.7)",
  color: "var(--text)",
  fontSize: 14,
  fontWeight: 600
};

const actionRowStyle: React.CSSProperties = {
  marginTop: 24,
  display: "flex",
  flexWrap: "wrap",
  gap: 12
};

const statsGridStyle: React.CSSProperties = {
  marginTop: 32,
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
  gap: 16
};

const sectionHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 16,
  flexWrap: "wrap"
};

const sectionTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: "-0.03em"
};

const sectionDescriptionStyle: React.CSSProperties = {
  margin: "8px 0 0",
  fontSize: 14,
  lineHeight: 1.6,
  color: "var(--text-muted)"
};

const waveGridStyle: React.CSSProperties = {
  marginTop: 20,
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
  gap: 16
};

const emptyCardStyle: React.CSSProperties = {
  padding: 24,
  borderRadius: 28,
  border: "1px dashed var(--border-strong)",
  background: "rgba(255,255,255,0.78)",
  fontSize: 14,
  color: "var(--text-muted)"
};

const waveCardStyle: React.CSSProperties = {
  padding: 20,
  borderRadius: 28,
  border: "1px solid var(--border)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.88) 0%, rgba(249,251,255,0.96) 100%)",
  boxShadow: "0 18px 40px rgba(148,163,184,0.16), inset 0 1px 0 rgba(255,255,255,0.84)"
};

const waveTitleStyle: React.CSSProperties = {
  marginTop: 12,
  fontSize: 22,
  fontWeight: 700
};

const waveMetaStyle: React.CSSProperties = {
  marginTop: 16,
  display: "flex",
  flexWrap: "wrap",
  gap: 12,
  fontSize: 14,
  color: "var(--text-muted)"
};

const outboundBadgeStyle: React.CSSProperties = {
  padding: "8px 16px",
  borderRadius: 16,
  border: "1px solid var(--border)",
  background: "rgba(255,255,255,0.88)",
  fontSize: 14,
  color: "var(--text-muted)"
};

const tableWrapStyle: React.CSSProperties = {
  marginTop: 20,
  overflowX: "auto",
  borderRadius: 28,
  border: "1px solid var(--border)",
  background: "rgba(255,255,255,0.86)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.84)"
};

const tableStyle: React.CSSProperties = {
  width: "100%",
  minWidth: 760,
  borderCollapse: "separate",
  borderSpacing: 0,
  textAlign: "left",
  fontSize: 14
};

const thStyle: React.CSSProperties = {
  padding: "16px 20px",
  fontWeight: 600
};

const tdStyle: React.CSSProperties = {
  padding: "16px 20px",
  color: "var(--text)"
};

function trStyle(index: number): React.CSSProperties {
  return {
    background: index % 2 === 0 ? "rgba(246, 249, 255, 0.92)" : "rgba(238, 244, 255, 0.78)"
  };
}

const emptyTableCellStyle: React.CSSProperties = {
  padding: "32px 20px",
  textAlign: "center",
  color: "var(--text-muted)"
};
