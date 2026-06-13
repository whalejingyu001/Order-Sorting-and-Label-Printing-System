import Link from "next/link";
import { formatPercent } from "@/lib/utils";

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
        background: "rgba(255, 253, 248, 0.94)",
        border: "1px solid var(--border)",
        borderRadius: 24,
        boxShadow: "var(--shadow)",
        padding: 24
      }}
    >
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ margin: 0, fontSize: 24 }}>{title}</h2>
        {description ? (
          <p style={{ margin: "8px 0 0", color: "var(--text-muted)" }}>{description}</p>
        ) : null}
      </div>
      {children}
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
        padding: 18,
        borderRadius: 20,
        background: "var(--surface)",
        border: "1px solid var(--border)"
      }}
    >
      <div style={{ color: "var(--text-muted)", fontSize: 14 }}>{label}</div>
      <div style={{ marginTop: 12, fontSize: 32, color: toneColor, fontWeight: 700 }}>{value}</div>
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
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            {headers.map((header) => (
              <th
                key={header}
                style={{
                  textAlign: "left",
                  padding: "12px 10px",
                  borderBottom: "1px solid var(--border)",
                  color: "var(--text-muted)",
                  fontSize: 14
                }}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  style={{
                    padding: "14px 10px",
                    borderBottom: "1px solid rgba(216, 204, 184, 0.65)"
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
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "6px 10px",
        borderRadius: 999,
        background: "var(--surface-muted)",
        border: "1px solid var(--border)",
        fontSize: 13
      }}
    >
      {children}
    </span>
  );
}

export function ActionLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "10px 14px",
        borderRadius: 14,
        background: "var(--accent)",
        color: "white"
      }}
    >
      {children}
    </Link>
  );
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
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "10px 14px",
    borderRadius: 14,
    background: disabled ? "var(--surface-muted)" : "var(--accent)",
    color: disabled ? "var(--text-muted)" : "white",
    border: disabled ? "1px solid var(--border)" : "none",
    cursor: disabled ? "not-allowed" : "pointer",
    pointerEvents: disabled ? "none" : "auto"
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
    <span>
      {completed}/{total} ({formatPercent(completed, total)})
    </span>
  );
}
