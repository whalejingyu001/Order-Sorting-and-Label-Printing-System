import { ExceptionType, Prisma } from "@prisma/client";
import { normalizeToken } from "@/lib/utils";
import { prisma } from "@/lib/prisma";
import { logOperation } from "../operation-logs/service";
import { dispatchNotification } from "../notifications/notification-service";
import { rebuildWaveGroups } from "../wave-engine/service";
import { requestHermesSuggestion } from "../agent/agent-orchestrator";

type CreateExceptionInput = {
  batchId: string;
  importBatchId?: string | null;
  orderPk?: string | null;
  labelPk?: string | null;
  type: ExceptionType;
  message: string;
  contextJson?: Prisma.InputJsonValue;
};

export async function createException(input: CreateExceptionInput) {
  const exceptionRecord = await prisma.exception.create({
    data: {
      batchId: input.batchId,
      importBatchId: input.importBatchId,
      orderPk: input.orderPk,
      labelPk: input.labelPk,
      type: input.type,
      message: input.message,
      contextJson: input.contextJson
    }
  });

  await logOperation({
    action: "exception.created",
    entityType: "exception",
    entityId: exceptionRecord.id,
    importBatchId: input.importBatchId,
    detailJson: {
      type: input.type,
      orderPk: input.orderPk,
      labelPk: input.labelPk,
      message: input.message
    }
  });

  await dispatchNotification({
    eventType: "EXCEPTION_CREATED",
    relatedOrderPk: input.orderPk,
    payloadJson: {
      type: input.type,
      message: input.message,
      labelPk: input.labelPk
    }
  });

  return exceptionRecord;
}

type ResolveExceptionInput = {
  exceptionId: string;
  trackingNumber?: string;
  shippingChannel?: string;
  hasCbt: boolean;
  note?: string;
};

function toContextRecord(value: Prisma.JsonValue | null | undefined) {
  if (!value || Array.isArray(value) || typeof value !== "object") {
    return {};
  }

  return value as Record<string, Prisma.JsonValue>;
}

function toNullableString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  return normalized ? normalized : null;
}

function toStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function summarizeHermesExceptionResponse(responseText: string) {
  const normalizedText = responseText.trim();
  if (!normalizedText) {
    return {
      format: "empty",
      summary: null,
      rootCause: null,
      recommendedActions: [],
      warnings: []
    };
  }

  try {
    const parsed = JSON.parse(normalizedText) as Record<string, unknown>;
    return {
      format: "json",
      summary:
        toNullableString(parsed.summary) ??
        toNullableString(parsed.conclusion) ??
        toNullableString(parsed.overview) ??
        normalizedText.slice(0, 500),
      rootCause:
        toNullableString(parsed.rootCause) ??
        toNullableString(parsed.cause) ??
        toNullableString(parsed.diagnosis),
      recommendedActions: [
        ...toStringArray(parsed.recommendedActions),
        ...toStringArray(parsed.actions),
        ...toStringArray(parsed.suggestions)
      ],
      warnings: [...toStringArray(parsed.warnings), ...toStringArray(parsed.risks)],
      confidence: toNullableString(parsed.confidence)
    };
  } catch {
    const lines = normalizedText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    return {
      format: "text",
      summary: lines[0]?.slice(0, 500) ?? normalizedText.slice(0, 500),
      rootCause: null,
      recommendedActions: lines
        .filter((line) => /^([-*]|\d+[.)]|建议[:：]|处理[:：]|操作[:：])/.test(line))
        .map((line) => line.replace(/^([-*]|\d+[.)])\s*/, "")),
      warnings: []
    };
  }
}

export async function analyzeExceptionWithHermes(exceptionId: string) {
  const normalizedExceptionId = exceptionId.trim();
  if (!normalizedExceptionId) {
    throw new Error("缺少异常记录 ID。");
  }

  const exceptionRecord = await prisma.exception.findUnique({
    where: { id: normalizedExceptionId },
    include: {
      order: {
        include: {
          items: {
            orderBy: { createdAt: "asc" }
          }
        }
      },
      label: true
    }
  });

  if (!exceptionRecord) {
    throw new Error("异常记录不存在。");
  }

  const contextJson = toContextRecord(exceptionRecord.contextJson);
  const requestedAt = new Date().toISOString();
  const payload = {
    requestedAt,
    source: "exception_detail",
    exception: {
      id: exceptionRecord.id,
      batchId: exceptionRecord.batchId,
      importBatchId: exceptionRecord.importBatchId,
      type: exceptionRecord.type,
      status: exceptionRecord.status,
      message: exceptionRecord.message,
      createdAt: exceptionRecord.createdAt.toISOString(),
      updatedAt: exceptionRecord.updatedAt.toISOString(),
      context: contextJson
    },
    order: exceptionRecord.order
      ? {
          id: exceptionRecord.order.id,
          orderId: exceptionRecord.order.orderId,
          labelId: exceptionRecord.order.labelId,
          trackingNumber: exceptionRecord.order.trackingNumber,
          shippingChannel: exceptionRecord.order.shippingChannel,
          waveGroupId: exceptionRecord.order.waveGroupId,
          isCbt: exceptionRecord.order.isCbt,
          status: exceptionRecord.order.status,
          labelFilePath: exceptionRecord.order.labelFilePath,
          labelPageNumber: exceptionRecord.order.labelPageNumber,
          items: exceptionRecord.order.items.map((item) => ({
            sku: item.sku,
            quantity: item.quantity,
            location: item.location,
            warehouseBin: item.warehouseBin
          }))
        }
      : null,
    label: exceptionRecord.label
      ? {
          id: exceptionRecord.label.id,
          labelId: exceptionRecord.label.labelId,
          trackingNumber: exceptionRecord.label.trackingNumber,
          shippingChannel: exceptionRecord.label.shippingChannel,
          hasCbt: exceptionRecord.label.hasCbt,
          filePath: exceptionRecord.label.filePath,
          pageNumber: exceptionRecord.label.pageNumber,
          parseStatus: exceptionRecord.label.parseStatus,
          recognitionMethod: exceptionRecord.label.recognitionMethod,
          rawText: exceptionRecord.label.rawText
        }
      : null
  };

  const result = await requestHermesSuggestion("EXCEPTION_ANALYSIS", payload);
  const responseText = typeof result.responseText === "string" ? result.responseText.trim() : "";
  const summary = summarizeHermesExceptionResponse(responseText);

  await prisma.exception.update({
    where: { id: normalizedExceptionId },
    data: {
      contextJson: {
        ...contextJson,
        hermesAnalysis: {
          requestedAt,
          completedAt: new Date().toISOString(),
          status: result.ok ? "SUCCESS" : result.skipped ? "SKIPPED" : "FAILED",
          message: result.message,
          fallback: !result.ok,
          fallbackReason: result.ok ? null : result.message,
          responseText: responseText || null,
          summary,
          requestSnapshot: {
            source: payload.source,
            exceptionId: exceptionRecord.id,
            orderId: exceptionRecord.order?.orderId ?? null,
            labelId: exceptionRecord.label?.labelId ?? exceptionRecord.order?.labelId ?? null
          }
        }
      }
    }
  });

  await logOperation({
    action: "exception.hermes_analysis",
    entityType: "exception",
    entityId: exceptionRecord.id,
    importBatchId: exceptionRecord.importBatchId,
    detailJson: {
      status: result.ok ? "SUCCESS" : result.skipped ? "SKIPPED" : "FAILED",
      message: result.message,
      fallback: !result.ok
    }
  });

  return {
    status: result.ok ? "SUCCESS" : result.skipped ? "SKIPPED" : "FAILED",
    message: result.message,
    responseText,
    summary
  };
}

export async function resolveExceptionManually(input: ResolveExceptionInput) {
  const exceptionRecord = await prisma.exception.findUnique({
    where: { id: input.exceptionId },
    include: {
      label: true,
      order: true
    }
  });

  if (!exceptionRecord) {
    throw new Error("异常记录不存在。");
  }

  const normalizedTracking = input.trackingNumber ? normalizeToken(input.trackingNumber) : undefined;
  const matchedOrder =
    (normalizedTracking
      ? await prisma.order.findFirst({
          where: {
            batchId: exceptionRecord.batchId,
            trackingNumber: normalizedTracking
          }
        })
      : null) ??
    exceptionRecord.order;

  const contextJson = toContextRecord(exceptionRecord.contextJson);

  await prisma.$transaction(async (tx) => {
    if (exceptionRecord.labelPk) {
      await tx.label.update({
        where: { id: exceptionRecord.labelPk },
        data: {
          orderPk: matchedOrder?.id ?? exceptionRecord.label?.orderPk ?? null,
          trackingNumber: normalizedTracking ?? exceptionRecord.label?.trackingNumber ?? null,
          shippingChannel: input.shippingChannel?.trim() || exceptionRecord.label?.shippingChannel || null,
          hasCbt: input.hasCbt,
          parseStatus: matchedOrder ? "PARSED" : "UNMATCHED",
          recognitionMethod: "MANUAL"
        }
      });
    }

    if (matchedOrder) {
      await tx.order.update({
        where: { id: matchedOrder.id },
        data: {
          trackingNumber: normalizedTracking ?? matchedOrder.trackingNumber,
          shippingChannel: input.shippingChannel?.trim() || matchedOrder.shippingChannel,
          isCbt: input.hasCbt,
          labelFilePath: exceptionRecord.label?.filePath ?? matchedOrder.labelFilePath,
          labelPageNumber: exceptionRecord.label?.pageNumber ?? matchedOrder.labelPageNumber
        }
      });

      await tx.exception.delete({
        where: { id: exceptionRecord.id }
      });
      return;
    }

    await tx.exception.update({
      where: { id: exceptionRecord.id },
      data: {
        orderPk: exceptionRecord.orderPk,
        status: "OPEN",
        message: `人工修正已保存，但订单表中没有找到对应追踪单号，可能是面单多出或表格无对应订单。${input.note ? ` ${input.note}` : ""}`,
        contextJson: {
          ...contextJson,
          manualCorrection: {
            trackingNumber: normalizedTracking || null,
            shippingChannel: input.shippingChannel?.trim() || null,
            hasCbt: input.hasCbt,
            note: input.note?.trim() || null,
            resolvedAt: new Date().toISOString(),
            resolvedOrderId: null
          }
        }
      }
    });
  });

  await logOperation({
    action: "exception.manual_resolution",
    entityType: "exception",
    entityId: exceptionRecord.id,
    importBatchId: exceptionRecord.importBatchId,
    detailJson: {
      trackingNumber: normalizedTracking || null,
      shippingChannel: input.shippingChannel?.trim() || null,
      hasCbt: input.hasCbt,
      matchedOrderId: matchedOrder?.orderId || null
    }
  });

  if (matchedOrder) {
    await rebuildWaveGroups(exceptionRecord.batchId, exceptionRecord.importBatchId);
  }

  const refreshedOrder = matchedOrder
    ? await prisma.order.findUnique({
        where: { id: matchedOrder.id }
      })
    : null;

  return {
    resolved: Boolean(matchedOrder),
    orderId: matchedOrder?.orderId ?? null,
    waveGroupId: refreshedOrder?.waveGroupId ?? matchedOrder?.waveGroupId ?? null
  };
}

export async function returnOrderToException(input: { orderPk: string; note?: string }) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderPk },
    include: {
      waveGroup: true,
      labels: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });

  if (!order) {
    throw new Error("订单不存在。");
  }

  const latestLabel = order.labels[0] ?? null;

  const exceptionRecord = await prisma.$transaction(async (tx) => {
    if (latestLabel) {
      await tx.label.update({
        where: { id: latestLabel.id },
        data: {
          orderPk: null,
          parseStatus: "UNMATCHED",
          recognitionMethod: "MANUAL"
        }
      });
    }

    await tx.order.update({
      where: { id: order.id },
      data: {
        waveGroupId: null,
        status: "EXCEPTION"
      }
    });

    return tx.exception.create({
      data: {
        batchId: order.batchId,
        importBatchId: order.importBatchId,
        orderPk: order.id,
        labelPk: latestLabel?.id ?? null,
        type: "LABEL_NOT_MATCHED",
        message: `人工从波次组退回异常订单。${input.note ? ` ${input.note}` : ""}`,
        contextJson: {
          fromWaveGroupId: order.waveGroupId,
          fromWaveGroupName: order.waveGroup?.name ?? null,
          orderId: order.orderId,
          trackingNumber: order.trackingNumber,
          note: input.note?.trim() || null,
          returnedAt: new Date().toISOString()
        }
      }
    });
  });

  await logOperation({
    action: "exception.return_from_wave",
    entityType: "order",
    entityId: order.id,
    importBatchId: order.importBatchId,
    detailJson: {
      orderId: order.orderId,
      waveGroupId: order.waveGroupId,
      note: input.note?.trim() || null,
      exceptionId: exceptionRecord.id
    }
  });

  await rebuildWaveGroups(order.batchId, order.importBatchId);

  return {
    exceptionId: exceptionRecord.id
  };
}
