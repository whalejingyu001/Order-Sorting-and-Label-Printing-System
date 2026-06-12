import { AgentTaskType } from "@prisma/client";

export function isAdvisoryTask(taskType: AgentTaskType) {
  return [
    "DAILY_REPORT",
    "RULE_OPTIMIZATION",
    "EXCEPTION_ANALYSIS",
    "FIELD_MAPPING_SUGGESTION",
    "IMPORT_TRIGGER"
  ].includes(taskType);
}
