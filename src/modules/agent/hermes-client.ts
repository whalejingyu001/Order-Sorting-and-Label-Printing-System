const HERMES_ENABLED = process.env.HERMES_ENABLED === "true";
const HERMES_BASE_URL = process.env.HERMES_BASE_URL;
const HERMES_API_KEY = process.env.HERMES_API_KEY;
const HERMES_MODE = process.env.HERMES_MODE ?? "advisory";

function normalizeBaseUrl(value?: string) {
  const normalized = value?.trim();
  if (!normalized) {
    return "";
  }

  return normalized.replace(/\/+$/, "");
}

export function getHermesConnectionStatus() {
  const baseUrl = normalizeBaseUrl(HERMES_BASE_URL);

  return {
    enabled: HERMES_ENABLED,
    baseUrl,
    mode: HERMES_MODE,
    configured: Boolean(baseUrl)
  };
}

export async function requestHermes(input: {
  task: string;
  payload: unknown;
}) {
  const baseUrl = normalizeBaseUrl(HERMES_BASE_URL);

  if (!HERMES_ENABLED || !baseUrl) {
    return {
      ok: false,
      skipped: true,
      message: "Hermes 未启用或未配置地址，当前仅记录建议请求。"
    };
  }

  const response = await fetch(`${baseUrl}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(HERMES_API_KEY ? { Authorization: `Bearer ${HERMES_API_KEY}` } : {})
    },
    body: JSON.stringify({
      mode: HERMES_MODE,
      ...input
    })
  });

  const text = await response.text();

  return {
    ok: response.ok,
    skipped: false,
    message: response.ok ? "Hermes 已返回建议。" : "Hermes 调用失败。",
    responseText: text
  };
}
