import { uploadBatchAction } from "@/app/actions";
import { Section } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { requirePagePermission } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

const fieldRows = [
  ["订单号", "mapOrderId", "order_id"],
  ["SKU", "mapSku", "sku"],
  ["数量", "mapQuantity", "quantity"],
  ["运单号", "mapTrackingNumber", "tracking_number"],
  ["面单号", "mapLabelId", "label_id"],
  ["物流渠道", "mapShippingChannel", "shipping_channel"]
] as const;

export default async function UploadsPage() {
  await ensureSystemBootstrap();
  await requirePagePermission(PERMISSIONS.UPLOADS_MANAGE, "/uploads");

  return (
    <Section
      title="文件上传页"
      description="人工上传会先创建 import batch，再统一执行订单解析、面单拆分、匹配和波次生成。低置信度页面会先走模板/文本/OCR，再由 Hermes 做建议兜底，但不会自动改订单关系。"
    >
      <form action={uploadBatchAction} style={{ display: "grid", gap: 20 }}>
        <div style={hintStyle}>
          当面单文字层脏、模板未命中或字段提取不完整时，系统会自动请求 Hermes 辅助判断追踪单号、渠道和 CBT。
          Hermes 当前只提供建议，最终仍以人工确认和异常回流为准。
        </div>

        <div style={{ display: "grid", gap: 18, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
          <div style={fieldCardStyle}>
            <label htmlFor="batchName">批次名称</label>
            <input
              id="batchName"
              name="batchName"
              placeholder="例如：2026-06-12 日常发货批次"
              style={inputStyle}
            />
          </div>

          <div style={fieldCardStyle}>
            <label htmlFor="orderFile">订单信息文件（CSV / Excel）</label>
            <input id="orderFile" name="orderFile" type="file" accept=".csv,.xlsx,.xls" style={inputStyle} />
          </div>

          <div style={fieldCardStyle}>
            <label htmlFor="labelFile">面单 PDF 文件</label>
            <input id="labelFile" name="labelFile" type="file" accept=".pdf" style={inputStyle} />
          </div>
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          <h3 style={{ margin: 0 }}>字段映射</h3>
          <div style={{ display: "grid", gap: 14, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            {fieldRows.map(([label, name, placeholder]) => (
              <div key={name} style={fieldCardStyle}>
                <label htmlFor={name}>{label}</label>
                <input id={name} name={name} defaultValue={placeholder} style={inputStyle} />
              </div>
            ))}
          </div>
        </div>

        <button type="submit" style={buttonStyle}>
          创建导入批次并开始解析
        </button>
      </form>
    </Section>
  );
}

const inputStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: "var(--radius-md)",
  border: "1px solid var(--border)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 100%), linear-gradient(180deg, var(--surface-strong) 0%, var(--surface) 100%)",
  boxShadow: "var(--highlight)",
  backdropFilter: "blur(calc(var(--glass-blur) * 0.8)) saturate(var(--glass-saturation))"
};

const buttonStyle: React.CSSProperties = {
  padding: "14px 18px",
  borderRadius: 999,
  border: "1px solid rgba(255,255,255,0.18)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.2) 0%, rgba(255,255,255,0.08) 100%), linear-gradient(135deg, var(--accent) 0%, var(--accent-strong) 100%)",
  boxShadow: "0 18px 34px rgba(38, 88, 216, 0.2), inset 0 1px 0 rgba(255,255,255,0.28)",
  backdropFilter: "blur(var(--glass-blur)) saturate(var(--glass-saturation))",
  color: "var(--accent-contrast)",
  cursor: "pointer",
  justifySelf: "start",
  fontWeight: 600
};

const hintStyle: React.CSSProperties = {
  padding: "14px 16px",
  borderRadius: "var(--radius-lg)",
  border: "1px solid var(--border)",
  background:
    "linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 100%), linear-gradient(90deg, var(--surface-strong) 0%, var(--surface-tint) 100%)",
  boxShadow: "var(--highlight), var(--shadow-soft)",
  backdropFilter: "blur(calc(var(--glass-blur) * 0.85)) saturate(var(--glass-saturation))",
  color: "var(--text-muted)",
  lineHeight: 1.6
};

const fieldCardStyle: React.CSSProperties = {
  display: "grid",
  gap: 8,
  padding: 16,
  borderRadius: "var(--radius-lg)",
  border: "1px solid var(--border)",
  background:
    "linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 100%), linear-gradient(180deg, var(--surface-strong) 0%, var(--surface) 100%)",
  boxShadow: "var(--highlight), var(--shadow-soft)",
  backdropFilter: "blur(calc(var(--glass-blur) * 0.85)) saturate(var(--glass-saturation))"
};
