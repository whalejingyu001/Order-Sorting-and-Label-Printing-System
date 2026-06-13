"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type ScanPrintCoordinatorProps = {
  waveGroupId: string;
  workstationId: string;
  order?: {
    id: string;
    orderId: string;
    shippingChannel?: string | null;
    trackingNumber?: string | null;
    firstSku: string;
    labelUrl?: string | null;
    skuSummary: string;
  } | null;
  printed: boolean;
  printAction: (formData: FormData) => void | Promise<void>;
};

const PRINT_READY_KEY = "wms-print-ready";
const AUTO_PRINT_KEY = "wms-auto-print";

export function ScanPrintCoordinator({
  waveGroupId,
  workstationId,
  order,
  printed,
  printAction
}: ScanPrintCoordinatorProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [printReady, setPrintReady] = useState(false);
  const [autoPrint, setAutoPrint] = useState(true);
  const [printTriggered, setPrintTriggered] = useState(false);

  useEffect(() => {
    setPrintReady(window.localStorage.getItem(PRINT_READY_KEY) === "1");
    const storedAutoPrint = window.localStorage.getItem(AUTO_PRINT_KEY);
    setAutoPrint(storedAutoPrint == null ? true : storedAutoPrint === "1");
  }, []);

  useEffect(() => {
    window.localStorage.setItem(PRINT_READY_KEY, printReady ? "1" : "0");
  }, [printReady]);

  useEffect(() => {
    window.localStorage.setItem(AUTO_PRINT_KEY, autoPrint ? "1" : "0");
  }, [autoPrint]);

  useEffect(() => {
    setPrintTriggered(false);
  }, [order?.id]);

  const canAutoPrint = useMemo(
    () => Boolean(order?.labelUrl && autoPrint && printReady && !printed),
    [order?.labelUrl, autoPrint, printReady, printed]
  );

  useEffect(() => {
    if (!canAutoPrint || !order || printTriggered) {
      return;
    }

    const iframe = iframeRef.current;
    if (!iframe) {
      return;
    }

    const onLoad = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // Keep the manual fallback button available if the browser blocks print().
      }

      setPrintTriggered(true);
      formRef.current?.requestSubmit();
    };

    iframe.addEventListener("load", onLoad, { once: true });
    iframe.src = order.labelUrl!;

    return () => {
      iframe.removeEventListener("load", onLoad);
    };
  }, [canAutoPrint, order, printTriggered]);

  return (
    <div style={{ display: "grid", gap: 18 }}>
      <div style={checkCardStyle}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>打印环境自检</div>
        <div style={{ marginTop: 6, color: "var(--text-muted)" }}>
          扫码后自动打印前，先确认浏览器弹窗/静默打印插件/默认打印机都已经就绪。
        </div>
        <label style={checkLabelStyle}>
          <input
            type="checkbox"
            checked={printReady}
            onChange={(event) => setPrintReady(event.target.checked)}
          />
          打印插件或浏览器打印环境已匹配完成
        </label>
        <label style={checkLabelStyle}>
          <input
            type="checkbox"
            checked={autoPrint}
            onChange={(event) => setAutoPrint(event.target.checked)}
          />
          扫码成功后自动触发打印
        </label>
      </div>

      <div style={checkCardStyle}>
        <div style={{ fontSize: 18, fontWeight: 700 }}>当前匹配订单</div>
        {order ? (
          <div style={{ display: "grid", gap: 10, marginTop: 10 }}>
            <div>订单号：{order.orderId}</div>
            <div>渠道：{order.shippingChannel ?? "-"}</div>
            <div>运单号：{order.trackingNumber ?? "-"}</div>
            <div>SKU：{order.skuSummary}</div>
            <div style={{ color: "var(--text-muted)" }}>
              {printReady && autoPrint
                ? "扫码命中后会自动打开并打印面单。"
                : "未开启自动打印时，可手动执行打印。"}
            </div>
            <form ref={formRef} action={printAction} style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <input type="hidden" name="orderPk" value={order.id} />
              <input type="hidden" name="waveGroupId" value={waveGroupId} />
              <input type="hidden" name="workstationId" value={workstationId} />
              <input type="hidden" name="sku" value={order.firstSku} />
              <button type="submit" style={buttonStyle}>
                立即打印面单
              </button>
              {order.labelUrl ? (
                <a href={order.labelUrl} target="_blank" rel="noreferrer" style={linkStyle}>
                  打开面单 PDF
                </a>
              ) : null}
            </form>
            <iframe ref={iframeRef} title="label-print-frame" style={{ display: "none" }} />
          </div>
        ) : (
          <p style={{ color: "var(--text-muted)", marginTop: 10 }}>扫描后匹配的订单会显示在这里。</p>
        )}
      </div>
    </div>
  );
}

const checkCardStyle: React.CSSProperties = {
  padding: 18,
  borderRadius: 18,
  border: "1px solid var(--border)",
  background: "var(--surface)"
};

const checkLabelStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginTop: 12
};

const buttonStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 14,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer"
};

const linkStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "12px 16px",
  borderRadius: 14,
  border: "1px solid var(--border)",
  background: "white",
  color: "var(--accent)",
  textDecoration: "none"
};
