import "./globals.css";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "订单分拣打单系统",
  description: "美国海外仓订单分拣、波次打单与异常处理系统"
};

const navItems = [
  { href: "/", label: "Dashboard" },
  { href: "/uploads", label: "文件上传" },
  { href: "/waves", label: "波次组" },
  { href: "/rules", label: "规则配置" },
  { href: "/label-templates", label: "面单模板" },
  { href: "/exceptions", label: "异常订单" },
  { href: "/settings", label: "系统设置" }
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <div
          style={{
            minHeight: "100vh",
            padding: "28px 20px 40px"
          }}
        >
          <div
            style={{
              maxWidth: 1280,
              margin: "0 auto"
            }}
          >
            <header
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "22px 24px",
                background: "rgba(255, 253, 248, 0.92)",
                border: "1px solid var(--border)",
                borderRadius: 24,
                boxShadow: "var(--shadow)",
                backdropFilter: "blur(6px)"
              }}
            >
              <div>
                <div style={{ fontSize: 14, color: "var(--text-muted)", letterSpacing: "0.08em" }}>
                  OVERSEAS WAREHOUSE
                </div>
                <h1 style={{ margin: "6px 0 0", fontSize: 28 }}>订单分拣打单系统</h1>
              </div>
              <nav style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    style={{
                      padding: "10px 14px",
                      borderRadius: 999,
                      border: "1px solid var(--border)",
                      background: "var(--surface)"
                    }}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
            </header>
            <main style={{ marginTop: 24 }}>{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
