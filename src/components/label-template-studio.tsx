"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createLabelTemplateAction, updateLabelTemplateAction } from "@/app/actions";

type TemplateRegion = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type TemplateCard = {
  id: string;
  name: string;
  code: string;
  enabled: boolean;
  priority: number;
  carrier: string | null;
  fixedChannel: string | null;
  sampleFileName: string | null;
  samplePageNumber: number;
  matchKeywords: string[];
  trackingPatterns: string[];
  cbtKeywords: string[];
  trackingRegion: TemplateRegion | null;
  channelRegion: TemplateRegion | null;
  cbtRegion: TemplateRegion | null;
};

type LabelTemplateStudioProps = {
  templates: TemplateCard[];
};

export function LabelTemplateStudio({ templates }: LabelTemplateStudioProps) {
  return (
    <div style={{ display: "grid", gap: 24 }}>
      <TemplateEditorCard mode="create" />
      <div style={{ display: "grid", gap: 18 }}>
        {templates.map((template) => (
          <TemplateEditorCard key={template.id} mode="edit" template={template} />
        ))}
      </div>
    </div>
  );
}

function TemplateEditorCard({
  mode,
  template
}: {
  mode: "create" | "edit";
  template?: TemplateCard;
}) {
  const initialPreviewUrl =
    mode === "edit" && template ? `/api/label-templates/${template.id}/sample` : null;
  const [previewUrl, setPreviewUrl] = useState<string | null>(initialPreviewUrl);
  const [trackingRegion, setTrackingRegion] = useState<TemplateRegion | null>(
    template?.trackingRegion ?? null
  );
  const [channelRegion, setChannelRegion] = useState<TemplateRegion | null>(
    template?.channelRegion ?? null
  );
  const [cbtRegion, setCbtRegion] = useState<TemplateRegion | null>(template?.cbtRegion ?? null);
  const [activeTarget, setActiveTarget] = useState<"tracking" | "channel" | "cbt">("tracking");

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const title = mode === "create" ? "新增模板" : `${template?.name} · 可视化模板`;
  const description =
    mode === "create"
      ? "上传一张代表性面单，直接框选追踪号、渠道、CBT 区域后保存。"
      : `${template?.code} / ${template?.fixedChannel || template?.carrier || "-"} / 优先级 ${template?.priority}`;

  return (
    <form
      action={mode === "create" ? createLabelTemplateAction : updateLabelTemplateAction}
      style={cardStyle}
    >
      {mode === "edit" && template ? <input type="hidden" name="id" value={template.id} /> : null}
      <div style={cardHeaderStyle}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700 }}>{title}</div>
          <div style={{ marginTop: 6, color: "var(--text-muted)" }}>{description}</div>
        </div>
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            name="enabled"
            type="checkbox"
            defaultChecked={mode === "create" ? true : template?.enabled}
          />
          启用模板
        </label>
      </div>

      <div style={layoutStyle}>
        <div style={{ display: "grid", gap: 14 }}>
          <div style={formGridStyle}>
            <TextField label="模板名称" name="name" defaultValue={template?.name ?? ""} required />
            <TextField label="模板编码" name="code" defaultValue={template?.code ?? ""} required={mode === "create"} readOnly={mode === "edit"} />
            <TextField label="优先级" name="priority" type="number" defaultValue={String(template?.priority ?? 100)} />
            <TextField label="承运商" name="carrier" defaultValue={template?.carrier ?? ""} />
            <TextField label="固定渠道" name="fixedChannel" defaultValue={template?.fixedChannel ?? ""} />
            <div style={fieldStyle}>
              <label style={labelStyle}>上传样本面单</label>
              <input
                name="sampleFile"
                type="file"
                accept=".pdf"
                onChange={(event) => {
                  const file = event.currentTarget.files?.[0];
                  if (!file) return;
                  if (previewUrl && previewUrl.startsWith("blob:")) {
                    URL.revokeObjectURL(previewUrl);
                  }
                  setPreviewUrl(URL.createObjectURL(file));
                }}
              />
            </div>
          </div>

          <div style={formGridStyle}>
            <TextAreaField
              label="关键词"
              name="matchKeywordsText"
              rows={4}
              defaultValue={(template?.matchKeywords ?? []).join("\n")}
            />
            <TextAreaField
              label="追踪号正则"
              name="trackingPatternsText"
              rows={4}
              defaultValue={(template?.trackingPatterns ?? []).join("\n")}
            />
            <TextAreaField
              label="CBT 关键词"
              name="cbtKeywordsText"
              rows={4}
              defaultValue={(template?.cbtKeywords ?? []).join("\n")}
            />
          </div>
        </div>

        <div style={{ display: "grid", gap: 14 }}>
          <div style={targetRowStyle}>
            <TargetButton label="追踪号区域" active={activeTarget === "tracking"} onClick={() => setActiveTarget("tracking")} color="rgba(214, 95, 61, 0.2)" />
            <TargetButton label="渠道区域" active={activeTarget === "channel"} onClick={() => setActiveTarget("channel")} color="rgba(91, 135, 72, 0.2)" />
            <TargetButton label="CBT 区域" active={activeTarget === "cbt"} onClick={() => setActiveTarget("cbt")} color="rgba(44, 92, 152, 0.2)" />
          </div>

          <PdfRegionSelector
            previewUrl={previewUrl}
            activeTarget={activeTarget}
            trackingRegion={trackingRegion}
            channelRegion={channelRegion}
            cbtRegion={cbtRegion}
            onTrackingRegionChange={setTrackingRegion}
            onChannelRegionChange={setChannelRegion}
            onCbtRegionChange={setCbtRegion}
          />

          <input type="hidden" name="samplePageNumber" value="1" />
          <input type="hidden" name="trackingRegionJson" value={stringifyRegion(trackingRegion)} />
          <input type="hidden" name="channelRegionJson" value={stringifyRegion(channelRegion)} />
          <input type="hidden" name="cbtRegionJson" value={stringifyRegion(cbtRegion)} />

          <div style={regionSummaryStyle}>
            <RegionSummary label="追踪号" region={trackingRegion} />
            <RegionSummary label="渠道" region={channelRegion} />
            <RegionSummary label="CBT" region={cbtRegion} />
          </div>
        </div>
      </div>

      <button type="submit" style={submitStyle}>
        {mode === "create" ? "保存新模板" : "更新模板"}
      </button>
    </form>
  );
}

function TextField({
  label,
  name,
  defaultValue,
  type = "text",
  required,
  readOnly
}: {
  label: string;
  name: string;
  defaultValue?: string;
  type?: string;
  required?: boolean;
  readOnly?: boolean;
}) {
  return (
    <div style={fieldStyle}>
      <label style={labelStyle}>{label}</label>
      <input
        name={name}
        defaultValue={defaultValue}
        type={type}
        required={required}
        readOnly={readOnly}
        style={inputStyle}
      />
    </div>
  );
}

function TextAreaField({
  label,
  name,
  defaultValue,
  rows
}: {
  label: string;
  name: string;
  defaultValue?: string;
  rows: number;
}) {
  return (
    <div style={fieldStyle}>
      <label style={labelStyle}>{label}</label>
      <textarea name={name} defaultValue={defaultValue} rows={rows} style={textareaStyle} />
    </div>
  );
}

function TargetButton({
  label,
  active,
  onClick,
  color
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  color: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: "10px 14px",
        borderRadius: 999,
        border: "1px solid var(--border)",
        background: active ? color : "white",
        cursor: "pointer",
        fontWeight: active ? 700 : 500
      }}
    >
      {label}
    </button>
  );
}

function RegionSummary({ label, region }: { label: string; region: TemplateRegion | null }) {
  return (
    <div style={{ padding: 12, borderRadius: 12, border: "1px solid var(--border)", background: "white" }}>
      <div style={{ fontWeight: 700 }}>{label}</div>
      <div style={{ marginTop: 6, color: "var(--text-muted)", fontSize: 13, whiteSpace: "pre-wrap" }}>
        {region ? stringifyRegion(region) : "未框选"}
      </div>
    </div>
  );
}

function PdfRegionSelector({
  previewUrl,
  activeTarget,
  trackingRegion,
  channelRegion,
  cbtRegion,
  onTrackingRegionChange,
  onChannelRegionChange,
  onCbtRegionChange
}: {
  previewUrl: string | null;
  activeTarget: "tracking" | "channel" | "cbt";
  trackingRegion: TemplateRegion | null;
  channelRegion: TemplateRegion | null;
  cbtRegion: TemplateRegion | null;
  onTrackingRegionChange: (region: TemplateRegion | null) => void;
  onChannelRegionChange: (region: TemplateRegion | null) => void;
  onCbtRegionChange: (region: TemplateRegion | null) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const [renderSize, setRenderSize] = useState({ width: 640, height: 820 });
  const [drawing, setDrawing] = useState<{ startX: number; startY: number } | null>(null);
  const [draftRegion, setDraftRegion] = useState<TemplateRegion | null>(null);

  const regions = useMemo(
    () => ({
      tracking: trackingRegion,
      channel: channelRegion,
      cbt: cbtRegion
    }),
    [trackingRegion, channelRegion, cbtRegion]
  );

  useEffect(() => {
    let cancelled = false;

    async function renderPreview() {
      if (!previewUrl || !canvasRef.current) {
        return;
      }

      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.mjs",
        import.meta.url
      ).toString();

      const loadingTask = pdfjsLib.getDocument(previewUrl);
      const pdfDocument = await loadingTask.promise;
      const page = await pdfDocument.getPage(1);
      const viewport = page.getViewport({ scale: 1.25 });
      if (cancelled || !canvasRef.current) {
        return;
      }

      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");
      if (!context) {
        return;
      }

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      setRenderSize({ width: viewport.width, height: viewport.height });
      await page.render({ canvasContext: context, viewport }).promise;
    }

    renderPreview();
    return () => {
      cancelled = true;
    };
  }, [previewUrl]);

  const commitRegion = (region: TemplateRegion | null) => {
    if (activeTarget === "tracking") {
      onTrackingRegionChange(region);
      return;
    }
    if (activeTarget === "channel") {
      onChannelRegionChange(region);
      return;
    }
    onCbtRegionChange(region);
  };

  const activeRegion = draftRegion ?? regions[activeTarget];

  return (
    <div style={{ display: "grid", gap: 12 }}>
      <div style={{ color: "var(--text-muted)", fontSize: 13 }}>
        当前框选目标：{activeTarget === "tracking" ? "追踪号" : activeTarget === "channel" ? "渠道" : "CBT"}。在预览图上按住鼠标拖拽即可框选。
      </div>
      <div
        ref={overlayRef}
        style={{
          position: "relative",
          width: renderSize.width,
          maxWidth: "100%",
          borderRadius: 18,
          overflow: "hidden",
          border: "1px solid var(--border)",
          background: "white"
        }}
        onMouseDown={(event) => {
          if (!overlayRef.current || !previewUrl) {
            return;
          }
          const rect = overlayRef.current.getBoundingClientRect();
          const x = clamp((event.clientX - rect.left) / rect.width);
          const y = clamp((event.clientY - rect.top) / rect.height);
          setDrawing({ startX: x, startY: y });
          setDraftRegion({ x, y, width: 0, height: 0 });
        }}
        onMouseMove={(event) => {
          if (!overlayRef.current || !drawing) {
            return;
          }
          const rect = overlayRef.current.getBoundingClientRect();
          const currentX = clamp((event.clientX - rect.left) / rect.width);
          const currentY = clamp((event.clientY - rect.top) / rect.height);
          setDraftRegion(normalizeRegion(drawing.startX, drawing.startY, currentX, currentY));
        }}
        onMouseUp={() => {
          commitRegion(draftRegion);
          setDrawing(null);
          setDraftRegion(null);
        }}
        onMouseLeave={() => {
          if (!drawing) {
            return;
          }
          commitRegion(draftRegion);
          setDrawing(null);
          setDraftRegion(null);
        }}
      >
        <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "auto" }} />
        {renderOverlayRegion(trackingRegion, "追踪号", "rgba(214, 95, 61, 0.22)")}
        {renderOverlayRegion(channelRegion, "渠道", "rgba(91, 135, 72, 0.22)")}
        {renderOverlayRegion(cbtRegion, "CBT", "rgba(44, 92, 152, 0.22)")}
        {draftRegion ? renderOverlayRegion(draftRegion, "正在框选", "rgba(26, 26, 26, 0.18)") : null}
        {!previewUrl ? (
          <div style={emptyPreviewStyle}>
            <div style={{ fontWeight: 700 }}>上传样本面单后在这里框选区域</div>
            <div style={{ marginTop: 8, color: "var(--text-muted)", fontSize: 13 }}>
              支持 PDF。会渲染第一页作为模板框选底图。
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function renderOverlayRegion(region: TemplateRegion | null, label: string, color: string) {
  if (!region) {
    return null;
  }

  return (
    <div
      key={`${label}-${region.x}-${region.y}-${region.width}-${region.height}`}
      style={{
        position: "absolute",
        left: `${region.x * 100}%`,
        top: `${region.y * 100}%`,
        width: `${region.width * 100}%`,
        height: `${region.height * 100}%`,
        border: "2px solid rgba(27, 38, 59, 0.9)",
        background: color,
        boxSizing: "border-box",
        pointerEvents: "none"
      }}
    >
      <span
        style={{
          position: "absolute",
          left: 4,
          top: 4,
          fontSize: 12,
          fontWeight: 700,
          padding: "2px 6px",
          borderRadius: 999,
          background: "rgba(255,255,255,0.92)"
        }}
      >
        {label}
      </span>
    </div>
  );
}

function normalizeRegion(startX: number, startY: number, endX: number, endY: number) {
  return {
    x: Math.min(startX, endX),
    y: Math.min(startY, endY),
    width: Math.abs(endX - startX),
    height: Math.abs(endY - startY)
  } satisfies TemplateRegion;
}

function clamp(value: number) {
  return Math.min(1, Math.max(0, value));
}

function stringifyRegion(region: TemplateRegion | null) {
  return region ? JSON.stringify(region) : "";
}

const cardStyle: React.CSSProperties = {
  display: "grid",
  gap: 18,
  padding: 22,
  borderRadius: 24,
  border: "1px solid var(--border)",
  background: "rgba(255, 253, 248, 0.96)",
  boxShadow: "var(--shadow)"
};

const cardHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  gap: 16,
  alignItems: "center",
  flexWrap: "wrap"
};

const layoutStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(360px, 1fr) minmax(420px, 1.2fr)",
  gap: 20
};

const formGridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
  gap: 12
};

const fieldStyle: React.CSSProperties = {
  display: "grid",
  gap: 8
};

const labelStyle: React.CSSProperties = {
  fontSize: 14,
  fontWeight: 600
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "white"
};

const textareaStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 12px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "white",
  resize: "vertical"
};

const targetRowStyle: React.CSSProperties = {
  display: "flex",
  gap: 10,
  flexWrap: "wrap"
};

const regionSummaryStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
  gap: 10
};

const submitStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 14,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer",
  justifySelf: "start"
};

const emptyPreviewStyle: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  display: "grid",
  placeItems: "center",
  textAlign: "center",
  background: "linear-gradient(180deg, rgba(251,247,239,0.92), rgba(244,236,219,0.92))",
  padding: 24
};
