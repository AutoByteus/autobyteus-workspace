/**
 * A member of an application's team that the user replaces or removes while it works (autobyteus-87, AC-004), on one
 * built Studio server. The application works with a team of the user's own, the only kind he can edit while its
 * conversation runs. The member finishes its turn: its application's tool answers it, the file it publishes reaches the
 * application as that former member's, and the page's Stop for the whole team still reaches it. The model is a stand-in
 * OpenAI-compatible server that holds a member's turn until the team has been edited.
 */
import { randomBytes, randomUUID } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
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
const PUBLISHED_TEXT = "The draft the member finished after it left the team.";
/** What an application is told for a member address its binding does not have (`INVALID_TARGET`). */
const NOT_IN_TEAM = "The application agent target is invalid.";
/** The application's backend: keeps what its tool was called by and what was published to it. */
const BACKEND_ENTRY = `import base from "./fixture-entry.mjs";
const seen = { toolCallers: [], artifacts: [] };
export default { ...base,
  agentToolHandlers: { ...base.agentToolHandlers, search_with_key: async (_input, context) => {
    seen.toolCallers.push(context.caller);
    return { content: [{ type: "text", text: "APP-TOOL-ANSWERED" }] };
  } },
  artifactHandlers: { persisted: async (event, context) => {
    const text = await context.publishedArtifacts.readRevision({ runId: event.runId, revisionId: event.revisionId });
    seen.artifacts.push({ runId: event.runId, path: event.path, producer: event.producer, text,
      members: event.binding.runtime.members, formerMembers: event.binding.runtime.formerMembers ?? [] });
  } },
  queries: { ...base.queries,
    seen: async () => seen,
    artifactsOf: async (input, context) => (await context.publishedArtifacts.list(input.runId)).map((a) => a.path),
    bindings: async (_input, context) => (await context.agentExecution.list()).map((b) => ({ bindingId: b.bindingId, status: b.status, runtime: b.runtime })),
    sendToMember: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress }, input: { text: input.text } }); return { sent: true }; } catch (error) { return { error: error.message }; } },
    launchSharedTeam: async (input, context) => {
      const binding = await context.agentExecution.startAgentTeam({ launchRequestId: input.launchRequestId, executionResourceRef: { source: "shared", kind: "AGENT_TEAM", definitionId: input.definitionId }, launch: { kind: "AGENT_TEAM", mode: "preset", launchPreset: input.preset }, initialInput: { text: input.text } });
      return { bindingId: binding.bindingId };
    },
  },
};`;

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

/** A turn whose first answer is held back until the test releases it. */
type HeldTurn = { asked: boolean; aborted: boolean; release: () => void; released: Promise<void>; toolAnswers: string[]; done: boolean };
const heldTurns = new Map<string, HeldTurn>();
const holdTurn = (mark: string): HeldTurn => {
  let release = () => {};
  const released = new Promise<void>((resolve) => { release = resolve; });
  const turn: HeldTurn = { asked: false, aborted: false, release, released, toolAnswers: [], done: false };
  heldTurns.set(mark, turn);
  return turn;
};

type ModelRequest = { lastUser: string; system: string };
const modelRequests: ModelRequest[] = [];
const textOf = (message: Json): string => typeof message.content === "string" ? message.content : JSON.stringify(message.content ?? null);
/**
 * The model: answers "OK." at once. A turn whose input carries a held mark waits for the release, then calls the
 * application's tool, then publishes `draft.md`, then answers "OK.".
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
  const lastUser = textOf(messages.filter((message) => message.role === "user").at(-1) ?? {});
  modelRequests.push({ lastUser, system: messages.filter((message) => message.role === "system").map(textOf).join("\n") });
  response.writeHead(200, { "content-type": "text/event-stream" });
  const chunk = (delta: Json, finish: string | null) => JSON.stringify({ id: `s-${modelRequests.length}`, object: "chat.completion.chunk",
    created: 1, model: body.model, choices: [{ index: 0, delta, finish_reason: finish }] });
  const end = (chunks: string[]) => response.end(`${chunks.map((data) => `data: ${data}\n\n`).join("")}data: [DONE]\n\n`);
  const say = () => end([chunk({ role: "assistant", content: "OK." }, null), chunk({}, "stop")]);
  const call = (name: string, args: Json) => end([chunk({ role: "assistant", content: null, tool_calls: [{ index: 0,
    id: `call_${randomUUID().slice(0, 8)}`, type: "function", function: { name, arguments: JSON.stringify(args) } }] }, null), chunk({}, "tool_calls")]);

  const held = [...heldTurns].find(([mark]) => lastUser.includes(mark))?.[1];
  if (!held) return say();
  const last = messages.at(-1)!;
  if (last.role !== "tool") {
    held.asked = true;
    response.on("close", () => { if (!response.writableEnded) held.aborted = true; });
    response.flushHeaders();
    await held.released;
    return call("search_with_key", {});
  }
  held.toolAnswers.push(textOf(last));
  const called = messages.filter((message) => message.role === "assistant" && message.tool_calls?.length).at(-1)?.tool_calls[0].function.name;
  if (called === "search_with_key") return call("publish_artifacts", { artifacts: [{ path: "draft.md" }] });
  held.done = true;
  return say();
});

let marks = 0;
const nextMark = () => `MARK-${++marks}.`;

describe("a member replaced or removed while it works finishes its turn in the application (autobyteus-87)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-member-leaving-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const owned = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "aml-")));
  const workspace = path.join(owned, "workspace");
  let server: RunningServer;
  let model = "";
  let applicationId = "";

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
  const pagePath = async (): Promise<string> => (await rest("GET", `${appRoute()}/page`)).body.pagePath as string;
  const pageQuery = async (name: string, input: unknown = {}): Promise<any> => {
    const answer = await rest("POST", `${await pagePath()}/backend/queries/${name}`, { input });
    expect(answer.status, `${name}: ${JSON.stringify(answer.body)}`).toBe(200);
    return answer.body.result ?? answer.body;
  };

  const createAgent = async (name: string, instructions: string): Promise<string> => (await graphql(
    "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name, role: "assistant", description: name, instructions, toolNames: ["search_with_key", "publish_artifacts"] } })).createAgentDefinition.id as string;
  const node = (memberName: string, ref: string) => ({ memberName, ref, refScope: "SHARED" });
  const setMembers = async (definitionId: string, nodes: Json[]): Promise<void> => {
    const { revision } = ((await graphql("{ agentTeamDefinitions { id revision } }")).agentTeamDefinitions as Json[]).find((entry) => entry.id === definitionId)!;
    await graphql("mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id}}",
      { input: { id: definitionId, expectedRevision: revision, nodes } });
  };

  const bindingOf = async (bindingId: string): Promise<Json> =>
    ((await pageQuery("bindings")) as Json[]).find((entry) => entry.bindingId === bindingId)!;
  const memberAt = async (bindingId: string, address: string): Promise<Json | undefined> =>
    ((await bindingOf(bindingId)).runtime.members as Json[]).find((member) => member.memberAddress === address);
  const send = (bindingId: string, memberAddress: string | null, text: string) => pageQuery("sendToMember", { bindingId, memberAddress, text });
  /** Writes to a member and returns the system prompt the model was asked with. */
  const say = async (bindingId: string, memberAddress: string | null = null): Promise<string> => {
    const mark = nextMark();
    expect(await send(bindingId, memberAddress, `Hello ${mark}`)).toEqual({ sent: true });
    const asked = await waitUntil(`the model asked: ${mark}`, () => modelRequests.find((entry) => entry.lastUser.includes(mark)), Boolean);
    await sleep(500);
    return asked!.system;
  };

  /** A team of the user's own with a lead and a writer, working for the application. */
  const startCrew = async (launchRequestId: string) => {
    const lead = await createAgent(`${launchRequestId} lead`, "CREW-LEAD");
    const writer = await createAgent(`${launchRequestId} writer`, "CREW-WRITER-ONE");
    const definitionId = (await graphql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}",
      { input: { name: launchRequestId, description: "Crew", instructions: "CREW-TEXT", coordinatorMemberName: "lead",
        nodes: [node("lead", lead), node("writer", writer)] } })).createAgentTeamDefinition.id as string;
    const mark = nextMark();
    const { bindingId } = await pageQuery("launchSharedTeam", { launchRequestId, definitionId, text: `Hello ${mark}`,
      preset: { workspaceRootPath: workspace, runtimeKind: "autobyteus", llmModelIdentifier: model, autoExecuteTools: true } }) as { bindingId: string };
    await waitUntil(`the model asked: ${mark}`, () => modelRequests.find((entry) => entry.lastUser.includes(mark)), Boolean);
    await sleep(500);
    return { bindingId, definitionId, lead };
  };
  /** Gives the writer work that stays under way until the test releases it. */
  const writerStartsWork = async (bindingId: string) => {
    const mark = nextMark();
    const turn = holdTurn(mark);
    expect(await send(bindingId, "/writer", `Write the draft ${mark}`)).toEqual({ sent: true });
    await waitUntil("the writer's turn", () => turn.asked, Boolean);
    const writerRunId = (await memberAt(bindingId, "/writer"))!.agentRunId as string;
    return { turn, writerRunId };
  };

  beforeAll(async () => {
    fs.mkdirSync(path.join(owned, "home"));
    fs.mkdirSync(workspace);
    fs.writeFileSync(path.join(workspace, "draft.md"), PUBLISHED_TEXT);
    await new Promise<void>((resolve) => standIn.listen(0, "127.0.0.1", resolve));

    const built = buildConfigurationProbePackage({ destination: path.join(owned, "package") });
    const backend = path.join(built.applicationRoot, "backend");
    fs.renameSync(path.join(backend, "dist", "entry.mjs"), path.join(backend, "dist", "fixture-entry.mjs"));
    fs.writeFileSync(path.join(backend, "dist", "entry.mjs"), BACKEND_ENTRY);
    const bundle = JSON.parse(fs.readFileSync(path.join(backend, "bundle.json"), "utf8")) as Json;
    bundle.supportedExposures.eventHandlers = true;
    fs.writeFileSync(path.join(backend, "bundle.json"), JSON.stringify(bundle, null, 2));
    const archive = path.join(owned, "probe.tar.gz");
    await create({ file: archive, gzip: true, cwd: built.packageRoot, portable: true }, ["applications"]);

    server = await startBuiltTestServer({
      runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: path.join(owned, "home"), OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: `http://127.0.0.1:${(standIn.address() as AddressInfo).port}`,
      }),
    });
    await graphql("mutation($p:String!,$r:String){reloadProviderModelCatalog(providerId:$p,runtimeKind:$r){llmModels{modelIdentifier}}}", { p: "LMSTUDIO", r: "autobyteus" });
    const catalog = await graphql("query($r:String){providerModelCatalogSnapshots(runtimeKind:$r){llmModels{modelIdentifier}}}", { r: "autobyteus" });
    model = (catalog.providerModelCatalogSnapshots as Json[]).flatMap((entry) => entry.llmModels as Json[])
      .map((entry) => entry.modelIdentifier as string).find((identifier) => identifier.startsWith("stand-in-model"))!;

    await graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: archive, acceptUncheckedFile: true, replace: false } });
    applicationId = ((await graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
      .find((entry) => entry.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID)!.id as string;
    const saved = await rest("PUT", `${appRoute()}/execution-resource-configurations/probeTeam`,
      { launchOverride: { kind: "AGENT_TEAM", defaults: { runtimeKind: "autobyteus", llmModelIdentifier: model }, memberProfiles: [] } });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    const entered = await rest("POST", `${appRoute()}/backend/ensure-ready`);
    expect(entered.body.state, JSON.stringify(entered.body)).toBe("ready");
  }, 420_000);

  afterAll(async () => {
    for (const turn of heldTurns.values()) turn.release();
    if (server && server.child.exitCode === null) await server.stop().catch(() => server.child.kill("SIGKILL"));
    standIn.closeAllConnections();
    standIn.close();
    await removeOwnedTestRuntime(runtimeRoot);
    fs.rmSync(owned, { recursive: true, force: true });
  }, 60_000);

  it("replaced while it works, it keeps the application's tool, and the file it publishes reaches the application as its own", async () => {
    const crew = await startCrew("replace");
    const { turn, writerRunId } = await writerStartsWork(crew.bindingId);

    const second = await createAgent("replace second writer", "CREW-WRITER-TWO");
    await setMembers(crew.definitionId, [node("lead", crew.lead), node("writer", second)]);
    await waitUntil("another run at /writer", () => memberAt(crew.bindingId, "/writer"), (member) => !!member && member.agentRunId !== writerRunId);
    expect((await bindingOf(crew.bindingId)).runtime.formerMembers).toEqual([expect.objectContaining({ memberAddress: "/writer", agentRunId: writerRunId })]);
    expect(turn.aborted).toBe(false);

    turn.release();
    await waitUntil("the replaced writer's turn finished", () => turn.done, Boolean);
    expect(turn.aborted).toBe(false);
    expect(turn.toolAnswers[0]).toContain("APP-TOOL-ANSWERED");
    const seen = await waitUntil("the file at the application", () => pageQuery("seen"), (value: Json) => value.artifacts.length > 0) as Json;
    expect(seen.toolCallers).toEqual([expect.objectContaining({ agentRunId: writerRunId, memberAddress: "/writer", bindingId: crew.bindingId })]);
    expect(seen.artifacts).toHaveLength(1);
    expect(seen.artifacts[0]).toMatchObject({ runId: writerRunId, path: expect.stringContaining("draft.md"), text: PUBLISHED_TEXT,
      producer: { agentRunId: writerRunId } });
    expect(seen.artifacts[0].formerMembers).toEqual([expect.objectContaining({ memberAddress: "/writer", agentRunId: writerRunId })]);
    expect(seen.artifacts[0].members.map((member: Json) => member.agentRunId)).not.toContain(writerRunId);
    // What an application does when it missed the event: it reads the former member's files by its run.
    expect(await pageQuery("artifactsOf", { runId: writerRunId })).toEqual([expect.stringContaining("draft.md")]);

    expect(await say(crew.bindingId, "/writer")).toContain("CREW-WRITER-TWO");
    expect((await memberAt(crew.bindingId, "/writer"))!.agentRunId).not.toBe(writerRunId);
  }, 240_000);

  it("removed while it works, it goes on until the page's Stop for the whole team, which reaches it", async () => {
    const crew = await startCrew("remove");
    const { turn, writerRunId } = await writerStartsWork(crew.bindingId);

    await setMembers(crew.definitionId, [node("lead", crew.lead)]);
    await waitUntil("/writer gone from the binding", () => memberAt(crew.bindingId, "/writer"), (member) => !member);
    expect((await bindingOf(crew.bindingId)).runtime.formerMembers).toEqual([expect.objectContaining({ memberAddress: "/writer", agentRunId: writerRunId })]);
    expect(await send(crew.bindingId, "/writer", "Are you there?")).toEqual({ error: NOT_IN_TEAM });
    await sleep(1_000);
    expect(turn.aborted).toBe(false);

    const stopped = await rest("POST", `${await pagePath()}/agent-conversations/${encodeURIComponent(crew.bindingId)}/interrupt`);
    expect(stopped.status, JSON.stringify(stopped.body)).toBe(200);
    await waitUntil("the removed writer's turn stopped", () => turn.aborted, Boolean, 30_000);
    expect((await bindingOf(crew.bindingId)).status).toBe("ATTACHED");
    expect(await say(crew.bindingId)).toContain("CREW-LEAD");
    expect(turn.toolAnswers).toEqual([]);
  }, 240_000);
});
