/**
 * autobyteus-498: one conversation through Switch, Switch back and Remove, the same for each of the four runtimes (AC-005,
 * AC-006, AC-014). A real HTTP node with stand-in vendor programs and synthetic sign-ins. From autobyteus-server-ts under
 * TESTING.md's clean environment:
 * pnpm exec vitest run tests/e2e/runtime/runtime-management/runtime-account-switch-every-runtime.e2e.test.ts --no-watch
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { fakeRuntimeState, isProcessAlive } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { startRuntimeAccountsNode, type RuntimeAccountsNode } from "../../helpers/runtime-accounts-e2e-node.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "account-switch-every", grokInstalled: true });
  vi.stubEnv("DISPLAY", ":42");
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  return runtime;
});
const states = fakeRuntimeState(fake.stateDir);
const HANDOVER = "runtime hand-over";
/** Every hand-over says it (SR-018). */
const NOT_REFUSED = "An interrupted step in the journal was cut off before it finished; the user did not refuse it.";
const MARKER = "account changed, so a new session continues";
const AGY = { cli: "agy", kind: "antigravity_cli", model: "gemini-3.8-flash-low", turns: "turns.jsonl" };
// Antigravity keeps several accounts on macOS only (ASM-003).
const runtimes = [
  { cli: "codex", kind: "codex_app_server", model: "gpt-5.6-luna", turns: "turns.jsonl" },
  { cli: "claude", kind: "claude_agent_sdk", model: "claude-fake-sonnet", turns: "claude-turns.jsonl" },
  { cli: "grok", kind: "grok_build", model: "grok-4.7", turns: "turns.jsonl" },
  ...process.platform === "darwin" ? [AGY] : [],
];
type Runtime = typeof AGY;
type Turn = { account: string; threadId: string; text: unknown; pid?: number };
let node: RuntimeAccountsNode;

beforeAll(async () => {
  for (const { cli } of runtimes) {
    states.set(cli + "-account", "signedIn");
    states.set(cli + "-turn", "complete");
  }
  states.set("codex-track-accounts", "yes");
  node = await startRuntimeAccountsNode(fake, runtimes.map(({ kind }) => kind));
}, 120_000);

afterAll(async () => {
  try { await node?.close(); }
  finally {
    vi.unstubAllEnvs();
    await fake.dispose();
  }
}, 60_000);

const records = (file: string) => (states.read(file) ?? "").split("\n").filter(Boolean).map((line) => JSON.parse(line)) as Turn[];

/** The first line of the message by which the platform continues a run it stopped for an account change (autobyteus-959). */
const NOTICE = "[Platform notice — account change]";
const notices = (turns: string) => records(turns).filter((turn) => JSON.stringify(turn.text).includes(NOTICE));
/** The one notice this agent's program was given after `before` of them: on this account, told of the work journal. */
const continuedOnce = async (turns: string, before: number, account: string): Promise<Turn> => {
  await until(() => notices(turns).length > before, "the platform continues the run", 30_000);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const [turn, ...again] = notices(turns).slice(before);
  expect(again, "continued once").toEqual([]);
  expect(turn!.account).toBe(account);
  expect(JSON.stringify(turn!.text)).toContain(HANDOVER);
  expect(JSON.stringify(turn!.text)).toContain(NOT_REFUSED);
  return turn!;
};

/** An agent of this runtime, and a message that must reach its program once. */
const talkingAgent = async ({ cli, kind, model, turns }: Runtime) => {
  const agent = await node.singleAgent(kind, model);
  /** `handover`: the message starts a new conversation, which is told of the work journal. */
  const say = async (what: string, account: string, handover: boolean, status = "idle"): Promise<Turn> => {
    const words = cli + " " + what; // the runtimes share one record
    const seen = () => records(turns).filter((turn) => JSON.stringify(turn.text).includes(words));
    const began = agent.frames.length;
    agent.send(words);
    await until(() => seen().length > 0, words + " reaches the program", 20_000);
    await until(() => agent.status() === status && agent.frames.slice(began).some((f) => f.type === "TURN_STARTED"), words + ": " + status, 15_000);
    const [turn, ...again] = seen();
    expect(again, words + " arrives once").toEqual([]);
    expect(turn!.account, words).toBe(account);
    expect(JSON.stringify(turn!.text).includes(HANDOVER), words + " is handed over").toBe(handover);
    if (handover) {
      expect(JSON.stringify(turn!.text)).toContain("/work_journal/");
      expect(JSON.stringify(turn!.text)).toContain(NOT_REFUSED);
    }
    return turn!;
  };
  return { ...agent, say };
};

it.each(runtimes)("$cli: a conversation goes on through Switch, Switch back while it works, and Remove", async (runtime) => {
  const { cli, kind } = runtime;
  const action = node.actionsFor(kind);
  const added = await node.login(kind);
  const reopenedBefore = records("resumes.jsonl").length;
  const agent = await talkingAgent(runtime);
  try {
    const own = [await agent.say("first job", "default", false), await agent.say("second job", "default", false)];
    expect(await action("use", added)).toMatchObject({ code: null, agentsNotStopped: 0 });
    expect(agent.isLive()).toBe(false);
    expect(agent.status()).toBe("offline");
    // Codex's program serves all agents of the account; the others run one program for each agent, which ends with it.
    if (cli !== "codex") expect(isProcessAlive(own[0]!.pid!)).toBe(false);

    const other = [await agent.say("third job", added, true), await agent.say("fourth job", added, false)];
    states.set(cli + "-turn", "inProgress");
    other.push(await agent.say("a long job", added, false, "running"));
    states.set(cli + "-turn", "complete"); // the turns after this one end at once
    const before = notices(runtime.turns).length;
    expect(await action("use", "default")).toMatchObject({ code: null, agentsNotStopped: 0 });
    expect(agent.frames.filter((f) => f.type === "TURN_INTERRUPTED")).toHaveLength(1);
    if (cli !== "codex") expect(isProcessAlive(other[2]!.pid!)).toBe(false);
    const continued = await continuedOnce(runtime.turns, before, "default");
    await until(() => agent.isLive() && agent.status() === "idle", cli + " goes on by itself", 15_000);

    const back = [continued, await agent.say("go on", "default", false), await agent.say("and now", "default", false)];
    expect((await action("remove", added)).code).toBeNull();
    expect(fs.existsSync(path.join(fake.dataDir, "agent-runtime-accounts", kind, added))).toBe(false);
    expect(agent.isLive()).toBe(true);
    back.push(await agent.say("after the removal", "default", false));
    // Nothing of another account was ever asked for. A stop without a change of account reopens this account's conversation.
    expect(records("resumes.jsonl").slice(reopenedBefore)).toEqual([]);
    expect(await agent.stop()).toMatchObject({ success: true });
    back.push(await agent.say("after a stop", "default", false));
    expect(records("resumes.jsonl").slice(reopenedBefore)).toEqual([{ threadId: back[0]!.threadId, account: "default" }]);

    for (const conversation of [own, other, back]) expect(new Set(conversation.map((turn) => turn.threadId)).size).toBe(1);
    expect(new Set([own, other, back].map(([turn]) => turn!.threadId)).size).toBe(3);
    const chat = await agent.chat();
    for (const words of ["first job", "second job", "third job", "fourth job", "a long job", "go on", "and now", "after the removal", "after a stop"]) {
      expect(chat, words).toContain(cli + " " + words);
    }
    expect(chat.split(MARKER)).toHaveLength(3); // one line for each change of account
    expect(chat).not.toMatch(/@example\.invalid|FAKE-SECRET|agent-runtime-accounts/);
  } finally {
    states.set(cli + "-turn", "complete");
    agent.socket.terminate();
    await agent.stop();
    await action("use", "default");
    if ((await node.row(kind)).accounts.some(({ id }) => id === added)) await action("remove", added);
  }
}, 120_000);

it.runIf(process.platform === "darwin")("agy: an agent that only a background command keeps busy counts as working, and the command ends with it", async () => {
  const action = node.actionsFor(AGY.kind);
  const added = await node.login(AGY.kind);
  const agent = await talkingAgent(AGY);
  try {
    states.set("agy-turn", "background");
    await agent.say("watch the build", "default", false);
    const command = Number(states.read("agy-background.pid"));
    await until(() => agent.frames.some((f) => f.type === "BACKGROUND_TASK_UPDATED"), "the background command is known");
    expect(isProcessAlive(command)).toBe(true);
    states.set("agy-turn", "complete");
    const before = notices(AGY.turns).length;
    expect(await action("use", added)).toMatchObject({ code: null, agentsNotStopped: 0 });
    expect(isProcessAlive(command)).toBe(false);
    const continued = await continuedOnce(AGY.turns, before, added);
    // Its turn had ended; only the command was cut off.
    expect(JSON.stringify(continued.text)).toContain("background tasks");
    expect(JSON.stringify(continued.text)).not.toContain("Your previous turn did not finish");
    await until(() => agent.status() === "idle", "agy idle again", 15_000);
    await agent.say("is it built", added, false);
  } finally {
    states.set("agy-turn", "complete");
    agent.socket.terminate();
    await agent.stop();
    await action("use", "default");
    expect((await action("remove", added)).code).toBeNull();
  }
}, 60_000);

it("claude: a command that a Switch stopped is handed over as interrupted, not as refused by the person", async () => {
  const claude = runtimes.find(({ cli }) => cli === "claude")!;
  const action = node.actionsFor(claude.kind);
  const added = await node.login(claude.kind);
  const agent = await talkingAgent(claude);
  try {
    states.set("claude-turn", "command");
    await agent.say("run the long command", "default", false, "running");
    await until(() => agent.frames.some((f) => f.type === "TOOL_EXECUTION_STARTED"), "the command is known");
    states.set("claude-turn", "complete");
    const before = notices(claude.turns).length;
    expect(await action("use", added)).toMatchObject({ code: null, agentsNotStopped: 0 });
    const next = await continuedOnce(claude.turns, before, added);
    // The new conversation knows only what the journal it is told to read says.
    const file = /read (\/\S+?\/work_journal\/[\w.-]+\.md) completely/.exec(JSON.stringify(next.text).replace(/\\n/g, " "))?.[1];
    expect(file, "the hand-over names the journal to read").toBeTruthy();
    const journal = fs.readFileSync(file!, "utf8");
    expect(journal).toMatch(/Command: sleep 600 → interrupted /);
    expect(journal).not.toMatch(/rejected|refused|doesn't want to/);
  } finally {
    states.set("claude-turn", "complete");
    agent.socket.terminate();
    await agent.stop();
    await action("use", "default");
    expect((await action("remove", added)).code).toBeNull();
  }
}, 60_000);
