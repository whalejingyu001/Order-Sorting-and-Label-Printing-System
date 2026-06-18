import Link from "next/link";
import { formatPercent } from "@/lib/utils";

const buttonBaseStyle: React.CSSProperties = {
  position: "relative",
  overflow: "hidden",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 8,
  padding: "12px 18px",
  borderRadius: 999,
  border: "1px solid rgba(255, 255, 255, 0.18)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.08) 100%), linear-gradient(135deg, var(--accent) 0%, var(--accent-strong) 100%)",
  boxShadow: "0 18px 34px rgba(38, 88, 216, 0.2), inset 0 1px 0 rgba(255,255,255,0.34)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))",
  color: "var(--accent-contrast)",
  fontWeight: 600,
  letterSpacing: "0.01em",
  transition:
    "transform 420ms var(--spring-snap), box-shadow 420ms var(--spring-soft), filter 220ms ease, border-color 220ms ease"
};

export function Section({
  title,
  description,
  children
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{
        position: "relative",
        overflow: "hidden",
        background:
          "var(--glass-panel-bg)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-xl)",
        boxShadow: "var(--shadow)",
        backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))",
        padding: 28,
        transition:
          "transform 460ms var(--spring-snap), box-shadow 460ms var(--spring-soft), border-color 220ms ease"
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: "0 auto auto 0",
          width: 180,
          height: 180,
          background: "radial-gradient(circle, var(--accent-soft) 0%, rgba(255, 255, 255, 0) 72%)",
          pointerEvents: "none"
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: 1,
          borderRadius: "calc(var(--radius-xl) - 1px)",
          border: "1px solid rgba(255,255,255,0.16)",
          pointerEvents: "none"
        }}
      />
      <div style={{ marginBottom: 20 }}>
        <div
          style={{
            width: 68,
            height: 4,
            borderRadius: 999,
            marginBottom: 14,
            background: "linear-gradient(90deg, var(--accent) 0%, rgba(255,255,255,0.18) 100%)"
          }}
        />
        <h2 style={{ margin: 0, fontSize: 34, lineHeight: 1.05 }}>{title}</h2>
        {description ? <p style={{ margin: "10px 0 0", color: "var(--text-muted)", maxWidth: 860 }}>{description}</p> : null}
      </div>
      <div style={{ position: "relative" }}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  tone = "default"
}: {
  label: string;
  value: string | number;
  tone?: "default" | "success" | "warning" | "danger";
}) {
  const toneColor =
    tone === "success"
      ? "var(--success)"
      : tone === "warning"
        ? "var(--warning)"
        : tone === "danger"
          ? "var(--danger)"
          : "var(--accent)";

  return (
    <div
      style={{
        position: "relative",
        overflow: "hidden",
        padding: 20,
        borderRadius: "var(--radius-lg)",
        background:
          "var(--glass-panel-bg)",
        border: "1px solid var(--border)",
        boxShadow: "var(--shadow-soft)",
        backdropFilter: "blur(calc(var(--glass-blur) * 0.9)) saturate(var(--glass-saturation))",
        transition:
          "transform 420ms var(--spring-snap), box-shadow 420ms var(--spring-soft), border-color 220ms ease"
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: 88,
          height: 88,
          background: `radial-gradient(circle, ${toneColor}38 0%, transparent 72%)`,
          filter: "blur(8px)"
        }}
      />
      <div style={{ color: "var(--text-muted)", fontSize: 13, letterSpacing: "0.06em", textTransform: "uppercase" }}>{label}</div>
      <div style={{ marginTop: 14, fontSize: 34, color: toneColor, fontWeight: 700, lineHeight: 1 }}>{value}</div>
    </div>
  );
}

export function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: 16
      }}
    >
      {children}
    </div>
  );
}

export function DataTable({
  headers,
  rows
}: {
  headers: string[];
  rows: Array<Array<React.ReactNode>>;
}) {
  return (
    <div
      style={{
        overflowX: "auto",
        border: "1px solid var(--border)",
        borderRadius: 22,
        background:
          "var(--glass-panel-bg)",
        boxShadow: "var(--shadow-soft)",
        backdropFilter: "blur(calc(var(--glass-blur) * 0.9)) saturate(var(--glass-saturation))"
      }}
    >
      <table style={{ width: "100%", borderCollapse: "separate", borderSpacing: 0 }}>
        <thead>
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                style={{
                  textAlign: "left",
                  padding: "16px 14px",
                  borderBottom: "1px solid var(--border)",
                  color: "var(--text-muted)",
                  fontSize: 13,
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  background: "var(--glass-overlay-strong)"
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr
              key={index}
              style={{
                background: index % 2 === 0 ? "rgba(255, 255, 255, 0.03)" : "rgba(255, 255, 255, 0.06)"
              }}
            >
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  style={{
                    padding: "15px 14px",
                    borderBottom:
                      index === rows.length - 1 ? "none" : "1px solid rgba(153, 123, 83, 0.16)"
                  }}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StatusPill({ children }: { children: React.ReactNode }) {
  const content = String(children).toUpperCase();
  const tone =
    content.includes("COMPLETE")
      ? { background: "rgba(36, 106, 87, 0.1)", color: "var(--success)", border: "rgba(36, 106, 87, 0.2)" }
      : content.includes("PROGRESS") || content.includes("PICKING")
        ? { background: "rgba(173, 106, 16, 0.1)", color: "var(--warning)", border: "rgba(173, 106, 16, 0.2)" }
        : { background: "rgba(109, 92, 78, 0.08)", color: "var(--text)", border: "rgba(109, 92, 78, 0.16)" };

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "7px 12px",
        borderRadius: 999,
        background: tone.background,
        border: `1px solid ${tone.border}`,
        color: tone.color,
        fontSize: 13,
        fontWeight: 600,
        backdropFilter: "blur(calc(var(--glass-blur) * 0.7)) saturate(var(--glass-saturation))",
        boxShadow: "var(--highlight)"
      }}
    >
      <span
        style={{
          width: 8,
          height: 8,
          borderRadius: 999,
          background: tone.color,
          flexShrink: 0
        }}
      />
      {children}
    </span>
  );
}

export function ActionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} style={buttonBaseStyle}>{children}</Link>;
}

export function ActionAnchor({
  href,
  children,
  disabled = false,
  title
}: {
  href: string;
  children: React.ReactNode;
  disabled?: boolean;
  title?: string;
}) {
  const style: React.CSSProperties = {
    ...buttonBaseStyle,
    background: disabled
      ? "linear-gradient(180deg, rgba(243, 234, 220, 0.92) 0%, rgba(233, 223, 207, 0.92) 100%)"
      : buttonBaseStyle.background,
    color: disabled ? "var(--text-muted)" : "white",
    border: disabled ? "1px solid var(--border)" : buttonBaseStyle.border,
    cursor: disabled ? "not-allowed" : "pointer",
    pointerEvents: disabled ? "none" : "auto",
    boxShadow: disabled ? "none" : buttonBaseStyle.boxShadow
  };

  return (
    <a href={disabled ? undefined : href} style={style} title={title}>
      {children}
    </a>
  );
}

export function ProgressText({
  completed,
  total
}: {
  completed: number;
  total: number;
}) {
  return (
    <span style={{ fontWeight: 600 }}>
      {completed}/{total} ({formatPercent(completed, total)})
    </span>
  );
}
