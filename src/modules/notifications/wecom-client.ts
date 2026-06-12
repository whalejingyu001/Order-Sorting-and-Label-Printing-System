export async function sendWecomWebhook(_payload: unknown) {
  return {
    delivered: false,
    message: "WeCom webhook 未配置，当前仅记录通知日志。"
  };
}
