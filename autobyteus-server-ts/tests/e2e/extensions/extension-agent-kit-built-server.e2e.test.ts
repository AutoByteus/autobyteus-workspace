/**
 * What an extension gives agents, on a real node (extension contract 8; AC-001 to AC-006, AC-013): the BUILT server
 * (`dist/app.js`, a test-owned data root) installs an extension that declares one tool and holds one skill from a
 * test-signed catalog. The native model is scripted (an LM Studio-compatible server), and the MCP route is the scripted
 * AGY CLI. Native runs are started before the install and hear about every later change without a restart.
 *
 * - EAK-01 a tick and an install give a running agent the tool and the skill and tell it; an unticked agent gets
 *   neither; a refusal of the extension reaches the model; the composer's question names the skill;
 * - EAK-02 the same tool over Agent Tools MCP: listed and answered for a ticked agent, absent and refused otherwise;
 * - EAK-03 an update answers with the new version and announces the changed skill;
 * - EAK-04 untick takes both away and says so; a new tick gives them back;
 * - EAK-05 off takes both away; after a restart of the node the tick is still there, and on brings them back;
 * - EAK-06 remove takes both away and keeps the tick;
 * - EAK-07 a restart while the extension is on: restored runs keep tool and skill and are told nothing, on both routes;
 * - EAK-08 a restart while a run is mid-turn: the same;
 * - EAK-09 tick, untick, off, update and remove while a run is busy: the same turn already sees the change;
 * - EAK-10 off while a call of the tool is running: the turn ends and the next call is refused;
 * - EAK-11 team members: only the ticked member has the tool, and it hears of changes;
 * - EAK-12 a tool name the agent's definition still lists, but AutoByteus no longer has, does not keep the extension's
 *   tool of that name from the agent (an agent package made for a release that had it built in); an answer that only
 *   repeats its `structuredContent` as text reaches the native model once, as that text, and an answer with an image, or
 *   whose text says something else, reaches it whole (autobyteus-961 AC-012, SR-007).
 *
 * The cases run on one node, in this order. No credentials.
 * Prerequisite: `pnpm -C autobyteus-server-ts build`.
 * Optional: EXTENSION_KIT_E2E_EVIDENCE_DIR keeps the MCP calls and what the model was told.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions/extension-agent-kit-built-server.e2e.test.ts --no-watch
 */
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import fs from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  STRUCTURED_ANSWERS, agentToolServerPart, buildTestPackage, describeTestExtension, testAgentTool, testSkillFiles,
} from "../../fixtures/extension-packages.js";
import { disposeHarness, Publisher, Studio, type Json } from "../applications/helpers/listing-harness.js";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SCRIPTED_CLI = path.join(SERVER_DIR, "tests", "fixtures", "agy-failure-cli.mjs");
const AGY_MODEL = "gemini-3.8-flash-low";
const MODEL_KEY = "extension-kit-fixture";
const EXTENSION_ID = "kit-greeter";
const TOOL = "greet_from_kit";
const SKILL = "kit-greeting";
const SKILL_DESCRIPTION = "How to greet with the kit.";
const TOOLS_HEADER = "[Platform notice — tools updated]";
const SKILL_HEADER = "[Platform notice — skill updated]";
const EVIDENCE_DIR = process.env.EXTENSION_KIT_E2E_EVIDENCE_DIR?.trim() || null;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(probe: () => T | undefined | null | false | Promise<T | undefined | null | false>, label: string, ms = 90_000): Promise<T> => {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await probe();
    if (value !== undefined && value !== null && value !== false) return value as T;
    if (Date.now() > deadline) throw new Error(`Timed out after ${ms} ms waiting for ${label}`);
    await wait(100);
  }
};

// --- the scripted native model (a message `CASE:<id>` picks the steps it answers with) -------------------------

type ModelRequest = { messages: Json[]; toolResults: string[] };
type ToolCall = { name: string; args: Json };
/** `hold` keeps the model's answer back until it resolves: the run stays busy meanwhile. */
type Step = (request: ModelRequest) => { call?: ToolCall; hold?: Promise<unknown> };
const gate = () => {
  let release!: () => void;
  let arrive!: () => void;
  const released = new Promise<void>((resolve) => { release = resolve; });
  const arrived = new Promise<void>((resolve) => { arrive = resolve; });
  return { released, arrived, release, arrive };
};
const textOf = (content: unknown): string => typeof content === "string" ? content
  : Array.isArray(content) ? content.map((part) => typeof part?.text === "string" ? part.text : "").join("\n") : JSON.stringify(content ?? "");

class ScriptedModel {
  readonly requests: ModelRequest[] = [];
  private readonly scripts = new Map<string, Step[]>();
  private server: Server | null = null;
  origin = "";
  script(caseId: string, steps: Step[]): void { this.scripts.set(caseId, [...steps]); }
  async listen(): Promise<void> {
    this.server = createServer((req, res) => void this.handle(req, res));
    await new Promise<void>((resolve) => this.server!.listen(0, "127.0.0.1", resolve));
    const address = this.server.address();
    this.origin = `http://127.0.0.1:${typeof address === "object" && address ? address.port : 0}`;
  }
  async close(): Promise<void> {
    this.server?.closeAllConnections();
    await new Promise<void>((resolve) => this.server ? this.server.close(() => resolve()) : resolve());
  }
  private async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    if (req.method === "GET") {
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ models: [{ key: MODEL_KEY, max_context_length: 200_000, loaded_instances: [{ config: { context_length: 200_000 } }] }] }));
      return;
    }
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = JSON.parse(raw) as Json;
    const messages = (Array.isArray(body.messages) ? body.messages : []) as Json[];
    const lastAssistant = messages.map((message) => message.role).lastIndexOf("assistant");
    const request: ModelRequest = {
      messages,
      toolResults: messages.slice(lastAssistant + 1).filter((message) => message.role === "tool").map((message) => textOf(message.content)),
    };
    const hasTools = Array.isArray(body.tools) && body.tools.length > 0;
    if (hasTools) this.requests.push(request);
    const caseId = [...JSON.stringify(messages).matchAll(/CASE:([A-Z0-9-]+)/g)].at(-1)?.[1] ?? "none";
    const step = hasTools ? this.scripts.get(caseId)?.shift()?.(request) : undefined;
    if (step?.hold) await step.hold;
    const call = step?.call;
    const delta = call
      ? { role: "assistant", tool_calls: [{ index: 0, id: `call-${randomUUID().slice(0, 12)}`, type: "function",
        function: { name: call.name, arguments: JSON.stringify(call.args) } }] }
      : { role: "assistant", content: "Done." };
    const chunk = (value: Json, finish: string | null) => ({ id: `eak-${this.requests.length}`, object: "chat.completion.chunk", created: 1,
      model: MODEL_KEY, choices: [{ index: 0, delta: value, finish_reason: finish }] });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, call ? "tool_calls" : "stop"))}\n\ndata: [DONE]\n\n`);
  }
}

/** The native runtime reaches a tool that is not in every prompt through `call_tool`. */
const greet = (args: Json = {}): ToolCall => ({ name: "call_tool", args: { name: TOOL, arguments: args } });

describe("an extension's tools and skills on a real node (built server, test extension)", () => {
  const publisher = new Publisher();
  const catalogKeys = generateKeyPairSync("ed25519");
  const model = new ScriptedModel();
  const sockets: WebSocket[] = [];
  let studio: Studio;
  let folder = "";
  let toolLog = "";
  let modelId = "";
  let platform = "";
  /** What the model was told of each change, kept with the evidence. */
  const told: Record<string, string> = {};
  /** The MCP run of EAK-02, whose definition keeps its tick. */
  let mcpRun: { runId: string; agentName: string };
  /** A file a busy turn reads: a tool every run has, whatever the extension does. */
  let probeFile = "";
  /** The two native runs, started before the extension is installed. */
  let ticked: { definitionId: string; runId: string; agentName: string };
  let unticked: { definitionId: string; runId: string; agentName: string };

  const gql = async (query: string, variables: Record<string, unknown> = {}): Promise<Json> => {
    const result = await studio.graphql(query, variables);
    if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
    return result.data!;
  };

  const publish = async (version: string, marker: string): Promise<void> => {
    const description = describeTestExtension({
      id: EXTENSION_ID, name: "Kit Greeter", description: "Greets.", version, contractVersion: 8, platforms: [platform],
      agentTools: [testAgentTool(TOOL, "Greets, from the kit.")],
    });
    const built = await buildTestPackage({
      description, serverSource: agentToolServerPart(version, [TOOL]), files: testSkillFiles(SKILL, SKILL_DESCRIPTION, marker),
    });
    const file = `/${EXTENSION_ID}-${version}.tar.gz`;
    publisher.files.set(file, built.bytes);
    const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${publisher.url}${file}`, sha256: built.sha256 }] }));
    publisher.files.set("/extensions-catalog.json", catalog);
    publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, catalog, catalogKeys.privateKey).toString("base64")));
    await gql("{ extensions(refreshCatalog: true) { catalog } }");
  };
  const extensionItem = async (): Promise<Json | undefined> => (await gql(
    "{ extensions(refreshCatalog: false) { extensions { id state enabled ready installedVersion agentTools agentSkills } } }",
  )).extensions.extensions.find((item: Json) => item.id === EXTENSION_ID);
  const readyAt = (version: string) => until(async () => {
    const item = await extensionItem();
    return item?.state === "installed" && item.enabled && item.ready && item.installedVersion === version && item;
  }, `installed and ready at ${version}`);

  const agentDefinition = async (name: string, extensionIds: string[], toolNames = ["read_file"]): Promise<string> => (await gql(
    "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name, role: "assistant", description: name, instructions: "Follow the request.", toolNames, skillNames: [], extensionIds } },
  )).createAgentDefinition.id as string;
  const tick = async (definitionId: string, extensionIds: string[]): Promise<void> => {
    await gql("mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){id}}", { input: { id: definitionId, extensionIds } });
  };
  const ticksOf = async (definitionId: string): Promise<string[]> => (await gql(
    "query($id:String!){ agentDefinition(id:$id){ extensionIds } }", { id: definitionId },
  )).agentDefinition.extensionIds;
  const extensionSkills = async (definitionId: string): Promise<Json[]> => (await gql(
    "query($id:String!){ agentExtensionSkills(agentDefinitionId:$id){ name description } }", { id: definitionId },
  )).agentExtensionSkills;

  const agentRun = async (agentDefinitionId: string, runtimeKind: string, llmModelIdentifier: string): Promise<string> => {
    const created = (await gql("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
      agentDefinitionId, workspaceRootPath: folder, llmModelIdentifier, autoExecuteTools: true, runtimeKind,
    } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  };
  const nativeRun = async (label: string, extensionIds: string[], toolNames?: string[]) => {
    const agentName = `${label}-${randomUUID().slice(0, 6)}`;
    const definitionId = await agentDefinition(agentName, extensionIds, toolNames);
    return { definitionId, agentName, runId: await agentRun(definitionId, "autobyteus", modelId) };
  };

  /** A run's composer socket; a team member is addressed on its team's socket. */
  const open = async (runId: string, teamRunId?: string) => {
    const socket = new WebSocket(`${studio.server.serverUrl.replace(/^http/, "ws")}/ws/${teamRunId ? `agent-team/${teamRunId}` : `agent/${runId}`}`);
    sockets.push(socket);
    const frames: Json[] = [];
    socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Json); } catch { /* not a frame */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED" || frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"), `agent ${runId} connected`);
    return { send: (content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: runId, content }) };
  };

  /**
   * One message to a native run: the model makes these calls one after the other. Returns each call's result as the
   * model received it, and everything the model was sent with this message (its notices are part of it).
   */
  const turn = async (runId: string, caseId: string, calls: ToolCall[], teamRunId?: string): Promise<{ results: string[]; received: string }> => {
    const stream = await open(runId, teamRunId);
    const results: string[] = [];
    let received: string | null = null;
    const note = (request: ModelRequest) => {
      if (received !== null) return;
      const lastAssistant = request.messages.map((message) => message.role).lastIndexOf("assistant");
      received = request.messages.slice(lastAssistant + 1).map((message) => textOf(message.content)).join("\n");
    };
    model.script(caseId, [
      ...calls.map((call, index): Step => (request) => {
        note(request);
        if (index > 0) results.push(request.toolResults.at(-1) ?? "");
        return { call };
      }),
      (request) => { note(request); results.push(request.toolResults.at(-1) ?? ""); return {}; },
    ]);
    const before = model.requests.length;
    stream.send(`CASE:${caseId} go`);
    await until(() => results.length === calls.length + (calls.length ? 0 : 1),
      `${caseId}: ${calls.length} tool results (have ${results.length}, ${model.requests.length - before} model requests)`);
    told[caseId] = received ?? "";
    // The turn ends with the model's last answer; the next message must not join it.
    await wait(1_000);
    return { results, received: received ?? "" };
  };

  /**
   * The first turn after a change, and the one after it. A message carries one platform notice, so an idle run whose
   * tools and skills both changed hears of the second with its next message. The calls are made in the first turn.
   */
  const afterChange = async (runId: string, caseId: string, calls: ToolCall[], teamRunId?: string): Promise<{ results: string[]; received: string }> => {
    await wait(2_000);
    const first = await turn(runId, caseId, calls, teamRunId);
    const next = await turn(runId, `${caseId}-NEXT`, [], teamRunId);
    return { results: first.results, received: `${first.received}\n${next.received}` };
  };

  /** The names of the tools the scripted CLI is offered over MCP, from its reply to `LIST_TOOLS`. */
  const listedTools = async (stream: { send: (content: string) => unknown }, runId: string): Promise<string[]> => {
    stream.send("LIST_TOOLS");
    const listed = await until(async () => {
      const page = (await gql("query($id:String!){ page: agentRunHistoryPage(agentRunId: $id) { conversation: frames } }", { id: runId })).page;
      const found: string[] = [];
      const walk = (value: unknown) => {
        if (typeof value === "string") { if (value.startsWith("TOOLS:")) found.push(value); }
        else if (value && typeof value === "object") Object.values(value).forEach(walk);
      };
      walk(historyEntriesOfFrames(page?.conversation ?? []));
      return found.at(-1);
    }, `the tool list of ${runId}`);
    return (JSON.parse(listed.slice("TOOLS:".length)) as Json[]).map((tool) => tool.name as string);
  };
  /** The scripted CLI calls the tool over MCP; returns what its MCP client got back (`result` or `error`), as text. */
  const mcpCall = async (stream: { send: (content: string) => unknown }, args: Json): Promise<string> => {
    const lines = () => fs.readFileSync(toolLog, "utf8").split("\n").filter(Boolean);
    const before = lines().length;
    stream.send(`CALL_TOOL:${JSON.stringify({ name: TOOL, arguments: args })}`);
    return until(() => lines().length > before ? lines().at(-1) : null, `${TOOL} over MCP`);
  };

  /** The test part answers with the tool, its version, the run and the arguments as JSON text. */
  const expectGiven = (result: string, version: string, run = ticked) => {
    for (const part of [`"version":"${version}"`, run.runId, run.agentName]) expect(result.replaceAll("\\", "")).toContain(part);
  };
  const expectRefused = (result: string) => expect(result).toContain(`Tool '${TOOL}' not found or configured for agent`);
  const expectToldGained = (received: string) => {
    expect(received).toContain(TOOLS_HEADER);
    expect(received).toContain(`Now available: ${TOOL}.`);
    expect(received).toContain(SKILL_HEADER);
    expect(received).toContain(`Your skill package \`${SKILL}\` is now available: ${SKILL_DESCRIPTION}`);
  };
  const expectToldLost = (received: string) => {
    expect(received).toContain(TOOLS_HEADER);
    expect(received).toContain(`No longer available: ${TOOL}.`);
    expect(received).toContain(SKILL_HEADER);
    expect(received).toContain(`Your skill package \`${SKILL}\` is no longer available.`);
  };

  /** Waits until the model has had no request for `quietMs`: the run has nothing left to do. */
  const modelQuiet = async (quietMs = 2_000): Promise<void> => {
    let count = model.requests.length;
    let since = Date.now();
    await until(() => {
      if (model.requests.length !== count) { count = model.requests.length; since = Date.now(); }
      return Date.now() - since >= quietMs;
    }, "the model to be quiet");
  };

  /**
   * One message whose first answer the model holds back, so the run is busy while `change` happens. Then, still in the
   * same turn, the model calls the extension's tool. Returns that call's result and what was new to the model between
   * the change and the end of the turn.
   */
  const busyTurn = async (runId: string, caseId: string, change: () => Promise<unknown>): Promise<{ result: string; received: string }> => {
    const stream = await open(runId);
    const held = gate();
    const results: string[] = [];
    let atHold = 0;
    let requestsAtHold = 0;
    model.script(caseId, [
      (request) => {
        atHold = request.messages.length;
        requestsAtHold = model.requests.length;
        held.arrive();
        return { call: { name: "read_file", args: { path: probeFile } }, hold: held.released };
      },
      () => ({ call: greet({ text: caseId }) }),
      (request) => { results.push(request.toolResults.at(-1) ?? ""); return {}; },
    ]);
    stream.send(`CASE:${caseId} go`);
    await held.arrived;
    await change();
    // The change reaches the run off the request that made it.
    await wait(2_000);
    held.release();
    await until(() => results.length === 1, `${caseId}: the call after the change`);
    await modelQuiet();
    const received = model.requests.slice(requestsAtHold)
      .flatMap((request) => request.messages.slice(atHold).map((message) => textOf(message.content))).join("\n");
    told[caseId] = received;
    return { result: results[0]!, received };
  };

  beforeAll(async () => {
    folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "extension-kit-e2e-")));
    toolLog = path.join(folder, "mcp-calls.jsonl");
    probeFile = path.join(folder, "probe.txt");
    fs.writeFileSync(probeFile, "probe\n");
    fs.writeFileSync(toolLog, "");
    await model.listen();
    await publisher.start();
    studio = await Studio.start({
      label: "extension-kit",
      publisher,
      extraEnvironment: {
        AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${publisher.url}/extensions-catalog.json`,
        AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalogKeys.publicKey.export({ type: "spki", format: "pem" }).toString(),
        LMSTUDIO_HOSTS: model.origin,
        ANTIGRAVITY_CLI_COMMAND: SCRIPTED_CLI,
        AGY_FAKE_CASE: "linked_skills",
        AGY_FAKE_TOOL_LOG: toolLog,
      },
    });
    const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}'))
      .reloadProviderModelCatalog.llmModels.map((entry: Json) => entry.modelIdentifier as string);
    modelId = models.find((id: string) => id.startsWith(MODEL_KEY))!;
    expect(modelId, models.join(", ")).toBeTruthy();
    platform = (await gql("{ extensions(refreshCatalog: false) { platform } }")).extensions.platform as string;
  }, 300_000);

  afterAll(async () => {
    for (const socket of sockets) socket.terminate();
    if (EVIDENCE_DIR && folder) {
      fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
      fs.copyFileSync(toolLog, path.join(EVIDENCE_DIR, path.basename(toolLog)));
      fs.writeFileSync(path.join(EVIDENCE_DIR, "told.json"), JSON.stringify(told, null, 2));
    }
    await disposeHarness();
    await publisher.stop();
    await model.close();
    if (folder) fs.rmSync(folder, { recursive: true, force: true });
  }, 120_000);

  it("EAK-01: an install gives a running ticked agent the tool and the skill and tells it; an unticked one gets neither", async () => {
    ticked = await nativeRun("kit-user", [EXTENSION_ID]);
    unticked = await nativeRun("kit-other", []);
    expectRefused((await turn(ticked.runId, "EAK-01A", [greet()])).results[0]!);
    expectRefused((await turn(unticked.runId, "EAK-01B", [greet()])).results[0]!);
    expect(await extensionSkills(ticked.definitionId)).toEqual([]);

    await publish("1.0.0", "GREETING-V1");
    await gql("mutation($id:String!){ installExtension(id:$id){ id } }", { id: EXTENSION_ID });
    expect((await readyAt("1.0.0")) as Json).toMatchObject({ agentTools: [TOOL], agentSkills: [SKILL] });

    const gained = await afterChange(ticked.runId, "EAK-01C", [greet({ text: "hi" }), greet({ text: "refuse" })]);
    expectToldGained(gained.received);
    expectGiven(gained.results[0]!, "1.0.0");
    expect(gained.results[0]).toContain("hi");
    expect(gained.results[1]).toContain("Refused by 1.0.0.");

    const without = await afterChange(unticked.runId, "EAK-01D", [greet()]);
    expectRefused(without.results[0]!);
    expect(without.received).not.toContain(TOOL);
    expect(without.received).not.toContain(SKILL);

    expect(await extensionSkills(ticked.definitionId)).toEqual([{ name: SKILL, description: SKILL_DESCRIPTION }]);
    expect(await extensionSkills(unticked.definitionId)).toEqual([]);
    // It is not an installed skill: the Skills page does not list it.
    expect((await gql("{ skills { name } }")).skills.map((skill: Json) => skill.name)).not.toContain(SKILL);
  }, 300_000);

  it("EAK-02: over Agent Tools MCP the tool is listed and answers for a ticked agent, and not for one without the tick", async () => {
    const name = `kit-mcp-${randomUUID().slice(0, 6)}`;
    const definitionId = await agentDefinition(name, [EXTENSION_ID]);
    const runId = await agentRun(definitionId, "antigravity_cli", AGY_MODEL);
    mcpRun = { runId, agentName: name };
    const stream = await open(runId);
    expect(await listedTools(stream, runId)).toContain(TOOL);
    const answered = await mcpCall(stream, { text: "over mcp" });
    for (const part of ["1.0.0", runId, name, "over mcp"]) expect(answered).toContain(part);
    expect(await mcpCall(stream, { text: "refuse" })).toContain("Refused by 1.0.0.");

    const otherId = await agentRun(await agentDefinition("mcp-without-kit", []), "antigravity_cli", AGY_MODEL);
    const other = await open(otherId);
    expect(await listedTools(other, otherId)).not.toContain(TOOL);
    const denied = await mcpCall(other, {});
    expect(denied).toContain("Unknown MCP tool");
    expect(denied).not.toContain("1.0.0");
  }, 300_000);

  it("EAK-03: after an update the tool answers with the new version and the changed skill is announced", async () => {
    await publish("2.0.0", "GREETING-V2");
    await gql("mutation($id:String!){ updateExtension(id:$id){ id } }", { id: EXTENSION_ID });
    await readyAt("2.0.0");

    const after = await afterChange(ticked.runId, "EAK-03", [greet({ text: "again" })]);
    expectGiven(after.results[0]!, "2.0.0");
    expect(after.received).toContain(SKILL_HEADER);
    expect(after.received).toContain(`Your skill package \`${SKILL}\` has been updated`);
    expect(after.received).toContain("SKILL.md");
    expect(after.received).not.toContain(TOOLS_HEADER);
  }, 300_000);

  it("EAK-04: untick takes the tool and the skill away and says so; a new tick gives them back", async () => {
    await tick(ticked.definitionId, []);
    const lost = await afterChange(ticked.runId, "EAK-04A", [greet()]);
    expectToldLost(lost.received);
    expectRefused(lost.results[0]!);

    await tick(ticked.definitionId, [EXTENSION_ID]);
    const back = await afterChange(ticked.runId, "EAK-04B", [greet()]);
    expectToldGained(back.received);
    expectGiven(back.results[0]!, "2.0.0");
  }, 300_000);

  it("EAK-05: off takes both away; after a restart the tick is still there, and on brings them back", async () => {
    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:false){ id } }", { id: EXTENSION_ID });
    const off = await afterChange(ticked.runId, "EAK-05A", [greet()]);
    expectToldLost(off.received);
    expectRefused(off.results[0]!);
    expect(await extensionSkills(ticked.definitionId)).toEqual([]);

    for (const socket of sockets) socket.terminate();
    await studio.restart();
    expect(await ticksOf(ticked.definitionId)).toEqual([EXTENSION_ID]);
    // The message restores the run; nothing changed for it over the restart, so it is told nothing.
    const restored = await afterChange(ticked.runId, "EAK-05B", []);
    expect(restored.received).not.toContain(TOOLS_HEADER);
    expect(restored.received).not.toContain(SKILL_HEADER);

    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:true){ id } }", { id: EXTENSION_ID });
    await readyAt("2.0.0");
    const on = await afterChange(ticked.runId, "EAK-05C", [greet()]);
    expectToldGained(on.received);
    expectGiven(on.results[0]!, "2.0.0");
  }, 600_000);

  it("EAK-06: remove takes the tool and the skill away and keeps the tick", async () => {
    await gql("mutation($id:String!){ removeExtension(id:$id){ id } }", { id: EXTENSION_ID });
    await until(async () => { const item = await extensionItem(); return !item || item.state === "notInstalled"; }, "removed");
    const removed = await afterChange(ticked.runId, "EAK-06", [greet()]);
    expectToldLost(removed.received);
    expectRefused(removed.results[0]!);
    expect(await ticksOf(ticked.definitionId)).toEqual([EXTENSION_ID]);
  }, 300_000);

  it("EAK-07: a restart while the extension is on keeps tool and skill, and no run is told anything", async () => {
    await gql("mutation($id:String!){ installExtension(id:$id){ id } }", { id: EXTENSION_ID });
    await readyAt("2.0.0");
    const before = await afterChange(ticked.runId, "EAK-07A", [greet()]);
    expectToldGained(before.received);
    expectGiven(before.results[0]!, "2.0.0");

    for (const socket of sockets) socket.terminate();
    await studio.restart();
    await until(() => studio.server.output().includes("Running runs after the restart:"), "the restore summary");
    expect(studio.server.output()).toMatch(/Running runs after the restart: [1-9]\d* brought back, 0 skipped, 0 failed/);

    // Messages as soon as the node is up, and again when the extension's part has long started.
    const first = await turn(ticked.runId, "EAK-07B", [greet({ text: "first" })]);
    await wait(5_000);
    const second = await turn(ticked.runId, "EAK-07C", [greet({ text: "second" })]);
    const third = await turn(ticked.runId, "EAK-07D", []);
    for (const received of [first.received, second.received, third.received]) {
      expect(received).not.toContain(TOOLS_HEADER);
      expect(received).not.toContain(SKILL_HEADER);
    }
    expectGiven(first.results[0]!, "2.0.0");
    expectGiven(second.results[0]!, "2.0.0");
    // The restored run is still given the skill, and the agent without the tick still has neither.
    expect(JSON.stringify(model.requests.at(-1)!.messages)).toContain(SKILL);
    expect(await extensionSkills(ticked.definitionId)).toEqual([{ name: SKILL, description: SKILL_DESCRIPTION }]);
    const other = await turn(unticked.runId, "EAK-07E", [greet()]);
    expectRefused(other.results[0]!);
    expect(other.received).not.toContain(TOOLS_HEADER);

    const stream = await open(mcpRun.runId);
    expect(await listedTools(stream, mcpRun.runId)).toContain(TOOL);
    const answered = await mcpCall(stream, { text: "mcp after restart" });
    for (const part of ["2.0.0", mcpRun.runId, "mcp after restart"]) expect(answered).toContain(part);
  }, 600_000);

  it("EAK-08: a restart while a run is mid-turn: it keeps the tool and is told nothing false", async () => {
    const busy = await nativeRun("kit-cut", [EXTENSION_ID]);
    expectGiven((await turn(busy.runId, "EAK-08A", [greet()])).results[0]!, "2.0.0", busy);

    const held = gate();
    model.script("EAK-08B", [() => { held.arrive(); return { call: greet(), hold: held.released }; }]);
    (await open(busy.runId)).send("CASE:EAK-08B go");
    await held.arrived;
    for (const socket of sockets) socket.terminate();
    await studio.restart();
    held.release();
    await until(() => studio.server.output().includes("Running runs after the restart:"), "the restore summary");
    await modelQuiet(3_000);

    const first = await turn(busy.runId, "EAK-08C", [greet({ text: "after the cut" })]);
    const second = await turn(busy.runId, "EAK-08D", []);
    expectGiven(first.results[0]!, "2.0.0", busy);
    for (const received of [first.received, second.received]) {
      expect(received).not.toContain(TOOLS_HEADER);
      expect(received).not.toContain(SKILL_HEADER);
    }
  }, 600_000);

  it("EAK-09: tick, untick, off, update and remove reach a busy run within its turn", async () => {
    const busy = await nativeRun("kit-busy", []);
    expectRefused((await turn(busy.runId, "EAK-09A", [greet()])).results[0]!);
    const next = async (caseId: string) => (await turn(busy.runId, `${caseId}-NEXT`, [])).received;

    const ticking = await busyTurn(busy.runId, "EAK-09B", () => tick(busy.definitionId, [EXTENSION_ID]));
    expectGiven(ticking.result, "2.0.0", busy);
    expectToldGained(`${ticking.received}\n${await next("EAK-09B")}`);
    expect(ticking.received).toContain(`Now available: ${TOOL}.`);

    const unticking = await busyTurn(busy.runId, "EAK-09C", () => tick(busy.definitionId, []));
    expectRefused(unticking.result);
    expect(unticking.received).toContain(`No longer available: ${TOOL}.`);
    expectToldLost(`${unticking.received}\n${await next("EAK-09C")}`);

    await tick(busy.definitionId, [EXTENSION_ID]);
    expectToldGained((await afterChange(busy.runId, "EAK-09D", [])).received);

    const off = await busyTurn(busy.runId, "EAK-09E", () => gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:false){ id } }", { id: EXTENSION_ID }));
    expectRefused(off.result);
    expectToldLost(`${off.received}\n${await next("EAK-09E")}`);

    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:true){ id } }", { id: EXTENSION_ID });
    await readyAt("2.0.0");
    expectToldGained((await afterChange(busy.runId, "EAK-09F", [])).received);

    await publish("3.0.0", "GREETING-V3");
    const updating = await busyTurn(busy.runId, "EAK-09G", async () => {
      await gql("mutation($id:String!){ updateExtension(id:$id){ id } }", { id: EXTENSION_ID });
      await readyAt("3.0.0");
    });
    expectGiven(updating.result, "3.0.0", busy);
    const updated = `${updating.received}\n${await next("EAK-09G")}\n${await next("EAK-09G2")}`;
    expect(updated).toContain(`Your skill package \`${SKILL}\` has been updated`);
    expect(updated).not.toContain(`No longer available: ${TOOL}.`);

    const removing = await busyTurn(busy.runId, "EAK-09H", async () => {
      await gql("mutation($id:String!){ removeExtension(id:$id){ id } }", { id: EXTENSION_ID });
      await until(async () => { const item = await extensionItem(); return !item || item.state === "notInstalled"; }, "removed");
    });
    expectRefused(removing.result);
    expectToldLost(`${removing.received}\n${await next("EAK-09H")}`);
  }, 900_000);

  it("EAK-10: off while a call is running ends the turn, and the next call is refused", async () => {
    await gql("mutation($id:String!){ installExtension(id:$id){ id } }", { id: EXTENSION_ID });
    await readyAt("3.0.0");
    const calling = await nativeRun("kit-calling", [EXTENSION_ID]);
    const holdFile = path.join(folder, "call-hold");
    const results: string[] = [];
    model.script("EAK-10A", [
      () => ({ call: greet({ text: `hold:${holdFile}` }) }),
      (request) => { results.push(request.toolResults.at(-1) ?? ""); return {}; },
    ]);
    (await open(calling.runId)).send("CASE:EAK-10A go");
    await until(() => fs.existsSync(`${holdFile}.started`), "the call to start");
    const off = gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:false){ id } }", { id: EXTENSION_ID });
    await wait(3_000);
    fs.writeFileSync(`${holdFile}.release`, "");
    await off;
    await until(() => results.length === 1, "the held call to end");
    told["EAK-10A-result"] = results[0]!;
    await modelQuiet();

    const after = await afterChange(calling.runId, "EAK-10B", [greet()]);
    expectRefused(after.results[0]!);
    expect((await extensionItem())?.enabled).toBe(false);
    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:true){ id } }", { id: EXTENSION_ID });
    await readyAt("3.0.0");
  }, 300_000);

  it("EAK-11: in a team only the ticked member has the tool, and members hear of changes", async () => {
    const member = async (label: string, extensionIds: string[]) => agentDefinition(`${label}-${randomUUID().slice(0, 6)}`, extensionIds);
    const leadDefinition = await member("kit-lead", [EXTENSION_ID]);
    const helperDefinition = await member("kit-helper", []);
    const teamDefinitionId = (await gql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
      name: `kit-team-${randomUUID().slice(0, 6)}`, description: "kit team", instructions: "Follow the request.", coordinatorMemberName: "lead",
      nodes: [{ memberName: "lead", ref: leadDefinition, refScope: "SHARED" }, { memberName: "helper", ref: helperDefinition, refScope: "SHARED" }],
    } })).createAgentTeamDefinition.id as string;
    const launch = { runtimeKind: "autobyteus", llmModelIdentifier: modelId, autoExecuteTools: true, workspaceRootPath: folder };
    const created = (await gql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: {
      teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...launch }], memberConfigs: [
        { memberAddress: "/lead", agentDefinitionId: leadDefinition, ...launch },
        { memberAddress: "/helper", agentDefinitionId: helperDefinition, ...launch }],
    } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const teamRunId = created.teamRunId as string;
    const tree = JSON.parse(fs.readFileSync(path.join(studio.runtime.runtimeRoot, "memory", "agent_teams", teamRunId, "team_run_execution_tree.json"), "utf8")) as Json;
    const memberRun = (address: string) => (tree.rootTeam.members as Json[]).find((entry) => entry.address === address)!.agentRunId as string;
    const lead = memberRun("/lead");
    const helper = memberRun("/helper");

    const leadCall = await turn(lead, "EAK-11A", [greet()], teamRunId);
    for (const part of ["3.0.0", lead]) expect(leadCall.results[0]).toContain(part);
    expectRefused((await turn(helper, "EAK-11B", [greet()], teamRunId)).results[0]!);

    await tick(helperDefinition, [EXTENSION_ID]);
    const gained = await afterChange(helper, "EAK-11C", [greet()], teamRunId);
    expectToldGained(gained.received);
    expect(gained.results[0]).toContain(helper);

    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:false){ id } }", { id: EXTENSION_ID });
    for (const [runId, caseId] of [[lead, "EAK-11D"], [helper, "EAK-11E"]] as const) {
      const lost = await afterChange(runId, caseId, [greet()], teamRunId);
      expectToldLost(lost.received);
      expectRefused(lost.results[0]!);
    }
  }, 600_000);

  it("EAK-12: a still-listed old name does not block the tool, and the native model reads a repeated answer once", async () => {
    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:true){ id } }", { id: EXTENSION_ID });
    await readyAt("3.0.0");
    const run = await nativeRun("kit-answers", [EXTENSION_ID], ["read_file", TOOL]);
    const mcpRunId = await agentRun(run.definitionId, "antigravity_cli", AGY_MODEL);
    expect((await listedTools(await open(mcpRunId), mcpRunId)).filter((name) => name === TOOL)).toEqual([TOOL]);
    const { results } = await turn(run.runId, "EAK-12", [greet({ text: "structured" }), greet({ text: "image" }), greet({ text: "differs" })]);
    told["EAK-12-results"] = JSON.stringify(results);
    expect(results[0]).toBe(STRUCTURED_ANSWERS.structured.content[0]!.text);
    expect(JSON.parse(results[1]!)).toEqual(STRUCTURED_ANSWERS.image);
    expect(JSON.parse(results[2]!)).toEqual(STRUCTURED_ANSWERS.differs);
  }, 300_000);
});
