type ExceptionHermesSuggestionProps = {
  contextJson: unknown;
};

type SuggestionEntry = {
  label: string;
  content: string;
};

const suggestionKeyLabels: Record<string, string> = {
  hermesSuggestion: "Hermes 建议",
  hermesSuggestions: "Hermes 建议",
  hermesAnalysis: "Hermes 分析",
  hermesAdvice: "Hermes 建议",
  suggestion: "建议",
  suggestions: "建议",
  analysis: "分析",
  recommendation: "建议",
  recommendations: "建议",
  advice: "建议",
  nextStep: "建议动作",
  nextSteps: "建议动作",
  action: "建议动作",
  actions: "建议动作"
};

export function ExceptionHermesSuggestion({ contextJson }: ExceptionHermesSuggestionProps) {
  const suggestions = collectSuggestions(contextJson);

  if (suggestions.length === 0) {
    return (
      <div style={emptyStateStyle}>
        <div style={{ fontWeight: 600 }}>暂无 Hermes 建议</div>
        <div style={helperTextStyle}>如主线程已将建议写回 `contextJson` 或扩展字段，这里会自动展示。</div>
      </div>
    );
  }

  return (
    <div style={containerStyle}>
      {suggestions.map((item, index) => (
        <div key={`${item.label}-${index}`} style={suggestionCardStyle}>
          <div style={labelStyle}>{item.label}</div>
          <div style={contentStyle}>{item.content}</div>
        </div>
      ))}
    </div>
  );
}

function collectSuggestions(value: unknown): SuggestionEntry[] {
  const root = normalizeValue(value);
  const result = collectStructuredHermesAnalysis(root);

  walkForSuggestions(root, result);

  return dedupeSuggestions(result);
}

function collectStructuredHermesAnalysis(value: unknown) {
  const result: SuggestionEntry[] = [];

  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return result;
  }

  const root = value as Record<string, unknown>;
  const hermesAnalysis = normalizeRecord(root.hermesAnalysis);
  if (!hermesAnalysis) {
    return result;
  }

  const summaryRecord = normalizeRecord(hermesAnalysis.summary);
  const recommendedActions = normalizeStringArray(summaryRecord?.recommendedActions);
  const warnings = normalizeStringArray(summaryRecord?.warnings);

  pushEntry(result, "状态", hermesAnalysis.status);
  pushEntry(result, "说明", hermesAnalysis.message);
  pushEntry(result, "摘要", summaryRecord?.summary);
  pushEntry(result, "原因", summaryRecord?.rootCause);
  pushEntry(result, "置信度", summaryRecord?.confidence);

  if (recommendedActions.length > 0) {
    result.push({
      label: "建议动作",
      content: recommendedActions.join("\n")
    });
  }

  if (warnings.length > 0) {
    result.push({
      label: "风险提示",
      content: warnings.join("\n")
    });
  }

  if (result.length === 0) {
    pushEntry(result, "Hermes 分析", hermesAnalysis.responseText);
  }

  return result;
}

function walkForSuggestions(value: unknown, result: SuggestionEntry[], currentKey?: string) {
  if (value == null) {
    return;
  }

  if (typeof value === "string") {
    const normalized = value.trim();
    if (!normalized || !isSuggestionKey(currentKey)) {
      return;
    }
    result.push({
      label: resolveLabel(currentKey),
      content: normalized
    });
    return;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    if (!isSuggestionKey(currentKey)) {
      return;
    }
    result.push({
      label: resolveLabel(currentKey),
      content: String(value)
    });
    return;
  }

  if (Array.isArray(value)) {
    if (isSuggestionKey(currentKey)) {
      const flattened = value
        .map((item) => flattenText(item))
        .filter(Boolean)
        .join("\n");

      if (flattened) {
        result.push({
          label: resolveLabel(currentKey),
          content: flattened
        });
      }
      return;
    }

    value.forEach((item) => walkForSuggestions(item, result, currentKey));
    return;
  }

  if (typeof value === "object") {
    if (toCamelCase(currentKey ?? "") === "hermesAnalysis") {
      return;
    }

    if (isSuggestionKey(currentKey)) {
      const flattened = flattenText(value);

      if (flattened) {
        result.push({
          label: resolveLabel(currentKey),
          content: flattened
        });
      }
      return;
    }

    Object.entries(value as Record<string, unknown>).forEach(([key, nestedValue]) => {
      walkForSuggestions(nestedValue, result, key);
    });
  }
}

function normalizeValue(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return value;
  }

  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return value;
  }
}

function normalizeRecord(value: unknown) {
  const normalized = normalizeValue(value);

  if (!normalized || typeof normalized !== "object" || Array.isArray(normalized)) {
    return null;
  }

  return normalized as Record<string, unknown>;
}

function normalizeStringArray(value: unknown) {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean);
}

function pushEntry(entries: SuggestionEntry[], label: string, value: unknown) {
  if (typeof value !== "string") {
    return;
  }

  const normalized = value.trim();
  if (!normalized) {
    return;
  }

  entries.push({
    label,
    content: normalized
  });
}

function flattenText(value: unknown): string {
  if (value == null) {
    return "";
  }

  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value
      .map((item) => flattenText(item))
      .filter(Boolean)
      .join("\n");
  }

  if (typeof value === "object") {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, nestedValue]) => {
        const text = flattenText(nestedValue);
        return text ? `${key}: ${text}` : "";
      })
      .filter(Boolean)
      .join("\n");
  }

  return "";
}

function isSuggestionKey(key?: string) {
  if (!key) {
    return false;
  }

  const normalized = key.toLowerCase();
  return ["hermes", "suggest", "analysis", "recommend", "advice", "nextstep", "action"].some((keyword) =>
    normalized.includes(keyword)
  );
}

function resolveLabel(key?: string) {
  if (!key) {
    return "Hermes 建议";
  }

  return suggestionKeyLabels[key] ?? suggestionKeyLabels[toCamelCase(key)] ?? key;
}

function toCamelCase(value: string) {
  return value.replace(/[-_ ]+([a-zA-Z])/g, (_, char: string) => char.toUpperCase());
}

function dedupeSuggestions(entries: SuggestionEntry[]) {
  const seen = new Set<string>();

  return entries.filter((entry) => {
    const dedupeKey = `${entry.label}::${entry.content}`;
    if (seen.has(dedupeKey)) {
      return false;
    }
    seen.add(dedupeKey);
    return true;
  });
}

const containerStyle: React.CSSProperties = {
  display: "grid",
  gap: 8
};

const suggestionCardStyle: React.CSSProperties = {
  display: "grid",
  gap: 4,
  padding: 12,
  borderRadius: 12,
  border: "1px solid var(--border)",
  background: "rgba(255, 255, 255, 0.8)"
};

const labelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: "var(--accent)"
};

const contentStyle: React.CSSProperties = {
  whiteSpace: "pre-wrap",
  lineHeight: 1.5,
  fontSize: 13
};

const emptyStateStyle: React.CSSProperties = {
  padding: 12,
  borderRadius: 12,
  border: "1px dashed var(--border)",
  background: "rgba(255, 255, 255, 0.7)"
};

const helperTextStyle: React.CSSProperties = {
  marginTop: 4,
  color: "var(--text-muted)",
  fontSize: 12,
  lineHeight: 1.5
};
