import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { capturedTestVaultSetting } from "../../../test-support/test-vault/test-vault-selection.js";
import { closeLiveServerVault, initializeLiveServerVault } from "../../../test-support/test-vault/live-server-vault.js";

/**
 * The test vault a live Claude suite runs on (the test setup takes `AUTOBYTEUS_TEST_VAULT` out of the environment and keeps
 * it for live suites); "" when none was given, so a gate reads `RUN_CLAUDE_E2E=1` and a vault together (TESTING.md#test-vault).
 */
export const liveClaudeTestVault = (): string => capturedTestVaultSetting()?.trim() || "";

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
