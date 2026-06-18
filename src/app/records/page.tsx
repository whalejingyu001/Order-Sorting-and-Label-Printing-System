import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { requirePagePermission } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

export default async function RecordsPage() {
  await ensureSystemBootstrap();
  await requirePagePermission(PERMISSIONS.DASHBOARD_READ, "/records");

  const outboundLogs = await prisma.outboundLog.findMany({
    include: {
      order: {
        select: {
          orderId: true,
          shippingChannel: true
        }
      },
      waveGroup: {
        select: {
          name: true
        }
      }
    },
    orderBy: { createdAt: "desc" },
    take: 100
  });

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <section style={panelStyle}>
        <div style={eyebrowStyle}>Records</div>
        <h2 style={titleStyle}>出库记录</h2>
        <p style={descriptionStyle}>
          这里直接读取现有出库日志表，不引入新的业务逻辑。后续如果要加筛选器和导出，可以继续在这个页面上增量扩展。
        </p>
      </section>

      <section style={panelStyle}>
        <div style={tableWrapStyle}>
          <table style={tableStyle}>
            <thead style={{ color: "var(--text-muted)" }}>
              <tr>
                <th style={thStyle}>时间</th>
                <th style={thStyle}>订单号</th>
                <th style={thStyle}>追踪单号</th>
                <th style={thStyle}>波次组</th>
                <th style={thStyle}>渠道</th>
                <th style={thStyle}>SKU 汇总</th>
                <th style={thStyle}>状态</th>
              </tr>
            </thead>
            <tbody>
              {outboundLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} style={emptyCellStyle}>
                    暂无出库记录。
                  </td>
                </tr>
              ) : (
                outboundLogs.map((log, index) => (
                  <tr key={log.id} style={rowStyle(index)}>
                    <td style={tdStyle}>{new Intl.DateTimeFormat("zh-CN", { dateStyle: "short", timeStyle: "short" }).format(log.createdAt)}</td>
                    <td style={tdStyle}>{log.order.orderId}</td>
                    <td style={tdStyle}>{log.trackingNumber ?? "-"}</td>
                    <td style={tdStyle}>{log.waveGroup.name}</td>
                    <td style={tdStyle}>{log.order.shippingChannel ?? "-"}</td>
                    <td style={tdStyle}>{log.skuSummary}</td>
                    <td style={tdStyle}>{log.status}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

const panelStyle: React.CSSProperties = {
  borderRadius: 32,
  padding: 24,
  border: "1px solid var(--border)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.1) 100%), linear-gradient(180deg, var(--surface-strong) 0%, var(--surface) 100%)",
  boxShadow: "var(--shadow)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))"
};

const eyebrowStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.24em",
  color: "var(--text-muted)"
};

const titleStyle: React.CSSProperties = {
  margin: "12px 0 0",
  fontSize: 34,
  fontWeight: 700,
  letterSpacing: "-0.03em"
};

const descriptionStyle: React.CSSProperties = {
  margin: "12px 0 0",
  maxWidth: 760,
  fontSize: 14,
  lineHeight: 1.8,
  color: "var(--text-muted)"
};

const tableWrapStyle: React.CSSProperties = {
  overflowX: "auto",
  borderRadius: 28,
  border: "1px solid rgba(255,255,255,0.5)",
  background: "rgba(255,255,255,0.45)"
};

const tableStyle: React.CSSProperties = {
  width: "100%",
  minWidth: 900,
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

function rowStyle(index: number): React.CSSProperties {
  return {
    background: index % 2 === 0 ? "rgba(255,255,255,0.42)" : "rgba(255,255,255,0.22)"
  };
}

const emptyCellStyle: React.CSSProperties = {
  padding: "32px 20px",
  textAlign: "center",
  color: "var(--text-muted)"
};
