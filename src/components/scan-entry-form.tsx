"use client";

import { useEffect, useRef } from "react";

type ScanEntryFormProps = {
  waveGroupId: string;
  workstationId: string;
  action: (formData: FormData) => void | Promise<void>;
};

export function ScanEntryForm({ waveGroupId, workstationId, action }: ScanEntryFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const focusInput = () => inputRef.current?.focus();
    focusInput();

    const onWindowFocus = () => focusInput();
    window.addEventListener("focus", onWindowFocus);

    const interval = window.setInterval(() => {
      if (document.activeElement !== inputRef.current) {
        focusInput();
      }
    }, 1200);

    return () => {
      window.removeEventListener("focus", onWindowFocus);
      window.clearInterval(interval);
    };
  }, []);

  return (
    <form ref={formRef} action={action} style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      <input type="hidden" name="waveGroupId" value={waveGroupId} />
      <input type="hidden" name="workstationId" value={workstationId} />
      <input
        ref={inputRef}
        name="sku"
        placeholder="扫描或输入 SKU"
        autoFocus
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        inputMode="text"
        lang="en"
        onBlur={() => inputRef.current?.focus()}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) {
            event.preventDefault();
            formRef.current?.requestSubmit();
          }
        }}
        style={{
          minWidth: 280,
          padding: "12px 14px",
          borderRadius: 14,
          border: "1px solid var(--border)",
          background: "var(--surface)"
        }}
      />
      <button
        type="submit"
        style={{
          padding: "12px 16px",
          borderRadius: 14,
          border: "none",
          background: "var(--accent)",
          color: "white",
          cursor: "pointer"
        }}
      >
        匹配订单
      </button>
    </form>
  );
}
