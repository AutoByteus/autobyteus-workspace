export function startLiveClaudeProvider(input: {
  home: string;
  configDir: string;
  getKey: () => Promise<{ revealToTrustedConsumer(): string }>;
}): Promise<{
  env: { HOME: string; CLAUDE_CONFIG_DIR: string; ANTHROPIC_BASE_URL: string; ANTHROPIC_AUTH_TOKEN: string };
  stop(): Promise<void>;
}>;
