/**
 * #498 CR-016. Run after test:integration:prepare, under env -i as in TESTING.md.
 * Studio loads a real application worker. Its SDK subscription stays open during
 * account changes. Only the programs and release servers are stand-ins.
 */
import "reflect-metadata";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../../fixtures/application-configuration/build-package.mjs";
import { createGraphqlClient, fakeRuntimeState, installVendorSourceStub } from "../../helpers/agent-runtimes-e2e-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { startStudioE2eRuntimeServer } from "../../helpers/studio-runtime-test-server.js";
import { openFixtureKeyrings } from "../../helpers/test-keyrings.js";

const fake = await vi.hoisted(async () => {
  const { prepareFakeRuntimes } = await import("../../helpers/agent-runtimes-e2e-harness.js");
  const runtime = prepareFakeRuntimes({ label: "application-account-moves", grokInstalled: false });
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
const pending = new Set();
export default {
  ...app,
  queries: {
    ...app.queries,
    watch: async ({address, label}, {agentExecution}) => {
      const feed = [];
      events.set(label, feed);
      pending.add(label);
      await agentExecution.subscribeEventStream(address, {
        onEvent: async e => { feed.push(e.event.type); },
        onClosed: async c => { feed.push("CLOSED:" + c.reason); },
        onError: async () => { feed.push("ERROR:subscription"); },
      });
      pending.delete(label);
      return true;
    },
    pending: async ({label}) => pending.has(label),
    inspect: async ({bindingId, label}, {agentExecution}) =>
      ({status: (await agentExecution.get(bindingId)).status, events: events.get(label)}),
    send: async ({address, text}, {agentExecution}) => {
      await agentExecution.sendInput({address, input: {text}});
      return true;
    },
    continueTurn: async (input, {agentExecution}) => agentExecution.continueTurn(input),
    stop: async ({bindingId}, {agentExecution}) => {
      pending.add("stop");
      const status = (await agentExecution.terminate(bindingId)).status;
      pending.delete("stop");
      return status;
    },
    reopen: async ({bindingId}, {agentExecution}) => (await agentExecution.reopen(bindingId)).status,
  },
};`;

const kind = "codex_app_server";
const state = fakeRuntimeState(fake.stateDir);
let client: ReturnType<typeof createGraphqlClient>;
let sources: ReturnType<typeof installVendorSourceStub>;
let server: Awaited<ReturnType<typeof startStudioE2eRuntimeServer>>;
let closeKeys: () => Promise<void>;
let pagePath: string;

async function rest(route: string, input?: object) {
  const reply = await sources.realFetch(new URL("/rest" + route, server.mainUrl), {
    method: input ? "POST" : "GET",
    headers: { "content-type": "application/json" },
    body: input ? JSON.stringify(input) : undefined,
  });
  const result = await reply.json() as Record<string, any>;
  if (!reply.ok) throw new Error(reply.status + " " + JSON.stringify(result));
  return result;
}
const call = async (name: string, input: object) => (await rest(pagePath + "/backend/queries/" + name, { input })).result;
const row = async () => (await client.rows())[kind]!;

beforeAll(async () => {
  const pkg = buildConfigurationProbePackage({
    destination: path.join(fake.root, "package"), agent: true, runtimeKind: kind, model: "gpt-5.6-luna",
  });
  const dist = path.join(pkg.applicationRoot, "backend/dist");
  fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "probe.mjs"));
  fs.writeFileSync(path.join(dist, "entry.mjs"), observer);
  state.set("codex-account", "signedIn");
  state.set("codex-track-accounts", "yes");
  state.set("codex-turn", "complete");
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
  expect((await rest(app + "/backend/ensure-ready", {})).state).toBe("ready");
  pagePath = (await rest(app + "/page")).pagePath;
}, 120_000);

afterAll(async () => {
  await server?.fastify.close();
  await closeKeys?.();
  sources?.restore();
  await fake.dispose();
}, 60_000);

async function action(verb: "add" | "use" | "remove", id?: string) {
  const result = await client.post(`mutation($kind:String!${id ? ", $id:String!" : ""}) {
    result:${verb}AgentRuntimeAccount(runtimeKind:$kind${id ? ", accountId:$id" : ""}){code}
  }`, { kind, id });
  expect(result.errors).toBeUndefined();
  expect(result.data.result.code).toBeNull();
}

async function login(accountId?: string) {
  state.set("codex-login", "complete");
  if (accountId) expect(await client.mutate("startAgentRuntimeSignIn", kind, accountId))
    .toMatchObject({ data: { startAgentRuntimeSignIn: { code: null } } });
  else await action("add");
  await until(async () => (await row()).operation?.state !== "RUNNING", "login finished");
  const op = (await row()).operation;
  expect(op?.outcome).toBe(accountId ? "signedIn" : "added");
  return op!.outcomeAccountId!;
}

const lines = (file: string): Array<{account: string; threadId: string}> =>
  (state.read(file) ?? "").split("\n").filter(Boolean).map(line => JSON.parse(line));
const turns = () => lines("turns.jsonl");
const resumes = () => lines("resumes.jsonl");
const closed = "CLOSED:BINDING_ENDED";
const pair = ["TURN_STARTED", "TURN_COMPLETED"];
const completed = (n: number) => Array<string[]>(n).fill(pair).flat();

async function open(team: boolean) {
  const { bindingId, agentRunId } = await call(team ? "launchProbeRun" : "launchProbeAgentRun", {
    launchRequestId: randomUUID(), deferInput: true,
  });
  const address = { bindingId, memberAddress: team ? "/probe" : null };
  const watch = (label: string) => call("watch", { address, label });
  await watch("original");
  const inspect = (label = "original") => call("inspect", { bindingId, label });
  const sees = async (events: string[], status = "ATTACHED", label = "original") => {
    await until(async () => {
      const view = await inspect(label);
      return view.events.length >= events.length && view.status === status;
    }, "binding " + status + " and events " + events.length, 10000);
    expect(await inspect(label)).toEqual({ status, events });
  };
  const post = () => call("send", { address, text: "Parcel " + randomUUID() });
  const thread = turns().length;
  const send = async (account: string) => {
    const index = turns().length;
    await post();
    await until(() => turns().length > index, "new turn");
    expect(turns()[index]).toEqual(expect.objectContaining({ account, threadId: turns()[thread]!.threadId }));
  };
  const stop = async () => expect(await call("stop", { bindingId })).toBe("TERMINATED");
  return { bindingId, agentRunId, address, watch, inspect, sees, post, send, stop };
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
  if (!team) expect(resumes().slice(previous)).toMatchObject([{ account: "default" }]);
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
  await app.sees([...failed, ...pair], "FAILED");
  expect(turns()[index]).toMatchObject({ account: "default", threadId: turns()[index - 1]!.threadId });
  await app.send("default");
  await app.sees([...failed, ...completed(2)], "FAILED");
  await app.stop();
  await app.sees([...failed, ...completed(2), closed], "TERMINATED");
  await action("remove", added);
}, 60_000);

it.each(["stop", "subscribe"])("%s waits for the replacement while the CLI is still resuming", async operation => {
  const added = await login();
  const app = await open(false);
  await app.send("default");
  await app.sees(pair);
  await action("use", added);
  if (operation === "stop") {
    await app.send(added);
    await app.sees(completed(2));
    await action("use", "default");
  }
  const n = resumes().length;
  state.set("release-resume", "wait");
  state.set("codex-resume", "hold");
  const moving = operation === "stop" ? action("remove", added) : app.post();
  // Assert the second request reached the application while the CLI was held,
  // rather than merely winning a race before or after a quick resume.
  const competing = async () => {
    await until(() => resumes().length > n, "CLI entered thread/resume");
    const label = operation === "stop" ? "stop" : "late";
    const job = operation === "stop" ? app.stop() : app.watch(label);
    const started = until(async () => await call("pending", { label }), "request in flight");
    await Promise.race([started, job.then(() => { throw new Error("resolved during resume"); })]);
    state.set("release-resume", "complete");
    await job;
  };
  try { await Promise.all([moving, competing()]); }
  finally {
    state.set("codex-resume", "");
    state.set("release-resume", "complete");
  }
  if (operation === "subscribe") {
    await app.sees(completed(2));
    await app.sees(pair, "ATTACHED", "late");
    await app.stop();
    await action("use", "default");
    await action("remove", added);
  }
  await app.sees([...completed(2), closed], "TERMINATED");
  const { AgentRunManager } = await import("../../../../src/agent-execution/services/agent-run-manager.js");
  expect(AgentRunManager.getInstance().listActiveRuns()).not.toContain(app.agentRunId);
}, 60_000);

it.each(["remove", "input"])("a failed restore during %s ends the binding, but it can be reopened", async point => {
  const added = await login();
  const app = await open(false);
  await app.send("default");
  await app.sees(pair);
  await action("use", added);
  const remove = point === "remove";
  if (remove) {
    await app.send(added);
    await app.sees(completed(2));
    await action("use", "default");
  }
  state.set("codex-resume", "fail");
  try {
    if (remove) await action("remove", added);
    else await expect(app.post()).rejects.toThrow(/not available/);
    await app.sees([...completed(remove ? 2 : 1), closed], "TERMINATED");
  } finally { state.set("codex-resume", ""); }
  expect(await call("reopen", { bindingId: app.bindingId })).toBe("ATTACHED");
  await app.watch("reopened");
  await app.send(remove ? "default" : added);
  await app.sees(pair, "ATTACHED", "reopened");
  await app.stop();
  if (!remove) {
    await action("use", "default");
    await action("remove", added);
  }
}, 60_000);
