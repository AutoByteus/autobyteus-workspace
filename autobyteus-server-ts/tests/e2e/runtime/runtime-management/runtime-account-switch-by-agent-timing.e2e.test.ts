/**
 * autobyteus-979 (AC-005, AC-006, design E-10): the asking agent's turn does not simply end. It is still working a minute
 * after it asked; it has a background command running when its turn ends; a person writes to it while it still answers. On
 * the BUILT server (`dist/app.js`), on a real clock, with stand-in vendor programs and synthetic sign-ins. The Antigravity
 * cases run on macOS only, where Antigravity keeps several accounts; a Codex turn takes a further message into itself,
 * which this stand-in does not speak, so the waiting message is shown on Antigravity.
 * Prerequisite: pnpm -C autobyteus-server-ts build. From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent-timing.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { fakeRuntimeState, prepareFakeRuntimes } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import {
  agentSwitchKit, ANTIGRAVITY, ANTIGRAVITY_MODEL, CODEX, CODEX_MODEL, HANDOVER, interrupted, LIST, pause, SWITCH, toolsAt,
  type AgentTools,
} from "../../helpers/runtime-account-switch-by-agent.js";
import { builtRuntimeAccountsNode } from "../../helpers/runtime-accounts-built-node.js";
import type { runtimeAccountsClient } from "../../helpers/runtime-accounts-e2e-node.js";

const antigravityAccounts = process.platform === "darwin"; // ASM-003
const fake = prepareFakeRuntimes({ label: "account-switch-by-agent-timing", grokInstalled: false });
const states = fakeRuntimeState(fake.stateDir);
const built = builtRuntimeAccountsNode(fake, "account-switch-by-agent-timing", [CODEX, ...antigravityAccounts ? [ANTIGRAVITY] : []]);
let node: ReturnType<typeof runtimeAccountsClient>;
const added: Record<string, string> = {};
const { turnsWith, notices, codexToolServer, antigravityToolServer, agentWith, hears, answered, terminate } =
  agentSwitchKit(states, () => node);

beforeAll(async () => {
  states.set("codex-account", "signedIn");
  states.set("codex-turn", "complete");
  states.set("codex-track-accounts", "yes");
  states.set("agy-account", "signedIn");
  states.set("agy-turn", "complete");
  node = await built.start();
  added[CODEX] = await node.login(CODEX);
  if (antigravityAccounts) added[ANTIGRAVITY] = await node.login(ANTIGRAVITY);
}, 180_000);

afterAll(async () => {
  try { await built.dispose(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
  }
}, 60_000);

/** An agent that may switch, on the runtime's own account, in a turn that ends when the test releases it. */
const askingAgent = async (kind: string, model: string, state: "codex-turn" | "agy-turn", words: string,
  earlier?: (agent: Awaited<ReturnType<typeof agentWith>>) => Promise<void>) => {
  const agent = await agentWith(kind, model, [LIST, SWITCH]);
  await earlier?.(agent);
  states.set(state, "held");
  states.set("release-turn", "");
  await hears(agent, words, "default");
  states.set(state, "complete");
  return agent;
};
const cleanUp = async (agent: { runId: string; socket: { terminate: () => void } } | undefined, tools: AgentTools | undefined) => {
  states.set("codex-turn", "complete");
  states.set("agy-turn", "complete");
  states.set("release-turn", "complete");
  await tools?.close();
  if (!agent) return;
  agent.socket.terminate();
  await terminate(agent.runId);
};
const running = (pid: number) => {
  try { process.kill(pid, 0); return true; }
  catch { return false; }
};

it("an agent still working one minute after it asked is stopped then, and continued once on the new account", async () => {
  await node.actionsFor(CODEX)("use", "default");
  let manager: Awaited<ReturnType<typeof agentWith>> | undefined;
  let tools: AgentTools | undefined;
  try {
    manager = await askingAgent(CODEX, CODEX_MODEL, "codex-turn", "switch, then keep working");
    tools = await toolsAt(codexToolServer());
    const before = notices().length;
    const asked = Date.now();
    expect((await tools.call(SWITCH, { runtime: CODEX, account_id: added[CODEX]! })).answer).toMatchObject({ agentsFailedToStop: 0 });
    await pause(45_000);
    expect([manager.status(), interrupted(manager).length], "45 s after it asked").toEqual(["running", 0]);
    expect(notices()).toHaveLength(before);
    await until(() => notices().length > before, "it is stopped and continued", 40_000);
    const waited = Date.now() - asked;
    console.log("979-EVIDENCE the asking agent was continued after ms " + waited);
    expect(waited).toBeGreaterThanOrEqual(59_000);
    expect(waited).toBeLessThan(75_000);
    await pause(1_500);
    const [continued, ...again] = notices().slice(before);
    expect(again).toEqual([]);
    expect(continued!.account).toBe(added[CODEX]);
    expect(JSON.stringify(continued!.text)).toContain(`/${manager.runId}/work_journal/`);
    expect(interrupted(manager)).toHaveLength(1);
    await until(() => manager!.status() === "idle", "it goes on");
  } finally {
    await cleanUp(manager, tools);
  }
}, 180_000);

it.runIf(antigravityAccounts)("an agent whose background command still runs when its turn ends is stopped then, and continued once", async () => {
  await node.actionsFor(ANTIGRAVITY)("use", "default");
  let manager: Awaited<ReturnType<typeof agentWith>> | undefined;
  let tools: AgentTools | undefined;
  let background = 0;
  try {
    manager = await askingAgent(ANTIGRAVITY, ANTIGRAVITY_MODEL, "agy-turn", "now switch the account", async (agent) => {
      states.set("agy-turn", "background");
      await hears(agent, "start the watcher first", "default");
      await answered(agent, "the watcher runs");
    });
    background = Number(states.read("agy-background.pid") ?? 0);
    tools = await toolsAt(antigravityToolServer());
    const before = notices().length;
    expect((await tools.call(SWITCH, { runtime: ANTIGRAVITY, account_id: added[ANTIGRAVITY]! })).answer).toMatchObject({ agentsFailedToStop: 0 });
    await pause(1_500);
    expect([manager.status(), interrupted(manager).length]).toEqual(["running", 0]);
    states.set("release-turn", "complete");
    await until(() => notices().length > before, "it is continued", 30_000);
    await pause(1_500);
    const [continued, ...again] = notices().slice(before);
    expect(again).toEqual([]);
    expect(continued!.account).toBe(added[ANTIGRAVITY]);
    expect(JSON.stringify(continued!.text)).toContain(HANDOVER);
    expect(JSON.stringify(continued!.text)).toContain(`/${manager.runId}/work_journal/`);
    await until(() => !running(background), "the stop ended the background command", 30_000);
  } finally {
    if (background && running(background)) process.kill(background, "SIGKILL");
    await cleanUp(manager, tools);
  }
}, 120_000);

it.runIf(antigravityAccounts)("a message written to the asking agent while it still answers reaches it on the new account", async () => {
  await node.actionsFor(ANTIGRAVITY)("use", "default");
  let manager: Awaited<ReturnType<typeof agentWith>> | undefined;
  let tools: AgentTools | undefined;
  try {
    manager = await askingAgent(ANTIGRAVITY, ANTIGRAVITY_MODEL, "agy-turn", "switch while I keep typing");
    tools = await toolsAt(antigravityToolServer());
    const before = notices().length;
    expect((await tools.call(SWITCH, { runtime: ANTIGRAVITY, account_id: added[ANTIGRAVITY]! })).answer).toMatchObject({ agentsFailedToStop: 0 });
    manager.send("one more thing while you answer");
    await pause(1_500);
    expect(turnsWith("one more thing"), "it waits: this program takes nothing into a running turn").toHaveLength(0);
    states.set("release-turn", "complete");
    // Design E-10: it goes to the live run as usual. The turn it starts there is cut by the stop, so the agent is continued,
    // and either the program had the message itself or the work journal it is told to read holds it.
    await until(() => notices().length > before, "the agent is continued", 30_000);
    await pause(1_500);
    const [continued, ...again] = notices().slice(before);
    expect(again).toEqual([]);
    expect(continued!.account).toBe(added[ANTIGRAVITY]);
    const journal = /read (\/\S+?\/work_journal\/[\w.-]+\.md)/.exec(String(continued!.text))?.[1];
    expect(journal, "the journal it is told to read").toBeTruthy();
    const heard = turnsWith("one more thing").length > 0;
    console.log("979-EVIDENCE the waiting message reached the program itself: " + heard);
    expect(heard || fs.readFileSync(journal!, "utf8").includes("one more thing"), "the agent gets the message").toBe(true);
    expect((await node.chatOf(manager.runId)).split("one more thing"), "shown once in the chat").toHaveLength(2);
    await until(() => manager!.status() === "idle", "it goes on");
  } finally {
    await cleanUp(manager, tools);
  }
}, 120_000);
