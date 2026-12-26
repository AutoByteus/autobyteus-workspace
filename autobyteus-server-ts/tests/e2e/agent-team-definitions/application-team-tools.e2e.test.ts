/**
 * The tools set on an application's own Team reach the members of the runs the application starts (autobyteus-965,
 * REQ-006), on the BUILT server with a real application worker: the probe application package
 * (`tests/fixtures/application-configuration/build-package.mjs`), its backend starting the Team run, the application's
 * admission check, and a configured stdio MCP server (`cmr_echo`). The runtime is the scripted AGY CLI
 * (`linked_skills`). No model.
 *
 * A run the application starts takes the tools at its start and does not follow later changes, of the Team's tools or
 * of an agent's own (its execution profile has no tool list updates). A Team run the user starts in the Studio does.
 *
 *   APP-01  a member of a run the application starts has its own tools and the Team's, the MCP tool included, and runs it.
 *   APP-02  for an application imported the ordinary way, a save of its Team is refused (the rule every Team field has:
 *           an application's source is not written by the app), so its author sets the tools in the package.
 *   APP-03  when the same folder is also an agent package (the way the app accepts that save), the save writes the
 *           Team file and reaches the member of a live run the user started in the Studio, with its notice (the save's
 *           own change signal), and the application's next run takes the saved tools.
 *   APP-04  a Team that names a tool this node does not have keeps the application from being used, naming the tool.
 *
 * Built server first: pnpm -C autobyteus-server-ts build. Run:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
 *     ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-team-definitions/application-team-tools.e2e.test.ts --no-watch
 * TEAM_TOOLS_E2E_EVIDENCE_DIR keeps a JSON receipt.
 */
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
  CONFIGURATION_PROBE_TOOL,
} from "../../fixtures/application-configuration/build-package.mjs";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { flattenE2eConfiguredAgentExecutions } from "../helpers/team-run-metadata-helpers.js";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";

const AGY_CLI = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1" && existsSync(path.resolve("dist/app.js"))
  && AGY_CLI !== "" && spawnSync(AGY_CLI, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;

const FIXTURE = fileURLToPath(new URL("../../../../autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs", import.meta.url));
const ECHO = "cmr_echo";
type Rec = Record<string, any>;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 90_000) => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) { try { if (await check()) return; } catch (error) { last = error; } await wait(150); }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last)})` : ""}`);
};
const stringsIn = (value: unknown): string[] => {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(stringsIn);
  return value && typeof value === "object" ? Object.values(value).flatMap(stringsIn) : [];
};
const toolsOf = (reply: string) => (JSON.parse(reply.slice("TOOLS:".length)) as Rec[]).map((tool) => tool.name as string).sort();

suite("Team tools of an application's own Team (built server, application worker; scripted AGY, real stdio MCP server)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-team-tools-${process.pid}-${Date.now()}`);
  const packages = path.join(os.tmpdir(), `app-team-tools-packages-${process.pid}-${Date.now()}`);
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | null = null;
  const evidence: Rec = {};
  let applicationId = "";
  let binding: { bindingId: string; teamRunId: string };
  let agentRunId = "";

  const graphql = async <T = any>(query: string, variables: Rec = {}): Promise<T> => {
    const response = await fetch(`${server!.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  const rest = async (method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> => {
    const response = await fetch(`${server!.serverUrl}/rest${route}`, { method,
      headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  };
  /** A backend query as the application's page sends it. */
  const pageQuery = async (application: string, name: string, input: unknown = {}) => {
    const page = await rest("GET", `/applications/${encodeURIComponent(application)}/page`);
    if (page.status !== 200) return page;
    return rest("POST", `${page.body.pagePath as string}/backend/queries/${name}`, { input });
  };
  /** Imports a probe package whose own Team sets `teamTools`; answers the application's ID on this node. */
  const importApplication = async (localApplicationId: string, teamTools: string[]) => {
    const built = buildConfigurationProbePackage({ destination: path.join(packages, localApplicationId), applicationId: localApplicationId });
    const teamConfig = path.join(built.applicationRoot, "agent-teams", "probe-team", "team-config.json");
    await fs.writeFile(teamConfig, `${JSON.stringify({ ...JSON.parse(await fs.readFile(teamConfig, "utf8")), toolNames: teamTools }, null, 2)}\n`);
    await graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`,
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    const app = (await graphql("{ listApplications { id localApplicationId } }")).listApplications
      .find((entry: Rec) => entry.localApplicationId === localApplicationId) as Rec;
    const entered = await rest("POST", `/applications/${encodeURIComponent(app.id)}/backend/ensure-ready`);
    return { id: app.id as string, teamConfig, packageRoot: built.packageRoot, entered };
  };
  const conversation = async () => historyEntriesOfFrames((await graphql(
    `query($a:String!,$root:AgentRunHistoryRoot){agentRunHistoryPage(agentRunId:$a,root:$root){frames}}`,
    { a: agentRunId, root: { kind: "agent_team", runId: binding.teamRunId } })).agentRunHistoryPage?.frames ?? []);
  const replies = async (prefix: string) => stringsIn(await conversation()).filter((entry) => entry.startsWith(prefix));
  /** Sends one input through the application and returns the member's next reply starting with `prefix`. */
  const ask = async (content: string, prefix: string) => {
    const before = (await replies(prefix)).length;
    const sent = await pageQuery(applicationId, "sendProbeInput", { bindingId: binding.bindingId, text: content });
    expect(sent.status, JSON.stringify(sent.body)).toBe(200);
    let found: string[] = [];
    await until(async () => { found = await replies(prefix); return found.length > before; }, `${prefix} reply to ${content.slice(0, 60)}`);
    return found[found.length - 1]!;
  };
  const memberRunId = async (teamRunId: string) => {
    const tree = (await graphql("query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: teamRunId }))
      .getTeamRunResumeConfig.executionTree;
    return flattenE2eConfiguredAgentExecutions(tree).find((member) => member.memberAddress === "/probe")!.agentRunId;
  };
  /** A Team run of the application's Team that the user starts in the Studio, sent to on its Team view. */
  const startStudioRun = async () => {
    const team = await probeTeam();
    const agentDefinitionId = (await graphql("query{agentDefinitions{id ownerApplicationId}}")).agentDefinitions
      .find((agent: Rec) => agent.ownerApplicationId === applicationId).id as string;
    const runConfig = { workspaceRootPath: path.join(runtimeRoot, "home"), llmModelIdentifier: "gemini-3.8-flash-low",
      llmConfig: null, autoExecuteTools: true, runtimeKind: "antigravity_cli" };
    const created = (await graphql("mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}",
      { input: { teamDefinitionId: team.id, teamConfigs: [{ teamAddress: "/", ...runConfig }],
        memberConfigs: [{ memberAddress: "/probe", agentDefinitionId, ...runConfig }] } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const teamRunId = created.teamRunId as string;
    const member = await memberRunId(teamRunId);
    const socket = new WebSocket(`ws://127.0.0.1:${server!.port}/ws/agent-team/${teamRunId}`);
    let ready = false;
    socket.on("message", (raw: unknown) => { if (String(raw).includes('"TEAM_EXECUTION_VIEW_SNAPSHOT"')) ready = true; });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => ready, "the Studio run's Team view");
    const entries = async () => stringsIn(historyEntriesOfFrames((await graphql(
      `query($a:String!,$root:AgentRunHistoryRoot){agentRunHistoryPage(agentRunId:$a,root:$root){frames}}`,
      { a: member, root: { kind: "agent_team", runId: teamRunId } })).agentRunHistoryPage?.frames ?? []));
    const lists = async () => (await entries()).filter((entry) => entry.startsWith("TOOLS:"));
    return {
      teamRunId,
      listTools: async () => {
        const before = (await lists().catch(() => [] as string[])).length;
        sendE2eSendMessageCommand(socket, { agent_run_id: member, content: "LIST_TOOLS" });
        let found: string[] = [];
        await until(async () => { found = await lists(); return found.length > before; }, "the Studio run's tool list");
        return toolsOf(found[found.length - 1]!);
      },
      notices: async () => (await entries()).filter((entry) => entry.includes("Your tools changed.")),
      stop: async () => {
        socket.terminate();
        await graphql("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}", { id: teamRunId });
      },
    };
  };
  const probeTeam = async () => (await graphql("query{agentTeamDefinitions{id name toolNames revision ownershipScope ownerApplicationId personalSettings personalSettingsBase}}"))
    .agentTeamDefinitions.find((team: Rec) => team.ownerApplicationId === applicationId) as Rec;
  const saveTeam = async (fields: Rec) => {
    const team = await probeTeam();
    return (await graphql("mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){id toolNames personalSettings personalSettingsBase}}",
      { input: { id: team.id, expectedRevision: team.revision, ...fields } })).updateAgentTeamDefinition as Rec;
  };
  let installed: Awaited<ReturnType<typeof importApplication>>;

  beforeAll(async () => {
    await fs.mkdir(path.join(runtimeRoot, "home"), { recursive: true });
    server = await startBuiltTestServer({ runtimeRoot, timeoutMs: 240_000, environment: { HOME: path.join(runtimeRoot, "home"),
      ANTIGRAVITY_CLI_COMMAND: AGY_CLI, AGY_FAKE_CASE: "linked_skills" } });
    await graphql("mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { __typename } } }",
      { input: { serverId: "cmr", transportType: "STDIO", enabled: true, toolNamePrefix: "cmr",
        stdioConfig: { command: process.execPath, args: [FIXTURE], cwd: runtimeRoot, env: [] } } });
    const discovered = (await graphql("mutation($id: String!) { discoverAndRegisterMcpServerTools(serverId: $id) { success message } }", { id: "cmr" }))
      .discoverAndRegisterMcpServerTools;
    expect(discovered.success, discovered.message).toBe(true);
  }, 300_000);

  afterAll(async () => {
    if (binding) await pageQuery(applicationId, "stopProbeBinding", { bindingId: binding.bindingId }).catch(() => undefined);
    await server?.stop();
    const dir = process.env.TEAM_TOOLS_E2E_EVIDENCE_DIR;
    if (dir) {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, "application-team-tools.json"), `${JSON.stringify(evidence, null, 2)}\n`);
    }
    await removeOwnedTestRuntime(runtimeRoot);
    await fs.rm(packages, { recursive: true, force: true });
  }, 120_000);

  it("APP-01: a member of a run the application starts has its own tools and its Team's, and runs the Team's MCP tool", async () => {
    installed = await importApplication(CONFIGURATION_PROBE_APPLICATION_ID, ["list_projects", ECHO]);
    expect(installed.entered.status, JSON.stringify(installed.entered.body)).toBe(200);
    applicationId = installed.id;
    expect(await probeTeam()).toMatchObject({ toolNames: ["list_projects", ECHO], personalSettings: [], personalSettingsBase: null });
    const started = await pageQuery(applicationId, "launchProbeRun", { launchRequestId: randomUUID(), text: "LIST_TOOLS" });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    binding = started.body.result;
    agentRunId = await memberRunId(binding.teamRunId);
    await until(async () => (await replies("TOOLS:")).length > 0, "the first tool list");
    const tools = toolsOf((await replies("TOOLS:"))[0]!);
    expect(tools).toEqual(expect.arrayContaining([CONFIGURATION_PROBE_TOOL, "list_projects", ECHO]));
    const called = await ask(`CALL_TOOL:${JSON.stringify({ name: ECHO, arguments: { text: "from the application run" } })}`, "CALLED:");
    expect(called).toContain("from the application run");
    evidence.app01 = { applicationId, team: await probeTeam(), teamRunId: binding.teamRunId, tools, called };
  }, 300_000);

  it("APP-02: an imported application's own Team is not written by the app: the save is refused and nothing changes", async () => {
    const before = await fs.readFile(installed.teamConfig, "utf8");
    const beforeTools = toolsOf(await ask("LIST_TOOLS", "TOOLS:"));
    const refusals: string[] = [];
    for (const fields of [{ toolNames: ["list_projects", ECHO, "create_task"] }, { description: "A new description." }]) {
      await saveTeam(fields).then(() => { throw new Error(`saved: ${JSON.stringify(fields)}`); },
        (error: Error) => { refusals.push(error.message); });
    }
    for (const refusal of refusals) expect(refusal).toContain("is part of the app's implementation and cannot be changed from the app");
    expect(await fs.readFile(installed.teamConfig, "utf8")).toBe(before);
    expect(await probeTeam()).toMatchObject({ toolNames: ["list_projects", ECHO], personalSettings: [] });
    expect(toolsOf(await ask("LIST_TOOLS", "TOOLS:"))).toEqual(beforeTools);
    evidence.app02 = { refusals, tools: beforeTools };
  }, 300_000);

  it("APP-03: with the folder also an agent package, a save reaches the member of a live Studio run of that Team", async () => {
    await graphql("mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: installed.packageRoot } });
    const studio = await startStudioRun();
    const fileTools = async () => (JSON.parse(await fs.readFile(installed.teamConfig, "utf8")) as Rec).toolNames as string[];
    // A Studio run has the member's and the Team's tools; the application's own tool exists only in application runs.
    expect(await studio.listTools()).toEqual(expect.arrayContaining(["list_projects", ECHO]));
    // An application's own Team has no personal settings: the accepted save writes its file.
    expect(await saveTeam({ toolNames: ["list_projects", "create_task"] }))
      .toMatchObject({ toolNames: ["list_projects", "create_task"], personalSettings: [], personalSettingsBase: null });
    expect(await fileTools()).toEqual(["list_projects", "create_task"]);
    let saved: string[] = [];
    await until(async () => { saved = await studio.listTools(); return saved.includes("create_task") && !saved.includes(ECHO); },
      "the member gets the saved tools");
    expect(saved).toContain("list_projects");
    // No folder reload and no personal settings write announces this Team: the notice proves the save's own signal.
    const notices = [...new Set(await studio.notices())];
    expect(notices.join("\n")).toContain("create_task");
    expect(notices.some((notice) => notice.includes("No longer available") && notice.includes(ECHO))).toBe(true);
    await studio.stop();

    await pageQuery(applicationId, "stopProbeBinding", { bindingId: binding.bindingId });
    const started = await pageQuery(applicationId, "launchProbeRun", { launchRequestId: randomUUID(), text: "LIST_TOOLS" });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    binding = started.body.result;
    agentRunId = await memberRunId(binding.teamRunId);
    await until(async () => (await replies("TOOLS:")).length > 0, "the next application run's tool list");
    const next = toolsOf((await replies("TOOLS:"))[0]!);
    expect(next).toEqual(expect.arrayContaining([CONFIGURATION_PROBE_TOOL, "list_projects", "create_task"]));
    expect(next).not.toContain(ECHO);
    evidence.app03 = { saved, notices, nextApplicationRun: next };
  }, 300_000);

  it("APP-04: a Team that names a tool this node does not have keeps the application from being used, naming the tool", async () => {
    const other = await importApplication("probe-missing-tool", ["not_on_this_node"]);
    expect(other.entered.status, JSON.stringify(other.entered.body)).not.toBe(200);
    expect(JSON.stringify(other.entered.body)).toContain("tool 'not_on_this_node' is not registered");
    const started = await pageQuery(other.id, "launchProbeRun", { launchRequestId: randomUUID(), text: "LIST_TOOLS" });
    expect(started.status, JSON.stringify(started.body)).not.toBe(200);
    expect(JSON.stringify(started.body)).toContain("not_on_this_node");
    evidence.app04 = { ensureReady: other.entered, launch: started };
  }, 300_000);
});
