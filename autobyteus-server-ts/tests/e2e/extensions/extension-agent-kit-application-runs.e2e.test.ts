/**
 * What an application's agents get from their ticked extensions, on a real node (autobyteus-961; AC-006, REQ-004): the BUILT
 * server (`dist/app.js`, a test-owned data root) installs two extensions from a test-signed catalog, each with one tool and
 * one skill: the Computer Engine (a stand-in that provides `computer-engine`) and another one without a role. An
 * application's backend starts, through its own routes, its own agent, its team (with the team's own member) and one of
 * the user's agents, each with both extensions ticked. The runs use the scripted AGY CLI, which lists the MCP tools its
 * run is offered (`LIST_TOOLS`), reads the skills its run holds (`READ_SKILLS`) and calls a tool (`CALL_TOOL:`).
 *
 * - EAA-01 the application's own agent: the engine's tool and skill, nothing of the other; a direct call of the other's tool
 *   is refused;
 * - EAA-02 the member of the application's own team: the same;
 * - EAA-03 a user's agent the application starts: nothing of the other extension, also after the agent's ticks change while
 *   the run is live; a new run has the engine's kit; the first run, restored after a restart, has the engine's tool and
 *   still nothing of the other;
 * - EAA-04 the user's own run of that same agent has both.
 *
 * No credentials, no model, no virtual machine.
 * Prerequisite: `pnpm -C autobyteus-server-ts build`.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions/extension-agent-kit-application-runs.e2e.test.ts --no-watch
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { buildComputerProbePackage } from "../../fixtures/application-computers/build-package.mjs";
import { agentToolServerPart, buildTestPackage, describeTestExtension, testAgentTool, testSkillFiles } from "../../fixtures/extension-packages.js";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";
import { disposeHarness } from "../applications/helpers/listing-harness.js";
import { extensionList, extensionMutation, settledExtension, TestExtensionCatalog } from "../computers/helpers/test-engine.js";

type Json = Record<string, any>;
type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;

const AGY_CLI = path.resolve(import.meta.dirname, "../../fixtures/agy-failure-cli.mjs");
/** AutoByteus offers the Computer Engine only outside a container; this suite's node is on a computer wherever it runs. */
const OUTSIDE_CONTAINER = pathToFileURL(path.resolve(import.meta.dirname, "../../fixtures/outside-container-node.mjs")).href;
const AGY_MODEL = "gemini-3.8-flash-low";
const ENGINE = { id: "computer-engine", tool: "engine_probe", skill: "engine-guide" };
const OTHER = { id: "kit-greeter", tool: "greet_from_kit", skill: "kit-greeting" };
const BOTH = [OTHER.id, ENGINE.id];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(label: string, probe: () => T | undefined | null | false | Promise<T | undefined | null | false>, ms = 90_000): Promise<T> => {
  const deadline = Date.now() + ms;
  for (;;) {
    const value = await probe();
    if (value !== undefined && value !== null && value !== false) return value as T;
    if (Date.now() > deadline) throw new Error(`Timed out after ${ms} ms waiting for ${label}`);
    await wait(100);
  }
};

/** A run one can send a message to; `teamRunId` for a team's member, whose history is read within its team. */
type Run = Readonly<{ runId: string; teamRunId?: string; send: (content: string) => unknown }>;

describe("an application's agents and their ticked extensions (built server, autobyteus-961)", () => {
  const catalog = new TestExtensionCatalog();
  const runtimeRoot = path.join(testRuntimeRoot, `app-kits-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const sockets: WebSocket[] = [];
  let folder = "";
  let toolLog = "";
  let server: RunningServer | null = null;
  let url = "";
  let applicationId = "";
  let pagePath = "";
  /** The user's own agent, ticked with the other extension only until EAA-03 ticks the engine too. */
  let sharedDefinition = "";

  let port = 0;
  let environment: NodeJS.ProcessEnv = {};
  const startNode = async (): Promise<void> => {
    server = await startBuiltTestServer({ runtimeRoot, port, timeoutMs: 240_000, environment });
    url = server.serverUrl;
  };
  /** Stops the node, starts it again on the same data, and enters the application again. */
  const restartNode = async (): Promise<void> => {
    await server!.stop();
    await startNode();
    await enterApplication();
  };
  const enterApplication = async (): Promise<void> => {
    const route = `/applications/${encodeURIComponent(applicationId)}`;
    expect((await rest("POST", `${route}/backend/ensure-ready`)).status).toBe(200);
    pagePath = (await rest("GET", `${route}/page`)).body.pagePath;
  };
  const graphql = async (query: string, variables: Json = {}): Promise<Json> => {
    const response = await fetch(`${url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as Json;
    if (body.errors?.length) throw new Error(body.errors.map((error: Json) => error.message).join(" | "));
    return body.data;
  };
  const rest = async (method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> => {
    const response = await fetch(`${url}/rest${route}`, {
      method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  /** A query of the application's backend, as its page calls it. */
  const backend = async (name: string, input: Json): Promise<Json> => {
    const answer = await rest("POST", `${pagePath}/backend/queries/${name}`, { input });
    expect(answer.status, `${name}: ${JSON.stringify(answer.body)}`).toBe(200);
    return answer.body.result as Json;
  };

  /** The scripted CLI's replies in the run's history that start with `marker`, oldest first. */
  const replies = async (run: Run, marker: string): Promise<string[]> => {
    const root = run.teamRunId ? `, root: { kind: "agent_team", runId: ${JSON.stringify(run.teamRunId)} }` : "";
    const { page } = await graphql(`query($id: String!) { page: agentRunHistoryPage(agentRunId: $id${root}) { conversation: frames } }`, { id: run.runId });
    const found: string[] = [];
    const walk = (value: unknown): void => {
      if (typeof value === "string") { if (value.startsWith(marker)) found.push(value); }
      else if (value && typeof value === "object") Object.values(value).forEach(walk);
    };
    walk(historyEntriesOfFrames(page?.conversation ?? []));
    return found;
  };
  /** One message and the scripted CLI's reply to it, parsed. A run still ending its turn takes the next one after it. */
  const ask = async (run: Run, content: string, marker: string): Promise<any> => {
    await wait(1_500);
    const before = (await replies(run, marker)).length;
    await run.send(content);
    const reply = await until(`${marker} of ${content} from ${run.runId}`, async () => (await replies(run, marker))[before]);
    return JSON.parse(reply.slice(marker.length));
  };
  const listedTools = async (run: Run): Promise<string[]> =>
    ((await ask(run, "LIST_TOOLS", "TOOLS:")) as Json[]).map((tool) => tool.name as string);
  const heldSkills = async (run: Run): Promise<string[]> =>
    ((await ask(run, "READ_SKILLS", "SKILLS:")) as Json[]).map((skill) => skill.name as string).sort();
  /** Calls a tool over MCP; returns what the scripted CLI's MCP client got back. */
  const callTool = async (run: Run, name: string): Promise<Json> => {
    const lines = () => (fs.existsSync(toolLog) ? fs.readFileSync(toolLog, "utf8").split("\n").filter(Boolean) : []);
    await wait(1_500);
    const before = lines().length;
    await run.send(`CALL_TOOL:${JSON.stringify({ name, arguments: {} })}`);
    return JSON.parse(await until(`the call of ${name}`, () => (lines().length > before ? lines().at(-1) : null)));
  };
  /** What the test extension's handler answered: the tool it ran, from the call's text. */
  const answeredTool = (called: Json): string | undefined => called.result && JSON.parse(called.result.content[0].text).tool;
  /** A run of the application's binding, sent to as the application's backend does. */
  const ofBinding = (bindingId: string, runId: string, member: Readonly<{ teamRunId: string; memberAddress: string }> | null = null): Run => ({
    runId, teamRunId: member?.teamRunId,
    send: (text) => backend("sendInput", { bindingId, memberAddress: member?.memberAddress ?? null, text }),
  });
  /** The kit of one application run: the engine's tool and skill, none of the other's, and no direct call of it. */
  const expectEngineOnly = async (run: Run): Promise<void> => {
    const tools = await listedTools(run);
    expect(tools).toContain(ENGINE.tool);
    expect(tools).not.toContain(OTHER.tool);
    expect(await heldSkills(run)).toEqual([ENGINE.skill]);
    expect((await callTool(run, OTHER.tool)).error).toMatchObject({ message: "Unknown MCP tool" });
    expect(answeredTool(await callTool(run, ENGINE.tool))).toBe(ENGINE.tool);
  };

  const launch = (name: "launchAgent" | "launchShared", input: Json = {}) =>
    backend(name, { launchRequestId: `eaa-${randomBytes(4).toString("hex")}`, text: "Say you are here.", ...input });

  beforeAll(async () => {
    folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "app-kits-")));
    toolLog = path.join(folder, "agy-tool-calls.jsonl");
    await catalog.start();
    port = await reserveLoopbackPort();
    environment = createSanitizedTestEnvironment({
      HOME: folder, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9", ...catalog.nodeEnvironment(),
      NODE_OPTIONS: `--import ${OUTSIDE_CONTAINER}`,
      ANTIGRAVITY_CLI_COMMAND: AGY_CLI, RUN_AGY_FAILURE_E2E: "1", AGY_FAKE_CASE: "linked_skills", AGY_FAKE_TOOL_LOG: toolLog,
    });
    await startNode();

    const platform = (await extensionList(url)).platform;
    const entries: Json[] = [];
    for (const [kit, role] of [[ENGINE, { provides: "computer-engine", contractVersion: 10 }], [OTHER, { contractVersion: 8 }]] as const) {
      const description = describeTestExtension({
        id: kit.id, name: kit.id, description: `Gives ${kit.tool}.`, platforms: [platform], agentTools: [testAgentTool(kit.tool)], ...role,
      });
      const built = await buildTestPackage({
        description, serverSource: agentToolServerPart("1.0.0", [kit.tool]), files: testSkillFiles(kit.skill),
      });
      entries.push(catalog.entry(description, built.bytes));
    }
    catalog.publish(entries);
    expect((await extensionList(url, true)).catalog).toBe("verified");
    for (const { id } of [ENGINE, OTHER]) {
      await extensionMutation(url, "installExtension", id);
      expect(await settledExtension(url, id, 120_000)).toMatchObject({ state: "installed", enabled: true, ready: true });
    }

    sharedDefinition = (await graphql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }", { input: {
      name: "The user's own agent", role: "assistant", description: "A user's agent an application starts.", instructions: "Follow the request.",
      toolNames: [], skillNames: [], extensionIds: [OTHER.id],
    } })).createAgentDefinition.id;

    const built = buildComputerProbePackage({ destination: path.join(folder, "package"), extensionIds: BOTH });
    await graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    applicationId = (await graphql("{ listApplications { id localApplicationId } }")).listApplications
      .find((application: Json) => application.localApplicationId === "computer-probe").id;
    await enterApplication();
  }, 420_000);

  afterAll(async () => {
    for (const socket of sockets) socket.terminate();
    if (server && server.child.exitCode === null) await server.stop().catch(() => server!.child.kill("SIGKILL"));
    await catalog.stop().catch(() => undefined);
    await disposeHarness().catch(() => undefined);
    await removeOwnedTestRuntime(runtimeRoot);
    if (folder) fs.rmSync(folder, { recursive: true, force: true });
  }, 180_000);

  it("EAA-01: the application's own agent has the engine's tool and skill and nothing of the other extension it ticks", async () => {
    const started = await launch("launchAgent");
    await expectEngineOnly(ofBinding(started.bindingId, started.agentRunId));
  }, 300_000);

  it("EAA-02: a member of the application's own team gets the same", async () => {
    const team = await backend("launchTeam", { launchRequestId: `eaa-${randomBytes(4).toString("hex")}`, text: "Say you are here." });
    const { agentRunId, memberAddress } = team.members[0];
    await expectEngineOnly(ofBinding(team.bindingId, agentRunId, { teamRunId: team.teamRunId, memberAddress }));
  }, 300_000);

  it("EAA-03: a user's agent the application starts gets nothing of the other extension, also after its ticks change", async () => {
    const started = await launch("launchShared", { definitionId: sharedDefinition });
    const run = ofBinding(started.bindingId, started.agentRunId);
    // It ticks the other extension only.
    expect(await listedTools(run)).not.toContain(OTHER.tool);
    expect(await heldSkills(run)).toEqual([]);

    // The user ticks the engine too. An application's run takes no change of its definition while it runs.
    await graphql("mutation($input: UpdateAgentDefinitionInput!) { updateAgentDefinition(input: $input) { id } }",
      { input: { id: sharedDefinition, extensionIds: BOTH } });
    expect(await listedTools(run)).not.toContain(OTHER.tool);
    expect(await heldSkills(run)).not.toContain(OTHER.skill);

    // A new run of it gets the engine's kit, nothing else.
    const next = await launch("launchShared", { definitionId: sharedDefinition });
    await expectEngineOnly(ofBinding(next.bindingId, next.agentRunId));

    // The first run, restored after a restart: its tools are resolved again, still as an application's run. (An
    // Antigravity run keeps the skills it was created with.)
    await restartNode();
    const tools = await listedTools(run);
    expect(tools).toContain(ENGINE.tool);
    expect(tools).not.toContain(OTHER.tool);
    expect(await heldSkills(run)).not.toContain(OTHER.skill);
    expect((await callTool(run, OTHER.tool)).error).toMatchObject({ message: "Unknown MCP tool" });
  }, 420_000);

  it("EAA-04: the user's own run of that agent has both extensions' tools and skills", async () => {
    const created = (await graphql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }", { input: {
      agentDefinitionId: sharedDefinition, workspaceRootPath: folder, llmModelIdentifier: AGY_MODEL, autoExecuteTools: true,
      runtimeKind: "antigravity_cli", llmConfig: null,
    } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const socket = new WebSocket(`${url.replace(/^http/, "ws")}/ws/agent/${created.runId}`);
    sockets.push(socket);
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    const run: Run = { runId: created.runId, send: (content) => socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: {
      message_id: `eaa-${randomBytes(6).toString("hex")}`, dedupe_key: `agent_run_input:eaa:${randomBytes(6).toString("hex")}`,
      context_file_paths: [], image_urls: [], content,
    } })) };

    expect(await listedTools(run)).toEqual(expect.arrayContaining([OTHER.tool, ENGINE.tool]));
    expect(await heldSkills(run)).toEqual([ENGINE.skill, OTHER.skill]);
    expect(answeredTool(await callTool(run, OTHER.tool))).toBe(OTHER.tool);
  }, 300_000);
});
