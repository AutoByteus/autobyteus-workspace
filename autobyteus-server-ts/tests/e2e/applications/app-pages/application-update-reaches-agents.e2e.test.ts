/**
 * Updated instructions and members reach the agents without a restart of AutoByteus, through the BUILT Studio server
 * (autobyteus-87). An invented application is replaced by newer package files while the node runs, and a team of the
 * user's own is edited:
 * - AC-002, AC-004 (live): a member added to a running team that the application shares with the user (the only kind that
 *   can be edited while it runs), while the page listens to the whole team, is heard, and the lead is told.
 * - AC-001, AC-002, AC-004: replaced while it runs, the application is stopped with its agents and stays stopped; after
 *   Enter, reopened and new conversations get the new team and agent texts, the history is kept, the new member answers,
 *   the member that left is refused with the existing reason, the binding lists the current members and the lead is told.
 *   A member that returns has its history. An older version gives its older texts.
 * - AC-003: replaced while a turn is held open, the turn is stopped; another application is not touched.
 * - AC-002 (not running): after a restart of the node, the application not entered, its open conversations of a team and
 *   of a single agent continue on the new version, still open, the application neither marked nor started, no
 *   `RUN_TERMINATED`.
 * - AC-005: the user's own team, edited: new and continued runs use the new texts, also one member stopped alone in an
 *   open team; what runs keeps its texts until then.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, real application workers, the configuration
 * fixture package (`buildConfigurationProbePackage`) and the AutoByteus runtime over a stand-in OpenAI-compatible
 * endpoint in this process, which records what each model request was given; the rules a member is told are read from
 * its own `get_handoff_rules` call. No account, no key, no outside request.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-update-reaches-agents.e2e.test.ts --no-watch
 */
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { encodeApplicationAgentTargetUrl } from "@autobyteus/application-sdk-contracts";
import { create } from "tar";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Json = Record<string, any>;

const WAIT_MS = 90_000;
const BYSTANDER_APPLICATION_ID = "bystander-probe";
/** What an application is told for a member address its binding does not have (`INVALID_TARGET`). */
const NOT_IN_TEAM = "The application agent target is invalid.";
/** The members each version of the application's team has besides its lead, `probe`. The first is named in its rule. */
const VERSION_MEMBERS: Record<number, readonly string[]> = {
  1: ["helper"], 2: ["checker"], 3: ["checker", "helper"], 4: ["checker", "helper"], 5: ["checker", "helper"],
};
/** The application's backend with what the test asks of it, over the fixture's own entry. */
const BACKEND_ENTRY = `import base from "./fixture-entry.mjs";
export default { ...base, queries: { ...base.queries,
  bindings: async (_input, context) => (await context.agentExecution.list()).map((b) => ({ bindingId: b.bindingId, launchRequestId: b.launchRequestId, status: b.status, runtime: b.runtime })),
  reopen: async (input, context) => ({ status: (await context.agentExecution.reopen(input.bindingId)).status }),
  sendToMember: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; } catch (error) { return { error: error.message }; } },
  launchSharedTeam: async (input, context) => {
    const binding = await context.agentExecution.startAgentTeam({ launchRequestId: input.launchRequestId, executionResourceRef: { source: "shared", kind: "AGENT_TEAM", definitionId: input.definitionId }, launch: { kind: "AGENT_TEAM", mode: "preset", launchPreset: input.preset }, initialInput: { text: input.text } });
    return { bindingId: binding.bindingId };
  },
} };`;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = WAIT_MS): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = await read();
    if (accept(last)) return last;
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${label}; last value: ${JSON.stringify(last)?.slice(0, 1500)}`);
};
const processAlive = (pid: number): boolean => {
  try { process.kill(pid, 0); return true; } catch { return false; }
};

/** One request a model got: its last user text, how many user texts it carried, its system prompt, a tool's answer. */
type ModelRequest = { lastUser: string; userMessages: number; system: string; toolResult: string | null; aborted: boolean };
const modelRequests: ModelRequest[] = [];
const textOf = (message: Json): string => typeof message.content === "string" ? message.content : JSON.stringify(message.content ?? null);
/**
 * The model: answers "OK." at once. An input that says HOLD_MODEL stays open until it is cut off; one that says ASK_RULES
 * makes it call `get_handoff_rules` first, so that what the tool answers is recorded.
 */
const standIn = http.createServer(async (request, response) => {
  if (request.method === "GET") {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify({ models: [{ key: "stand-in-model", max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }] }] }));
    return;
  }
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const body = JSON.parse(raw) as Json;
  const messages = (body.messages ?? []) as Json[];
  const users = messages.filter((message) => message.role === "user");
  const seen: ModelRequest = {
    lastUser: users.length ? textOf(users.at(-1)!) : "", userMessages: users.length,
    system: messages.filter((message) => message.role === "system").map(textOf).join("\n"),
    toolResult: messages.at(-1)?.role === "tool" ? textOf(messages.at(-1)!) : null, aborted: false,
  };
  modelRequests.push(seen);
  response.writeHead(200, { "content-type": "text/event-stream" });
  if (seen.lastUser.includes("HOLD_MODEL")) {
    response.on("close", () => { seen.aborted = true; });
    response.flushHeaders();
    return;
  }
  const chunk = (delta: Json, finish: string | null) => JSON.stringify({ id: `s-${modelRequests.length}`, object: "chat.completion.chunk", created: 1,
    model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  const callsTool = messages.at(-1)?.role === "user" && seen.lastUser.includes("ASK_RULES");
  const answer = callsTool
    ? [chunk({ role: "assistant", content: null, tool_calls: [{ index: 0, id: `call_${randomUUID().slice(0, 8)}`, type: "function",
      function: { name: "get_handoff_rules", arguments: "{}" } }] }, null), chunk({}, "tool_calls")]
    : [chunk({ role: "assistant", content: "OK." }, null), chunk({}, "stop")];
  response.end(`${answer.map((data) => `data: ${data}\n\n`).join("")}data: [DONE]\n\n`);
});

/** What the model was given with the input that carries `mark`. */
const given = async (mark: string) => {
  const request = await waitUntil(`the model asked: ${mark}`, () => modelRequests.find((entry) => entry.lastUser.includes(mark)), Boolean);
  const all = (pattern: RegExp): string | null => [...new Set([...request!.system.matchAll(pattern)].map((match) => match[0]))].join() || null;
  return {
    team: all(/TEAM-TEXT-V\d|OWN-TEAM-[A-Z]+/g), agent: all(/(?:LEAD|SOLO)-TEXT-V\d|OWN-LEAD-[A-Z]+/g),
    userMessages: request!.userMessages, toldOfChange: request!.lastUser.includes("Your team changed"),
  };
};
let marks = 0;
const nextMark = () => `MARK-${++marks}.`;

describe("an application replaced, and a team edited, reach their agents without a restart (autobyteus-87)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-update-agents-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "aua-")));
  const versions: Record<number, string> = {};
  let server: RunningServer;
  let port = 0;
  let model = "";
  let applicationId = "";
  let bystanderId = "";
  let team: Json = {};
  let agent: Json = {};
  let quiet: Json = {};
  let checkerRunId = "";
  const workspace = path.join(owned, "workspace");

  const graphql = async (query: string, variables: Json = {}): Promise<Json> => {
    const response = await fetch(`${server.serverUrl}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  };
  const rest = async (method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> => {
    const response = await fetch(`${server.serverUrl}/rest${route}`, {
      method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  const appRoute = (id: string) => `/applications/${encodeURIComponent(id)}`;
  const engineState = async (id: string): Promise<string> => (await rest("GET", `${appRoute(id)}/backend/status`)).body.state as string;
  const enter = async (id: string): Promise<void> => {
    const entered = await rest("POST", `${appRoute(id)}/backend/ensure-ready`);
    expect(entered.body.state, JSON.stringify(entered.body)).toBe("ready");
  };
  const pagePathOf = async (id: string): Promise<string> => (await rest("GET", `${appRoute(id)}/page`)).body.pagePath as string;
  const pageQuery = async (id: string, name: string, input: unknown = {}): Promise<any> => {
    const answer = await rest("POST", `${await pagePathOf(id)}/backend/queries/${name}`, { input });
    expect(answer.status, `${name}: ${JSON.stringify(answer.body)}`).toBe(200);
    return answer.body.result ?? answer.body;
  };
  const socket = (route: string) => new WebSocket(`${server.serverUrl.replace("http", "ws")}${route}`, { headers: { authorization: `Bearer ${server.ownerCredential}` } });
  /** The applications the node says the user stopped: the first message of the running feed. */
  const stoppedApplicationIds = async (): Promise<string[]> => {
    const feed = socket("/ws/applications/running");
    const first = await new Promise<Json>((resolve, reject) => {
      feed.once("message", (data) => resolve(JSON.parse(String(data)) as Json));
      feed.once("error", reject);
    });
    feed.close();
    return first.payload.stoppedApplicationIds as string[];
  };
  /** The application's stored conversations and events, read without starting it. */
  const stored = () => {
    const database = new DatabaseSync(path.join(runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "db", "platform.sqlite"), { readOnly: true });
    try {
      const rows = database.prepare("SELECT binding_id, status FROM __autobyteus_run_bindings").all() as Array<{ binding_id: string; status: string }>;
      const events = database.prepare("SELECT family FROM __autobyteus_execution_event_journal").all() as Array<{ family: string }>;
      return {
        status: (bindingId: string) => rows.find((row) => row.binding_id === bindingId)?.status,
        terminated: events.filter((event) => event.family === "RUN_TERMINATED").length,
      };
    } finally { database.close(); }
  };

  /** Version `v` of the application: marked team, lead and single-agent instructions, the version's members and rule. */
  const buildVersion = async (v: number): Promise<string> => {
    const built = buildConfigurationProbePackage({ destination: path.join(owned, `v${v}`), agent: true, job: true });
    const teamRoot = path.join(built.applicationRoot, "agent-teams", "probe-team");
    const append = (file: string, text: string) => fs.appendFileSync(file, `\n${text}\n`);
    append(path.join(teamRoot, "team.md"), `TEAM-TEXT-V${v}`);
    append(path.join(teamRoot, "agents", "probe", "agent.md"), `LEAD-TEXT-V${v}`);
    append(path.join(built.applicationRoot, "agents", "probe-solo", "agent.md"), `SOLO-TEXT-V${v}`);
    const configPath = path.join(teamRoot, "team-config.json");
    const config = JSON.parse(fs.readFileSync(configPath, "utf8")) as Json;
    const members = VERSION_MEMBERS[v]!;
    for (const name of members) {
      (config.members as Json[]).push({ memberName: name, ref: name, refScope: "team_local" });
      const folder = path.join(teamRoot, "agents", name);
      fs.cpSync(path.join(teamRoot, "agents", "probe"), folder, { recursive: true });
      const definition = path.join(folder, "agent.md");
      fs.writeFileSync(definition, fs.readFileSync(definition, "utf8").replace("name: Probe Agent", `name: ${name} agent`));
    }
    config.handoffs = [{ from: "/probe", to: `/${members[0]}`, rules: [`RULE-V${v}: ask the ${members[0]}.`] }];
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "fixture-entry.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), BACKEND_ENTRY);
    const file = path.join(owned, `probe-${v}.tar.gz`);
    await create({ file, gzip: true, cwd: built.packageRoot, portable: true }, ["applications"]);
    return file;
  };
  const install = (source: string, replace: boolean) => graphql(
    "mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
    { input: { sourceKind: "LOCAL_PATH", source, acceptUncheckedFile: true, replace } });
  const configure = async (id: string): Promise<void> => {
    const launch = { runtimeKind: "autobyteus", llmModelIdentifier: model };
    for (const [slot, launchOverride] of [["probeTeam", { kind: "AGENT_TEAM", defaults: launch, memberProfiles: [] }], ["probeAgent", { kind: "AGENT", ...launch }]] as const) {
      const saved = await rest("PUT", `${appRoute(id)}/execution-resource-configurations/${slot}`, { launchOverride });
      if (slot === "probeTeam" || id === applicationId) expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    }
  };

  const startTeam = async (id: string) => {
    const mark = nextMark();
    const run = await pageQuery(applicationId, "launchProbeRun", { launchRequestId: id, text: `Hello ${mark}` }) as Json;
    return { run, got: await given(mark) };
  };
  const startAgent = async (id: string) => {
    const mark = nextMark();
    const run = await pageQuery(applicationId, "launchProbeAgentRun", { launchRequestId: id, text: `Hello ${mark}` }) as Json;
    return { run, got: await given(mark) };
  };
  const send = (bindingId: string, memberAddress: string | null, text: string) => pageQuery(applicationId, "sendToMember", { bindingId, memberAddress, text });
  const say = async (bindingId: string, memberAddress: string | null = null) => {
    const mark = nextMark();
    expect(await send(bindingId, memberAddress, `Hello ${mark}`)).toEqual({ sent: true });
    const got = await given(mark);
    await sleep(500);
    return got;
  };
  /** What `get_handoff_rules` answers the team's lead now: the version's marked rule and the member it names. */
  const rulesTold = async (bindingId: string): Promise<{ rule: string | null; to: string | null }> => {
    const mark = nextMark();
    expect(await send(bindingId, null, `ASK_RULES ${mark}`)).toEqual({ sent: true });
    const { toolResult } = (await waitUntil("the rules the lead is told",
      () => modelRequests.find((entry) => entry.lastUser.includes(mark) && entry.toolResult !== null), Boolean))!;
    await sleep(500);
    const all = (pattern: RegExp): string | null => [...new Set([...toolResult!.matchAll(pattern)].map((match) => match[0]))].join() || null;
    return { rule: all(/RULE-V\d/g), to: all(/\/(?:helper|checker)\b/g) };
  };
  const createAgent = async (name: string, instructions: string): Promise<string> => (await graphql(
    "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name, role: "assistant", description: name, instructions, toolNames: [] } })).createAgentDefinition.id as string;
  const reopen = (bindingId: string) => pageQuery(applicationId, "reopen", { bindingId }) as Promise<Json>;
  const bindingOf = async (bindingId: string): Promise<Json> =>
    ((await pageQuery(applicationId, "bindings")) as Json[]).find((entry) => entry.bindingId === bindingId)!;
  const membersOf = async (bindingId: string): Promise<string[]> =>
    ((await bindingOf(bindingId)).runtime.members as Json[]).map((member) => member.memberAddress as string).sort();

  const startServer = async (): Promise<void> => {
    server = await startBuiltTestServer({
      runtimeRoot, port, timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(owned, "home"), OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: `http://127.0.0.1:${(standIn.address() as AddressInfo).port}`,
      }),
    });
    await graphql("mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}", { p: "LMSTUDIO", r: "autobyteus" });
    const catalog = await graphql("query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}", { r: "autobyteus" });
    model = (catalog.providerModelCatalogSnapshots as Json[]).flatMap((entry) => entry.llmModels as Json[])
      .map((entry) => entry.modelIdentifier as string).find((identifier) => identifier.startsWith("stand-in-model"))!;
  };

  beforeAll(async () => {
    fs.mkdirSync(path.join(owned, "home"));
    fs.mkdirSync(workspace);
    await new Promise<void>((resolve) => standIn.listen(0, "127.0.0.1", resolve));
    for (const v of [1, 2, 3, 4, 5]) versions[v] = await buildVersion(v);
    port = await reserveLoopbackPort();
    await startServer();
    await install(versions[1]!, false);
    const bystander = buildConfigurationProbePackage({ destination: path.join(owned, "bystander"), applicationId: BYSTANDER_APPLICATION_ID, job: true });
    await install(bystander.packageRoot, false);
    const applications = (await graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[];
    applicationId = applications.find((entry) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
    bystanderId = applications.find((entry) => entry.localApplicationId === BYSTANDER_APPLICATION_ID)!.id as string;
    await configure(applicationId);
    await configure(bystanderId);
  }, 420_000);

  afterAll(async () => {
    if (server && server.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    standIn.closeAllConnections();
    standIn.close();
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(owned, { recursive: true, force: true });
  }, 60_000);

  it("AC-004 a member added while a page listens to the whole team answers, and the page is shown the answer", async () => {
    await enter(applicationId);
    team = (await startTeam("T1")).run;
    agent = (await startAgent("A1")).run;
    quiet = await pageQuery(applicationId, "launchProbeRun", { launchRequestId: "T0", deferInput: true }) as Json;
    expect(await say(team.bindingId, "/helper")).toMatchObject({ team: "TEAM-TEXT-V1", userMessages: 1 });
    expect(await rulesTold(team.bindingId)).toEqual({ rule: "RULE-V1", to: "/helper" });

    // Only a team the application shares with the user can be edited while its conversation runs.
    const [lead, scribe] = [await createAgent("Crew lead", "CREW-LEAD"), await createAgent("Crew scribe", "CREW-SCRIBE")];
    const nodes = [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "scribe", ref: scribe, refScope: "SHARED" }];
    const definitionId = (await graphql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}",
      { input: { name: "Crew", description: "Crew", instructions: "CREW-TEXT", coordinatorMemberName: "lead", nodes } })).createAgentTeamDefinition.id as string;
    const mark = nextMark();
    const crew = await pageQuery(applicationId, "launchSharedTeam", { launchRequestId: "C1", definitionId, text: `Hello ${mark}`,
      preset: { workspaceRootPath: workspace, runtimeKind: "autobyteus", llmModelIdentifier: model, autoExecuteTools: true } }) as Json;
    await given(mark);
    await sleep(500);

    const page = socket(`/ws${await pagePathOf(applicationId)}/agent-communication${encodeApplicationAgentTargetUrl({ bindingId: crew.bindingId, memberAddress: null })}`);
    const frames: Json[] = [];
    page.on("message", (data) => { frames.push(JSON.parse(String(data)) as Json); });
    await waitUntil("the page's stream ready", () => frames, (list) => list.some((frame) => frame.type === "READY"));

    const { revision } = ((await graphql("{ agentTeamDefinitions { id revision } }")).agentTeamDefinitions as Json[]).find((entry) => entry.id === definitionId)!;
    await graphql("mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id}}",
      { input: { id: definitionId, expectedRevision: revision, nodes: [...nodes, { memberName: "reviewer", ref: scribe, refScope: "SHARED" }] } });
    await waitUntil("the binding lists the new member", () => membersOf(crew.bindingId), (members) => members.includes("/reviewer"));
    const reviewerRunId = ((await bindingOf(crew.bindingId)).runtime.members as Json[]).find((member) => member.memberAddress === "/reviewer")!.agentRunId;
    await say(crew.bindingId, "/reviewer");
    const heard = await waitUntil("the new member's answer at the page",
      () => frames.filter((frame) => frame.type === "EVENT" && frame.event.producer.agentRunId === reviewerRunId).map((frame) => frame.event),
      (events) => events.some((event) => event.event.type === "TURN_COMPLETED"));
    expect(heard.some((event) => event.event.type === "TEXT_DELTA" && event.event.delta.includes("OK."))).toBe(true);
    expect(heard[0]!.producer.displayName).toBe("reviewer");
    expect(await say(crew.bindingId)).toMatchObject({ toldOfChange: true, userMessages: 2 });
    page.close();
  }, 180_000);

  it("AC-001, AC-002, AC-004 replaced while it runs, it is stopped and stays stopped; after Enter old and new conversations use the new version", async () => {
    await install(versions[2]!, true);
    expect(await engineState(applicationId)).not.toBe("ready");
    expect(await stoppedApplicationIds()).toContain(applicationId);
    for (const run of [team, agent, quiet]) expect(stored().status(run.bindingId)).toBe("TERMINATED");

    await enter(applicationId);
    for (const run of [team, agent, quiet]) expect(await reopen(run.bindingId)).toEqual({ status: "ATTACHED" });
    expect(await say(team.bindingId)).toMatchObject({
      team: "TEAM-TEXT-V2", agent: "LEAD-TEXT-V2", userMessages: 3, toldOfChange: true,
    });
    expect(await rulesTold(team.bindingId)).toEqual({ rule: "RULE-V2", to: "/checker" });
    expect(await say(quiet.bindingId)).toMatchObject({ team: "TEAM-TEXT-V2", agent: "LEAD-TEXT-V2", userMessages: 1 });
    expect(await say(agent.bindingId)).toMatchObject({ agent: "SOLO-TEXT-V2", userMessages: 2 });
    expect(await membersOf(team.bindingId)).toEqual(["/checker", "/probe"]);
    expect(await say(team.bindingId, "/checker")).toMatchObject({ team: "TEAM-TEXT-V2", userMessages: 1 });
    checkerRunId = ((await bindingOf(team.bindingId)).runtime.members as Json[]).find((member) => member.memberAddress === "/checker")!.agentRunId as string;
    expect(await send(team.bindingId, "/helper", "Are you there?")).toEqual({ error: NOT_IN_TEAM });
    const started = await startTeam("T2");
    expect(started.got).toMatchObject({ team: "TEAM-TEXT-V2", agent: "LEAD-TEXT-V2" });
    expect(await membersOf(started.run.bindingId)).toEqual(["/checker", "/probe"]);
    expect((await startAgent("A2")).got).toMatchObject({ agent: "SOLO-TEXT-V2" });
  }, 240_000);

  it("AC-004 a member that returns in a later version has its history", async () => {
    await install(versions[3]!, true);
    await enter(applicationId);
    for (const run of [team, agent]) await reopen(run.bindingId);
    expect(await say(team.bindingId)).toMatchObject({ team: "TEAM-TEXT-V3", agent: "LEAD-TEXT-V3", toldOfChange: true });
    expect(await rulesTold(team.bindingId)).toEqual({ rule: "RULE-V3", to: "/checker" });
    expect(await membersOf(team.bindingId)).toEqual(["/checker", "/helper", "/probe"]);
    expect(await say(team.bindingId, "/helper")).toMatchObject({ team: "TEAM-TEXT-V3", userMessages: 2 });
    expect(await say(team.bindingId, "/checker")).toMatchObject({ team: "TEAM-TEXT-V3", userMessages: 2 });
    expect(((await bindingOf(team.bindingId)).runtime.members as Json[]).find((member) => member.memberAddress === "/checker")!.agentRunId).toBe(checkerRunId);
  }, 240_000);

  it("AC-003 replaced while a turn is held open, the turn is stopped and another application is not touched", async () => {
    await enter(bystanderId);
    await pageQuery(bystanderId, "launchProbeRun", { launchRequestId: "B1", text: `Hello ${nextMark()}` });
    const bystander = (await pageQuery(bystanderId, "jobStatus")) as Json;
    const worker = (await pageQuery(applicationId, "jobStatus")) as Json;
    const held = `HOLD_MODEL ${nextMark()}`;
    expect(await send(team.bindingId, null, held)).toEqual({ sent: true });
    const request = await waitUntil("the held turn", () => modelRequests.find((entry) => entry.lastUser.includes(held)), Boolean);
    expect(request!.aborted).toBe(false);

    await install(versions[4]!, true);
    await waitUntil("the held model request cut off", () => request!.aborted, Boolean, 30_000);
    await waitUntil("the application's program gone", () => processAlive(worker.pid as number), (alive) => !alive, 30_000);
    expect(processAlive(bystander.pid as number)).toBe(true);
    expect(await engineState(bystanderId)).toBe("ready");
    expect(await stoppedApplicationIds()).not.toContain(bystanderId);
    expect(stored().status(team.bindingId)).toBe("TERMINATED");

    await enter(applicationId);
    for (const run of [team, agent]) await reopen(run.bindingId);
    expect(await say(team.bindingId)).toMatchObject({ team: "TEAM-TEXT-V4", agent: "LEAD-TEXT-V4" });
    expect(await say(agent.bindingId)).toMatchObject({ agent: "SOLO-TEXT-V4" });
  }, 240_000);

  it("AC-002 not running after a restart of the node, its open conversations continue on the new version, still open, without a stop", async () => {
    await server.stop();
    await startServer();
    expect(await engineState(applicationId)).not.toBe("ready");
    const before = stored();
    for (const run of [team, agent]) expect(before.status(run.bindingId)).toBe("ATTACHED");

    await install(versions[5]!, true);
    const after = stored();
    for (const run of [team, agent]) expect(after.status(run.bindingId)).toBe("ATTACHED");
    expect(after.terminated).toBe(before.terminated);
    expect(await engineState(applicationId)).not.toBe("ready");
    expect(await stoppedApplicationIds()).not.toContain(applicationId);

    await enter(applicationId);
    const teamTurns = modelRequests.filter((entry) => entry.system.includes("LEAD-TEXT-V4")).at(-1)!.userMessages;
    expect(await say(team.bindingId)).toMatchObject({ team: "TEAM-TEXT-V5", agent: "LEAD-TEXT-V5" });
    expect(await rulesTold(team.bindingId)).toEqual({ rule: "RULE-V5", to: "/checker" });
    expect(modelRequests.filter((entry) => entry.system.includes("LEAD-TEXT-V5")).at(-1)!.userMessages).toBeGreaterThan(teamTurns);
    expect(await say(agent.bindingId)).toMatchObject({ agent: "SOLO-TEXT-V5" });
    expect(stored().terminated).toBe(before.terminated);
  }, 420_000);

  it("AC-001 an older version installed over it gives the older texts and members", async () => {
    await install(versions[1]!, true);
    await enter(applicationId);
    for (const run of [team, agent]) await reopen(run.bindingId);
    expect(await say(team.bindingId)).toMatchObject({ team: "TEAM-TEXT-V1", agent: "LEAD-TEXT-V1", toldOfChange: true });
    expect(await rulesTold(team.bindingId)).toEqual({ rule: "RULE-V1", to: "/helper" });
    expect(await say(agent.bindingId)).toMatchObject({ agent: "SOLO-TEXT-V1" });
    expect(await membersOf(team.bindingId)).toEqual(["/helper", "/probe"]);
  }, 240_000);

  it("AC-005 the user's own team, edited: new and continued runs use the new texts, also a member stopped alone; what runs keeps them", async () => {
    const lead = await createAgent("Own lead", "OWN-LEAD-ONE");
    const scribe = await createAgent("Own scribe", "OWN-LEAD-ONE");
    const ownTeam = (await graphql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
      name: "Own team", description: "Own", instructions: "OWN-TEAM-ONE", coordinatorMemberName: "lead",
      nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "scribe", ref: scribe, refScope: "SHARED" }],
    } })).createAgentTeamDefinition.id as string;
    const launch = { workspaceRootPath: workspace, runtimeKind: "autobyteus", llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true };
    const startOwn = async (): Promise<string> => {
      const created = (await graphql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: {
        teamDefinitionId: ownTeam, teamConfigs: [{ teamAddress: "/", ...launch }],
        memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...launch }, { memberAddress: "/scribe", agentDefinitionId: scribe, ...launch }],
      } })).createAgentTeamRun as Json;
      expect(created.success, created.message).toBe(true);
      return created.teamRunId as string;
    };
    const memberRunId = (teamRunId: string, address: string): string => (JSON.parse(fs.readFileSync(
      path.join(runtimeRoot, "memory", "agent_teams", teamRunId, "team_run_execution_tree.json"), "utf8")) as Json)
      .rootTeam.members.find((member: Json) => member.address === address).agentRunId as string;
    const sayOwn = async (teamRunId: string, address = "/lead") => {
      const mark = nextMark();
      const stream = socket(`/ws/agent-team/${teamRunId}`);
      const frames: string[] = [];
      stream.on("message", (data) => { frames.push(String(data)); });
      await waitUntil("the team stream", () => frames, (list) => list.some((frame) => frame.includes("TEAM_EXECUTION_VIEW_SNAPSHOT")));
      const id = `e2e-${randomUUID()}`;
      stream.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { message_id: id, dedupe_key: `agent_run_input:e2e:${id}`,
        context_file_paths: [], image_urls: [], agent_run_id: memberRunId(teamRunId, address), content: `Hello ${mark}` } }));
      const got = await given(mark);
      await sleep(500);
      stream.close();
      return { team: got.team, agent: got.agent, userMessages: got.userMessages };
    };

    const first = await startOwn();
    expect(await sayOwn(first)).toMatchObject({ team: "OWN-TEAM-ONE", agent: "OWN-LEAD-ONE" });
    expect(await sayOwn(first, "/scribe")).toMatchObject({ team: "OWN-TEAM-ONE", agent: "OWN-LEAD-ONE" });

    const revision = ((await graphql("{ agentTeamDefinitions { id revision } }")).agentTeamDefinitions as Json[]).find((entry) => entry.id === ownTeam)!.revision;
    await graphql("mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id}}",
      { input: { id: ownTeam, expectedRevision: revision, instructions: "OWN-TEAM-TWO" } });
    for (const id of [lead, scribe]) {
      await graphql("mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){id}}", { input: { id, instructions: "OWN-LEAD-TWO" } });
    }
    expect(await sayOwn(first)).toMatchObject({ team: "OWN-TEAM-ONE", agent: "OWN-LEAD-ONE", userMessages: 2 });
    expect(await sayOwn(await startOwn())).toMatchObject({ team: "OWN-TEAM-TWO", agent: "OWN-LEAD-TWO" });

    const stopScribe = (await graphql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }",
      { id: memberRunId(first, "/scribe") })).terminateAgentRun as Json;
    expect(stopScribe.success, stopScribe.message).toBe(true);
    expect(await sayOwn(first, "/scribe")).toMatchObject({ team: "OWN-TEAM-TWO", agent: "OWN-LEAD-TWO", userMessages: 2 });
    expect(await sayOwn(first)).toMatchObject({ team: "OWN-TEAM-ONE", agent: "OWN-LEAD-ONE" });

    const stopped = (await graphql("mutation($id: String!) { terminateAgentTeamRun(teamRunId: $id) { success message } }", { id: first })).terminateAgentTeamRun as Json;
    expect(stopped.success, stopped.message).toBe(true);
    expect(await sayOwn(first)).toMatchObject({ team: "OWN-TEAM-TWO", agent: "OWN-LEAD-TWO", userMessages: 4 });
  }, 300_000);
});
