const MCP_WIRE_TOOL_NAME_PATTERN = /^mcp__[A-Za-z0-9_-]+__[A-Za-z0-9_-]+$/;

const normalizeString = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

export const isMcpWireToolName = (value: string | null | undefined): boolean => {
  const normalized = normalizeString(value);
  return Boolean(normalized && MCP_WIRE_TOOL_NAME_PATTERN.test(normalized));
};
