const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseJsonRecord = (text: string): Record<string, unknown> | null => {
  try {
    const parsed: unknown = JSON.parse(text);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
};

export const toolResultRecord = (result: unknown): Record<string, unknown> | null => {
  if (typeof result === 'string') result = parseJsonRecord(result.trim());
  if (!isRecord(result)) return null;
  if (isRecord(result.structuredContent)) return result.structuredContent;
  if (Array.isArray(result.content)) {
    const text = result.content.find((part): part is { type: 'text'; text: string } =>
      isRecord(part) && part.type === 'text' && typeof part.text === 'string');
    return text ? parseJsonRecord(text.text.trim()) : null;
  }
  return result;
};
