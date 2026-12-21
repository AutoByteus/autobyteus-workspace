import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { getSecretVaultRuntime } from "../../src/secret-management/secret-vault-runtime.js";
import { startLiveClaudeProvider } from "../../../test-support/test-vault/live-claude-provider.mjs";
import type { TestContext } from "vitest";
import { closeLiveServerVault, initializeLiveServerVault, requireLiveCapability } from "../../../test-support/test-vault/live-server-vault.js";

/** Check before each live test so a missing key skips (or fails in strict mode) rather than passing. */
export const LIVE_CLAUDE_CAPABILITY = "provider.anthropic.api-key";
export const requireLiveClaudeKey = (context: TestContext): Promise<void> => requireLiveCapability(context, LIVE_CLAUDE_CAPABILITY);

const CLAUDE_HOME_VARIABLES = ["HOME", "CLAUDE_CONFIG_DIR", "ANTHROPIC_BASE_URL", "ANTHROPIC_AUTH_TOKEN"] as const;

export type LiveClaudeHome = Readonly<{
  root: string;
  home: string;
  configDir: string;
  stop(): Promise<void>;
}>;

/** In-process suites use the same test-owned Claude environment as built servers. */
export const startLiveClaudeHome = async (label: string): Promise<LiveClaudeHome> => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), `${label}-`)));
  const home = path.join(root, "home");
  const configDir = path.join(root, "claude-config");
  const saved = Object.fromEntries(CLAUDE_HOME_VARIABLES.map((name) => [name, process.env[name]]));
  let provider: Awaited<ReturnType<typeof startLiveClaudeProvider>> | undefined;
  let stopped = false;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    try {
      try { await provider?.stop(); } finally { await closeLiveServerVault(); }
    } finally {
      for (const name of CLAUDE_HOME_VARIABLES) {
        if (saved[name] === undefined) delete process.env[name];
        else process.env[name] = saved[name];
      }
      await fs.rm(root, { recursive: true, force: true });
    }
  };
  try {
    await fs.mkdir(home, { mode: 0o700 });
    await fs.mkdir(configDir);
    // Select the vault before changing HOME. No vault access file goes into the CLI home.
    await initializeLiveServerVault();
    provider = await startLiveClaudeProvider({
      home, configDir,
      getKey: () => getSecretVaultRuntime().requireService().resolveForUse({
        kind: "providerRelay", relayId: "anthropic", relayCredentialKind: "apiKey",
      }),
    });
    Object.assign(process.env, provider.env);
    return { root, home, configDir, stop };
  } catch (error) {
    await stop();
    throw error;
  }
};
