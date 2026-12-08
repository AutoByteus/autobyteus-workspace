/**
 * What Studio reads from the computer tools' calls (autobyteus-739). The tools reach Studio by their bare names on
 * every runtime (Agent Tools MCP names carry no server prefix in run events). A native tool's result is the object;
 * an Agent Tools MCP result is the same object as `structuredContent`, with its JSON text in `content`; a result
 * restored from history may be its JSON text.
 */
export const CREATE_COMPUTER_TOOL = 'create_computer';
export const DESTROY_COMPUTER_TOOL = 'destroy_computer';

/** A call that adds or removes a computer of the run: the run's list may have changed when it settles. */
export const changesRunComputers = (toolName: string): boolean =>
  toolName === CREATE_COMPUTER_TOOL || toolName === DESTROY_COMPUTER_TOOL;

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

const resultRecord = (result: unknown): Record<string, unknown> | null => {
  if (typeof result === 'string') return parseJsonRecord(result.trim());
  if (!isRecord(result)) return null;
  if (isRecord(result.structuredContent)) return result.structuredContent;
  if (Array.isArray(result.content)) {
    const text = result.content.find((part): part is { type: 'text'; text: string } =>
      isRecord(part) && part.type === 'text' && typeof part.text === 'string');
    return text ? parseJsonRecord(text.text.trim()) : null;
  }
  return result;
};

/** The ID of the computer a successful `create_computer` call made; null for any other result (a refusal has none). */
export const computerIdOfCreateResult = (result: unknown): string | null => {
  const record = resultRecord(result);
  const computerId = record?.computerId;
  return typeof computerId === 'string' && computerId.length > 0 ? computerId : null;
};
