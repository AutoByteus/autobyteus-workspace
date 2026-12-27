/**
 * A saved model and an update of the application that changes a team's members, through the BUILT Studio server
 * (autobyteus-98 with autobyteus-87). A waiting switch is for the agent it was saved for:
 * - AC-019: a team conversation is ended by an update that puts another agent at a member's address and adds a member.
 *   A Save for the team then counts the conversation as switched, and after the reopen the replaced, the added and the
 *   unchanged member all answer on the saved model.
 * - AC-018: a team works while another model is saved, and an update then replaces one member's agent. Continued, the
 *   unchanged member answers on the saved model; the new agent starts as any member that joins, not on that Save.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, the application's real worker, the
 * configuration fixture package and the AutoByteus runtime over a stand-in OpenAI-compatible endpoint with three models
 * in this process, which records the model of each request. No account, no key, no outside request.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" pnpm -C autobyteus-server-ts exec \
 *     vitest run tests/e2e/applications/app-pages/application-conversation-switch-across-update.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { create } from "tar";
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
const MODELS = ["model-first", "model-second", "model-third"] as const;
/** The members besides the lead, `probe`: each member's name and the agent it is in that version. */
const MEMBERS: Record<"before" | "after", ReadonlyArray<readonly [member: string, agent: string]>> = {
  before: [["helper", "helper"]],
  after: [["helper", "newcomer"], ["checker", "checker"]],
};
/** The application's backend with what the test asks of it, over the fixture's own entry. */
const BACKEND_ENTRY = `import base from "./fixture-entry.mjs";
export default { ...base, queries: { ...base.queries,
  bindings: async (_input, context) => (await context.agentExecution.list()).map((b) => ({ bindingId: b.bindingId, status: b.status, runtime: b.runtime })),
  reopen: async (input, context) => ({ status: (await context.agentExecution.reopen(input.bindingId)).status }),
  sendToMember: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; } catch (error) { return { error: error.message }; } },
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

/** One request a model got: which model, and its last user text. An input that says HOLD_MODEL stays open. */
const modelRequests: Array<{ model: string; lastUser: string }> = [];
const textOf = (message: Json): string => typeof message.content === "string" ? message.content : JSON.stringify(message.content ?? null);
const standIn = http.createServer(async (request, response) => {
  if (request.method === "GET") {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify({ models: MODELS.map((key) => ({
      key, max_context_length: 32768, loaded_instances: [{ config: { context_length: 32768 } }],
    })) }));
    return;
  }
  let raw = "";
  for await (const chunk of request) raw += chunk;
  const body = JSON.parse(raw) as Json;
  const users = ((body.messages ?? []) as Json[]).filter((message) => message.role === "user");
  const seen = { model: String(body.model), lastUser: users.length ? textOf(users.at(-1)!) : "" };
  modelRequests.push(seen);
  response.writeHead(200, { "content-type": "text/event-stream" });
  if (seen.lastUser.includes("HOLD_MODEL")) {
    response.flushHeaders();
    return;
  }
  const chunk = (delta: Json, finish: string | null) => JSON.stringify({ id: `s-${modelRequests.length}`, object: "chat.completion.chunk", created: 1,
    model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  response.end(`${[chunk({ role: "assistant", content: "OK." }, null), chunk({}, "stop")].map((data) => `data: ${data}\n\n`).join("")}data: [DONE]\n\n`);
});

describe("a saved model reaches the agent it was saved for, across an update that changes a team's members (autobyteus-98)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-switch-update-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "asu-")));
  const versions: Partial<Record<keyof typeof MEMBERS, string>> = {};
  let server: RunningServer;
  let applicationId = "";
  let models: string[] = [];
  let marks = 0;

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
  const appRoute = () => `/applications/${encodeURIComponent(applicationId)}`;
  const enter = async (): Promise<void> => {
    const entered = await rest("POST", `${appRoute()}/backend/ensure-ready`);
    expect(entered.body.state, JSON.stringify(entered.body)).toBe("ready");
  };
  const pageQuery = async (name: string, input: unknown = {}): Promise<any> => {
    const pagePath = (await rest("GET", `${appRoute()}/page`)).body.pagePath as string;
    const answer = await rest("POST", `${pagePath}/backend/queries/${name}`, { input });
    expect(answer.status, `${name}: ${JSON.stringify(answer.body)}`).toBe(200);
    return answer.body.result ?? answer.body;
  };
  /** Saves the model for the team, every member on it, and answers what happened to the conversations there. */
  const save = async (model: string): Promise<Json> => {
    const saved = await rest("PUT", `${appRoute()}/execution-resource-configurations/probeTeam`, { launchOverride: {
      kind: "AGENT_TEAM", defaults: { runtimeKind: "autobyteus", llmModelIdentifier: model }, memberProfiles: [],
    } });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    return saved.body.conversationSwitches as Json;
  };
  /** The members whose switch waits, of every conversation. */
  const waitingFor = (bindingId: string): string[] => {
    const database = new DatabaseSync(path.join(runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "db", "platform.sqlite"), { readOnly: true });
    try {
      return (database.prepare("SELECT member_address FROM __autobyteus_conversation_switches WHERE binding_id = ? ORDER BY member_address")
        .all(bindingId) as Array<{ member_address: string }>).map((row) => row.member_address);
    } finally { database.close(); }
  };
  const membersOf = async (bindingId: string): Promise<string[]> => (((await pageQuery("bindings")) as Json[])
    .find((entry) => entry.bindingId === bindingId)!.runtime.members as Json[]).map((member) => member.memberAddress as string).sort();
  const send = (bindingId: string, memberAddress: string | null, text: string) =>
    pageQuery("sendToMember", { bindingId, memberAddress, text });
  const asked = (mark: string) =>
    waitUntil(`the model asked: ${mark}`, () => modelRequests.find((entry) => entry.lastUser.includes(mark)), Boolean);
  /** Sends to the member (`null`: the lead) and answers which of the test's models it asked. */
  const modelOf = async (bindingId: string, memberAddress: string | null = null): Promise<string | undefined> => {
    const mark = `MARK-${++marks}.`;
    expect(await send(bindingId, memberAddress, `Hello ${mark}`)).toEqual({ sent: true });
    const request = await asked(mark);
    await sleep(500);
    return MODELS.find((key) => request!.model === key);
  };
  const startTeam = async (launchRequestId: string): Promise<string> => {
    const mark = `MARK-${++marks}.`;
    const run = await pageQuery("launchProbeRun", { launchRequestId, text: `Hello ${mark}` }) as Json;
    await asked(mark);
    await sleep(500);
    return run.bindingId as string;
  };

  const buildVersion = async (version: keyof typeof MEMBERS): Promise<string> => {
    const built = buildConfigurationProbePackage({ destination: path.join(owned, version) });
    const teamRoot = path.join(built.applicationRoot, "agent-teams", "probe-team");
    const configPath = path.join(teamRoot, "team-config.json");
    const config = JSON.parse(fs.readFileSync(configPath, "utf8")) as Json;
    for (const [member, agent] of MEMBERS[version]) {
      (config.members as Json[]).push({ memberName: member, ref: agent, refScope: "team_local" });
      const folder = path.join(teamRoot, "agents", agent);
      fs.cpSync(path.join(teamRoot, "agents", "probe"), folder, { recursive: true });
      const definition = path.join(folder, "agent.md");
      fs.writeFileSync(definition, fs.readFileSync(definition, "utf8").replace("name: Probe Agent", `name: ${agent} agent`));
    }
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
    const dist = path.join(built.applicationRoot, "backend", "dist");
    fs.renameSync(path.join(dist, "entry.mjs"), path.join(dist, "fixture-entry.mjs"));
    fs.writeFileSync(path.join(dist, "entry.mjs"), BACKEND_ENTRY);
    const file = path.join(owned, `probe-${version}.tar.gz`);
    await create({ file, gzip: true, cwd: built.packageRoot, portable: true }, ["applications"]);
    return file;
  };
  const install = (version: keyof typeof MEMBERS, replace: boolean) => graphql(
    "mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
    { input: { sourceKind: "LOCAL_PATH", source: versions[version], acceptUncheckedFile: true, replace } });

  beforeAll(async () => {
    fs.mkdirSync(path.join(owned, "home"));
    await new Promise<void>((resolve) => standIn.listen(0, "127.0.0.1", resolve));
    versions.before = await buildVersion("before");
    versions.after = await buildVersion("after");
    server = await startBuiltTestServer({
      runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(owned, "home"), OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: `http://127.0.0.1:${(standIn.address() as AddressInfo).port}`,
      }),
    });
    await graphql("mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}", { p: "LMSTUDIO", r: "autobyteus" });
    const catalog = await graphql("query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}", { r: "autobyteus" });
    const identifiers = (catalog.providerModelCatalogSnapshots as Json[]).flatMap((entry) => entry.llmModels as Json[])
      .map((entry) => entry.modelIdentifier as string);
    models = MODELS.map((key) => identifiers.find((identifier) => identifier.startsWith(`${key}:`))!);
    expect(models.every(Boolean), JSON.stringify(identifiers)).toBe(true);
    await install("before", false);
    const applications = (await graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[];
    applicationId = applications.find((entry) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
    await save(models[0]!);
  }, 420_000);

  afterAll(async () => {
    if (server && server.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    standIn.closeAllConnections();
    standIn.close();
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(owned, { recursive: true, force: true });
  }, 60_000);

  it("AC-019 the agents that join an ended team conversation with its reopen are on the model saved before it", async () => {
    await enter();
    const bindingId = await startTeam("T1");
    expect(await modelOf(bindingId, "/helper")).toBe("model-first");

    await install("after", true);
    await enter();
    expect(await save(models[2]!)).toEqual({ switched: 1, waiting: 0, notSwitched: [] });
    // The lead is switched; the replaced and the added member have yet to join.
    await waitUntil("the switches that wait", () => waitingFor(bindingId), (members) => members.join() === "/checker,/helper");

    expect(await pageQuery("reopen", { bindingId })).toEqual({ status: "ATTACHED" });
    expect(waitingFor(bindingId)).toEqual([]);
    expect(await membersOf(bindingId)).toEqual(["/checker", "/helper", "/probe"]);
    expect(await modelOf(bindingId, "/helper")).toBe("model-third");
    expect(await modelOf(bindingId, "/checker")).toBe("model-third");
    expect(await modelOf(bindingId)).toBe("model-third");
  }, 300_000);

  it("AC-018 a switch that waits while the update replaces a member reaches the unchanged member only", async () => {
    await install("before", true);
    await enter();
    const bindingId = await startTeam("T2");
    expect(await modelOf(bindingId, "/helper")).toBe("model-third");

    for (const memberAddress of [null, "/helper"]) {
      const mark = `HOLD_MODEL MARK-${++marks}.`;
      expect(await send(bindingId, memberAddress, mark)).toEqual({ sent: true });
      await asked(mark);
    }
    expect(await save(models[1]!)).toMatchObject({ waiting: 1, notSwitched: [] });
    expect(waitingFor(bindingId)).toEqual(["/helper", "/probe"]);

    await install("after", true);
    await enter();
    expect(await pageQuery("reopen", { bindingId })).toEqual({ status: "ATTACHED" });

    expect(waitingFor(bindingId)).toEqual([]);
    expect(await modelOf(bindingId)).toBe("model-second");
    // The new agent has its own start: the conversation's first launch, not the Save that was for the agent it replaced.
    expect(await modelOf(bindingId, "/helper")).toBe("model-third");
  }, 300_000);
});
