"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type SidebarItem = {
  href: string;
  label: string;
  icon: "home" | "upload" | "waves" | "scan" | "exceptions" | "records" | "rules" | "templates" | "settings";
};

export function Sidebar({
  displayName,
  roles,
  items
}: {
  displayName: string;
  roles: string[];
  items: SidebarItem[];
}) {
  const pathname = usePathname();

  return (
    <aside style={sidebarStyle}>
      <div style={profileCardStyle}>
        <div style={profileRowStyle}>
          <div style={avatarStyle}>
            {displayName.slice(0, 1)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={displayNameStyle}>{displayName}</div>
            <div style={rolesStyle}>{roles.join(" / ")}</div>
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gap: 8 }}>
        <div style={sectionLabelStyle}>Workspace</div>
        <nav style={{ display: "grid", gap: 8 }}>
          {items.map((item) => {
            const isActive = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                style={navLinkStyle(isActive)}
              >
                <span style={navIconWrapStyle(isActive)}>
                  <SidebarIcon icon={item.icon} />
                </span>
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div style={flowCardStyle}>
        <div style={sectionLabelStyle}>Flow</div>
        <div style={{ marginTop: 12, display: "grid", gap: 8 }}>
          <div>1. 导入订单与面单</div>
          <div>2. 查看波次与拣货单</div>
          <div>3. 扫码即出单</div>
          <div>4. 异常人工回流</div>
        </div>
      </div>
    </aside>
  );
}

function SidebarIcon({ icon }: { icon: SidebarItem["icon"] }) {
  const commonProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    style: {
      width: 20,
      height: 20,
      flex: "0 0 auto"
    }
  };

  switch (icon) {
    case "upload":
      return (
        <svg {...commonProps}>
          <path d="M12 16V5" />
          <path d="m7 10 5-5 5 5" />
          <path d="M5 19h14" />
        </svg>
      );
    case "waves":
      return (
        <svg {...commonProps}>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h10" />
        </svg>
      );
    case "scan":
      return (
        <svg {...commonProps}>
          <path d="M4 7V5a1 1 0 0 1 1-1h2" />
          <path d="M17 4h2a1 1 0 0 1 1 1v2" />
          <path d="M20 17v2a1 1 0 0 1-1 1h-2" />
          <path d="M7 20H5a1 1 0 0 1-1-1v-2" />
          <path d="M7 8v8" />
          <path d="M11 8v8" />
          <path d="M15 8v8" />
        </svg>
      );
    case "exceptions":
      return (
        <svg {...commonProps}>
          <path d="M12 9v4" />
          <path d="M12 17h.01" />
          <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
        </svg>
      );
    case "records":
      return (
        <svg {...commonProps}>
          <path d="M8 6h8" />
          <path d="M8 10h8" />
          <path d="M8 14h5" />
          <path d="M6 3h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        </svg>
      );
    case "rules":
      return (
        <svg {...commonProps}>
          <path d="M4 7h11" />
          <path d="M4 12h16" />
          <path d="M4 17h9" />
          <circle cx="18" cy="7" r="2" />
          <circle cx="7" cy="17" r="2" />
        </svg>
      );
    case "templates":
      return (
        <svg {...commonProps}>
          <path d="M4 5h16v14H4z" />
          <path d="M8 9h8" />
          <path d="M8 13h5" />
        </svg>
      );
    case "settings":
      return (
        <svg {...commonProps}>
          <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
          <path d="M3 12h2" />
          <path d="M19 12h2" />
          <path d="m5.64 5.64 1.41 1.41" />
          <path d="m16.95 16.95 1.41 1.41" />
          <path d="m5.64 18.36 1.41-1.41" />
          <path d="m16.95 7.05 1.41-1.41" />
        </svg>
      );
    case "home":
    default:
      return (
        <svg {...commonProps}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
        </svg>
      );
  }
}

const sidebarStyle: React.CSSProperties = {
  position: "sticky",
  top: 24,
  alignSelf: "flex-start",
  width: "100%",
  maxWidth: 272,
  minHeight: "calc(100vh - 48px)",
  display: "flex",
  flexDirection: "column",
  gap: 24,
  padding: 20,
  borderRadius: 32,
  border: "1px solid var(--border)",
  background: "var(--glass-panel-bg)",
  boxShadow: "var(--shadow)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))"
};

const profileCardStyle: React.CSSProperties = {
  padding: 16,
  borderRadius: 28,
  border: "1px solid var(--glass-card-border)",
  background: "var(--glass-card-bg-soft)",
  boxShadow: "var(--glass-card-shadow)"
};

const profileRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12
};

const avatarStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  width: 48,
  height: 48,
  flex: "0 0 auto",
  borderRadius: 18,
  background: "linear-gradient(135deg, #60a5fa 0%, #6366f1 55%, #f0abfc 100%)",
  color: "#fff",
  fontSize: 18,
  fontWeight: 700,
  boxShadow: "0 14px 28px rgba(96, 165, 250, 0.28)"
};

const displayNameStyle: React.CSSProperties = {
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: 14,
  fontWeight: 700
};

const rolesStyle: React.CSSProperties = {
  marginTop: 4,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: 12,
  color: "var(--text-muted)"
};

const sectionLabelStyle: React.CSSProperties = {
  padding: "0 8px",
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.24em",
  color: "var(--text-muted)"
};

function navLinkStyle(isActive: boolean): React.CSSProperties {
  return {
    display: "flex",
    alignItems: "center",
    gap: 12,
    padding: "12px 16px",
    borderRadius: 20,
    fontSize: 14,
    fontWeight: 600,
    color: "var(--text)",
    background: isActive ? "var(--glass-nav-active-bg)" : "transparent",
    boxShadow: isActive ? "var(--glass-nav-active-shadow)" : "none",
    border: isActive ? "1px solid var(--glass-nav-active-border)" : "1px solid transparent",
    transition: "transform 220ms ease, background 220ms ease, box-shadow 220ms ease"
  };
}

function navIconWrapStyle(isActive: boolean): React.CSSProperties {
  return {
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 40,
    height: 40,
    flex: "0 0 auto",
    borderRadius: 16,
    background: isActive ? "linear-gradient(135deg, #0ea5e9 0%, #6366f1 50%, #d946ef 100%)" : "var(--glass-icon-bg)",
    color: isActive ? "#fff" : "var(--text-muted)",
    boxShadow: isActive
      ? "0 14px 30px rgba(96,165,250,0.22)"
      : "var(--glass-icon-shadow)"
  };
}

const flowCardStyle: React.CSSProperties = {
  marginTop: "auto",
  padding: 16,
  borderRadius: 28,
  border: "1px solid var(--glass-card-border)",
  background: "var(--glass-card-bg-soft)",
  boxShadow: "var(--glass-card-shadow)",
  fontSize: 14,
  color: "var(--text-muted)"
};
