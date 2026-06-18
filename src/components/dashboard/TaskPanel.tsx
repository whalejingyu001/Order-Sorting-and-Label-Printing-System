import Link from "next/link";

type TaskLink = {
  label: string;
  href: string;
};

type TaskItem = {
  title: string;
  description: string;
  tone: "pending" | "progress" | "success" | "danger";
};

export function TaskPanel({
  todayLabel,
  quickLinks,
  tasks
}: {
  todayLabel: string;
  quickLinks: TaskLink[];
  tasks: TaskItem[];
}) {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <section style={panelStyle}>
        <div style={eyebrowStyle}>Today</div>
        <div style={todayLabelStyle}>{todayLabel}</div>
        <div style={panelDescStyle}>建议按导入、波次、扫描、异常回流的顺序处理。</div>
      </section>

      <section style={panelStyle}>
        <h2 style={panelTitleStyle}>今日任务</h2>
        <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
          {tasks.map((task) => (
            <div key={task.title} style={taskCardStyle}>
              <div style={taskHeaderStyle}>
                <div style={{ fontWeight: 600 }}>{task.title}</div>
                <span style={badgeStyle(task.tone)}>
                  {task.tone === "pending" ? "待处理" : task.tone === "progress" ? "扫描中" : task.tone === "success" ? "已完成" : "异常"}
                </span>
              </div>
              <div style={taskDescriptionStyle}>{task.description}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={panelStyle}>
        <h2 style={panelTitleStyle}>操作指引</h2>
        <div style={{ marginTop: 16, display: "grid", gap: 12 }}>
          {quickLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              style={quickLinkStyle}
            >
              {link.label}
            </Link>
          ))}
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
    "linear-gradient(180deg, rgba(255,255,255,0.84) 0%, rgba(255,255,255,0.94) 100%), linear-gradient(180deg, var(--surface-strong) 0%, var(--surface-muted) 100%)",
  boxShadow: "var(--shadow), inset 0 1px 0 rgba(255,255,255,0.86)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))"
};

const eyebrowStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  letterSpacing: "0.24em",
  textTransform: "uppercase",
  color: "var(--text-muted)"
};

const todayLabelStyle: React.CSSProperties = {
  marginTop: 12,
  fontSize: 28,
  fontWeight: 700,
  letterSpacing: "-0.03em"
};

const panelDescStyle: React.CSSProperties = {
  marginTop: 8,
  fontSize: 14,
  lineHeight: 1.6,
  color: "var(--text-muted)"
};

const panelTitleStyle: React.CSSProperties = {
  margin: 0,
  fontSize: 20,
  fontWeight: 700
};

const taskCardStyle: React.CSSProperties = {
  padding: 16,
  borderRadius: 24,
  border: "1px solid var(--border)",
  background: "rgba(255,255,255,0.9)",
  boxShadow: "0 16px 36px rgba(148,163,184,0.08), inset 0 1px 0 rgba(255,255,255,0.84)"
};

const taskHeaderStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12
};

function badgeStyle(tone: TaskItem["tone"]): React.CSSProperties {
  return {
    padding: "4px 12px",
    borderRadius: 999,
    fontSize: 12,
    fontWeight: 600,
    background:
      tone === "pending"
        ? "#fef3c7"
        : tone === "progress"
          ? "#dbeafe"
          : tone === "success"
            ? "#dcfce7"
            : "#ffe4e6",
    color:
      tone === "pending"
        ? "#b45309"
        : tone === "progress"
          ? "#1d4ed8"
          : tone === "success"
            ? "#15803d"
            : "#be123c"
  };
}

const taskDescriptionStyle: React.CSSProperties = {
  marginTop: 8,
  fontSize: 14,
  lineHeight: 1.7,
  color: "var(--text-muted)"
};

const quickLinkStyle: React.CSSProperties = {
  borderRadius: 18,
  border: "1px solid var(--border)",
  background: "rgba(255,255,255,0.88)",
  padding: "12px 16px",
  fontSize: 14,
  fontWeight: 600,
  color: "var(--text)",
  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.82)"
};
