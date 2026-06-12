import { AgentTaskType } from "@prisma/client";

export const AGENT_TASK_LABELS: Record<AgentTaskType, string> = {
  DAILY_REPORT: "今日进度汇报",
  RULE_OPTIMIZATION: "规则优化建议",
  EXCEPTION_ANALYSIS: "异常分析建议",
  FIELD_MAPPING_SUGGESTION: "字段映射建议",
  IMPORT_TRIGGER: "导入任务建议"
};
