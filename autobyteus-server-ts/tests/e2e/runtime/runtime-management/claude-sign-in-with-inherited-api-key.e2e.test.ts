/**
 * autobyteus-923: the node's settings hold an Anthropic API key, and Claude reports an inherited key instead of its
 * sign-in, without email or organization. The check asks Claude as agents are started, without the key. A real HTTP node
 * with a made-up key in its settings file and stand-in vendor programs. From autobyteus-server-ts under TESTING.md's clean
 * environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/claude-sign-in-with-inherited-api-key.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { fakeRuntimeState } from "../../helpers/agent-runtimes-e2e-harness.js";
import { startRuntimeAccountsNode, type RuntimeAccountsNode } from "../../helpers/runtime-accounts-e2e-node.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "inherited-api-key", grokInstalled: true });
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  // Loading the settings file sets the key in this process; unstubbing restores what was there.
  vi.stubEnv("ANTHROPIC_API_KEY", undefined);
  return runtime;
});
const states = fakeRuntimeState(fake.stateDir);
const CLAUDE = "claude_agent_sdk";
let node: RuntimeAccountsNode;

beforeAll(async () => {
  states.set("claude-account", "signedIn");
  node = await startRuntimeAccountsNode(fake, [CLAUDE], ["ANTHROPIC_API_KEY=synthetic-not-a-key"]);
}, 120_000);
afterAll(async () => {
  try { await node?.close(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
  }
}, 60_000);

it("lists the signed-in Claude account with its email and organization, and signed out when only the key is there", async () => {
  expect(process.env.ANTHROPIC_API_KEY, "the node's settings put the key into the server's environment").toBe("synthetic-not-a-key");
  const accounts = async () => (await node.row(CLAUDE)).accounts;

  expect(await accounts()).toMatchObject([
    { id: "default", own: true, state: "SIGNED_IN", email: "claude-own@example.invalid", organization: "North" }]);

  states.set("claude-account", "signedOut");
  await node.recheck();
  expect(await accounts()).toMatchObject([{ id: "default", state: "SIGNED_OUT" }]);
}, 60_000);
