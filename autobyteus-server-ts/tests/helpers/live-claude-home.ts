import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { TestContext } from "vitest";
import { closeLiveServerVault, initializeLiveServerVault, requireLiveCapability } from "../../../test-support/test-vault/live-server-vault.js";

/** The vault key a live Claude suite needs: the CLI runs with it in api-key mode (TESTING.md § Test vault). */
export const LIVE_CLAUDE_CAPABILITY = "provider.anthropic.api-key";

/**
 * A live Claude suite's `beforeEach` (autobyteus-685 E-5, FU-B1): the suite is gated by `RUN_CLAUDE_E2E=1` alone, and each
 * test needs the capability, not just a vault. When the selected vault (the test vault from `AUTOBYTEUS_TEST_VAULT`, else
 * the run database) lacks the Anthropic key, the test is skipped with TESTING.md's reason
 * ("missing capability provider.anthropic.api-key (test vault <dir>)"). `AUTOBYTEUS_LIVE_STRICT=1` fails it instead
 * (`LIVE_PROVIDER_UNAVAILABLE`, naming the capability); the test setup lets that variable through since autobyteus-685
 * E2-6 (before, the setup removed it, so the test was skipped even in strict mode).
 */
export const requireLiveClaudeKey = (context: TestContext): Promise<void> => requireLiveCapability(context, LIVE_CLAUDE_CAPABILITY);

const CLAUDE_HOME_VARIABLES = ["HOME", "CLAUDE_CONFIG_DIR", "CLAUDE_AGENT_SDK_AUTH_MODE"] as const;

export type LiveClaudeHome = Readonly<{ root: string; home: string; configDir: string; stop(): Promise<void> }>;

/**
 * A test-owned Claude Code for an in-process live suite, as TESTING.md § "Claude Code (`claude`)" prescribes: a throwaway
 * `HOME` and `CLAUDE_CONFIG_DIR` under one temporary folder, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`, and the in-process vault
 * initialized from the test vault (`initializeLiveServerVault`), so the server hands the vault's Anthropic key to the CLI child
 * only. Nothing of the user's `~/.claude` is read or written (autobyteus-685 B-2). `stop()` closes the vault, restores the
 * three variables and removes the folder.
 */
export const startLiveClaudeHome = async (label: string): Promise<LiveClaudeHome> => {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), `${label}-`)));
  const home = path.join(root, "home");
  const configDir = path.join(root, "claude-config");
  await fs.mkdir(home);
  await fs.mkdir(configDir);
  const saved = Object.fromEntries(CLAUDE_HOME_VARIABLES.map((name) => [name, process.env[name]]));
  process.env.HOME = home;
  process.env.CLAUDE_CONFIG_DIR = configDir;
  process.env.CLAUDE_AGENT_SDK_AUTH_MODE = "api-key";
  await initializeLiveServerVault();
  let stopped = false;
  return Object.freeze({
    root, home, configDir,
    async stop() {
      if (stopped) return;
      stopped = true;
      await closeLiveServerVault();
      for (const name of CLAUDE_HOME_VARIABLES) {
        if (saved[name] === undefined) delete process.env[name];
        else process.env[name] = saved[name];
      }
      await fs.rm(root, { recursive: true, force: true });
    },
  });
};
