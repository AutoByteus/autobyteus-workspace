/**
 * autobyteus-498 (AC-015): Sign in on a runtime nobody signed in to yet, and again after that sign-in ended, the same for each
 * of the four runtimes. A real HTTP node, the page's terminal, stand-in vendor programs and synthetic sign-ins. From
 * autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-first-sign-in.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { fakeRuntimeState } from "../../helpers/agent-runtimes-e2e-harness.js";
import { startRuntimeAccountsNode, type RuntimeAccountsNode } from "../../helpers/runtime-accounts-e2e-node.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "first-sign-in", grokInstalled: true });
  vi.stubEnv("DISPLAY", ":42");
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  return runtime;
});
const states = fakeRuntimeState(fake.stateDir);
const runtimes = [
  { cli: "codex", kind: "codex_app_server" },
  { cli: "claude", kind: "claude_agent_sdk" },
  { cli: "grok", kind: "grok_build" },
  { cli: "agy", kind: "antigravity_cli" },
];
let node: RuntimeAccountsNode;

beforeAll(async () => { node = await startRuntimeAccountsNode(fake, runtimes.map(({ kind }) => kind)); }, 120_000);
afterAll(async () => {
  try { await node?.close(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
  }
}, 60_000);

it.each(runtimes)("$cli: the first sign-in is in use at once; after it ended, the line says who signed in", async ({ cli, kind }) => {
  const accounts = async () => (await node.row(kind)).accounts;
  const own = { id: "default", own: true, active: true };
  expect(await accounts()).toMatchObject([{ ...own, state: "SIGNED_OUT", email: null }]);

  expect(await node.login(kind, "default", "signedIn")).toBe("default");
  expect(await accounts()).toMatchObject([{ ...own, state: "SIGNED_IN", email: cli + "-own@example.invalid" }]);

  states.set(cli + "-account", "signedOut");
  await node.recheck();
  expect(await accounts()).toMatchObject([{ ...own, state: "SIGNED_OUT", email: cli + "-own@example.invalid" }]);
  expect(await node.login(kind, "default", "signedIn")).toBe("default");

  states.set(cli + "-account", "signedOut");
  await node.recheck();
  states.set(cli + "-account-email", "somebody-else@example.invalid");
  expect(await node.login(kind, "default", "signedInAsOther")).toBe("default");
  expect(await accounts()).toMatchObject([{ ...own, state: "SIGNED_IN", email: "somebody-else@example.invalid" }]);
}, 120_000);
