export const logger = {
  info: (...args: unknown[]) => console.info(...args),
  warn: (...args: unknown[]) => console.warn(...args),
};

export interface ClaudeSessionEvent {
  method: string;
  params?: Record<string, unknown>;
}
