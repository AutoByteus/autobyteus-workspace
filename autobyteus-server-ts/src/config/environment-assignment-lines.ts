export const assignmentName = (line: string): string | null =>
  /^[ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)[ \t]*=/.exec(line)?.[1] ?? null;

export const linesWithEndings = (content: string): string[] =>
  content.match(/[^\r\n]*(?:\r\n|\r|\n|$)/g)?.filter((line) => line.length > 0) ?? [];

export const splitLineEnding = (line: string): { body: string; ending: string } => {
  const ending = line.endsWith("\r\n")
    ? "\r\n"
    : line.endsWith("\r")
      ? "\r"
      : line.endsWith("\n")
        ? "\n"
        : "";
  return { body: ending ? line.slice(0, -ending.length) : line, ending };
};

export const upsertEnvironmentAssignment = (content: string, key: string, value: string): string => {
  let found = false;
  const updated = linesWithEndings(content).map((line) => {
    const { body, ending } = splitLineEnding(line);
    if (assignmentName(body) === key) {
      found = true;
      return `${key}=${value}${ending}`;
    }
    return line;
  }).join("");

  if (found) {
    return updated;
  }
  // The new line follows the file's own convention, so its removal restores the file exactly (autobyteus-705 REQ-002):
  // a file that ends with a line ending gets the line with one; a file that doesn't gets an ending before the line
  // and none after it.
  const preferredEnding = content.includes("\r\n") ? "\r\n" : "\n";
  if (content.length === 0) return `${key}=${value}`;
  return /[\r\n]$/.test(content)
    ? `${content}${key}=${value}${preferredEnding}`
    : `${content}${preferredEnding}${key}=${value}`;
};

/**
 * Removes every line that assigns `key`, each with its own ending. A removed last line without an ending also takes
 * back the ending before it, the one its append added: add then remove gives the original bytes (autobyteus-705 REQ-002).
 */
export const removeEnvironmentAssignment = (content: string, key: string): string => {
  const lines = linesWithEndings(content);
  const assignsKey = (line: string) => assignmentName(splitLineEnding(line).body) === key;
  const kept = lines.filter((line) => !assignsKey(line));
  const last = lines[lines.length - 1];
  if (kept.length > 0 && last !== undefined && assignsKey(last) && splitLineEnding(last).ending === "") {
    kept[kept.length - 1] = splitLineEnding(kept[kept.length - 1]).body;
  }
  return kept.join("");
};
