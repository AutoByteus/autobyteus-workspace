/**
 * autobyteus-979 (AC-001, AC-003, AC-004, AC-005, AC-006, AC-008, QR-002): an agent lists every account with its limits
 * and switches a runtime's account with `switch_agent_runtime_account`, over the Agent Tools MCP server of its own
 * session, on the BUILT server (`dist/app.js`) whose Agent Runtimes page nobody has opened since its start. Stand-in
 * vendor programs and synthetic sign-ins.
 * Prerequisite: pnpm -C autobyteus-server-ts build. From autobyteus-server-ts under TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { fakeRuntimeState, prepareFakeRuntimes } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import {
  agentSwitchKit, CLAUDE, CLAUDE_MODEL, CODEX, CODEX_MODEL, HANDOVER, interrupted, LIST, pause, SWITCH, toolsAt, type AgentTools,
} from "../../helpers/runtime-account-switch-by-agent.js";
import { builtRuntimeAccountsNode } from "../../helpers/runtime-accounts-built-node.js";
import type { runtimeAccountsClient } from "../../helpers/runtime-accounts-e2e-node.js";

const fake = prepareFakeRuntimes({ label: "account-switch-by-agent", grokInstalled: true });
const states = fakeRuntimeState(fake.stateDir);
// Antigravity keeps several accounts on macOS only (ASM-003).
const accountRuntimes = [
  { cli: "codex", kind: CODEX }, { cli: "claude", kind: CLAUDE }, { cli: "grok", kind: "grok_build" },
  ...process.platform === "darwin" ? [{ cli: "agy", kind: "antigravity_cli" }] : [],
];
const built = builtRuntimeAccountsNode(fake, "account-switch-by-agent", accountRuntimes.map(({ kind }) => kind));
let node: ReturnType<typeof runtimeAccountsClient>;
const added: Record<string, string> = {};
const { notices, codexToolServer, claudeToolServer, agentWith, hears, answered, accountInUse: uses, terminate } =
  agentSwitchKit(states, () => node);

beforeAll(async () => {
  for (const { cli } of accountRuntimes) {
    states.set(cli + "-account", "signedIn");
    states.set(cli + "-turn", "complete");
  }
  states.set("codex-track-accounts", "yes");
  node = await built.start();
  for (const { kind } of accountRuntimes) added[kind] = await node.login(kind);
  // The second accounts' limits differ from the first ones'.
  states.set(`codex-account-${added[CODEX]}-used`, "12");
  states.set(`claude-account-${added[CLAUDE]}-used`, "34");
}, 180_000);

afterAll(async () => {
  try { await built.dispose(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
  }
}, 60_000);

type Agent = Awaited<ReturnType<typeof agentWith>>;
const entryOf = (answer: { agentRuntimes: { runtime: string }[] }, kind: string) =>
  answer.agentRuntimes.find((entry) => entry.runtime === kind) as any;
const neverOpened = async () => {
  for (const { kind } of accountRuntimes) expect((await node.row(kind)).checkedAt, kind + " was never checked").toBeNull();
};

it("offers the switch to agent definitions in the node's tool catalog", async () => {
  const listed = (await node.client.post("query{tools(origin: LOCAL){name description}}", {})).data.tools as { name: string; description: string }[];
  expect(listed.filter((tool) => tool.name === SWITCH || tool.name === LIST).map((tool) => tool.name).sort()).toEqual([LIST, SWITCH]);
  expect(listed.find((tool) => tool.name === SWITCH)!.description).toContain("account");
});

it("an agent on another runtime lists every account and switches one on a node whose page was never opened", async () => {
  node = await built.restart();
  const open: (Agent | AgentTools)[] = [];
  const keep = <T extends Agent | AgentTools>(one: T): T => { open.push(one); return one; };
  try {
    // Three Codex agents: one idle, one stopped at the usage limit, one working.
    const idle = keep(await agentWith(CODEX, CODEX_MODEL, []));
    await hears(idle, "idle job", "default");
    await answered(idle, "the idle agent answered");
    const limited = keep(await agentWith(CODEX, CODEX_MODEL, []));
    states.set("codex-turn", "holdLimit");
    await hears(limited, "limited job", "default");
    states.set("release-limit", "complete");
    await until(() => limited.frames.some((f) => f.type === "TURN_FAILED"), "the limit", 30_000);
    const working = keep(await agentWith(CODEX, CODEX_MODEL, []));
    states.set("codex-turn", "inProgress");
    await hears(working, "long job", "default");
    states.set("codex-turn", "complete");

    const manager = keep(await agentWith(CLAUDE, CLAUDE_MODEL, [LIST, SWITCH]));
    states.set("claude-turn", ""); // its turn goes on while it uses the tools
    await hears(manager, "manage the accounts", "default", "claude-turns.jsonl");
    const tools = keep(await toolsAt(claudeToolServer()));
    expect(await tools.names()).toEqual(expect.arrayContaining([LIST, SWITCH]));
    await neverOpened();

    // AC-001: every account with its own limits; the runtime's entry has none.
    const all = await tools.call(LIST);
    for (const { cli, kind } of accountRuntimes) {
      const entry = entryOf(all.answer, kind);
      expect(entry, kind).toBeTruthy();
      expect(entry, kind).not.toHaveProperty("limits");
      expect(entry.accountInUse, kind).toMatchObject({ accountId: "default", email: `${cli}-own@example.invalid` });
      expect(entry.otherAccounts, kind).toEqual([expect.objectContaining({ accountId: added[kind], email: `${cli}-added@example.invalid` })]);
      for (const account of [entry.accountInUse, ...entry.otherAccounts]) expect(account.limits, kind).toEqual(expect.anything());
    }
    for (const kind of [CODEX, CLAUDE]) {
      const entry = entryOf(all.answer, kind);
      expect(entry.accountInUse.limits, kind).not.toEqual(entry.otherAccounts[0].limits);
    }
    expect(entryOf(all.answer, CODEX).otherAccounts[0].limits[0]).toMatchObject({ remainingPercent: 88 });
    expect(entryOf(all.answer, CLAUDE).otherAccounts[0].limits[0]).toMatchObject({ remainingPercent: 66 });
    const focused = await tools.call(LIST, { runtime: CODEX });
    expect(focused.answer.agentRuntimes).toHaveLength(1);
    expect(entryOf(focused.answer, CODEX).otherAccounts).toEqual(entryOf(all.answer, CODEX).otherAccounts);
    console.log("979-EVIDENCE list by account " + JSON.stringify(focused.answer));

    // AC-008: an agent without the switch gets the by-runtime answer, with no account in it.
    const reader = keep(await agentWith(CLAUDE, CLAUDE_MODEL, [LIST]));
    await hears(reader, "what can run", "default", "claude-turns.jsonl");
    const readerTools = keep(await toolsAt(claudeToolServer()));
    expect(await readerTools.names()).not.toContain(SWITCH);
    const byRuntime = await readerTools.call(LIST);
    expect(entryOf(byRuntime.answer, CODEX)).toHaveProperty("limits");
    expect(entryOf(byRuntime.answer, CODEX)).not.toHaveProperty("accountInUse");
    expect(byRuntime.text).not.toContain("@example.invalid");
    expect(byRuntime.text).not.toContain(added[CODEX]);

    // AC-006: a refusal changes nothing.
    const refused = await tools.call(SWITCH, { runtime: CODEX, account_id: randomUUID() });
    expect(refused).toMatchObject({ refused: true, text: "This runtime has no such account. Take account_id from otherAccounts in list_available_agent_runtimes. Nothing was changed." });
    expect(await uses(CODEX)).toEqual(["default"]);
    expect([idle.status(), working.status(), interrupted(working).length]).toEqual(["idle", "running", 0]);

    // AC-003: the page's own switch.
    await neverOpened();
    const before = notices().length;
    const switched = await tools.call(SWITCH, { runtime: CODEX, account_id: added[CODEX] });
    console.log("979-EVIDENCE switch " + switched.text);
    expect(switched.answer).toEqual({ runtime: CODEX, accountInUse: { accountId: added[CODEX], email: "codex-added@example.invalid" }, agentsFailedToStop: 0 });
    expect(await uses(CODEX)).toEqual([added[CODEX]]);
    await until(() => idle.status() === "offline", "the idle agent is stopped");
    await until(() => notices().length >= before + 2, "the working and the limited agent continue", 30_000);
    await pause(1_000);
    const continued = notices().slice(before);
    expect(continued.map((turn) => turn.account)).toEqual([added[CODEX], added[CODEX]]);
    for (const agent of [working, limited]) {
      expect(continued.filter((turn) => JSON.stringify(turn.text).includes(`/${agent.runId}/work_journal/`))).toHaveLength(1);
      await until(() => agent.status() === "idle", "it goes on");
    }
    expect(interrupted(working)).toHaveLength(1);
    expect(idle.status()).toBe("offline"); // an idle agent is not woken
    expect(JSON.stringify((await hears(idle, "after the switch", added[CODEX]!)).text)).toContain(HANDOVER);
    expect([manager.status(), interrupted(manager).length]).toEqual(["running", 0]); // it is on another runtime
    expect(built.output()).not.toContain("@example.invalid"); // QR-002
  } finally {
    states.set("release-limit", "");
    states.set("claude-turn", "complete");
    states.set("codex-turn", "complete");
    for (const one of open) {
      if ("socket" in one) {
        one.socket.terminate();
        await terminate(one.runId);
      } else await one.close();
    }
  }
}, 180_000);

it("an agent on the switched runtime gets the result and ends its turn with its answer; its next message starts it on the new account", async () => {
  const account = added[CODEX]!;
  await node.actionsFor(CODEX)("use", account);
  node = await built.restart();
  expect(await uses(CODEX)).toEqual([account]);
  states.set("codex-turn", "held");
  states.set("release-turn", "");
  const manager = await agentWith(CODEX, CODEX_MODEL, [LIST, SWITCH]);
  let tools: AgentTools | undefined;
  try {
    await hears(manager, "switch my own account", account);
    tools = await toolsAt(codexToolServer());
    await neverOpened();
    const before = notices().length;
    const switched = await tools.call(SWITCH, { runtime: CODEX, account_id: "default" });
    expect(switched.answer).toEqual({ runtime: CODEX, accountInUse: { accountId: "default", email: "codex-own@example.invalid" }, agentsFailedToStop: 0 });
    expect(await uses(CODEX)).toEqual(["default"]);
    // The result is with the program, and the turn goes on: the agent has not been stopped.
    await pause(1_500);
    expect([manager.status(), interrupted(manager).length]).toEqual(["running", 0]);
    states.set("codex-turn", "complete");
    states.set("release-turn", "complete");
    await until(() => manager.status() === "offline", "stopped once its turn has ended", 30_000);
    expect(manager.frames.filter((f) => f.type === "TURN_COMPLETED")).toHaveLength(1);
    expect(interrupted(manager)).toHaveLength(0);
    await pause(1_500);
    expect(notices()).toHaveLength(before); // nothing was left to continue
    expect(JSON.stringify((await hears(manager, "next question for the manager", "default")).text)).toContain(HANDOVER);
    await until(() => manager.status() === "idle", "answered");
    expect(built.output()).not.toContain("@example.invalid");
  } finally {
    states.set("codex-turn", "complete");
    states.set("release-turn", "");
    await tools?.close();
    manager.socket.terminate();
    await terminate(manager.runId);
  }
}, 120_000);

it("an agent whose turn fails at the old account's limit after it asked is stopped and continues on the new one", async () => {
  const account = added[CODEX]!;
  await node.actionsFor(CODEX)("use", "default");
  node = await built.restart();
  expect(await uses(CODEX)).toEqual(["default"]);
  states.set("codex-turn", "holdLimit");
  states.set("release-limit", "");
  const manager = await agentWith(CODEX, CODEX_MODEL, [LIST, SWITCH]);
  let tools: AgentTools | undefined;
  try {
    await hears(manager, "switch before the limit", "default");
    tools = await toolsAt(codexToolServer());
    const before = notices().length;
    expect((await tools.call(SWITCH, { runtime: CODEX, account_id: account })).answer).toMatchObject({ agentsFailedToStop: 0 });
    states.set("codex-turn", "complete");
    states.set("release-limit", "complete");
    await until(() => manager.frames.some((f) => f.type === "TURN_FAILED"), "the old account's limit", 30_000);
    await until(() => notices().length > before, "it continues", 30_000);
    await pause(1_000);
    const [continued, ...again] = notices().slice(before);
    expect(again).toEqual([]);
    expect(continued!.account).toBe(account);
    expect(JSON.stringify(continued!.text)).toContain(HANDOVER);
    expect(JSON.stringify(continued!.text)).toContain(`/${manager.runId}/work_journal/`);
    await until(() => manager.status() === "idle", "it goes on");
  } finally {
    states.set("codex-turn", "complete");
    states.set("release-limit", "");
    await tools?.close();
    manager.socket.terminate();
    await terminate(manager.runId);
  }
}, 120_000);
