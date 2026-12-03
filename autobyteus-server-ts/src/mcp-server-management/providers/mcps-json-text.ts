/**
 * Edits of `mcps.json` as text (autobyteus-710): the app changes only the member it was asked to change and leaves every
 * other byte as it was (other top-level keys, other entries, indentation, line endings, number spellings). A scan finds
 * the members of one JSON object at a time, aware of strings and escapes, on text that `JSON.parse` already accepted; the
 * provider uses it at most three levels deep (the top level, `mcpServers`, an entry). Three edits: replace a member's
 * value, remove a member, insert a member. A duplicate key at the path being edited is refused.
 */

/** One member of a JSON object in the text: `"key": value`, by offsets. */
export type JsonMember = Readonly<{ key: string; keyStart: number; valueStart: number; valueEnd: number }>;
/** One JSON object in the text: its braces and members, in order. */
export type JsonObjectSpan = Readonly<{ open: number; close: number; members: readonly JsonMember[] }>;

export class McpsJsonTextError extends Error {}

const isSpace = (char: string | undefined): boolean => char === " " || char === "\t" || char === "\n" || char === "\r";

const skipSpace = (text: string, index: number): number => {
  let at = index;
  while (at < text.length && isSpace(text[at])) at += 1;
  return at;
};

/** The index just after the string starting at `start` (a `"`). */
const stringEnd = (text: string, start: number): number => {
  let at = start + 1;
  while (at < text.length) {
    if (text[at] === "\\") at += 2;
    else if (text[at] === "\"") return at + 1;
    else at += 1;
  }
  throw new McpsJsonTextError("unterminated string");
};

/** The index just after the JSON value starting at `start`. */
const valueEnd = (text: string, start: number): number => {
  const first = text[start];
  if (first === "\"") return stringEnd(text, start);
  if (first === "{" || first === "[") {
    let depth = 0;
    let at = start;
    while (at < text.length) {
      const char = text[at];
      if (char === "\"") { at = stringEnd(text, at); continue; }
      if (char === "{" || char === "[") depth += 1;
      else if (char === "}" || char === "]") {
        depth -= 1;
        if (depth === 0) return at + 1;
      }
      at += 1;
    }
    throw new McpsJsonTextError("unterminated object or array");
  }
  let at = start;
  while (at < text.length && !isSpace(text[at]) && text[at] !== "," && text[at] !== "}" && text[at] !== "]") at += 1;
  return at;
};

/** The members of the object whose `{` is at `open`. */
export const objectAt = (text: string, open: number): JsonObjectSpan => {
  if (text[open] !== "{") throw new McpsJsonTextError("not an object");
  const members: JsonMember[] = [];
  let at = skipSpace(text, open + 1);
  if (text[at] === "}") return { open, close: at, members };
  for (;;) {
    if (text[at] !== "\"") throw new McpsJsonTextError("a member key is expected");
    const keyStart = at;
    const keyEnd = stringEnd(text, keyStart);
    const key = JSON.parse(text.slice(keyStart, keyEnd)) as string;
    at = skipSpace(text, keyEnd);
    if (text[at] !== ":") throw new McpsJsonTextError("':' is expected");
    const valueStart = skipSpace(text, at + 1);
    const end = valueEnd(text, valueStart);
    members.push({ key, keyStart, valueStart, valueEnd: end });
    at = skipSpace(text, end);
    if (text[at] === ",") { at = skipSpace(text, at + 1); continue; }
    if (text[at] === "}") return { open, close: at, members };
    throw new McpsJsonTextError("',' or '}' is expected");
  }
};

/** The one member named `key`; `null` when absent. A key that appears twice is refused. */
export const memberOf = (object: JsonObjectSpan, key: string, label: string): JsonMember | null => {
  const found = object.members.filter((member) => member.key === key);
  if (found.length > 1) throw new McpsJsonTextError(`${label} appears ${found.length} times`);
  return found[0] ?? null;
};

/** The top-level object (the first value of the text). */
export const topLevelObject = (text: string): JsonObjectSpan => {
  const open = skipSpace(text, 0);
  if (text[open] !== "{") throw new McpsJsonTextError("the file is not a JSON object");
  return objectAt(text, open);
};

/** The line ending the file uses: CRLF when it has one, else LF. */
export const lineEndingOf = (text: string): string => (text.includes("\r\n") ? "\r\n" : "\n");

/** The leading whitespace of the line holding `index`. */
export const lineIndent = (text: string, index: number): string => {
  const lineStart = text.lastIndexOf("\n", index - 1) + 1;
  let at = lineStart;
  while (at < text.length && (text[at] === " " || text[at] === "\t")) at += 1;
  return text.slice(lineStart, at);
};

/** The file's indentation step: the shortest leading whitespace of an indented line (a tab if the file indents with tabs), else 2 spaces. */
export const indentUnitOf = (text: string): string => {
  let unit: string | null = null;
  for (const line of text.split(/\r?\n/)) {
    const match = /^([ \t]+)\S/.exec(line);
    if (!match) continue;
    if (match[1]!.startsWith("\t")) return "\t";
    if (unit === null || match[1]!.length < unit.length) unit = match[1]!;
  }
  return unit ?? "  ";
};

/** `value` as JSON text for a member whose key line is indented by `indent`: one line when `compact`, else multi-line with the file's indentation and line ending. */
export const valueText = (value: unknown, options: Readonly<{ indent: string; unit: string; eol: string; compact: boolean }>): string => {
  if (options.compact) return JSON.stringify(value);
  return JSON.stringify(value, null, options.unit).split("\n").join(`${options.eol}${options.indent}`);
};

/** The text with `member`'s value replaced by `replacement` (the key's bytes and everything around the value kept). */
export const replaceValue = (text: string, member: JsonMember, replacement: string): string =>
  `${text.slice(0, member.valueStart)}${replacement}${text.slice(member.valueEnd)}`;

/** The text without `member`, with the separating comma and the whitespace before it, so its neighbors read as before. */
export const removeMember = (text: string, object: JsonObjectSpan, member: JsonMember): string => {
  const index = object.members.indexOf(member);
  if (object.members.length === 1) return `${text.slice(0, object.open + 1)}${text.slice(object.close)}`;
  if (index > 0) {
    const previous = object.members[index - 1]!;
    return `${text.slice(0, previous.valueEnd)}${text.slice(member.valueEnd)}`;
  }
  const next = object.members[1]!;
  return `${text.slice(0, member.keyStart)}${text.slice(next.keyStart)}`;
};

/**
 * The text with `"key": <value>` added at the end of `object`, in the file's own layout: on the object's line when its
 * members share one line, else on a new line indented as its other members (or one step deeper than the object).
 */
export const insertMember = (text: string, object: JsonObjectSpan, key: string, value: unknown): string => {
  const eol = lineEndingOf(text);
  const unit = indentUnitOf(text);
  const last = object.members.at(-1);
  if (last) {
    const sharesLine = !text.slice(object.open, object.members[0]!.keyStart).includes("\n");
    if (sharesLine) return `${text.slice(0, last.valueEnd)}, ${JSON.stringify(key)}: ${JSON.stringify(value)}${text.slice(last.valueEnd)}`;
    const indent = lineIndent(text, last.keyStart);
    const member = `${JSON.stringify(key)}: ${valueText(value, { indent, unit, eol, compact: false })}`;
    return `${text.slice(0, last.valueEnd)},${eol}${indent}${member}${text.slice(last.valueEnd)}`;
  }
  const outer = lineIndent(text, object.open);
  const indent = `${outer}${unit}`;
  const member = `${JSON.stringify(key)}: ${valueText(value, { indent, unit, eol, compact: false })}`;
  return `${text.slice(0, object.open + 1)}${eol}${indent}${member}${eol}${outer}${text.slice(object.close)}`;
};
