import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions";
import { Section, DataTable } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { getCurrentUserContext } from "@/modules/auth/service";
import { DEFAULT_SYSTEM_USERS } from "@/modules/auth/permissions";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await ensureSystemBootstrap();
  const currentUser = await getCurrentUserContext();

  if (currentUser) {
    redirect("/");
  }

  const resolvedSearchParams = await searchParams;
  const error = typeof resolvedSearchParams.error === "string" ? resolvedSearchParams.error : "";
  const nextPath = typeof resolvedSearchParams.next === "string" ? resolvedSearchParams.next : "/";

  return (
    <div style={{ maxWidth: 720, margin: "0 auto" }}>
      <Section title="账号登录" description="按角色进入对应操作页面。当前首版已预置管理员、分拣员、操作员账号。">
        <form action={loginAction} style={{ display: "grid", gap: 14, maxWidth: 420 }}>
          <input type="hidden" name="next" value={nextPath} />
          <div style={fieldStyle}>
            <label htmlFor="username">账号</label>
            <input id="username" name="username" placeholder="请输入账号" style={inputStyle} />
          </div>
          <div style={fieldStyle}>
            <label htmlFor="password">密码</label>
            <input id="password" name="password" type="password" placeholder="请输入密码" style={inputStyle} />
          </div>
          {error ? <p style={{ color: "var(--danger)", margin: 0 }}>{error}</p> : null}
          <button type="submit" style={buttonStyle}>
            登录系统
          </button>
        </form>

        <div style={{ marginTop: 24 }}>
          <DataTable
            headers={["角色", "账号", "初始密码"]}
            rows={DEFAULT_SYSTEM_USERS.map((user) => [user.displayName, user.username, user.password])}
          />
        </div>
      </Section>
    </div>
  );
}

const fieldStyle: React.CSSProperties = {
  display: "grid",
  gap: 8
};

const inputStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: 14,
  border: "1px solid var(--border)",
  background: "var(--surface)"
};

const buttonStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 14,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer"
};
