import Link from "next/link";

type Tone = "blue" | "green" | "amber" | "rose" | "violet";

export function StatCard({
  label,
  value,
  description,
  href,
  tone = "blue"
}: {
  label: string;
  value: number | string;
  description: string;
  href?: string;
  tone?: Tone;
}) {
  const card = (
    <div style={cardStyle}>
      <div style={accentGlowStyle(tone)} />
      <div style={cardContentStyle}>
        <div>
          <div style={labelStyle}>{label}</div>
          <div style={{ ...valueStyle, color: toneColor(tone) }}>{value}</div>
          <div style={descriptionStyle}>{description}</div>
        </div>
        <div style={iconWrapStyle(tone)}>
          <span style={{ fontSize: 18, fontWeight: 700 }}>{String(value).slice(0, 1) || "0"}</span>
        </div>
      </div>
    </div>
  );

  if (!href) {
    return card;
  }

  return <Link href={href}>{card}</Link>;
}

function toneColor(tone: Tone) {
  if (tone === "green") return "#059669";
  if (tone === "amber") return "#d97706";
  if (tone === "rose") return "#db2777";
  if (tone === "violet") return "#7c3aed";
  return "#2563eb";
}

function accentGlowStyle(tone: Tone): React.CSSProperties {
  return {
    position: "absolute",
    inset: "0 0 auto 0",
    height: 96,
    background:
      tone === "green"
        ? "linear-gradient(90deg, rgba(16,185,129,0.18) 0%, rgba(45,212,191,0.12) 45%, rgba(255,255,255,0) 100%)"
        : tone === "amber"
          ? "linear-gradient(90deg, rgba(245,158,11,0.18) 0%, rgba(251,191,36,0.12) 45%, rgba(255,255,255,0) 100%)"
          : tone === "rose"
            ? "linear-gradient(90deg, rgba(244,63,94,0.18) 0%, rgba(236,72,153,0.12) 45%, rgba(255,255,255,0) 100%)"
            : tone === "violet"
              ? "linear-gradient(90deg, rgba(124,58,237,0.18) 0%, rgba(217,70,239,0.12) 45%, rgba(255,255,255,0) 100%)"
              : "linear-gradient(90deg, rgba(14,165,233,0.18) 0%, rgba(99,102,241,0.12) 45%, rgba(255,255,255,0) 100%)"
  };
}

const cardStyle: React.CSSProperties = {
  position: "relative",
  overflow: "hidden",
  padding: 20,
  borderRadius: 28,
  border: "1px solid var(--border)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(249,251,255,0.96) 100%)",
  boxShadow: "0 24px 60px rgba(148,163,184,0.18), inset 0 1px 0 rgba(255,255,255,0.88)",
  backdropFilter: "blur(24px)"
};

const cardContentStyle: React.CSSProperties = {
  position: "relative",
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: 16
};

const labelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 500,
  color: "var(--text-muted)"
};

const valueStyle: React.CSSProperties = {
  marginTop: 12,
  fontSize: 44,
  fontWeight: 700,
  lineHeight: 1,
  letterSpacing: "-0.03em"
};

const descriptionStyle: React.CSSProperties = {
  marginTop: 12,
  fontSize: 14,
  lineHeight: 1.6,
  color: "var(--text-muted)"
};

function iconWrapStyle(tone: Tone): React.CSSProperties {
  return {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 44,
    flex: "0 0 auto",
    borderRadius: 18,
    background:
      tone === "green"
        ? "linear-gradient(135deg, #10b981 0%, #14b8a6 100%)"
        : tone === "amber"
          ? "linear-gradient(135deg, #f59e0b 0%, #f97316 100%)"
          : tone === "rose"
            ? "linear-gradient(135deg, #f43f5e 0%, #ec4899 100%)"
            : tone === "violet"
              ? "linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)"
              : "linear-gradient(135deg, #0ea5e9 0%, #6366f1 100%)",
    color: "#fff",
    boxShadow: "0 14px 28px rgba(99,102,241,0.18)"
  };
}
