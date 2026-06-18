import Link from "next/link";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { requirePagePermission } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

export default async function ScanEntryPage() {
  await ensureSystemBootstrap();
  await requirePagePermission(PERMISSIONS.SCAN_OPERATE, "/scan");

  const waveGroups = await prisma.waveGroup.findMany({
    orderBy: { createdAt: "asc" }
  });

  return (
    <div style={{ display: "grid", gap: 24 }}>
      <section style={panelStyle}>
        <div style={eyebrowStyle}>Scan</div>
        <h2 style={titleStyle}>扫码出库入口</h2>
        <p style={descriptionStyle}>
          这里不改现有扫描逻辑，只做一个更直接的入口页。选择波次后会进入原有的扫码打单页面。
        </p>
      </section>

      <section style={panelStyle}>
        <div style={gridStyle}>
          {waveGroups.length === 0 ? (
            <div style={emptyCardStyle}>
              当前还没有波次，请先到导入中心上传文件并创建波次。
            </div>
          ) : (
            waveGroups.map((waveGroup) => (
              <div key={waveGroup.id} style={waveCardStyle}>
                <div style={eyebrowStyle}>{waveGroup.type}</div>
                <div style={waveTitleStyle}>{waveGroup.name}</div>
                <div style={waveMetaStyle}>
                  总订单 {waveGroup.totalOrders} / 已完成 {waveGroup.completedOrders} / 状态 {waveGroup.status}
                </div>
                <div style={actionRowStyle}>
                  <Link href={`/waves/${waveGroup.id}`} style={secondaryButtonStyle}>
                    查看波次
                  </Link>
                  <Link href={`/waves/${waveGroup.id}/scan`} style={primaryButtonStyle}>
                    进入扫码页
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}

const panelStyle: React.CSSProperties = {
  borderRadius: 32,
  padding: 24,
  border: "1px solid var(--border)",
  background: "var(--glass-panel-bg)",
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

const gridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
  gap: 16
};

const emptyCardStyle: React.CSSProperties = {
  borderRadius: 28,
  border: "1px dashed var(--glass-empty-border)",
  background: "var(--glass-empty-bg)",
  padding: 24,
  fontSize: 14,
  color: "var(--text-muted)"
};

const waveCardStyle: React.CSSProperties = {
  borderRadius: 28,
  border: "1px solid var(--glass-card-border)",
  background: "var(--glass-card-bg)",
  padding: 20,
  boxShadow: "var(--glass-card-shadow-strong)"
};

const waveTitleStyle: React.CSSProperties = {
  marginTop: 12,
  fontSize: 22,
  fontWeight: 700
};

const waveMetaStyle: React.CSSProperties = {
  marginTop: 12,
  fontSize: 14,
  color: "var(--text-muted)"
};

const actionRowStyle: React.CSSProperties = {
  marginTop: 20,
  display: "flex",
  flexWrap: "wrap",
  gap: 12
};

const secondaryButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "10px 16px",
  borderRadius: 999,
  border: "1px solid var(--glass-card-border)",
  background: "var(--glass-card-bg-soft)",
  boxShadow: "var(--glass-card-shadow)",
  color: "var(--text)",
  fontSize: 14,
  fontWeight: 600
};

const primaryButtonStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "10px 16px",
  borderRadius: 999,
  border: "1px solid rgba(255,255,255,0.45)",
  background: "linear-gradient(135deg, rgba(91,121,255,0.95) 0%, rgba(98,89,245,0.95) 100%)",
  boxShadow: "0 18px 34px rgba(88,112,201,0.22), inset 0 1px 0 rgba(255,255,255,0.45)",
  color: "#fff",
  fontSize: 14,
  fontWeight: 600
};
