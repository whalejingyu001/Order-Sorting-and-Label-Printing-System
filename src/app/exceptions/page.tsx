import {
  clearExceptionDataAction,
  requestHermesExceptionItemAction,
  requestHermesExceptionAnalysisAction,
  resolveExceptionAction
} from "@/app/actions";
import { ExceptionHermesSuggestion } from "@/app/exceptions/exception-hermes-suggestion";
import { ExceptionLabelPreview } from "@/app/exceptions/exception-label-preview";
import { DataTable, Section, StatusPill } from "@/components/ui";
import { ensureSystemBootstrap } from "@/lib/bootstrap";
import { prisma } from "@/lib/prisma";
import { PERMISSIONS } from "@/modules/auth/permissions";
import { requirePagePermission } from "@/modules/auth/service";

export const dynamic = "force-dynamic";

export default async function ExceptionsPage() {
  await ensureSystemBootstrap();
  await requirePagePermission(PERMISSIONS.EXCEPTIONS_MANAGE, "/exceptions");

  const exceptions = await prisma.exception.findMany({
    include: {
      order: true,
      label: true
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <Section title="异常订单页" description="异常不会阻塞整体流程，但会被完整记录并支持后续人工处理与 Hermes 分析。">
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
        <form action={requestHermesExceptionAnalysisAction}>
          <button type="submit" style={buttonStyle}>
            请求 Hermes 分析异常
          </button>
        </form>
        <form action={clearExceptionDataAction}>
          <button type="submit" style={dangerButtonStyle}>
            清空异常数据
          </button>
        </form>
      </div>

      <DataTable
        headers={["异常原因", "状态", "订单信息", "SKU / 面单", "面单预览", "异常说明", "Hermes 分析", "人工处理", "时间"]}
        rows={exceptions.map((item: (typeof exceptions)[number]) => [
          item.type,
          <StatusPill key={`${item.id}-status`}>{item.status}</StatusPill>,
          item.order?.orderId ?? "-",
          <div key={`${item.id}-label`}>
            <div>{item.label?.trackingNumber ?? item.label?.labelId ?? "-"}</div>
            <div style={{ marginTop: 4, color: "var(--text-muted)", fontSize: 13 }}>
              {item.label?.shippingChannel ?? "-"} / {item.label?.hasCbt ? "CBT" : "非 CBT"}
            </div>
          </div>,
          <ExceptionLabelPreview
            key={`${item.id}-preview`}
            exceptionId={item.id}
            hasPreview={Boolean(item.label?.filePath ?? item.order?.labelFilePath)}
          />,
          item.message,
          <div key={`${item.id}-hermes`} style={hermesCellStyle}>
            <form action={requestHermesExceptionItemAction}>
              <input type="hidden" name="exceptionId" value={item.id} />
              <button type="submit" style={secondaryButtonStyle}>
                按条请求 Hermes 分析
              </button>
            </form>
            <ExceptionHermesSuggestion contextJson={item.contextJson} />
          </div>,
          <form key={`${item.id}-resolve`} action={resolveExceptionAction} style={formStyle}>
            <input type="hidden" name="exceptionId" value={item.id} />
            <input
              name="trackingNumber"
              placeholder="追踪单号"
              defaultValue={item.label?.trackingNumber ?? ""}
              style={inputStyle}
            />
            <input
              name="shippingChannel"
              placeholder="渠道"
              defaultValue={item.label?.shippingChannel ?? ""}
              style={inputStyle}
            />
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
              <input name="hasCbt" type="checkbox" defaultChecked={item.label?.hasCbt ?? false} />
              标记为 CBT
            </label>
            <input name="note" placeholder="处理备注" style={inputStyle} />
            <button type="submit" style={buttonStyle}>
              保存并重试
            </button>
          </form>,
          item.createdAt.toLocaleString("zh-CN", { hour12: false })
        ])}
      />
    </Section>
  );
}

const buttonStyle: React.CSSProperties = {
  padding: "12px 16px",
  borderRadius: 14,
  border: "none",
  background: "var(--accent)",
  color: "white",
  cursor: "pointer"
};

const dangerButtonStyle: React.CSSProperties = {
  ...buttonStyle,
  background: "var(--danger)"
};

const secondaryButtonStyle: React.CSSProperties = {
  padding: "10px 14px",
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "white",
  color: "var(--accent)",
  cursor: "pointer",
  fontWeight: 600
};

const formStyle: React.CSSProperties = {
  display: "grid",
  gap: 8,
  minWidth: 220
};

const hermesCellStyle: React.CSSProperties = {
  display: "grid",
  gap: 10,
  minWidth: 280
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "white"
};
