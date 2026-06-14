import { uploadBatchAction } from "@/app/actions";
import { Section } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";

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

        <div style={{ display: "grid", gap: 8 }}>
          <label htmlFor="batchName">批次名称</label>
          <input
            id="batchName"
            name="batchName"
            placeholder="例如：2026-06-12 日常发货批次"
            style={inputStyle}
          />
        </div>

        <div style={{ display: "grid", gap: 8 }}>
          <label htmlFor="orderFile">订单信息文件（CSV / Excel）</label>
          <input id="orderFile" name="orderFile" type="file" accept=".csv,.xlsx,.xls" style={inputStyle} />
        </div>

        <div style={{ display: "grid", gap: 8 }}>
          <label htmlFor="labelFile">面单 PDF 文件</label>
          <input id="labelFile" name="labelFile" type="file" accept=".pdf" style={inputStyle} />
        </div>

        <div style={{ display: "grid", gap: 12 }}>
          <h3 style={{ margin: 0 }}>字段映射</h3>
          {fieldRows.map(([label, name, placeholder]) => (
            <div key={name} style={{ display: "grid", gap: 8 }}>
              <label htmlFor={name}>{label}</label>
              <input id={name} name={name} defaultValue={placeholder} style={inputStyle} />
            </div>
          ))}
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
  borderRadius: 14,
  border: "1px solid var(--border)",
  background: "var(--surface)"
};

const buttonStyle: React.CSSProperties = {
  padding: "14px 18px",
  borderRadius: 16,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer"
};

const hintStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: 14,
  border: "1px solid var(--border)",
  background: "rgba(255,255,255,0.78)",
  color: "var(--text-muted)",
  lineHeight: 1.6
};
