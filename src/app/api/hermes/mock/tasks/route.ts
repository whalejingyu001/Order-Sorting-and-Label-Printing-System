import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

type HermesTaskRequest = {
  task?: string;
  mode?: string;
  payload?: Record<string, unknown>;
};

export async function POST(request: NextRequest) {
  const body = (await request.json()) as HermesTaskRequest;
  const task = String(body.task || "").trim().toUpperCase();
  const payload = body.payload ?? {};

  const responseBody =
    task === "EXCEPTION_ANALYSIS"
      ? buildExceptionAnalysis(payload)
      : task === "FIELD_MAPPING_SUGGESTION"
        ? buildFieldMappingSuggestion(payload)
        : buildGenericSuggestion(task, body.mode);

  return NextResponse.json(responseBody);
}

function buildExceptionAnalysis(payload: Record<string, unknown>) {
  const exception = toRecord(payload.exception);
  const label = toRecord(payload.label);
  const order = toRecord(payload.order);
  const labelTracking = toNonEmptyString(label.trackingNumber);
  const orderTracking = toNonEmptyString(order.trackingNumber);
  const shippingChannel = toNonEmptyString(label.shippingChannel) ?? toNonEmptyString(order.shippingChannel);
  const hasCbt = toBoolean(label.hasCbt) ?? toBoolean(order.isCbt) ?? false;

  const recommendedActions = [];
  const warnings = [];

  if (labelTracking && orderTracking && labelTracking !== orderTracking) {
    warnings.push("面单追踪单号与订单表追踪单号不一致，需要人工复核。");
  }

  if (!labelTracking) {
    warnings.push("当前面单缺少可确认的追踪单号，建议优先检查模板识别区域或 OCR。");
    recommendedActions.push("先在异常页人工补录追踪单号，再重新尝试匹配订单。");
  } else {
    recommendedActions.push("优先用追踪单号在当前批次订单中匹配；匹配成功后再回流对应波次。");
  }

  if (shippingChannel) {
    recommendedActions.push(`建议将渠道校验为 ${shippingChannel} 后再保存人工处理结果。`);
  }

  if (hasCbt) {
    recommendedActions.push("当前建议保留 CBT 标记，避免误回流到 USPS 或其他渠道波次。");
  }

  if (String(exception.type || "") === "LABEL_NOT_MATCHED") {
    recommendedActions.push("若订单表确实没有这票追踪单号，可保留在异常列表作为多余面单处理。");
  }

  return {
    summary: "这是本地 Hermes mock 返回的建议结果，可用于先跑通完整链路。",
    rootCause: "当前未接入正式 Hermes 服务，系统使用本地 mock 根据异常、订单和面单字段生成辅助建议。",
    recommendedActions,
    warnings,
    confidence: "medium",
    extracted: {
      trackingNumber: labelTracking ?? orderTracking,
      shippingChannel,
      hasCbt
    }
  };
}

function buildFieldMappingSuggestion(payload: Record<string, unknown>) {
  const text = toNonEmptyString(payload.text) ?? "";
  const upper = text.toUpperCase();
  const trackingNumber = extractTrackingCandidate(upper);
  const shippingChannel = detectChannelByText(upper);
  const hasCbt = upper.includes("CBT");

  return {
    summary: "这是本地 Hermes mock 的字段建议结果。",
    trackingNumber,
    shippingChannel,
    hasCbt,
    recommendedActions: trackingNumber
      ? ["建议优先按追踪单号匹配订单，再二次校验渠道和 CBT 标记。"]
      : ["当前没有稳定追踪单号，建议补模板或 OCR。"],
    confidence: trackingNumber ? "medium" : "low"
  };
}

function buildGenericSuggestion(task: string, mode?: string) {
  return {
    summary: `本地 Hermes mock 已收到 ${task || "UNKNOWN"} 请求。`,
    rootCause: "当前为本地测试模式，用于验证前端、后端和日志链路是否打通。",
    recommendedActions: [
      "如需真实智能建议，请将 HERMES_BASE_URL 指向正式 Hermes 服务地址。",
      `当前建议模式为 ${mode || "advisory"}。`
    ],
    warnings: [],
    confidence: "low"
  };
}

function toRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  return value as Record<string, unknown>;
}

function toNonEmptyString(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  return normalized || null;
}

function toBoolean(value: unknown) {
  if (typeof value !== "boolean") {
    return null;
  }

  return value;
}

function detectChannelByText(text: string) {
  if (text.includes("USPS")) return "USPS";
  if (text.includes("UPS") || text.includes("1Z")) return "UPS";
  if (text.includes("FEDEX")) return "FedEx";
  if (text.includes("GFUS") || text.includes("GOFO")) return "GOFO";
  if (text.includes("SWX") || text.includes("SWIFTX")) return "Swift X";
  if (text.includes("UUS") || text.includes("UNIUNI")) return "UniUni";
  if (text.includes("SPX") || text.includes("SPEEDX")) return "SpeedX";
  if (text.includes("1LS") || text.includes("LASERSHIP")) return "LaserShip";
  return null;
}

function extractTrackingCandidate(text: string) {
  const patterns = [
    /GFUS[0-9A-Z]{14}/,
    /UUS[0-9A-Z]{16}/,
    /SWX[0-9A-Z]{16,18}/,
    /SPX[0-9A-Z]{15}/,
    /1LS[0-9A-Z]{12}/,
    /1Z[0-9A-Z]{16}/,
    /9\d{21}/,
    /\b\d{12}\b/
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[0]) {
      return match[0];
    }
  }

  return null;
}
