import { requestHermesRuleSuggestionAction, updateWaveRuleAction } from "@/app/actions";
import { DataTable, Section } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { requirePagePermission } from "@/modules/auth/service";
import { listWaveRules } from "@/modules/wave-rules/service";

export default async function RulesPage() {
  await ensureSystemBootstrap();
  await requirePagePermission(PERMISSIONS.RULES_MANAGE, "/rules");
  const rules = await listWaveRules();

  return (
    <Section title="规则配置页" description="初版支持按 JSON 条件编辑规则，调整优先级，以及启用/停用。">
      <form action={requestHermesRuleSuggestionAction} style={{ marginBottom: 18 }}>
        <button type="submit" style={buttonStyle}>
          请求 Hermes 优化规则建议
        </button>
      </form>

      <DataTable
        headers={["规则名称", "代码", "优先级", "启用", "目标波次", "条件 JSON", "保存"]}
        rows={rules.map((rule: (typeof rules)[number]) => [
          rule.name,
          rule.code,
          <form key={`${rule.id}-priority`} action={updateWaveRuleAction} style={formRowStyle}>
            <input type="hidden" name="id" value={rule.id} />
            <input name="priority" type="number" defaultValue={rule.priority} style={smallInputStyle} />
            <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <input name="enabled" type="checkbox" defaultChecked={rule.enabled} /> 启用
            </label>
            <input
              name="conditionJson"
              defaultValue={JSON.stringify(rule.conditionJson)}
              style={jsonInputStyle}
            />
            <button type="submit" style={miniButtonStyle}>
              保存
            </button>
          </form>,
          rule.enabled ? "是" : "否",
          `${rule.targetWaveName} (${rule.targetWaveType})`,
          <code key={`${rule.id}-json`} style={{ whiteSpace: "pre-wrap" }}>
            {JSON.stringify(rule.conditionJson)}
          </code>,
          `规则保存在左侧表单`
        ])}
      />
    </Section>
  );
}

const buttonStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 14,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer"
};

const miniButtonStyle: React.CSSProperties = {
  padding: "8px 12px",
  borderRadius: 12,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer"
};

const formRowStyle: React.CSSProperties = {
  display: "flex",
  gap: 10,
  alignItems: "center",
  flexWrap: "wrap"
};

const smallInputStyle: React.CSSProperties = {
  width: 90,
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "var(--surface)"
};

const jsonInputStyle: React.CSSProperties = {
  minWidth: 360,
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "var(--surface)"
};
