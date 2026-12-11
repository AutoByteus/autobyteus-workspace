/**
 * The rule that a list or an object an agent wrote as JSON text is the list or object it spells. A
 * model may write such an argument as text (`"[\"/a.md\"]"`); every parser of a tool's arguments
 * that accepts a list or an object applies this rule to it first: `BaseTool` for every native tool,
 * and the tools' own parsers that run before it and are shared with their MCP adapters.
 */

export type JsonTextType = 'array' | 'object';

/**
 * The array or plain object that `text` spells in JSON, or `undefined` when it is not JSON of
 * `type`: text that does not parse, or parses to another type, is left to the caller's checks.
 */
export const jsonTextOfType = (
  text: string,
  type: JsonTextType
): unknown[] | Record<string, unknown> | undefined => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.trim());
  } catch {
    return undefined;
  }
  if (type === 'array') {
    return Array.isArray(parsed) ? parsed : undefined;
  }
  return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)
    ? (parsed as Record<string, unknown>)
    : undefined;
};

/** `value`, or the array or object it spells when it is text that is JSON of `type`. */
export const valueOrJsonText = (value: unknown, type: JsonTextType): unknown =>
  typeof value === 'string' ? jsonTextOfType(value, type) ?? value : value;
