/**
 * An application's agents at a Switch (autobyteus-498). Studio loads a real application worker, whose SDK subscription stays
 * open while the account changes; only the vendor programs and release servers are stand-ins. Run after
 * `test:integration:prepare`, under `env -i` as TESTING.md says.
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../../fixtures/application-configuration/build-package.mjs";
import { createGraphqlClient, fakeRuntimeState, installVendorSourceStub } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "application-account-switch", grokInstalled: true });
  vi.stubEnv("DISPLAY", ":42");
  vi.stubEnv("HOME", runtime.root);
  vi.stubEnv("CODEX_HOME", runtime.root + "/codex");
  vi.stubEnv("DEEPSEEK_HARNESS_COMMAND", runtime.root + "/missing/dsh");
  vi.stubEnv("PATH", runtime.binDir + ":" + process.env.PATH);
  return runtime;
});

// Wrap the configuration probe in its disposable package, not the SDK or server.
const observer = `import app from "./probe.mjs";
const events = new Map();
export default {
  ...app,
  queries: {
    ...app.queries,
    watch: async ({address, label}, {agentExecution}) => {
      const feed = [];
      events.set(label, feed);
      await agentExecution.subscribeEventStream(address, {
        onEvent: async e => { feed.push(e.event.type); },
        onClosed: async c => { feed.push("CLOSED:" + c.reason); },
        onError: async () => { feed.push("ERROR:subscription"); },
      });
      return true;
    },
    inspect: async ({bindingId, label}, {agentExecution}) =>
      ({status: (await agentExecution.get(bindingId)).status, events: events.get(label)}),
    send: async ({address, text}, {agentExecution}) => {
      await agentExecution.sendInput({address, input: {text}});
      return true;
    },
    continueTurn: async (input, {agentExecution}) => agentExecution.continueTurn(input),
    stop: async ({bindingId}, {agentExecution}) => (await agentExecution.terminate(bindingId)).status,
    reopen: async ({bindingId}, {agentExecution}) => (await agentExecution.reopen(bindingId)).status,
  },
};`;

const CODEX = { cli: "codex", kind: "codex_app_server", model: "gpt-5.6-luna", turns: "turns.jsonl" };
// Antigravity keeps several accounts on macOS only (ASM-003).
const others = [
  { cli: "claude", kind: "claude_agent_sdk", model: "claude-fake-sonnet", turns: "claude-turns.jsonl" },
  { cli: "grok", kind: "grok_build", model: "grok-4.7", turns: "turns.jsonl" },
  ...process.platform === "darwin" ? [{ cli: "agy", kind: "antigravity_cli", model: "gemini-3.8-flash-low", turns: "turns.jsonl" }] : [],
];
/** The runtime the application's agents use. */
let runtime = CODEX;
const state = fakeRuntimeState(fake.stateDir);
let client: ReturnType<typeof createGraphqlClient>;
let sources: ReturnType<typeof installVendorSourceStub>;
let server: Awaited<ReturnType<typeof startStudioE2eRuntimeServer>>;
let closeKeys: () => Promise<void>;
let pagePath: string;
let setupPath: string;
/** The bindings the running case opened. */
const opened: string[] = [];

async function rest(route: string, input?: object, method = input ? "POST" : "GET") {
  const reply = await sources.realFetch(new URL("/rest" + route, server.mainUrl), {
    method,
    headers: input && { "content-type": "application/json" },
    body: input ? JSON.stringify(input) : undefined,
  });
  const result = await reply.json() as Record<string, any>;
  if (!reply.ok) throw new Error(reply.status + " " + JSON.stringify(result));
  return result;
}
const call = async (name: string, input: object) => (await rest(pagePath + "/backend/queries/" + name, { input })).result;
const row = async () => (await client.rows())[runtime.kind]!;

beforeAll(async () => {
  const pkg = buildConfigurationProbePackage({
    destination: path.join(fake.root, "package"), agent: true, runtimeKind: CODEX.kind, model: CODEX.model,
  });
  const dist = path.join(pkg.applicationRoot, "backend/dist");
  fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "probe.mjs"));
  fs.writeFileSync(path.join(dist, "entry.mjs"), observer);
  for (const { cli } of [CODEX, ...others]) {
    state.set(cli + "-account", "signedIn");
    state.set(cli + "-turn", "complete");
  }
  state.set("codex-track-accounts", "yes");
  fs.writeFileSync(path.join(fake.dataDir, ".env"),
    "AUTOBYTEUS_SERVER_HOST=http://localhost:8000\nAPP_ENV=test\nENABLE_UPDATE_CHECKS=false\nAUTOBYTEUS_APPLICATION_PACKAGE_ROOTS=" + pkg.packageRoot + "\n");
  appConfigProvider.config.setCustomAppDataDir(fake.dataDir);
  closeKeys = await openFixtureKeyrings();
  sources = installVendorSourceStub();
  server = await startStudioE2eRuntimeServer("127.0.0.1");
  client = createGraphqlClient(server.mainUrl, sources.realFetch);
  await client.mutate("checkAgentRuntimes");
  await until(async () => (await row()).accounts[0]?.state === "SIGNED_IN", "Codex ready");
  const apps = (await client.post("{listApplications{id localApplicationId}}")).data.listApplications;
  const id = apps.find((a: { localApplicationId: string }) => a.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id;
  const app = "/applications/" + encodeURIComponent(id);
  setupPath = app + "/execution-resource-configurations/";
  expect((await rest(app + "/backend/ensure-ready", {})).state).toBe("ready");
  pagePath = (await rest(app + "/page")).pagePath;
}, 120_000);

afterAll(async () => {
  await server?.fastify.close();
  await closeKeys?.();
  sources?.restore();
  await fake.dispose();
}, 60_000);

async function action(verb: "add" | "use" | "remove", id?: string, kind = runtime.kind) {
  const result = await client.post(`mutation($kind:String!${id ? ", $id:String!" : ""}) {
    result:${verb}AgentRuntimeAccount(runtimeKind:$kind${id ? ", accountId:$id" : ""}){code}
  }`, { kind, id });
  expect(result.errors).toBeUndefined();
  expect(result.data.result.code).toBeNull();
}

/**
 * After each case, also a failed one, no run of it is left and every runtime has its Default account alone: the next case
 * starts as the first did. A run left open would be switched along with the next case's.
 */
afterEach(async () => {
  releaseStart();
  state.set("codex-turn", "complete");
  // A case that passed has stopped its run already.
  for (const bindingId of opened.splice(0)) await call("stop", { bindingId }).catch(() => undefined);
  const rows = await client.rows();
  for (const { kind } of [CODEX, ...others]) {
    const added = rows[kind]!.accounts.filter((account: { id: string }) => account.id !== "default");
    if (!added.length) continue;
    await action("use", "default", kind);
    for (const { id } of added) await action("remove", id, kind);
  }
});

async function login(accountId?: string) {
  state.set(runtime.cli + "-login", "complete");
  if (accountId) expect(await client.mutate("startAgentRuntimeSignIn", runtime.kind, accountId))
    .toMatchObject({ data: { startAgentRuntimeSignIn: { code: null } } });
  else await action("add");
  await until(async () => (await row()).operation?.state !== "RUNNING", "login finished");
  const op = (await row()).operation;
  expect(op?.outcome).toBe(accountId ? "signedIn" : "added");
  return op!.outcomeAccountId!;
}

type Turn = { account: string; threadId: string; text: unknown };
const lines = (file: string): Turn[] =>
  (state.read(file) ?? "").split("\n").filter(Boolean).map(line => JSON.parse(line));
const turns = () => lines(runtime.turns);
const resumes = () => lines("resumes.jsonl");
const pause = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const closed = "CLOSED:BINDING_ENDED";
const pair = ["TURN_STARTED", "TURN_COMPLETED"];
const completed = (n: number) => Array<string[]>(n).fill(pair).flat();

const startCount = () => lines("starts.jsonl").length;
/** The program's start of a conversation, held open so that something can happen while the agent is starting. */
const holdStart = () => { state.set("release-start", "wait"); state.set("codex-start", "hold"); };
const releaseStart = () => { state.set("codex-start", ""); state.set("release-start", "complete"); };
const startEntered = (before: number) => until(() => startCount() > before, "the program entered its start");
async function open(team: boolean) {
  const { bindingId, agentRunId } = await call(team ? "launchProbeRun" : "launchProbeAgentRun", {
    launchRequestId: randomUUID(), deferInput: true,
  });
  opened.push(bindingId);
  const address = { bindingId, memberAddress: team ? "/probe" : null };
  let last: Turn | undefined;
  /** On the same account the conversation goes on; on another one a new conversation is told to read the work journal, once. */
  const expectNext = (index: number, account: string) => {
    const turn = turns()[index]!;
    const moved = last !== undefined && last.account !== account;
    expect(turn.account).toBe(account);
    if (last) expect(turn.threadId === last.threadId).toBe(!moved);
    const text = JSON.stringify(turn.text);
    expect(text.includes("runtime hand-over")).toBe(moved);
    if (moved) expect(text).toContain("/work_journal/");
    last = turn;
  };
  const watch = (label: string) => call("watch", { address, label });
  await watch("original");
  /** The binding's status and its turns; the words of a reply are not of interest here. */
  const inspect = async (label = "original"): Promise<{ status: string; events: string[] }> => {
    const view = await call("inspect", { bindingId, label });
    return { ...view, events: view.events.filter((event: string) => event !== "TEXT_DELTA") };
  };
  const sees = async (events: string[], status = "ATTACHED", label = "original") => {
    await until(async () => {
      const view = await inspect(label);
      return view.events.length >= events.length && view.status === status;
    }, "binding " + status + " and events " + events.length, 10000);
    expect(await inspect(label)).toEqual({ status, events });
  };
  const post = () => call("send", { address, text: "Parcel " + randomUUID() });
  const send = async (account: string) => {
    const index = turns().length;
    await post();
    await until(() => turns().length > index, "new turn");
    expectNext(index, account);
  };
  const stop = async () => expect(await call("stop", { bindingId })).toBe("TERMINATED");
  return { bindingId, agentRunId, address, watch, sees, post, send, stop, expectNext };
}

it.each([false, true])("keeps the original stream across repeated switches, re-login and removal (Team: %s)", async team => {
  const added = await login();
  const app = await open(team);
  await app.send("default");
  await app.sees(completed(1));
  await action("use", added);
  await app.send(added);
  await app.sees(completed(2));
  await action("use", "default");
  await app.send("default");
  await app.sees(completed(3));
  await action("use", added);
  await app.send(added);
  await app.sees(completed(4));
  const before = resumes().length;
  await login(added);
  await app.send(added);
  await app.sees(completed(5));
  expect(resumes().length).toBeGreaterThan(before);
  await action("use", "default");
  const previous = resumes().length;
  await action("remove", added);
  expect(resumes().slice(previous)).toEqual([]);
  await app.sees(completed(5));
  await app.send("default");
  await app.sees(completed(6));
  await app.stop();
  await app.sees([...completed(6), closed], "TERMINATED");
}, 90_000);

it("continues on Default after the added account hits a limit; subsequent events still arrive", async () => {
  const added = await login();
  const app = await open(false);
  await app.send("default");
  await app.sees(pair);
  await action("use", added);
  state.set("codex-turn", "holdLimit");
  state.set("release-limit", "complete");
  const failed = [...pair, "TURN_STARTED", "ERROR"];
  try {
    await app.send(added);
    await app.sees(failed, "FAILED");
  } finally { state.set("codex-turn", "complete"); }
  const page = await rest(pagePath + "/agent-conversations/" + encodeURIComponent(app.bindingId) + "?version=2");
  const failure = page.entries.find((entry: {kind: string}) => entry.kind === "TURN_FAILURE");
  expect(failure.failure.continuable).toBe(true);
  await action("use", "default");
  const index = turns().length;
  expect(await call("continueTurn", { address: app.address, turnId: failure.turnId })).toMatchObject({ outcome: "ACCEPTED" });
  await app.sees([...failed, ...pair]); // a failed run that works again is attached again (autobyteus-97)
  app.expectNext(index, "default");
  await app.send("default");
  await app.sees([...failed, ...completed(2)]);
  await app.stop();
  await app.sees([...failed, ...completed(2), closed], "TERMINATED");
}, 60_000);

it.each(["stop", "subscribe", "send"])("%s waits for the replacement that a Switch is still starting", async operation => {
  const added = await login();
  const app = await open(false);
  await app.send("default");
  await app.sees(pair);
  const before = startCount();
  holdStart();
  const switching = action("use", added);
  try {
    await startEntered(before);
    let done = false;
    const requests = { stop: () => app.stop(), subscribe: () => app.watch("late"), send: () => app.send(added) };
    const request = requests[operation as keyof typeof requests]().then(() => { done = true; });
    await pause(700);
    expect(done).toBe(false);
    releaseStart();
    await request;
  } finally { releaseStart(); await switching; }
  if (operation === "subscribe") {
    await app.send(added);
    await app.sees(pair, "ATTACHED", "late");
  }
  const turnsMade = operation === "stop" ? 1 : 2;
  if (operation !== "stop") {
    await app.sees(completed(turnsMade));
    await app.stop();
  }
  await app.sees([...completed(turnsMade), closed], "TERMINATED");
  const { AgentRunManager } = await import("../../../../src/agent-execution/services/agent-run-manager.js");
  expect(AgentRunManager.getInstance().listActiveRuns()).not.toContain(app.agentRunId);
}, 60_000);

it("a failed start during Switch ends the binding; the Switch stands, and the binding can be reopened", async () => {
  const added = await login();
  const app = await open(false);
  await app.send("default");
  await app.sees(pair);
  state.set("codex-start", "fail");
  try {
    await action("use", added);
    await app.sees([...pair, closed], "TERMINATED");
  } finally { state.set("codex-start", ""); }
  expect((await row()).accounts.find(account => account.active)!.id).toBe(added);
  expect(await call("reopen", { bindingId: app.bindingId })).toBe("ATTACHED");
  await app.watch("reopened");
  await app.send(added);
  await app.sees(pair, "ATTACHED", "reopened");
  await app.stop();
}, 60_000);

it.each([false, true])("Switch stops a working agent; its next message is handed over (Team: %s)", async team => {
  const added = await login();
  const app = await open(team);
  await app.send("default");
  await app.sees(completed(1));
  state.set("codex-turn", "inProgress");
  try { await app.send("default"); } finally { state.set("codex-turn", "complete"); }
  await action("use", added);
  const interrupted = [...pair, "TURN_STARTED", "TURN_INTERRUPTED"];
  await app.sees(interrupted);
  await app.send(added);
  await app.sees([...interrupted, ...pair]);
  await app.stop();
}, 60_000);

it("a Switch while an agent is being launched: its first message arrives once, on the account in use at the end", async () => {
  const added = await login();
  const before = startCount();
  holdStart();
  const opening = open(false);
  try {
    await startEntered(before);
    await action("use", added);
  } finally { releaseStart(); }
  const app = await opening;
  await app.send(added);
  await app.sees(pair);
  await app.stop();
}, 60_000);

it.each(others.flatMap((other) => [{ ...other, team: false }, { ...other, team: true }]))(
  "$cli chosen in the application's setup: there, and back while it works (Team: $team)", async ({ team, ...other }) => {
    runtime = other;
    const saved = { runtimeKind: other.kind, llmModelIdentifier: other.model };
    await rest(setupPath + (team ? "probeTeam" : "probeAgent"),
      { launchOverride: team ? { kind: "AGENT_TEAM", defaults: saved, memberProfiles: [] } : { kind: "AGENT", ...saved } }, "PUT");
    try {
      await until(async () => (await row()).accounts[0]?.state === "SIGNED_IN", other.cli + " ready");
      const added = await login();
      const app = await open(team);
      await app.send("default");
      await app.sees(completed(1));
      await action("use", added);
      await app.send(added);
      await app.send(added);
      await app.sees(completed(3));
      state.set(other.cli + "-turn", "inProgress");
      try { await app.send(added); } finally { state.set(other.cli + "-turn", "complete"); }
      await action("use", "default");
      const interrupted = [...completed(3), "TURN_STARTED", "TURN_INTERRUPTED"];
      await app.sees(interrupted);
      await app.send("default");
      await app.sees([...interrupted, ...pair]);
      await action("remove", added);
      await app.send("default");
      await app.sees([...interrupted, ...completed(2)]);
      await app.stop();
    } finally {
      await rest(setupPath + (team ? "probeTeam" : "probeAgent"), undefined, "DELETE");
      runtime = CODEX;
    }
  }, 90_000);
