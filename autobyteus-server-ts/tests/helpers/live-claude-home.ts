import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { composeStandaloneCredentialProxy, type StandaloneCredentialProxy } from "../../src/compositions/standalone-credential-proxy.js";
import { getProcessProviderRelayAccess } from "../../src/credential-proxy/provider-relays/provider-relay-process-access.js";
import { prepareLiveHome } from "../e2e/helpers/live-test-home.js";
import type { TestContext } from "vitest";
import { closeLiveServerVault, initializeLiveServerVault, requireLiveCapability } from "../../../test-support/test-vault/live-server-vault.js";

/** The vault key a live Claude suite needs: the CLI runs with it in api-key mode (TESTING.md § Test vault). */
export const LIVE_CLAUDE_CAPABILITY = "provider.anthropic.api-key";

/**
 * A live Claude suite's `beforeEach` (autobyteus-685 E-5, FU-B1): the suite is gated by `RUN_CLAUDE_E2E=1` alone, and each
 * test needs the capability, not just a vault. When the selected vault (the test vault from `AUTOBYTEUS_TEST_VAULT`, else
 * the run database) lacks the Anthropic key, the test is skipped with TESTING.md's reason
 * ("missing capability provider.anthropic.api-key (shared vault <address>)"). `AUTOBYTEUS_LIVE_STRICT=1` fails it instead
 * (`LIVE_PROVIDER_UNAVAILABLE`, naming the capability); the test setup lets that variable through since autobyteus-685
 * E2-6 (before, the setup removed it, so the test was skipped even in strict mode).
 */
export const requireLiveClaudeKey = (context: TestContext): Promise<void> => requireLiveCapability(context, LIVE_CLAUDE_CAPABILITY);

const CLAUDE_HOME_VARIABLES = ["HOME", "CLAUDE_CONFIG_DIR", "AUTOBYTEUS_CLAUDE_AUTH"] as const;

export type LiveClaudeHome = Readonly<{
  root: string;
  home: string;
  configDir: string;
  providerRelayAccess: NonNullable<StandaloneCredentialProxy["providerRelayAccess"]>;
  runPasses: StandaloneCredentialProxy["runPasses"];
  stop(): Promise<void>;
}>;

/**
 * Test-owned Claude Code (TESTING.md § Test vault). The standalone proxy registers the
 * process relay for model discovery. Streaming sessions also need an explicit run relay.
 * Neither the user's Claude configuration nor a provider key goes into this home.
 */
export const startLiveClaudeHome = async (label: string): Promise<LiveClaudeHome> => {
  if (getProcessProviderRelayAccess()) throw new Error("Claude live tests require their own credential proxy");
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), `${label}-`)));
  const home = path.join(root, "home");
  const configDir = path.join(root, "claude-config");
  const saved = Object.fromEntries(CLAUDE_HOME_VARIABLES.map((name) => [name, process.env[name]]));
  let proxy: StandaloneCredentialProxy | undefined;
  let stopped = false;
  const stop = async () => {
    if (stopped) return;
    stopped = true;
    try {
      try { await proxy?.close(); } finally { await closeLiveServerVault(); }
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
    prepareLiveHome(home);
    process.env.HOME = home;
    process.env.CLAUDE_CONFIG_DIR = configDir;
    process.env.AUTOBYTEUS_CLAUDE_AUTH = "api-key";
    await initializeLiveServerVault();
    proxy = composeStandaloneCredentialProxy();
    if (!proxy.providerRelayAccess) throw new Error("Claude live tests need a standalone provider relay");
    await proxy.listen();
    return { root, home, configDir, providerRelayAccess: proxy.providerRelayAccess, runPasses: proxy.runPasses, stop };
  } catch (error) {
    await stop();
    throw error;
  }
};
