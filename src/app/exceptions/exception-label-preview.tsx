type ExceptionLabelPreviewProps = {
  exceptionId: string;
  hasPreview: boolean;
};

export function ExceptionLabelPreview({
  exceptionId,
  hasPreview
}: ExceptionLabelPreviewProps) {
  if (!hasPreview) {
    return (
      <div style={emptyStateStyle}>
        <div style={{ fontWeight: 600 }}>暂无可预览面单</div>
        <div style={{ marginTop: 6, color: "var(--text-muted)", fontSize: 13 }}>
          当前异常没有关联到已保存的面单 PDF 页面。
        </div>
      </div>
    );
  }

  const previewUrl = `/api/exceptions/${exceptionId}/label`;
  const downloadUrl = `${previewUrl}?download=1`;

  return (
    <div style={containerStyle}>
      <object data={previewUrl} type="application/pdf" style={previewStyle}>
        <div style={fallbackStyle}>
          <div style={{ fontWeight: 600 }}>当前浏览器无法内嵌预览 PDF</div>
          <div style={{ marginTop: 6, color: "var(--text-muted)", fontSize: 13 }}>
            可使用下方链接在新窗口打开或直接下载面单文件。
          </div>
        </div>
      </object>
      <div style={linkRowStyle}>
        <a href={previewUrl} target="_blank" rel="noreferrer" style={linkStyle}>
          打开面单
        </a>
        <a href={downloadUrl} style={linkStyle}>
          下载 PDF
        </a>
      </div>
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  display: "grid",
  gap: 10,
  minWidth: 260
};

const previewStyle: React.CSSProperties = {
  width: "100%",
  height: 320,
  border: "1px solid var(--border)",
  borderRadius: 14,
  background: "white"
};

const fallbackStyle: React.CSSProperties = {
  display: "grid",
  placeItems: "center",
  minHeight: 320,
  padding: 18,
  textAlign: "center"
};

const emptyStateStyle: React.CSSProperties = {
  minWidth: 260,
  padding: 18,
  borderRadius: 14,
  border: "1px dashed var(--border)",
  background: "rgba(255, 255, 255, 0.75)"
};

const linkRowStyle: React.CSSProperties = {
  display: "flex",
  gap: 10,
  flexWrap: "wrap"
};

const linkStyle: React.CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "8px 12px",
  borderRadius: 10,
  border: "1px solid var(--border)",
  background: "white",
  color: "var(--accent)",
  textDecoration: "none",
  fontSize: 13,
  fontWeight: 600
};
