const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asRecord = (value: unknown): Record<string, unknown> | null => {
  if (typeof value !== 'string') return isRecord(value) ? value : null;
  try {
    const parsed: unknown = JSON.parse(value);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const toolResultRecord = (value: unknown): Record<string, unknown> | null => {
  let result = asRecord(value);
  // Antigravity wraps the native or MCP result, both live and in history.
  if (result && 'provider_state' in result) {
    if (result.provider_state !== 'DONE') return null;
    result = asRecord(result.output);
  }
  if (!result) return null;
  if (isRecord(result.structuredContent)) return result.structuredContent;
  if (Array.isArray(result.content)) {
    const text = result.content.find((part): part is { type: 'text'; text: string } =>
      isRecord(part) && part.type === 'text' && typeof part.text === 'string');
    return text ? asRecord(text.text) : null;
  }
  return result;
};
