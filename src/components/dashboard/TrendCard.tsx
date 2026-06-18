type TrendPoint = {
  label: string;
  imports: number;
  completed: number;
};

export function TrendCard({
  title,
  description,
  points
}: {
  title: string;
  description: string;
  points: TrendPoint[];
}) {
  const width = 560;
  const height = 220;
  const padding = 22;
  const maxValue = Math.max(1, ...points.flatMap((point) => [point.imports, point.completed]));
  const stepX = points.length > 1 ? (width - padding * 2) / (points.length - 1) : 0;

  const toLine = (key: "imports" | "completed") =>
    points
      .map((point, index) => {
        const x = padding + stepX * index;
        const y = height - padding - (point[key] / maxValue) * (height - padding * 2);
        return `${index === 0 ? "M" : "L"}${x},${y}`;
      })
      .join(" ");

  return (
    <section style={sectionStyle}>
      <div style={headerStyle}>
        <div>
          <h2 style={titleStyle}>{title}</h2>
          <p style={descriptionStyle}>{description}</p>
        </div>
        <div style={pillStyle}>
          最近 7 天
        </div>
      </div>

      <div style={chartWrapStyle}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: "100%", height: 224, display: "block" }}>
          {[0, 1, 2, 3].map((line) => {
            const y = padding + ((height - padding * 2) / 3) * line;
            return (
              <line
                key={line}
                x1={padding}
                x2={width - padding}
                y1={y}
                y2={y}
                stroke="rgba(148,163,184,0.18)"
                strokeDasharray="4 6"
              />
            );
          })}
          <path d={toLine("imports")} stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d={toLine("completed")} stroke="#22c55e" strokeWidth="4" strokeLinecap="round" fill="none" />
          {points.map((point, index) => {
            const x = padding + stepX * index;
            const importY = height - padding - (point.imports / maxValue) * (height - padding * 2);
            const completedY = height - padding - (point.completed / maxValue) * (height - padding * 2);
            return (
              <g key={point.label}>
                <circle cx={x} cy={importY} r="5" fill="#38bdf8" />
                <circle cx={x} cy={completedY} r="5" fill="#22c55e" />
              </g>
            );
          })}
        </svg>
        <div style={pointGridStyle}>
          {points.map((point) => (
            <div key={point.label} style={pointCardStyle}>
              <div style={pointLabelStyle}>{point.label}</div>
              <div style={{ marginTop: 4 }}>导入 {point.imports}</div>
              <div>出库 {point.completed}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const sectionStyle: React.CSSProperties = {
  borderRadius: 32,
  padding: 24,
  border: "1px solid var(--border)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.26) 0%, rgba(255,255,255,0.1) 100%), linear-gradient(180deg, var(--surface-strong) 0%, var(--surface) 100%)",
  boxShadow: "var(--shadow)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))"
};

const headerStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: 16,
  flexWrap: "wrap"
};

const titleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: "-0.03em"
};

const descriptionStyle: React.CSSProperties = {
  margin: "8px 0 0",
  fontSize: 14,
  lineHeight: 1.6,
  color: "var(--text-muted)"
};

const pillStyle: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 16,
  border: "1px solid rgba(255,255,255,0.5)",
  background: "rgba(255,255,255,0.6)",
  fontSize: 12,
  fontWeight: 600,
  color: "var(--text-muted)"
};

const chartWrapStyle: React.CSSProperties = {
  marginTop: 24,
  overflow: "hidden",
  borderRadius: 28,
  border: "1px solid rgba(255,255,255,0.5)",
  background: "linear-gradient(135deg, rgba(224,242,254,0.88) 0%, rgba(255,255,255,0.75) 48%, rgba(250,232,255,0.76) 100%)",
  padding: 16
};

const pointGridStyle: React.CSSProperties = {
  marginTop: 12,
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(92px, 1fr))",
  gap: 12,
  fontSize: 14,
  color: "var(--text-muted)"
};

const pointCardStyle: React.CSSProperties = {
  borderRadius: 18,
  background: "rgba(255,255,255,0.62)",
  padding: "10px 12px"
};

const pointLabelStyle: React.CSSProperties = {
  fontWeight: 600,
  color: "var(--text)"
};
