/**
 * The tools set on a Team reach every member that runs, and nobody else (autobyteus-965), on the BUILT server with a
 * real restart: the definition services, run launch and restore, delegation, an Org, live tool-list updates, each
 * run's scoped Agent Tools MCP and a configured stdio MCP server
 * (`autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs`, tool `cmr_echo`). The runtime is the scripted AGY CLI
 * (`tests/fixtures/agy-failure-cli.mjs`, `linked_skills`): `LIST_TOOLS` replies with the tools the run's Agent Tools
 * session exposes and `CALL_TOOL:{…}` calls one. No model, no provider. What each real runtime program is given is
 * proved by `tests/e2e/runtime/teams/team-tools-real-runtimes.e2e.test.ts`.
 *
 *   TT-01  (AC-009) a Team saved without `toolNames` reads, runs and saves with no Team tools; reading rewrites nothing.
 *   TT-03  (AC-003) tools added while its members run reach each of them without a restart, and its notice names them.
 *   TT-02  (AC-001 server part, AC-002) a new run: every member has its own and the Team's tools, each once; an MCP
 *          tool of the Team runs.
 *   TT-04  (AC-004) a removed Team tool stays with the member whose own tools list it.
 *   TT-05  (AC-002 alternate) a Team tool whose MCP server was removed is left out and the members still start.
 *   TT-06  (AC-007) the member's agent run on its own or delegated on its own has none; in another Team only that one's.
 *   TT-07  (AC-006) a delegated copy of the Team, an Org's mounted Team and an Org-owned Team: their members have the
 *          Team's tools; the delegator and the Org's own agent have not.
 *   TT-09  (AC-005) a package Team: members of a live run follow the user's own setting and its Reset.
 *   TT-08  (AC-008) a stopped run opened again after a server restart has the Team's tools as they are then.
 *
 * Built server first: pnpm -C autobyteus-server-ts build. Run:
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
 *     ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/agent-team-definitions/team-tools-in-runs.e2e.test.ts --no-watch
 * TEAM_TOOLS_E2E_EVIDENCE_DIR keeps a JSON receipt.
 */
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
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
import { projectionByOwnRun } from "../helpers/own-run-reads.js";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { flattenE2eConfiguredAgentExecutions } from "../helpers/team-run-metadata-helpers.js";
import { historyEntriesOfFrames } from "../../helpers/history-entries.js";

const AGY_CLI = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1" && existsSync(path.resolve("dist/app.js"))
  && AGY_CLI !== "" && spawnSync(AGY_CLI, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;

const FIXTURE = fileURLToPath(new URL("../../../../autobyteus-ts/tests/fixtures/mcp-stdio-fixture-server.mjs", import.meta.url));
const AGY = "antigravity_cli";
const MODEL = "gemini-3.8-flash-low";
const ECHO = "cmr_echo";
const MCP_LOADED = "Background task 'MCP Tool Registration' completed successfully.";
const OWNED_TEAM = "agent-org-owned-team:tt-owned-org:squad";
type Rec = Record<string, any>;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 90_000) => {
  const deadline = Date.now() + ms;
  let last: unknown;
  while (Date.now() < deadline) { try { if (await check()) return; } catch (error) { last = error; } await wait(150); }
  throw new Error(`Timed out: ${label}${last ? ` (${String(last)})` : ""}`);
};
const callTool = (name: string, args: object) => `CALL_TOOL:${JSON.stringify({ name, arguments: args })}`;
const objectsIn = (value: unknown): Rec[] => {
  if (Array.isArray(value)) return value.flatMap(objectsIn);
  if (!value || typeof value !== "object") return [];
  return [value as Rec, ...Object.values(value).flatMap(objectsIn)];
};
const stringsIn = (value: unknown): string[] => objectsIn(value).flatMap((record) => Object.values(record))
  .filter((entry): entry is string => typeof entry === "string");
const toolsOf = (reply: string) => (JSON.parse(reply.slice("TOOLS:".length)) as Rec[]).map((tool) => tool.name as string).sort();
const repeated = (tools: string[]) => tools.filter((name, index) => tools.indexOf(name) !== index);
const toolResult = (reply: string): Rec => {
  const raw = JSON.parse(reply.slice("CALLED:".length)) as Rec;
  if (raw.structuredContent && typeof raw.structuredContent === "object") return raw.structuredContent;
  const text = raw.content?.find?.((part: any) => part.type === "text")?.text;
  try { return JSON.parse(text); } catch { return { text, isError: raw.isError === true }; }
};

/** A member of a run: the run that hosts it, which answers its stored history and takes its messages. */
type Member = Readonly<{ root: { kind: "agent_team" | "agent_org"; runId: string }; agentRunId: string }> | Readonly<{ root: null; agentRunId: string }>;

suite("Team tools in the runs of the Team (built server, restart; scripted AGY, real stdio MCP server)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `team-tools-${process.pid}-${Date.now()}`);
  const workspace = path.join(runtimeRoot, "workspace");
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | null = null;
  const sockets: WebSocket[] = [];
  const views = new Map<string, Promise<WebSocket>>();
  const stoppers: Array<() => Promise<unknown>> = [];
  const evidence: Rec = {};
  let ownTeamRun: { id: string; members: Record<string, Member> };
  let secondTeamRun: { id: string; members: Record<string, Member> };

  const graphql = async <T = any>(query: string, variables: Rec = {}): Promise<T> => {
    const response = await fetch(`${server!.serverUrl}/graphql`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: T; errors?: unknown[] };
    if (!response.ok || !body.data || body.errors?.length) throw new Error(JSON.stringify(body.errors ?? body));
    return body.data;
  };
  const write = async (file: string, content: string) => { await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, content); };
  const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
  const writeAgent = (dir: string, name: string, toolNames: string[]) => Promise.all([
    write(path.join(dir, "agent.md"), `---\nname: ${name}\ndescription: ${name} agent\n---\n\nFollow the user's request.\n`),
    write(path.join(dir, "agent-config.json"), json({ toolNames, skillNames: [], avatarUrl: null, defaultLaunchConfig: null })),
  ]);
  const teamMd = (name: string) => `---\nname: ${name}\ndescription: ${name} team\n---\n\nCoordinate.\n`;
  const oldTeamConfigPath = () => path.join(runtimeRoot, "agent-teams", "tt-old", "team-config.json");
  const packageRoot = `${runtimeRoot}-package`;

  const start = async () => {
    server = await startBuiltTestServer({ runtimeRoot, environment: { HOME: path.join(runtimeRoot, "home"),
      ANTIGRAVITY_CLI_COMMAND: AGY_CLI, AGY_FAKE_CASE: "linked_skills" } });
  };
  const closeSockets = () => { for (const socket of sockets.splice(0)) socket.terminate(); views.clear(); };
  const runConfig = () => ({ workspaceRootPath: workspace, llmModelIdentifier: MODEL, llmConfig: null, autoExecuteTools: true, runtimeKind: AGY });

  /** The channel the app sends on: an agent run's own stream, or its Team's or Org's view. */
  const channel = (member: Member) => {
    const route = member.root === null ? "agent" : member.root.kind === "agent_team" ? "agent-team" : "agent-org";
    const id = member.root === null ? member.agentRunId : member.root.runId;
    const ready = member.root === null ? "CONNECTED"
      : member.root.kind === "agent_team" ? "TEAM_EXECUTION_VIEW_SNAPSHOT" : "ROOT_EXECUTION_VIEW_SNAPSHOT";
    const key = `${route}/${id}`;
    if (!views.has(key)) {
      views.set(key, (async () => {
        const socket = new WebSocket(`ws://127.0.0.1:${server!.port}/ws/${key}`);
        sockets.push(socket);
        let seen = false;
        socket.on("message", (raw: unknown) => { if (String(raw).includes(`"${ready}"`)) seen = true; });
        await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
        await until(() => seen, `${key} ready`);
        return socket;
      })());
    }
    return views.get(key)!;
  };
  const send = async (member: Member, content: string) => {
    const socket = await channel(member);
    if (member.root?.kind === "agent_org") {
      socket.send(JSON.stringify({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: member.root.runId,
        target_agent_run_id: member.agentRunId, command_id: randomUUID(), message_id: randomUUID(), dedupe_key: randomUUID(),
        content, context_file_paths: [], image_urls: [] } }));
      return;
    }
    sendE2eSendMessageCommand(socket, { agent_run_id: member.agentRunId, content });
  };
  const conversation = async (member: Member): Promise<unknown[]> => {
    if (member.root === null) return (await projectionByOwnRun(graphql, path.join(runtimeRoot, "memory"), member.agentRunId))?.conversation ?? [];
    const page = (await graphql(`query($a:String!,$root:AgentRunHistoryRoot){agentRunHistoryPage(agentRunId:$a,root:$root){frames}}`,
      { a: member.agentRunId, root: member.root })).agentRunHistoryPage;
    return historyEntriesOfFrames(page?.frames ?? []);
  };
  /** Sends one message and returns the member's next reply that starts with `prefix`. */
  const ask = async (member: Member, content: string, prefix: string) => {
    const replies = async () => stringsIn(await conversation(member)).filter((entry) => entry.startsWith(prefix));
    const before = (await replies().catch(() => [] as string[])).length;
    await send(member, content);
    let found: string[] = [];
    await until(async () => { found = await replies(); return found.length > before; }, `${prefix} reply of ${member.agentRunId} to ${content.slice(0, 60)}`);
    return found[found.length - 1]!;
  };
  const listNow = async (member: Member) => toolsOf(await ask(member, "LIST_TOOLS", "TOOLS:"));
  /** Asks until the member's list satisfies `done`: the update pass runs after the save returns. */
  const listUntil = async (member: Member, done: (tools: string[]) => boolean, label: string) => {
    let tools: string[] = [];
    await until(async () => { tools = await listNow(member); return done(tools); }, label);
    return tools;
  };
  const noticesOf = async (member: Member) => [...new Set(stringsIn(await conversation(member)).filter((entry) => entry.includes("Your tools changed.")))];

  const TEAM_FIELDS = "id toolNames revision personalSettings personalSettingsBase";
  const teamDefinition = async (id: string) => (await graphql(`query{agentTeamDefinitions{${TEAM_FIELDS}}}`))
    .agentTeamDefinitions.find((team: Rec) => team.id === id) as Rec;
  const updateTeam = async (id: string, changes: Rec) => (await graphql(`mutation($input:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$input){${TEAM_FIELDS}}}`,
    { input: { id, ...changes, expectedRevision: (await teamDefinition(id)).revision } })).updateAgentTeamDefinition as Rec;
  const createTeam = async (name: string, members: Array<{ memberName: string; ref: string }>, toolNames: string[]) =>
    (await graphql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){${TEAM_FIELDS}}}`,
      { input: { name, description: `${name} team`, instructions: "Coordinate.", coordinatorMemberName: members[0]!.memberName, handoffs: [], toolNames,
        nodes: members.map((member) => ({ ...member, refScope: "SHARED" })) } })).createAgentTeamDefinition as Rec;

  const treeMembers = async (teamRunId: string): Promise<Record<string, Member>> => {
    const tree = (await graphql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}`, { id: teamRunId })).getTeamRunResumeConfig.executionTree;
    return Object.fromEntries(flattenE2eConfiguredAgentExecutions(tree)
      .map((entry) => [entry.memberAddress, { root: { kind: "agent_team" as const, runId: teamRunId }, agentRunId: entry.agentRunId }]));
  };
  const startTeam = async (teamDefinitionId: string, agents: Record<string, string>) => {
    const created = (await graphql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`,
      { input: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...runConfig() }],
        memberConfigs: Object.entries(agents).map(([memberAddress, agentDefinitionId]) => ({ memberAddress, agentDefinitionId, ...runConfig() })) } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const id = created.teamRunId as string;
    stoppers.push(() => graphql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}`, { id }));
    return { id, members: await treeMembers(id) };
  };
  const startAgent = async (agentDefinitionId: string): Promise<Member> => {
    const created = (await graphql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
      { input: { agentDefinitionId, ...runConfig() } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    stoppers.push(() => graphql(`mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}`, { id: created.runId }));
    return { root: null, agentRunId: created.runId as string };
  };
  const startOrg = async (agentOrgDefinitionId: string, addresses: string[]) => {
    const created = (await graphql(`mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}`,
      { input: { agentOrgDefinitionId, rootConfiguration: runConfig(), teamOverrides: [], agentOverrides: [] } })).createAgentOrgRun;
    expect(created.success, created.message).toBe(true);
    const runId = created.agentOrgRunId as string;
    stoppers.push(() => graphql(`mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success}}`, { id: runId }));
    const tree = (await graphql(`query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}`, { id: runId })).getAgentOrgRunConfig.executionTree;
    return Object.fromEntries(addresses.map((address) => {
      const agentRunId = objectsIn(tree).find((entry) => entry.address === address && typeof entry.agentRunId === "string")?.agentRunId as string;
      expect(agentRunId, `${address} in ${JSON.stringify(tree)}`).toBeTruthy();
      return [address, { root: { kind: "agent_org" as const, runId }, agentRunId }];
    })) as Record<string, Member>;
  };
  const configureMcp = async () => {
    await graphql("mutation($input: McpServerInput!) { configureMcpServer(input: $input) { savedConfig { __typename } } }",
      { input: { serverId: "cmr", transportType: "STDIO", enabled: true, toolNamePrefix: "cmr",
        stdioConfig: { command: process.execPath, args: [FIXTURE], cwd: runtimeRoot, env: [] } } });
    const discovered = (await graphql("mutation($id: String!) { discoverAndRegisterMcpServerTools(serverId: $id) { success message } }", { id: "cmr" }))
      .discoverAndRegisterMcpServerTools;
    expect(discovered.success, discovered.message).toBe(true);
  };

  beforeAll(async () => {
    await fs.mkdir(workspace, { recursive: true });
    await fs.mkdir(path.join(runtimeRoot, "home"), { recursive: true });
    // The user's own agents: `tt-worker` lists `list_projects` itself; `tt-lead` may delegate.
    await writeAgent(path.join(runtimeRoot, "agents", "tt-lead"), "TT Lead", ["delegate_task"]);
    await writeAgent(path.join(runtimeRoot, "agents", "tt-worker"), "TT Worker", ["list_projects"]);
    await writeAgent(path.join(runtimeRoot, "agents", "tt-manager"), "TT Manager", ["delegate_task"]);
    // A Team saved before this change: its file has no `toolNames` (AC-009).
    await write(path.join(runtimeRoot, "agent-teams", "tt-old", "team.md"), teamMd("TT Crew"));
    await write(oldTeamConfigPath(), json({ coordinatorMemberName: "lead",
      members: [{ memberName: "lead", ref: "tt-lead", refScope: "shared" }, { memberName: "worker", ref: "tt-worker", refScope: "shared" }],
      handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));
    // An Org with a Team of its own, whose file sets tools (no page edits such a Team).
    const org = path.join(runtimeRoot, "agent-orgs", "tt-owned-org");
    await write(path.join(org, "org.md"), "---\nname: TT Owned Org\ndescription: Org that owns a Team\ncategory: testing\n---\n\nFollow requests.\n");
    await write(path.join(org, "org-config.json"), json({ members: [
      { memberName: "direct", ref: "tt-worker", refType: "agent", refScope: "shared" },
      { memberName: "squad", ref: OWNED_TEAM, refType: "agent_team", refScope: "org_local" }], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));
    const owned = path.join(org, "agent-teams", "squad");
    await write(path.join(owned, "team.md"), teamMd("TT Squad"));
    await write(path.join(owned, "team-config.json"), json({ coordinatorMemberName: "lead",
      members: [{ memberName: "lead", ref: "lead", refScope: "team_local" }], handoffs: [], toolNames: [ECHO, "create_task"],
      avatarUrl: null, defaultLaunchConfig: null }));
    await writeAgent(path.join(owned, "agents", "lead"), "TT Squad Lead", []);
    await start();
    await configureMcp();
  }, 240_000);

  afterAll(async () => {
    for (const stop of stoppers.reverse()) await stop().catch(() => undefined);
    closeSockets();
    await server?.stop();
    const dir = process.env.TEAM_TOOLS_E2E_EVIDENCE_DIR;
    if (dir) {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(path.join(dir, "team-tools-in-runs.json"), json(evidence));
    }
    await removeOwnedTestRuntime(runtimeRoot);
    await fs.rm(packageRoot, { recursive: true, force: true });
  }, 120_000);

  it("TT-01 (AC-009): a Team saved without the setting reads, runs and saves with no Team tools", async () => {
    const before = await fs.readFile(oldTeamConfigPath(), "utf8");
    expect(await teamDefinition("tt-old")).toMatchObject({ toolNames: [], personalSettings: [], personalSettingsBase: null });
    ownTeamRun = await startTeam("tt-old", { "/lead": "tt-lead", "/worker": "tt-worker" });
    const lead = await listNow(ownTeamRun.members["/lead"]!);
    const worker = await listNow(ownTeamRun.members["/worker"]!);
    expect(lead).not.toContain("list_projects");
    expect(worker).toContain("list_projects");
    for (const tools of [lead, worker]) expect(tools).not.toContain(ECHO);
    expect(await fs.readFile(oldTeamConfigPath(), "utf8")).toBe(before);
    expect(await updateTeam("tt-old", { description: "Saved after the change" })).toMatchObject({ toolNames: [] });
    evidence.tt01 = { fileBefore: JSON.parse(before), fileAfterSave: JSON.parse(await fs.readFile(oldTeamConfigPath(), "utf8")), lead, worker };
  }, 240_000);

  it("TT-03 (AC-003): tools added while members run reach each of them without a restart, named in its notice", async () => {
    await updateTeam("tt-old", { toolNames: ["create_task", ECHO, "list_projects"] });
    const result: Rec = {};
    for (const address of ["/lead", "/worker"]) {
      const member = ownTeamRun.members[address]!;
      const tools = await listUntil(member, (list) => list.includes("create_task") && list.includes(ECHO), `${address} gets the Team tools`);
      expect(tools).toContain("list_projects");
      expect(repeated(tools)).toEqual([]);
      const notices = await noticesOf(member);
      expect(notices.join("\n")).toContain("create_task");
      expect(notices.join("\n")).toContain(ECHO);
      result[address] = { tools, notices };
    }
    // The worker already had `list_projects` itself: it is not announced to it as new.
    expect((result["/worker"].notices as string[]).join("\n")).not.toContain("list_projects");
    evidence.tt03 = result;
  }, 300_000);

  it("TT-02 (AC-001, AC-002): the saved Team's file holds the tools, and a new run gives them to every member; an MCP tool runs", async () => {
    const stored = JSON.parse(await fs.readFile(oldTeamConfigPath(), "utf8"));
    expect(stored.toolNames).toEqual(["create_task", ECHO, "list_projects"]);
    expect(await teamDefinition("tt-old")).toMatchObject({ toolNames: ["create_task", ECHO, "list_projects"] });
    secondTeamRun = await startTeam("tt-old", { "/lead": "tt-lead", "/worker": "tt-worker" });
    const result: Rec = { stored };
    for (const address of ["/lead", "/worker"]) {
      const tools = await listNow(secondTeamRun.members[address]!);
      expect(tools).toEqual(expect.arrayContaining(["create_task", ECHO, "list_projects"]));
      expect(repeated(tools)).toEqual([]);
      const called = await ask(secondTeamRun.members[address]!, callTool(ECHO, { text: `echo from ${address}` }), "CALLED:");
      expect(called).toContain(`echo from ${address}`);
      result[address] = { tools, called };
    }
    evidence.tt02 = result;
  }, 300_000);

  it("TT-04 (AC-004): a removed Team tool stays with the member whose own tools list it", async () => {
    await updateTeam("tt-old", { toolNames: [ECHO] });
    const lead = await listUntil(ownTeamRun.members["/lead"]!, (list) => !list.includes("list_projects") && !list.includes("create_task"), "the lead loses the removed tools");
    const worker = await listUntil(ownTeamRun.members["/worker"]!, (list) => !list.includes("create_task"), "the worker loses the removed tool");
    expect(lead).toContain(ECHO);
    expect(worker).toEqual(expect.arrayContaining([ECHO, "list_projects"]));
    const leadNotices = await noticesOf(ownTeamRun.members["/lead"]!);
    const workerNotices = await noticesOf(ownTeamRun.members["/worker"]!);
    const removal = (notices: string[]) => notices.find((notice) => notice.includes("No longer available") && notice.includes("create_task"));
    expect(removal(leadNotices)).toContain("list_projects");
    expect(removal(workerNotices)).not.toContain("list_projects");
    evidence.tt04 = { lead, worker, leadNotices, workerNotices };
  }, 300_000);

  it("TT-05 (AC-002 alternate): a Team tool whose MCP server was removed is left out; the members still start", async () => {
    await updateTeam("tt-old", { toolNames: [ECHO, "create_task"] });
    await graphql("mutation($id: String!) { deleteMcpServer(serverId: $id) { success message } }", { id: "cmr" });
    const run = await startTeam("tt-old", { "/lead": "tt-lead", "/worker": "tt-worker" });
    const result: Rec = { definition: await teamDefinition("tt-old") };
    for (const address of ["/lead", "/worker"]) {
      const tools = await listNow(run.members[address]!);
      expect(tools).toContain("create_task");
      expect(tools).not.toContain(ECHO);
      result[address] = tools;
    }
    expect(result.definition.toolNames).toEqual([ECHO, "create_task"]);
    await configureMcp();
    evidence.tt05 = result;
  }, 300_000);

  it("TT-06 (AC-007): the member's agent on its own, or delegated on its own, has none; in another Team only that Team's", async () => {
    const alone = await startAgent("tt-worker");
    const aloneTools = await listNow(alone);
    expect(aloneTools).toContain("list_projects");
    for (const name of ["create_task", ECHO]) expect(aloneTools).not.toContain(name);

    // The delegator is a member of a Team with tools and without this agent: a teammate cannot be delegated to.
    const leads = await createTeam("TT Leads", [{ memberName: "lead", ref: "tt-lead" }], ["create_task", ECHO]);
    const delegator = (await startTeam(leads.id, { "/lead": "tt-lead" })).members["/lead"]!;
    const delegatorTools = await listNow(delegator);
    expect(delegatorTools).toEqual(expect.arrayContaining(["create_task", ECHO]));
    const delegated = toolResult(await ask(delegator,
      callTool("delegate_task", { recipient_address: "/tt_worker", description: "LIST_TOOLS" }), "CALLED:"));
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const copy: Member = { root: null, agentRunId: delegated.target_agent_run_id as string };
    let copyReply: string | undefined;
    await until(async () => { copyReply = stringsIn(await conversation(copy)).find((entry) => entry.startsWith("TOOLS:")); return Boolean(copyReply); }, "the delegated agent's tool list");
    const delegatedTools = toolsOf(copyReply!);
    expect(delegatedTools).toContain("list_projects");
    for (const name of ["create_task", ECHO]) expect(delegatedTools).not.toContain(name);

    const other = await createTeam("TT Other", [{ memberName: "lead", ref: "tt-worker" }], ["update_task"]);
    const otherRun = await startTeam(other.id, { "/lead": "tt-worker" });
    const otherTools = await listNow(otherRun.members["/lead"]!);
    expect(otherTools).toEqual(expect.arrayContaining(["list_projects", "update_task"]));
    for (const name of ["create_task", ECHO]) expect(otherTools).not.toContain(name);
    evidence.tt06 = { aloneTools, delegatedTools, otherTools };
  }, 300_000);

  it("TT-07 (AC-006): a delegated copy of the Team gives its members the tools; the delegator has not", async () => {
    const manager = await startAgent("tt-manager");
    const delegated = toolResult(await ask(manager, callTool("delegate_task", { recipient_address: "/tt_crew", description: "LIST_TOOLS" }), "CALLED:"));
    expect(delegated.delegated, JSON.stringify(delegated)).toBe(true);
    const copyRunId = delegated.target_team_run_id as string;
    stoppers.push(() => graphql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}`, { id: copyRunId }));
    const members = await treeMembers(copyRunId);
    expect(Object.keys(members).sort()).toEqual(["/lead", "/worker"]);
    const lead = members["/lead"]!;
    let firstReply: string | undefined;
    await until(async () => { firstReply = stringsIn(await conversation(lead)).find((entry) => entry.startsWith("TOOLS:")); return Boolean(firstReply); }, "the copy coordinator's tool list");
    const coordinatorTools = toolsOf(firstReply!);
    const workerTools = await listNow(members["/worker"]!);
    expect(coordinatorTools).toEqual(expect.arrayContaining(["create_task", ECHO]));
    expect(workerTools).toEqual(expect.arrayContaining(["create_task", ECHO, "list_projects"]));
    const managerTools = await listNow(manager);
    for (const name of ["create_task", ECHO]) expect(managerTools).not.toContain(name);
    evidence.tt07copy = { copyRunId, coordinatorTools, workerTools, managerTools };
  }, 300_000);

  it("TT-07 (AC-006): in an Org a mounted Team's members and an Org-owned Team's members have them; the Org's own agent has not", async () => {
    const orgId = (await graphql(`mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}`,
      { input: { name: "TT Org", description: "Org with a shared Team", instructions: "Follow requests.", handoffs: [], members: [
        { memberName: "direct", ref: "tt-worker", refType: "AGENT", refScope: "SHARED" },
        { memberName: "crew", ref: "tt-old", refType: "AGENT_TEAM", refScope: "SHARED" }] } })).createAgentOrgDefinition.id as string;
    const mounted = await startOrg(orgId, ["/direct", "/crew/lead", "/crew/worker"]);
    const mountedTools: Record<string, string[]> = {};
    for (const [address, member] of Object.entries(mounted)) mountedTools[address] = await listNow(member);
    expect(mountedTools["/crew/lead"]).toEqual(expect.arrayContaining(["create_task", ECHO]));
    expect(mountedTools["/crew/worker"]).toEqual(expect.arrayContaining(["create_task", ECHO, "list_projects"]));
    for (const name of ["create_task", ECHO]) expect(mountedTools["/direct"]).not.toContain(name);

    const owned = await startOrg("tt-owned-org", ["/direct", "/squad/lead"]);
    const ownedTools: Record<string, string[]> = {};
    for (const [address, member] of Object.entries(owned)) ownedTools[address] = await listNow(member);
    expect(ownedTools["/squad/lead"]).toEqual(expect.arrayContaining(["create_task", ECHO]));
    for (const name of ["create_task", ECHO]) expect(ownedTools["/direct"]).not.toContain(name);
    evidence.tt07org = { mountedTools, ownedTools };
  }, 300_000);

  it("TT-09 (AC-005): members of a live run follow a package Team's own setting and its Reset", async () => {
    await writeAgent(path.join(packageRoot, "agents", "tt-packed"), "TT Packed", []);
    await write(path.join(packageRoot, "agent-teams", "tt-pack", "team.md"), teamMd("TT Pack"));
    const packageConfig = path.join(packageRoot, "agent-teams", "tt-pack", "team-config.json");
    await write(packageConfig, json({ coordinatorMemberName: "lead", members: [{ memberName: "lead", ref: "tt-packed", refScope: "shared" }],
      handoffs: [], toolNames: ["create_task"], avatarUrl: null, defaultLaunchConfig: null }));
    const packageBytes = await fs.readFile(packageConfig, "utf8");
    await graphql(`mutation($input:ImportAgentPackageInput!){importAgentPackage(input:$input){packageId}}`, { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
    const run = await startTeam("tt-pack", { "/lead": "tt-packed" });
    const lead = run.members["/lead"]!;
    expect(await listNow(lead)).toContain("create_task");

    expect(await updateTeam("tt-pack", { toolNames: ["create_task", "update_task"] })).toMatchObject({ personalSettings: ["TOOLS"], personalSettingsBase: "PACKAGE" });
    const saved = await listUntil(lead, (list) => list.includes("update_task"), "the member gets the user's Team tool");
    expect(await fs.readFile(packageConfig, "utf8")).toBe(packageBytes);

    const reset = (await graphql(`mutation($id:String!){resetAgentTeamPersonalSetting(definitionId:$id,setting:TOOLS){${TEAM_FIELDS}}}`, { id: "tt-pack" }))
      .resetAgentTeamPersonalSetting as Rec;
    expect(reset).toMatchObject({ toolNames: ["create_task"], personalSettings: [] });
    const afterReset = await listUntil(lead, (list) => !list.includes("update_task"), "the member follows the Reset");
    expect(afterReset).toContain("create_task");
    evidence.tt09 = { saved, afterReset, notices: await noticesOf(lead) };
  }, 300_000);

  it("TT-08 (AC-008): a stopped run opened again after a server restart has the Team's tools as they are then", async () => {
    const runId = ownTeamRun.id;
    await graphql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}`, { id: runId });
    closeSockets();
    await server!.stop();
    server = null;
    await start();
    await until(() => server!.output().includes(MCP_LOADED), "MCP tools loaded after the restart");
    await updateTeam("tt-old", { toolNames: ["update_task", ECHO] });
    const lead = await listNow(ownTeamRun.members["/lead"]!);
    const worker = await listNow(ownTeamRun.members["/worker"]!);
    expect(lead).toEqual(expect.arrayContaining(["update_task", ECHO]));
    expect(lead).not.toContain("create_task");
    expect(worker).toEqual(expect.arrayContaining(["update_task", ECHO, "list_projects"]));
    expect(worker).not.toContain("create_task");
    expect(await ask(ownTeamRun.members["/lead"]!, callTool(ECHO, { text: "after the restart" }), "CALLED:")).toContain("after the restart");
    evidence.tt08 = { runId, lead, worker };
  }, 300_000);
});
