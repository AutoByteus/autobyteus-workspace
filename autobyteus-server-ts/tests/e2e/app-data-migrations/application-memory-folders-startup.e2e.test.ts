import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, type Dirent } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { once } from "node:events";
import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildTeamLocalAgentDefinitionId } from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import { parseCanonicalApplicationOwnedTeamId } from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { serverDatabasePath } from "../../../src/config/server-database-location.js";
import { buildConfigurationProbePackage } from "../../fixtures/application-configuration/build-package.mjs";
import type { Rec } from "../helpers/collaboration-root-harness.js";
import { createRoot, killBuiltStudios, managerOf, restoreRoot, startBuiltStudio, until, type BuiltStudio, type Root } from "../helpers/built-studio-roots.js";
import { ContextFileProcessFixture, PNG, startLmStudioStandIn } from "../helpers/context-file-process-fixture.js";
import { builtFileSetting } from "../helpers/released-build-gate.js";

// The first start of this build on data a RELEASED build wrote (autobyteus-978 REQ-007, AC-001, AC-008, AC-009, AC-011).
// The released build's `dist/app.js` (on its own made-up data root; only the external AGY CLI and an LM Studio stand-in
// are scripted) imports two packages. The first application starts its own agent, its own team and a shared agent of the node; the user starts the
// application's own agent, that shared agent and a team of his own. The second application starts its team and is then
// removed. The user also starts the first application's agent and team on the NATIVE runtime and attaches a picture to
// each. The released node stops; THIS build's `dist/app.js` starts on the data root:
//   - every application run, and the application agents' semantic folders, move into the application's `memory/`, their
//     files unchanged but for the paths a run stores about itself; platform memory stays;
//   - a moved native run, resumed, sends the model the picture of its history, and its attached file opens (CR-001);
//   - the moved runs are listed, opened, resumed and deleted; a new application run is written to the application's memory
//     only, and its prompt names the application's semantic folders;
//   - a second start changes nothing.
// Gated: APPLICATION_MEMORY_UPGRADE_BASE_APP=<the released build's autobyteus-server-ts/dist/app.js> (built from its own
// checkout), and a current build of this checkout (pnpm -C autobyteus-server-ts build). Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" APPLICATION_MEMORY_UPGRADE_BASE_APP=<path> \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/app-data-migrations/application-memory-folders-startup.e2e.test.ts --no-watch
// Optional: APPLICATION_MEMORY_UPGRADE_KEEP=1 keeps the data root.
const BASE_APP = builtFileSetting(process.env.APPLICATION_MEMORY_UPGRADE_BASE_APP);
const THIS_APP = builtFileSetting(path.resolve("dist/app.js"));
const MIGRATION_ID = "20261227_application_memory_folders";
const AGY = path.resolve("tests/fixtures/agy-failure-cli.mjs");
const PROBE = "configuration-probe";
const REMOVED = "removed-probe";
const env = (lmStudio: string) => ({ ANTIGRAVITY_CLI_COMMAND: AGY, RUN_AGY_FAILURE_E2E: "1", AGY_FAKE_CASE: "linked_skills", AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "",
  OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: lmStudio });

type Family = "agents" | "agent_teams";
type Run = Readonly<{ family: Family; runId: string }>;
type Binding = Run & Readonly<{ bindingId: string }>;
/** A native run of the application's, as the user drives it; `member` is the Team member he writes to. */
type Native = Readonly<{ folder: string; socket: string; member: string | null; attached: string }>;

/** The pictures of an OpenAI chat request body, as bytes. */
const picturesIn = (request: Rec): Buffer[] => (request.messages as Rec[]).flatMap((message) => Array.isArray(message.content) ? message.content as Rec[] : [])
  .filter((part) => part.type === "image_url").map((part) => Buffer.from(String((part.image_url as Rec).url).split(",")[1]!, "base64"));

const entriesOf = (dir: string): Dirent[] => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true, recursive: true }) : []);
/** Every file below `dir` by its path there, with its hash. */
const filesUnder = (dir: string): Record<string, string> => Object.fromEntries(entriesOf(dir).filter((entry) => entry.isFile())
  .map((entry) => path.join(entry.parentPath, entry.name)).sort()
  .map((file) => [path.relative(dir, file), createHash("sha256").update(readFileSync(file)).digest("hex")]));
const filesNamed = (dir: string, name: string): string[] => entriesOf(dir).filter((entry) => entry.isFile() && entry.name === name)
  .map((entry) => path.join(entry.parentPath, entry.name));
/** The replies a run's agents have given, by its raw traces. */
const replies = (runDir: string): string[] => filesNamed(runDir, "raw_traces_active.jsonl")
  .flatMap((file) => readFileSync(file, "utf8").split("\n").filter(Boolean))
  .map((line) => JSON.parse(line) as Rec).filter((trace) => trace.trace_type === "assistant").map((trace) => String(trace.content));

describe.skipIf(!BASE_APP || !THIS_APP)("application memory a released build wrote, at this build's first start (autobyteus-978 AC-011)", () => {
  let workRoot = "";
  let root = "";
  let server: BuiltStudio | null = null;
  const bindings: Record<"agent" | "team" | "shared" | "removed", Binding> = {} as never;
  const userRuns: Record<"appAgent" | "shared" | "team", Root> = {} as never;
  const definitions = { solo: "", shared: "", manager: "", team: "" };
  const applications = { probe: "", removed: "" };
  /** Folders of the released layout (relative to `memory/`) that move, with their files. */
  const movingToProbe = new Map<string, Record<string, string>>();
  const movingToRemoved = new Map<string, Record<string, string>>();
  const staying = new Map<string, Record<string, string>>();
  let soloSemantic = "";
  let sharedSemantic = "";
  let lmStudio: { server: Server; origin: string };
  const modelRequests: Rec[] = [];
  const native: Native[] = [];
  const nativeFiles = new Map<string, Record<string, string>>();

  const memory = (...parts: string[]) => path.join(root, "memory", ...parts);
  const applicationMemory = (folder: string, ...parts: string[]) => path.join(root, "applications", folder, "memory", ...parts);
  const runKey = (run: Run) => path.join(run.family, run.runId);

  const rest = async (method: string, route: string, body?: unknown): Promise<Rec> => {
    const response = await fetch(`${server!.url}/rest${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const answer = await response.json().catch(() => null) as Rec;
    expect(response.status, `${method} ${route}: ${JSON.stringify(answer)}`).toBe(200);
    return answer;
  };
  const enter = (applicationId: string) => rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`);
  const appCall = async (applicationId: string, query: string, input: Rec): Promise<Rec> => {
    const page = await rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    return (await rest("POST", `${page.pagePath}/backend/queries/${query}`, { input })).result as Rec;
  };
  const start = async (applicationId: string, query: "launchProbeRun" | "launchProbeAgentRun", text: string, definitionId?: string): Promise<Binding> => {
    const started = await appCall(applicationId, query, { launchRequestId: `m-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, text, definitionId });
    return { bindingId: String(started.bindingId), family: started.teamRunId ? "agent_teams" : "agents", runId: String(started.teamRunId ?? started.agentRunId) };
  };
  const answered = (runDir: string, count = 1) => until(() => replies(runDir).length >= count, `a reply in ${path.relative(root, runDir)}`, 120_000);
  const say = async (run: Root, content: string) => {
    const channel = await managerOf(server!, run);
    channel.send(content);
    return channel;
  };
  const agentDefinition = async (name: string) => (await server!.gql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`,
    { input: { name, role: "assistant", description: name, instructions: "Follow the request.", toolNames: [] } })).createAgentDefinition.id as string;
  const definitionNamed = async (name: string) => ((await server!.gql("{agentDefinitions{id name}}")).agentDefinitions as Rec[])
    .find((definition) => definition.name === name)!.id as string;
  const ledger = () => {
    const db = new DatabaseSync(serverDatabasePath(root, "test"));
    try {
      return db.prepare("SELECT status, attempts, summary, error_message FROM app_data_migration_records WHERE migration_id = ?").get(MIGRATION_ID) as Rec | undefined;
    } finally { db.close(); }
  };
  /** The user's message to a native run, with its attachments; returns the request the model got for it. */
  const tell = async (run: Omit<Native, "folder" | "attached">, content: string, attachments: Parameters<ContextFileProcessFixture["send"]>[3] = []) => {
    const files = new ContextFileProcessFixture();
    files.origin = server!.url;
    await files.send(run.socket, run.member, content, attachments);
    const request = modelRequests.find((body) => JSON.stringify(body).includes(content));
    expect(request, `the model was asked: ${content}`).toBeDefined();
    return request!;
  };
  /** A native run's first message with a picture attached, as the composer sends it. */
  const attachPicture = async (run: Omit<Native, "folder" | "attached">, draft: Rec, final: Rec) => {
    const files = new ContextFileProcessFixture();
    files.origin = server!.url;
    const attached = await files.finalize(draft, final, [await files.upload(draft, "image.png", PNG, "image/png")]);
    expect(picturesIn(await tell(run, `Look at this picture (${run.socket}).`, attached))).toEqual([PNG]);
    return attached[0]!.locator;
  };
  /** The native runtime on the application's own Agent and Team, each started by the user and sent a picture. */
  const startNativeRuns = async (workspace: string) => {
    await server!.gql(`mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
    const catalogs = (await server!.gql(`{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`)).providerModelCatalogSnapshots as Rec[];
    const model = catalogs.flatMap((catalog) => catalog.llmModels as Rec[]).map((entry) => String(entry.modelIdentifier))
      .find((identifier) => identifier.startsWith("attachment-fixture:"));
    expect(model).toBeDefined();
    const config = { workspaceRootPath: workspace, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: true, runtimeKind: "autobyteus" };

    const agent = (await server!.gql(`mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}`,
      { input: { agentDefinitionId: definitions.solo, ...config } })).createAgentRun as Rec;
    expect(agent.success, String(agent.message)).toBe(true);
    const agentRun = { socket: `/ws/agent/${agent.runId}`, member: null };
    native.push({ ...agentRun, folder: path.join("agents", String(agent.runId)),
      attached: await attachPicture(agentRun, { kind: "agent_draft", draftRunId: "draft-agent" }, { kind: "agent_final", runId: agent.runId }) });

    // The application's own team; both packages have one named "Probe Team".
    const teamDefinitionId = ((await server!.gql("{agentTeamDefinitions{id}}")).agentTeamDefinitions as Rec[])
      .map((definition) => String(definition.id)).find((id) => parseCanonicalApplicationOwnedTeamId(id)?.localApplicationId === PROBE)!;
    expect(teamDefinitionId).toBeDefined();
    const team = (await server!.gql(`mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}`, {
      input: { teamDefinitionId, teamConfigs: [{ teamAddress: "/", ...config }],
        memberConfigs: [{ memberAddress: "/probe", agentDefinitionId: buildTeamLocalAgentDefinitionId(teamDefinitionId, "probe"), ...config }] },
    })).createAgentTeamRun as Rec;
    expect(team.success, String(team.message)).toBe(true);
    const tree = (await server!.gql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}`, { id: team.teamRunId })).getTeamRunResumeConfig.executionTree as Rec;
    const member = String(((tree.root_team as Rec).members as Rec[])[0]!.agent_run_id);
    const teamMember = { socket: `/ws/agent-team/${team.teamRunId}`, member };
    native.push({ ...teamMember, folder: path.join("agent_teams", String(team.teamRunId), member),
      attached: await attachPicture(teamMember, { kind: "team_member_draft", teamDraftId: "draft-team", memberAddress: "/probe" },
        { kind: "team_member_final", teamRunId: team.teamRunId, agentRunId: member }) });
  };
  /** The semantic folders an Antigravity run's agent file names. */
  const promptOf = (runDir: string): string => filesNamed(runDir, "agent.md").map((file) => readFileSync(file, "utf8")).join("\n");
  const semanticFolderNamedIn = (runDir: string): string => {
    const match = new RegExp(`${memory("semantic")}${path.sep}[^\\s\`]+`).exec(promptOf(runDir));
    expect(match, `the released prompt names the agent's folder: ${promptOf(runDir).slice(0, 1500)}`).not.toBeNull();
    return path.relative(memory(), match![0]);
  };

  beforeAll(async () => {
    const tmpRoot = path.resolve("tests/.tmp");
    await fs.mkdir(tmpRoot, { recursive: true });
    workRoot = await fs.realpath(await fs.mkdtemp(path.join(tmpRoot, "app-memory-upgrade-")));
    root = path.join(workRoot, "data");
    const workspace = path.join(workRoot, "workspace");
    for (const dir of [root, path.join(root, "home"), workspace]) await fs.mkdir(dir, { recursive: true });
    // Nothing listens on the discard port: no request of the test node can reach another node of this computer.
    await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:9\n");
    const probePackage = buildConfigurationProbePackage({ destination: path.join(workRoot, "package-probe"), agent: true });
    const removedPackage = buildConfigurationProbePackage({ destination: path.join(workRoot, "package-removed"), applicationId: REMOVED });

    lmStudio = await startLmStudioStandIn(modelRequests);
    server = await startBuiltStudio(root, env(lmStudio.origin), BASE_APP);
    for (const pkg of [probePackage, removedPackage]) {
      await server.gql(`mutation($input:ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}`,
        { input: { sourceKind: "LOCAL_PATH", source: pkg.packageRoot } });
    }
    const listed = (await server.gql("{listApplications{id localApplicationId packageId}}")).listApplications as Rec[];
    const probe = listed.find((app) => app.localApplicationId === PROBE)!;
    const removed = listed.find((app) => app.localApplicationId === REMOVED)!;
    applications.probe = probe.id as string;
    applications.removed = removed.id as string;
    await enter(applications.probe);
    await enter(applications.removed);
    definitions.shared = await agentDefinition("Shared Helper");
    definitions.manager = await agentDefinition("Own Manager");
    definitions.solo = await definitionNamed("Probe Solo");
    definitions.team = (await server.gql(`mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}`,
      { input: { name: "Own Team", description: "Own Team", instructions: "Deliver.", coordinatorMemberName: "manager",
        nodes: [{ memberName: "manager", ref: definitions.manager, refScope: "SHARED" }] } })).createAgentTeamDefinition.id as string;

    bindings.agent = await start(applications.probe, "launchProbeAgentRun", "the application's own agent");
    bindings.team = await start(applications.probe, "launchProbeRun", "the application's own team");
    bindings.shared = await start(applications.probe, "launchProbeAgentRun", "a shared agent the application starts", definitions.shared);
    bindings.removed = await start(applications.removed, "launchProbeRun", "the team of the application that is removed");
    userRuns.appAgent = await createRoot(server, "agent", { manager: definitions.solo }, workspace);
    userRuns.shared = await createRoot(server, "agent", { manager: definitions.shared }, workspace);
    userRuns.team = await createRoot(server, "team", { manager: definitions.manager, team: definitions.team }, workspace);
    const channels = [await say(userRuns.appAgent, "the user starts the application's agent"), await say(userRuns.shared, "the user's own run"),
      await say(userRuns.team, "the user's own team")];
    const all: Run[] = [...Object.values(bindings), { family: "agents", runId: userRuns.appAgent.rootId },
      { family: "agents", runId: userRuns.shared.rootId }, { family: "agent_teams", runId: userRuns.team.rootId }];
    for (const run of all) await answered(memory(runKey(run)));
    channels.forEach((channel) => channel.close());
    await startNativeRuns(workspace);

    soloSemantic = semanticFolderNamedIn(memory("agents", bindings.agent.runId));
    sharedSemantic = semanticFolderNamedIn(memory("agents", userRuns.shared.rootId));
    for (const [folder, note] of [[soloSemantic, "What the application's agent learned."], [sharedSemantic, "What the shared agent learned."]] as const) {
      await fs.mkdir(memory(folder), { recursive: true });
      await fs.writeFile(memory(folder, "notes.md"), `# Notes\n\n${note}\n`);
    }

    await appCall(applications.removed, "stopProbeBinding", { bindingId: bindings.removed.bindingId });
    await server.gql(`mutation($id:String!){removeApplicationPackage(packageId:$id){packageId}}`, { id: removed.packageId });
    await server.stop();
    server = null;

    // latin1 maps every byte to one character, so the comparison is byte for byte, the picture files included.
    for (const run of native) nativeFiles.set(run.folder, Object.fromEntries(entriesOf(memory(run.folder)).filter((entry) => entry.isFile())
      .map((entry) => path.join(entry.parentPath, entry.name)).map((file) => [path.relative(memory(run.folder), file), readFileSync(file, "latin1")])));
    const snapshot = (into: Map<string, Record<string, string>>, folder: string) => into.set(folder, filesUnder(memory(folder)));
    for (const run of [bindings.agent, bindings.team, bindings.shared]) snapshot(movingToProbe, runKey(run));
    snapshot(movingToProbe, path.join("agents", userRuns.appAgent.rootId));
    snapshot(movingToProbe, soloSemantic);
    snapshot(movingToRemoved, runKey(bindings.removed));
    for (const folder of [path.join("agents", userRuns.shared.rootId), path.join("agent_teams", userRuns.team.rootId), sharedSemantic]) snapshot(staying, folder);
  }, 600_000);

  afterAll(async () => {
    await server?.stop().catch(() => undefined);
    killBuiltStudios();
    if (lmStudio) { const closed = once(lmStudio.server, "close"); lmStudio.server.close(); lmStudio.server.closeAllConnections(); await closed; }
    if (workRoot && process.env.APPLICATION_MEMORY_UPGRADE_KEEP !== "1") await fs.rm(workRoot, { recursive: true, force: true });
  }, 60_000);

  it("the released build kept application memory in the platform's memory", () => {
    for (const files of [...movingToProbe.values(), ...movingToRemoved.values(), ...staying.values()]) expect(Object.keys(files)).not.toHaveLength(0);
    expect(readdirSync(path.join(root, "applications")).filter((folder) => existsSync(applicationMemory(folder)))).toEqual([]);
  });

  it("moves each application's runs and its agents' knowledge into the application's memory, files unchanged, and leaves platform memory", async () => {
    server = await startBuiltStudio(root, env(lmStudio.origin));
    const record = ledger();
    console.log(`application memory migration: ${JSON.stringify(record)}`);
    expect(record?.status, JSON.stringify(record)).toMatch(/^SUCCEEDED/);
    expect(record?.attempts).toBe(1);

    for (const [folder, files] of movingToProbe) {
      expect(existsSync(memory(folder)), `${folder} left platform memory`).toBe(false);
      expect(filesUnder(applicationMemory(PROBE, folder)), folder).toEqual(files);
    }
    for (const [folder, files] of movingToRemoved) {
      expect(existsSync(memory(folder)), `${folder} left platform memory`).toBe(false);
      expect(filesUnder(applicationMemory(REMOVED, folder)), folder).toEqual(files);
    }
    for (const [folder, files] of staying) expect(filesUnder(memory(folder)), folder).toEqual(files);
    expect(existsSync(applicationMemory(PROBE, sharedSemantic)), "a shared agent's platform knowledge is not copied").toBe(false);
  }, 600_000);

  it("changes in a moved native run only the paths it stores about itself", () => {
    for (const run of native) {
      const before = nativeFiles.get(run.folder)!;
      const corrected: string[] = [];
      expect(existsSync(memory(run.folder))).toBe(false);
      for (const [file, content] of Object.entries(before)) {
        const after = readFileSync(applicationMemory(PROBE, run.folder, file), "latin1");
        if (after !== content) corrected.push(file);
        // Taken back to the old folder the file is the old file, byte for byte.
        expect(after.replaceAll(applicationMemory(PROBE, run.folder), memory(run.folder)), file).toBe(content);
      }
      console.log(`corrected in ${run.folder}: ${corrected.join(", ")}`);
      expect(corrected).toEqual(expect.arrayContaining(["raw_traces_active.jsonl", "working_context_snapshot.json"]));
    }
  });

  it("sends a resumed native run's picture to the model again, and opens its attached file (CR-001, AC-008)", async () => {
    await server!.gql(`mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
    for (const run of native) {
      expect(picturesIn(await tell(run, `What did the picture show? (${run.socket})`)), run.folder).toEqual([PNG]);
      const opened = await fetch(`${server!.url}${run.attached}`);
      expect(opened.status, run.attached).toBe(200);
      expect(Buffer.from(await opened.arrayBuffer())).toEqual(PNG);
    }
  }, 600_000);

  it("lists, browses and opens the moved runs as before (AC-008)", async () => {
    const gql = server!.gql;
    await gql(`mutation{updateServerSetting(key:"AUTOBYTEUS_SHOW_APPLICATION_RUNS", value:"true")}`);
    const history = JSON.stringify((await gql(`{listWorkspaceRunHistory(limitPerAgent:null){agentDefinitions{runs{runId}} teamDefinitions{runs{teamRunId}}}}`))
      .listWorkspaceRunHistory);
    for (const run of [bindings.agent, bindings.team, bindings.shared, bindings.removed]) expect(history, run.runId).toContain(run.runId);

    // The Memory page counts an agent's runs from both memories: a shared agent's own and the application's.
    const agents = (await gql(`{listAgentsWithMemory(pageSize:100){entries{agentDefinitionId runCount}}}`)).listAgentsWithMemory.entries as Rec[];
    expect(agents.find((agent) => agent.agentDefinitionId === definitions.shared)?.runCount).toBe(2);
    // The application's own agent: started by the application, by the user, and by the user on the native runtime.
    expect(agents.find((agent) => agent.agentDefinitionId === definitions.solo)?.runCount).toBe(3);
    for (const runId of [bindings.agent.runId, bindings.shared.runId, userRuns.appAgent.rootId]) {
      const view = (await gql(`query($id:String!){getAgentRunMemoryView(runId:$id, includeRawTraces:true){rawTraces{traceType}}}`, { id: runId })).getAgentRunMemoryView;
      expect((view.rawTraces as Rec[]).map((trace) => trace.traceType), runId).toContain("assistant");
    }
    for (const run of [bindings.team, bindings.removed]) {
      const config = (await gql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}`, { id: run.runId })).getTeamRunResumeConfig;
      const member = (config.executionTree.root_team.members as Rec[])[0]!;
      const view = (await gql(`query($team:String!, $agent:String!){getTeamMemberRunMemoryView(teamRunId:$team, agentRunId:$agent, includeRawTraces:true){rawTraces{traceType}}}`,
        { team: run.runId, agent: member.agent_run_id })).getTeamMemberRunMemoryView;
      expect((view.rawTraces as Rec[]).map((trace) => trace.traceType), run.runId).toContain("assistant");
    }
  }, 300_000);

  it("resumes the moved runs where they are now (AC-008)", async () => {
    await enter(applications.probe);
    for (const binding of [bindings.agent, bindings.team, bindings.shared]) {
      const runDir = applicationMemory(PROBE, runKey(binding));
      const before = replies(runDir).length;
      await appCall(applications.probe, "sendProbeInput", { bindingId: binding.bindingId, text: "again after the upgrade" });
      await answered(runDir, before + 1);
      expect(existsSync(memory(runKey(binding))), "nothing returns to platform memory").toBe(false);
    }
    const userRunDir = applicationMemory(PROBE, "agents", userRuns.appAgent.rootId);
    const before = replies(userRunDir).length;
    await restoreRoot(server!, userRuns.appAgent);
    await answered(userRunDir, before + 1);
    expect(existsSync(memory("agents", userRuns.appAgent.rootId))).toBe(false);
  }, 600_000);

  it("writes a new application run to the application's memory only, and names the application's folders to it (AC-001, AC-003, AC-009)", async () => {
    const platformBefore = ["agents", "agent_teams", "semantic"].map((family) => readdirSync(memory(family)).sort());
    const fresh = await start(applications.probe, "launchProbeAgentRun", "a run after the upgrade");
    const runDir = applicationMemory(PROBE, runKey(fresh));
    await answered(runDir);

    expect(["agents", "agent_teams", "semantic"].map((family) => readdirSync(memory(family)).sort())).toEqual(platformBefore);
    const prompt = promptOf(runDir);
    expect(prompt).toContain(applicationMemory(PROBE, soloSemantic));
    expect(prompt).toContain(applicationMemory(PROBE, "semantic-global"));
    expect(prompt).not.toContain(memory("semantic"));
    expect(readFileSync(applicationMemory(PROBE, soloSemantic, "notes.md"), "utf8")).toContain("What the application's agent learned.");
    const definitionFolder = path.basename(soloSemantic);
    const catalog = applicationMemory(PROBE, "episodic", definitionFolder, "catalog.md");
    await until(() => existsSync(catalog) && readFileSync(catalog, "utf8").includes(fresh.runId), "the application's catalog lists the new run", 120_000);
    expect(readFileSync(applicationMemory(PROBE, "episodic", "index.md"), "utf8")).toContain(definitionFolder);
    expect(existsSync(memory("episodic", definitionFolder))).toBe(false);
    expect(readFileSync(memory("episodic", "index.md"), "utf8")).not.toContain(definitionFolder);
  }, 600_000);

  it("deletes moved runs, by the application and by the user (AC-008)", async () => {
    for (const binding of [bindings.agent, bindings.team]) {
      expect(await appCall(applications.probe, "deleteProbeBinding", { bindingId: binding.bindingId })).toEqual({ deleted: true, message: null });
      expect(existsSync(applicationMemory(PROBE, runKey(binding))), binding.runId).toBe(false);
    }
    const userRun = userRuns.appAgent.rootId;
    await server!.gql(`mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}`, { id: userRun });
    const deleted = (await server!.gql(`mutation($id:String!){deleteStoredRun(runId:$id){success message}}`, { id: userRun })).deleteStoredRun;
    expect(deleted.success, deleted.message).toBe(true);
    expect(existsSync(applicationMemory(PROBE, "agents", userRun))).toBe(false);
  }, 300_000);

  it("changes nothing at a second start", async () => {
    await server!.stop();
    server = null;
    const folders = () => [PROBE, REMOVED].map((folder) => Object.keys(filesUnder(applicationMemory(folder))).filter((file) => /^(agents|agent_teams|semantic)/.test(file)));
    const before = { record: ledger(), folders: folders() };
    server = await startBuiltStudio(root, env(lmStudio.origin));
    expect({ record: ledger(), folders: folders() }).toEqual(before);
  }, 600_000);
});
