import { AgentLogStatus, AgentTaskType, Prisma } from "@prisma/client";
import { getHermesConnectionStatus, requestHermes } from "./hermes-client";
import { createAgentLog } from "./agent-logs";
import { isAdvisoryTask } from "./agent-permissions";
import { logOperation } from "../operation-logs/service";

export async function requestHermesSuggestion(taskType: AgentTaskType, payload: Prisma.InputJsonValue) {
  if (!isAdvisoryTask(taskType)) {
    throw new Error("当前 Hermes 任务类型不允许调用。");
  }

  const requestLog = await createAgentLog({
    taskType,
    action: `request_${taskType.toLowerCase()}`,
    status: AgentLogStatus.PENDING,
    requestJson: payload
  });

  try {
    const result = await requestHermes({
      task: taskType,
      payload
    });

    await createAgentLog({
      taskType,
      action: `response_${taskType.toLowerCase()}`,
      status: result.ok ? AgentLogStatus.SUCCESS : result.skipped ? AgentLogStatus.SKIPPED : AgentLogStatus.FAILED,
      requestJson: payload,
      responseJson: result,
      message: result.message
    });

    await logOperation({
      action: `hermes.${taskType.toLowerCase()}`,
      entityType: "agent_log",
      entityId: requestLog.id,
      detailJson: result
    });

    return result;
  } catch (error) {
    await createAgentLog({
      taskType,
      action: `response_${taskType.toLowerCase()}`,
      status: AgentLogStatus.FAILED,
      requestJson: payload,
      responseJson: {
        error: error instanceof Error ? error.message : "unknown"
      },
      message: "Hermes 请求失败。"
    });

    return {
      ok: false,
      skipped: false,
      message: error instanceof Error ? error.message : "Hermes 请求失败。"
    };
  }
}

export function getHermesStatusSnapshot() {
  return getHermesConnectionStatus();
}
