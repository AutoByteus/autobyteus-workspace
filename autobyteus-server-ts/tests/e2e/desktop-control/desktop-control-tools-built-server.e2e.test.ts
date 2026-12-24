/**
 * The desktop tools on a real node (autobyteus-60, REQ-003, REQ-005, REQ-010; AC-005): the BUILT server (`dist/app.js`, a
 * test-owned data root) installs an extension with the role `desktop-control` from a test-signed catalog, and agents call
 * the six tools on both tool routes. The extension is a stand-in that records what it is asked: nothing here touches a
 * desktop. The native model is scripted (an LM Studio-compatible server), and the MCP route is the scripted AGY CLI.
 *
 * - DTC-01 without the extension an agent is told the desktop control is not on, and where to turn it on;
 * - DTC-02 a look answers with a picture file that the agent's model then receives through `read_file`; click, drag,
 *   scroll, type and keys reach the extension with the run's id, the agent's name and the defaults filled in; the
 *   extension's refusal reaches the model with its reason and message; a bad argument reaches nobody;
 * - DTC-03 an agent whose definition does not list the tools cannot find or call them;
 * - DTC-04 the same over Agent Tools MCP: listed for an agent that has them, absent and refused for one that has not;
 * - DTC-05 a team member is named by its own definition (it has no row in the run history catalog);
 * - DTC-06 Off: not on again; Remove while Off: the part is told it is being removed.
 *
 * The cases run on one node, in this order. No credentials. Skipped inside a container, where the role is refused.
 * Prerequisite: `pnpm -C autobyteus-server-ts build`.
 * Optional: DESKTOP_TOOLS_E2E_EVIDENCE_DIR keeps what the stand-in was asked, the MCP calls and the refusal texts.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/desktop-control/desktop-control-tools-built-server.e2e.test.ts --no-watch
 */
import { generateKeyPairSync, randomUUID, sign } from "node:crypto";
import fs from "node:fs";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildTestPackage, describeTestExtension } from "../../fixtures/extension-packages.js";
import { disposeHarness, Publisher, Studio, type Json } from "../applications/helpers/listing-harness.js";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";
import { flattenE2eConfiguredAgentExecutions } from "../helpers/team-run-metadata-helpers.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SCRIPTED_CLI = path.join(SERVER_DIR, "tests", "fixtures", "agy-failure-cli.mjs");
const AGY_MODEL = "gemini-3.8-flash-low";
const MODEL_KEY = "desktop-tools-fixture";
const EXTENSION_ID = "desktop-control";
const TOOLS = ["view_desktop", "click_on_desktop", "drag_on_desktop", "scroll_on_desktop", "type_on_desktop", "press_keys_on_desktop"];
/** A 1×1 PNG: the stand-in's picture of "the screen". */
const PICTURE = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const IN_CONTAINER = fs.existsSync("/.dockerenv");
const EVIDENCE_DIR = process.env.DESKTOP_TOOLS_E2E_EVIDENCE_DIR?.trim() || null;

/** The extension's server part: it writes down every call and every stop, and answers as the role's contract says. */
const STAND_IN = `
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
const note = (entry) => fs.appendFile(process.env.DESKTOP_TOOLS_E2E_RECORD, JSON.stringify(entry) + "\\n");
export default {
  async install() {},
  async start() {},
  async status() { return { ready: true, message: "Ready." }; },
  async stop(_ctx, options) { await note({ stop: options ?? null }); },
  actions: {
    async view(ctx, input) {
      await note({ view: input.json });
      const picture = path.join(ctx.dir, "pictures", randomUUID() + ".png");
      await fs.mkdir(path.dirname(picture), { recursive: true });
      await fs.writeFile(picture, Buffer.from("${PICTURE}", "base64"), { mode: 0o600 });
      return { outcome: "done", picture: { path: picture, width: 1, height: 1 } };
    },
    async act(_ctx, input) {
      await note({ act: input.json });
      if (input.json.action.keys === "ctrl+l") return { outcome: "refused", reason: "locked", message: "The screen is locked (stand-in)." };
      return { outcome: "done" };
    },
  },
};
`;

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
type Step = (request: ModelRequest) => { call?: ToolCall };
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
    const call = hasTools ? this.scripts.get(caseId)?.shift()?.(request).call : undefined;
    const delta = call
      ? { role: "assistant", tool_calls: [{ index: 0, id: `call-${randomUUID().slice(0, 12)}`, type: "function",
        function: { name: call.name, arguments: JSON.stringify(call.args) } }] }
      : { role: "assistant", content: "Done." };
    const chunk = (value: Json, finish: string | null) => ({ id: `dtc-${this.requests.length}`, object: "chat.completion.chunk", created: 1,
      model: MODEL_KEY, choices: [{ index: 0, delta: value, finish_reason: finish }] });
    res.writeHead(200, { "content-type": "text/event-stream" });
    res.end(`data: ${JSON.stringify(chunk(delta, null))}\n\ndata: ${JSON.stringify(chunk({}, call ? "tool_calls" : "stop"))}\n\ndata: [DONE]\n\n`);
  }
}

/** The native runtime reaches a tool that is not in every prompt through `call_tool`. */
const desktop = (name: string, args: Json = {}): ToolCall => ({ name: "call_tool", args: { name, arguments: args } });

describe.skipIf(IN_CONTAINER)("the desktop tools on a real node (built server, stand-in desktop-control extension)", () => {
  const publisher = new Publisher();
  const catalogKeys = generateKeyPairSync("ed25519");
  const model = new ScriptedModel();
  const sockets: WebSocket[] = [];
  let studio: Studio;
  let folder = "";
  let record = "";
  let toolLog = "";
  let modelId = "";
  /** The texts that prove a refusal, kept with the evidence. */
  const refusals: Record<string, string> = {};

  const gql = async (query: string, variables: Record<string, unknown> = {}): Promise<Json> => {
    const result = await studio.graphql(query, variables);
    if (result.errors?.length) throw new Error(result.errors.map((entry) => entry.message).join(" | "));
    return result.data!;
  };
  /** What the stand-in was asked so far, in order. */
  const recorded = (): Json[] => fs.readFileSync(record, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Json);
  const asked = (): Json[] => recorded().filter((entry) => !("stop" in entry));

  const agentDefinition = async (name: string, toolNames: string[]): Promise<string> => (await gql(
    "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name, role: "assistant", description: name, instructions: "Follow the request.", toolNames, skillNames: [] } },
  )).createAgentDefinition.id as string;

  const agentRun = async (agentDefinitionId: string, runtimeKind: string, llmModelIdentifier: string): Promise<string> => {
    const created = (await gql("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}", { input: {
      agentDefinitionId, workspaceRootPath: folder, llmModelIdentifier, autoExecuteTools: true, runtimeKind,
    } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  };

  /** A run's composer socket. */
  const open = async (kind: "agent" | "agent-team", id: string) => {
    const socket = new WebSocket(`${studio.server.serverUrl.replace(/^http/, "ws")}/ws/${kind}/${id}`);
    sockets.push(socket);
    const frames: Json[] = [];
    socket.on("message", (raw: unknown) => { try { frames.push(JSON.parse(String(raw)) as Json); } catch { /* not a frame */ } });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED" || frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"), `${kind} ${id} connected`);
    return { frames, send: (agentRunId: string, content: string) => sendE2eSendMessageCommand(socket, { agent_run_id: agentRunId, content }) };
  };
  type Stream = Awaited<ReturnType<typeof open>>;

  /**
   * One message to a native run: the model makes these calls one after the other; returns each call's result as the
   * model received it.
   */
  const turn = async (stream: Stream, runId: string, caseId: string, calls: Array<(results: string[]) => ToolCall>): Promise<string[]> => {
    const results: string[] = [];
    model.script(caseId, [
      ...calls.map((call, index): Step => (request) => {
        if (index > 0) results.push(request.toolResults.at(-1) ?? "");
        return { call: call(results) };
      }),
      (request) => { results.push(request.toolResults.at(-1) ?? ""); return {}; },
    ]);
    stream.send(runId, `CASE:${caseId} go`);
    await until(() => results.length === calls.length, `${caseId}: ${calls.length} tool results (have ${results.length})`);
    return results;
  };

  /** The names of the tools the scripted CLI is offered over MCP, from its reply to `LIST_TOOLS`. */
  const listedTools = async (stream: Stream, runId: string): Promise<string[]> => {
    stream.send(runId, "LIST_TOOLS");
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
  /** The scripted CLI calls one tool over MCP; returns what its MCP client got back (`result` or `error`), as text. */
  const mcpCall = async (stream: Stream, runId: string, name: string, args: Json): Promise<string> => {
    const lines = () => fs.readFileSync(toolLog, "utf8").split("\n").filter(Boolean);
    const before = lines().length;
    stream.send(runId, `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`);
    return (await until(() => lines().length > before ? lines().at(-1) : null, `${name} of ${runId}`));
  };

  beforeAll(async () => {
    await fs.promises.access(path.join(SERVER_DIR, "dist", "app.js"));
    folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "desktop-tools-e2e-")));
    record = path.join(folder, "record.jsonl");
    toolLog = path.join(folder, "mcp-calls.jsonl");
    fs.writeFileSync(record, "");
    fs.writeFileSync(toolLog, "");
    await model.listen();
    await publisher.start();
    studio = await Studio.start({
      label: "desktop-tools",
      publisher,
      extraEnvironment: {
        AUTOBYTEUS_EXTENSIONS_CATALOG_URL: `${publisher.url}/extensions-catalog.json`,
        AUTOBYTEUS_EXTENSIONS_CATALOG_PUBLIC_KEY: catalogKeys.publicKey.export({ type: "spki", format: "pem" }).toString(),
        LMSTUDIO_HOSTS: model.origin,
        ANTIGRAVITY_CLI_COMMAND: SCRIPTED_CLI,
        AGY_FAKE_CASE: "linked_skills",
        AGY_FAKE_TOOL_LOG: toolLog,
        DESKTOP_TOOLS_E2E_RECORD: record,
      },
    });
    const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}'))
      .reloadProviderModelCatalog.llmModels.map((entry: Json) => entry.modelIdentifier as string);
    modelId = models.find((id: string) => id.startsWith(MODEL_KEY))!;
    expect(modelId, models.join(", ")).toBeTruthy();
  }, 300_000);

  afterAll(async () => {
    for (const socket of sockets) socket.terminate();
    if (EVIDENCE_DIR && folder) {
      fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
      for (const file of [record, toolLog]) fs.copyFileSync(file, path.join(EVIDENCE_DIR, path.basename(file)));
      fs.writeFileSync(path.join(EVIDENCE_DIR, "refusals.json"), JSON.stringify(refusals, null, 2));
    }
    await disposeHarness();
    await publisher.stop();
    await model.close();
    if (folder) fs.rmSync(folder, { recursive: true, force: true });
  }, 120_000);

  it("DTC-01: without the extension, an agent is told Desktop Control is not on and where to turn it on", async () => {
    const runId = await agentRun(await agentDefinition("desktop-early", TOOLS), "autobyteus", modelId);
    const stream = await open("agent", runId);
    const [view, click] = await turn(stream, runId, "DTC-01", [() => desktop("view_desktop"), () => desktop("click_on_desktop", { x: 1, y: 1 })]);
    for (const result of [view!, click!]) {
      expect(result).toContain("DESKTOP_CONTROL_UNAVAILABLE");
      expect(result).toContain("Settings → Extensions");
    }
  }, 180_000);

  it("DTC-02: installed from the catalog, a look gives the model the picture and every action reaches the extension", async () => {
    const platform = (await gql("{ extensions(refreshCatalog: false) { platform } }")).extensions.platform as string;
    const description = describeTestExtension({
      id: EXTENSION_ID, name: "Desktop Control", description: "A stand-in.", contractVersion: 5, provides: "desktop-control", platforms: [platform],
    });
    const built = await buildTestPackage({ description, serverSource: STAND_IN });
    publisher.files.set("/desktop-control-1.0.0.tar.gz", built.bytes);
    const catalog = Buffer.from(JSON.stringify({ extensions: [{ ...description, packageUrl: `${publisher.url}/desktop-control-1.0.0.tar.gz`, sha256: built.sha256 }] }));
    publisher.files.set("/extensions-catalog.json", catalog);
    publisher.files.set("/extensions-catalog.json.sig", Buffer.from(sign(null, catalog, catalogKeys.privateKey).toString("base64")));
    await gql("{ extensions(refreshCatalog: true) { catalog } }");
    await gql("mutation($id:String!){ installExtension(id:$id){ id } }", { id: EXTENSION_ID });
    await until(async () => (await gql("{ extensions(refreshCatalog: false) { extensions { id state enabled ready } } }")).extensions.extensions
      .find((item: Json) => item.id === EXTENSION_ID && item.state === "installed" && item.enabled && item.ready), "installed and ready");

    const name = `desktop-operator-${randomUUID().slice(0, 6)}`;
    const runId = await agentRun(await agentDefinition(name, [...TOOLS, "read_file"]), "autobyteus", modelId);
    const stream = await open("agent", runId);
    const before = asked().length;
    const requestsBefore = model.requests.length;
    let picturePath = "";
    const [view, opened] = await turn(stream, runId, "DTC-02A", [
      () => desktop("view_desktop"),
      (results) => { picturePath = /"path":\s*"([^"]+\.png)"/.exec(results[0]!)?.[1] ?? ""; return { name: "read_file", args: { path: picturePath } }; },
    ]);
    expect(picturePath, view).toContain(path.join(EXTENSION_ID, "data", "pictures"));
    expect(view).toContain('"width"');
    expect((fs.statSync(picturePath).mode & 0o777).toString(8)).toBe("600");
    expect(opened).not.toContain("Error");
    // The file read_file opened is what the model was then given, as a picture.
    const images = () => model.requests.slice(requestsBefore).flatMap((request) => request.messages)
      .flatMap((message) => Array.isArray(message.content) ? message.content : []).filter((part: Json) => part?.type === "image_url");
    await until(() => images().length > 0, "a picture in a model request");
    expect(String(images()[0].image_url.url)).toBe(`data:image/png;base64,${PICTURE}`);

    const results = await turn(stream, runId, "DTC-02B", [
      () => desktop("click_on_desktop", { x: 10, y: 20 }),
      () => desktop("drag_on_desktop", { x: 1, y: 2, toX: 3, toY: 4 }),
      () => desktop("scroll_on_desktop", { x: 5, y: 6, direction: "down" }),
      () => desktop("type_on_desktop", { text: "Grüße € 你好" }),
      () => desktop("press_keys_on_desktop", { keys: "enter" }),
      () => desktop("press_keys_on_desktop", { keys: "ctrl+l" }),
      () => desktop("click_on_desktop", { x: -1, y: 0 }),
    ]);
    for (const done of results.slice(0, 5)) expect(done).toContain('"done"');
    expect(results[5]).toContain("DESKTOP_CONTROL_REFUSED");
    expect(results[5]).toContain("locked");
    expect(results[5]).toContain("The screen is locked (stand-in).");
    expect(results[6]).toContain("DESKTOP_CONTROL_ARGUMENT_INVALID");

    const run = { id: runId, agentName: name };
    expect(asked().slice(before)).toEqual([
      { view: { run } },
      { act: { run, action: { type: "click", x: 10, y: 20, button: "left", count: 1 } } },
      { act: { run, action: { type: "drag", x: 1, y: 2, toX: 3, toY: 4 } } },
      { act: { run, action: { type: "scroll", x: 5, y: 6, direction: "down", steps: 3 } } },
      { act: { run, action: { type: "type", text: "Grüße € 你好", terminal: false } } },
      { act: { run, action: { type: "keys", keys: "enter" } } },
      { act: { run, action: { type: "keys", keys: "ctrl+l" } } },
    ]);
  }, 300_000);

  it("DTC-03: an agent whose definition does not list the tools cannot find or call them", async () => {
    const runId = await agentRun(await agentDefinition("no-desktop", ["read_file"]), "autobyteus", modelId);
    const stream = await open("agent", runId);
    const before = asked().length;
    const [found, called] = await turn(stream, runId, "DTC-03", [
      // The answer repeats the query, so the query names no tool.
      () => ({ name: "search_tools", args: { query: "desktop screen click" } }),
      () => desktop("view_desktop"),
    ]);
    Object.assign(refusals, { "DTC-03 search_tools": found, "DTC-03 call_tool view_desktop": called });
    for (const tool of TOOLS) expect(found).not.toContain(tool);
    expect(called).not.toContain('"path"');
    expect(called).toContain("Tool 'view_desktop' not found or configured for agent");
    expect(asked().length).toBe(before);
  }, 180_000);

  it("DTC-04: over Agent Tools MCP the tools are listed and work for an agent that has them, and not for one that has not", async () => {
    const name = `desktop-mcp-${randomUUID().slice(0, 6)}`;
    const runId = await agentRun(await agentDefinition(name, TOOLS), "antigravity_cli", AGY_MODEL);
    const stream = await open("agent", runId);
    expect(await listedTools(stream, runId)).toEqual(expect.arrayContaining(TOOLS));
    const before = asked().length;
    expect(await mcpCall(stream, runId, "view_desktop", {})).toContain(".png");
    expect(await mcpCall(stream, runId, "click_on_desktop", { x: 7, y: 8, button: "right", count: 2 })).toContain("done");
    const refused = await mcpCall(stream, runId, "press_keys_on_desktop", { keys: "ctrl+l" });
    expect(refused).toContain("DESKTOP_CONTROL_REFUSED");
    expect(refused).toContain("locked");
    const run = { id: runId, agentName: name };
    expect(asked().slice(before)).toEqual([
      { view: { run } },
      { act: { run, action: { type: "click", x: 7, y: 8, button: "right", count: 2 } } },
      { act: { run, action: { type: "keys", keys: "ctrl+l" } } },
    ]);

    const otherId = await agentRun(await agentDefinition("mcp-without", ["read_file", "list_running_agents"]), "antigravity_cli", AGY_MODEL);
    const other = await open("agent", otherId);
    const otherListed = await listedTools(other, otherId);
    for (const tool of TOOLS) expect(otherListed).not.toContain(tool);
    const unchanged = asked().length;
    const denied = await mcpCall(other, otherId, "view_desktop", {});
    refusals["DTC-04 view_desktop over MCP without the tool"] = denied;
    expect(denied).not.toContain(".png");
    expect(denied).toContain("Tool is not enabled for this session");
    expect(asked().length).toBe(unchanged);
  }, 300_000);

  it("DTC-05: a team member's calls carry the name of its own definition", async () => {
    const leadName = `desktop-lead-${randomUUID().slice(0, 6)}`;
    const memberName = `desktop-member-${randomUUID().slice(0, 6)}`;
    const lead = await agentDefinition(leadName, ["read_file"]);
    const member = await agentDefinition(memberName, TOOLS);
    const teamDefinitionId = (await gql("mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}", { input: {
      name: `desktop-team-${randomUUID().slice(0, 6)}`, description: "DTC-05", instructions: "Wait for a message.", coordinatorMemberName: "lead",
      nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "operator", ref: member, refScope: "SHARED" }],
    } })).createAgentTeamDefinition.id as string;
    const launch = { runtimeKind: "autobyteus", llmModelIdentifier: modelId, autoExecuteTools: true, workspaceRootPath: folder };
    const team = (await gql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}", { input: {
      teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...launch }],
      memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...launch }, { memberAddress: "/operator", agentDefinitionId: member, ...launch }],
    } })).createAgentTeamRun;
    expect(team.success, team.message).toBe(true);
    const tree = (await gql("query($teamRunId:String!){ getTeamRunResumeConfig(teamRunId:$teamRunId){ executionTree } }", { teamRunId: team.teamRunId }))
      .getTeamRunResumeConfig.executionTree as Record<string, unknown>;
    const operator = flattenE2eConfiguredAgentExecutions(tree).find((execution) => execution.memberAddress === "/operator")!;
    const stream = await open("agent-team", team.teamRunId as string);
    const before = asked().length;
    const [viewed] = await turn(stream, operator.agentRunId, "DTC-05", [() => desktop("view_desktop")]);
    expect(viewed).toContain(".png");
    expect(asked().slice(before)).toEqual([{ view: { run: { id: operator.agentRunId, agentName: memberName } } }]);
  }, 300_000);

  it("DTC-06: turned off it is not on again, and removing it while off tells the part that it is being removed", async () => {
    await gql("mutation($id:String!){ setExtensionEnabled(id:$id, enabled:false){ id } }", { id: EXTENSION_ID });
    const runId = await agentRun(await agentDefinition("desktop-late", TOOLS), "autobyteus", modelId);
    const stream = await open("agent", runId);
    const before = asked().length;
    const [viewed] = await turn(stream, runId, "DTC-06", [() => desktop("view_desktop")]);
    expect(viewed).toContain("DESKTOP_CONTROL_UNAVAILABLE");
    expect(asked().length).toBe(before);
    // Off stops the part without the word; the Remove that follows loads it again and says why.
    expect(recorded().filter((entry) => "stop" in entry).map((entry) => entry.stop?.removing === true)).toEqual([false]);
    await gql("mutation($id:String!){ removeExtension(id:$id){ id } }", { id: EXTENSION_ID });
    await until(async () => !(await gql("{ extensions(refreshCatalog: false) { extensions { id state } } }")).extensions.extensions
      .some((item: Json) => item.id === EXTENSION_ID && item.state !== "notInstalled"), "removed");
    expect(recorded().filter((entry) => "stop" in entry).map((entry) => entry.stop?.removing === true)).toEqual([false, true]);
  }, 300_000);
});
