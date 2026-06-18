import "./globals.css";
import type { Metadata } from "next";
import { logoutAction } from "@/app/actions";
import { Sidebar } from "@/components/layout/Sidebar";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { getCurrentUserContext, hasPermission } from "@/modules/auth/service";

export const metadata: Metadata = {
  title: "订单分拣打单系统",
  description: "美国海外仓订单分拣、波次打单与异常处理系统"
};

const navItems = [
  { href: "/", label: "首页看板", permission: PERMISSIONS.DASHBOARD_READ, icon: "home" as const },
  { href: "/uploads", label: "导入中心", permission: PERMISSIONS.UPLOADS_MANAGE, icon: "upload" as const },
  { href: "/waves", label: "波次组", permission: PERMISSIONS.WAVES_READ, icon: "waves" as const },
  { href: "/scan", label: "扫描出库", permission: PERMISSIONS.SCAN_OPERATE, icon: "scan" as const },
  { href: "/exceptions", label: "异常订单", permission: PERMISSIONS.EXCEPTIONS_MANAGE, icon: "exceptions" as const },
  { href: "/records", label: "出库记录", permission: PERMISSIONS.DASHBOARD_READ, icon: "records" as const },
  { href: "/rules", label: "规则配置", permission: PERMISSIONS.RULES_MANAGE, icon: "rules" as const },
  { href: "/label-templates", label: "面单模板", permission: PERMISSIONS.TEMPLATES_MANAGE, icon: "templates" as const },
  { href: "/settings", label: "系统设置", permission: PERMISSIONS.SETTINGS_MANAGE, icon: "settings" as const }
];

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  await ensureSystemBootstrap();
  const currentUser = await getCurrentUserContext();

  if (!currentUser) {
    return (
      <html lang="zh-CN">
        <body style={{ minHeight: "100vh" }}>
          <div style={guestShellStyle}>
            <div style={guestPanelStyle}>
              <header style={{ marginBottom: 32 }}>
                <div style={guestEyebrowStyle}>Overseas Warehouse</div>
                <h1 style={guestTitleStyle}>订单分拣打单系统</h1>
                <div style={guestDescriptionStyle}>
                  面向美国海外仓的波次分拣、扫码打单和异常人工回流工作台。
                </div>
              </header>
              <main>{children}</main>
            </div>
          </div>
        </body>
      </html>
    );
  }

  const visibleNavItems = navItems.filter((item) => hasPermission(currentUser, item.permission));

  return (
    <html lang="zh-CN">
      <body style={{ minHeight: "100vh" }}>
        <div style={appShellStyle}>
          <div style={appRowStyle}>
            <Sidebar
              displayName={currentUser.displayName}
              roles={currentUser.roles}
              items={visibleNavItems}
            />
            <div style={{ minWidth: 0, flex: 1 }}>
              <header style={headerStyle}>
                <div style={headerInnerStyle}>
                  <div>
                    <div style={headerEyebrowStyle}>Overseas Warehouse</div>
                    <h1 style={headerTitleStyle}>订单分拣打单系统</h1>
                    <div style={headerDescriptionStyle}>
                      保持现有上传、波次、扫码、异常处理逻辑不变，只把操作体验整理成更清晰的 B 端工作台。
                    </div>
                  </div>
                  <div style={headerActionsStyle}>
                    <div style={accountCardStyle}>
                      <div style={accountEyebrowStyle}>当前账号</div>
                      <div style={accountNameStyle}>{currentUser.displayName}</div>
                      <div style={accountRolesStyle}>{currentUser.roles.join(" / ")}</div>
                    </div>
                    <form action={logoutAction}>
                      <button type="submit" style={logoutButtonStyle}>
                        退出登录
                      </button>
                    </form>
                  </div>
                </div>
              </header>
              <main style={{ marginTop: 24 }}>{children}</main>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}

const guestShellStyle: React.CSSProperties = {
  maxWidth: 1280,
  minHeight: "100vh",
  margin: "0 auto",
  padding: "32px 20px"
};

const guestPanelStyle: React.CSSProperties = {
  borderRadius: 36,
  padding: 32,
  border: "1px solid var(--border)",
  background: "var(--glass-panel-bg)",
  boxShadow: "var(--shadow)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))"
};

const guestEyebrowStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.28em",
  color: "var(--text-muted)"
};

const guestTitleStyle: React.CSSProperties = {
  margin: "12px 0 0",
  fontSize: 42,
  fontWeight: 700,
  letterSpacing: "-0.03em"
};

const guestDescriptionStyle: React.CSSProperties = {
  marginTop: 12,
  maxWidth: 640,
  fontSize: 14,
  lineHeight: 1.7,
  color: "var(--text-muted)"
};

const appShellStyle: React.CSSProperties = {
  maxWidth: 1600,
  minHeight: "100vh",
  margin: "0 auto",
  padding: "24px 20px"
};

const appRowStyle: React.CSSProperties = {
  display: "flex",
  gap: 24,
  alignItems: "flex-start",
  flexWrap: "wrap"
};

const headerStyle: React.CSSProperties = {
  borderRadius: 32,
  padding: 24,
  border: "1px solid var(--border)",
  background: "var(--glass-panel-bg)",
  boxShadow: "var(--shadow)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))"
};

const headerInnerStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 16,
  flexWrap: "wrap"
};

const headerEyebrowStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.28em",
  color: "var(--text-muted)"
};

const headerTitleStyle: React.CSSProperties = {
  margin: "12px 0 0",
  fontSize: 38,
  fontWeight: 700,
  letterSpacing: "-0.03em"
};

const headerDescriptionStyle: React.CSSProperties = {
  marginTop: 12,
  maxWidth: 820,
  fontSize: 14,
  lineHeight: 1.7,
  color: "var(--text-muted)"
};

const headerActionsStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12,
  flexWrap: "wrap"
};

const accountCardStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 24,
  border: "1px solid var(--glass-card-border)",
  background: "var(--glass-card-bg-soft)",
  boxShadow: "var(--glass-card-shadow)"
};

const accountEyebrowStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  textTransform: "uppercase",
  letterSpacing: "0.22em",
  color: "var(--text-muted)"
};

const accountNameStyle: React.CSSProperties = {
  marginTop: 4,
  fontSize: 16,
  fontWeight: 700
};

const accountRolesStyle: React.CSSProperties = {
  marginTop: 4,
  fontSize: 12,
  color: "var(--text-muted)"
};

const logoutButtonStyle: React.CSSProperties = {
  padding: "12px 18px",
  borderRadius: 999,
  border: "1px solid var(--glass-card-border)",
  background: "var(--glass-card-bg-soft)",
  boxShadow: "var(--glass-card-shadow)",
  color: "var(--text)",
  fontSize: 14,
  fontWeight: 600,
  cursor: "pointer"
};
