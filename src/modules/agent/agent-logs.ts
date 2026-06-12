import { AgentLogStatus, AgentTaskType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export async function createAgentLog(input: {
  taskType: AgentTaskType;
  action: string;
  status?: AgentLogStatus;
  requestJson?: Prisma.InputJsonValue;
  responseJson?: Prisma.InputJsonValue;
  message?: string;
}) {
  return prisma.agentLog.create({
    data: {
      taskType: input.taskType,
      action: input.action,
      status: input.status,
      requestJson: input.requestJson,
      responseJson: input.responseJson,
      message: input.message
    }
  });
}
