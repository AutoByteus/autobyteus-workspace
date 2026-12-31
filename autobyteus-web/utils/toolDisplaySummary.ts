import { parseUserActionRequest, TOOL_SUMMARY_ARGUMENT_KEYS } from '@autobyteus/agent-presentation-contracts';

export type ToolDisplaySummaryKind = 'command' | 'file' | 'text';

export interface ToolDisplaySummary {
  kind: ToolDisplaySummaryKind;
  text: string;
  title: string;
}

interface ToolDisplaySummaryOptions {
  fallbackText?: string | null;
  preferCompactPath?: boolean;
}

// Which argument keys summarize a call, by kind: one list shared with the node's earlier-trace page cards
// (`TOOL_SUMMARY_ARGUMENT_KEYS`, agent-presentation-contracts; autobyteus-609 D-E). This file owns how a summary is built.
const KEYS = TOOL_SUMMARY_ARGUMENT_KEYS;

const normalizeToolName = (toolName: string): string => toolName.trim().toLowerCase();

const isFileToolName = (toolName: string): boolean => {
  const name = normalizeToolName(toolName);
  return (
    name.includes('write_file')
    || name.includes('edit_file')
    || name.includes('read_file')
    || name.includes('apply_patch')
  );
};

const isCommandToolName = (toolName: string): boolean => {
  const name = normalizeToolName(toolName);
  return (
    name.includes('bash')
    || name.includes('terminal')
    || name.includes('exec_command')
    || name.includes('run_command')
  );
};

const normalizeToolArguments = (
  rawArgs?: Record<string, any> | string,
): Record<string, any> | null => {
  if (rawArgs === undefined || rawArgs === null) {
    return null;
  }

  if (typeof rawArgs === 'string') {
    const trimmed = rawArgs.trim();
    if (!trimmed) {
      return null;
    }

    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, any>;
      }
    } catch {
      return { raw: trimmed };
    }

    return { raw: trimmed };
  }

  return rawArgs;
};

const normalizeFallbackText = (fallbackText: string | null | undefined, toolName: string): string => {
  const trimmed = (fallbackText ?? '').trim();
  if (!trimmed) {
    return '';
  }

  if (trimmed.toLowerCase() === toolName.trim().toLowerCase()) {
    return '';
  }

  return trimmed;
};

const pickFirstString = (obj: Record<string, any> | null, keys: readonly string[]): string => {
  if (!obj) {
    return '';
  }

  for (const key of keys) {
    const value = obj[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }

  return '';
};

const normalizePath = (path: string): string => path.replace(/\\/g, '/').trim();

const compactPath = (path: string): string => {
  const normalized = normalizePath(path);
  if (!normalized) {
    return '';
  }

  const segments = normalized.split('/').filter(Boolean);
  if (segments.length <= 2) {
    return segments.join('/') || normalized;
  }

  return segments.slice(-2).join('/');
};

/** One leading `cd <folder> &&` or `cd <folder>;` (DEC-007): the folder every command of a run repeats. */
const LEADING_CD = /^cd\s+(?:"[^"]*"|'[^']*'|[^\s;&]+)\s*(?:&&|;)\s*/;

/** A command without its leading `cd`, unless nothing would be left. */
const withoutLeadingCd = (command: string): string => {
  const rest = command.replace(LEADING_CD, '');
  return rest.trim() ? rest : command;
};

const redactSecrets = (text: string): string => {
  let sanitized = text;
  sanitized = sanitized.replace(/(api[_-]?key|token|password|passwd|secret)\s*=\s*([^\s]+)/gi, '$1=***');
  sanitized = sanitized.replace(/(--?(?:api-key|token|password|passwd|secret)\s+)([^\s]+)/gi, '$1***');
  return sanitized;
};

export const getToolDisplaySummary = (
  toolName: string,
  rawArgs?: Record<string, any> | string,
  options: ToolDisplaySummaryOptions = {},
): ToolDisplaySummary | null => {
  const args = normalizeToolArguments(rawArgs);
  if (toolName === 'request_user_action') {
    try {
      const request = parseUserActionRequest(args);
      if (request.action === 'review') {
        const { links = [], reference_files: files = [] } = request;
        const addresses = links.map(link => link.replace(/^https?:\/\//i, '').replace(/^([^/?#]+)\/$/, '$1'));
        const names = files.map(file => file.split(/[\\/]/).at(-1));
        return { kind: links.length ? 'text' : 'file', text: [...addresses, ...names].join(', '), title: [...links, ...files].join('\n') };
      }
      const text = request.action === 'other' ? request.action_name : request.questions
        .map((q, i, all) => all.length === 1 ? q.text : `${i + 1}. ${q.text}`).join(' ');
      return { kind: 'text', text, title: text };
    } catch { return null; }
  }
  const fallbackText = normalizeFallbackText(options.fallbackText, toolName);

  const commandText = pickFirstString(args, KEYS.command)
    || (isCommandToolName(toolName) ? fallbackText : '');
  if (commandText) {
    const sanitized = redactSecrets(commandText);
    return {
      kind: 'command',
      text: withoutLeadingCd(sanitized),
      title: sanitized,
    };
  }

  const pathText = pickFirstString(args, KEYS.file)
    || (isFileToolName(toolName) ? fallbackText : '');
  if (pathText) {
    const fullPath = normalizePath(pathText);
    return {
      kind: 'file',
      text: options.preferCompactPath ? compactPath(fullPath) : fullPath,
      title: fullPath,
    };
  }

  const recipient = pickFirstString(args, KEYS.recipient);
  if (recipient) {
    const text = `→ ${recipient}`;
    return { kind: 'text', text, title: text };
  }

  const taskKey = pickFirstString(args, KEYS.task);
  if (taskKey) {
    return { kind: 'text', text: taskKey, title: taskKey };
  }

  const genericText = pickFirstString(args, KEYS.text) || fallbackText;
  if (genericText) {
    const sanitized = redactSecrets(genericText);
    return {
      kind: 'text',
      text: sanitized,
      title: sanitized,
    };
  }

  return null;
};
