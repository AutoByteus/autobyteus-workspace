import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, type Dirent } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { serverDatabasePath } from "../../../src/config/server-database-location.js";
import { buildConfigurationProbePackage } from "../../fixtures/application-configuration/build-package.mjs";
import { readParticipantMessages } from "../../helpers/collaboration-participant-messages.js";
import type { Rec } from "../helpers/collaboration-root-harness.js";
import { createRoot, killBuiltStudios, managerOf, restoreRoot, startBuiltStudio, until, type BuiltStudio, type Root } from "../helpers/built-studio-roots.js";
import { builtFileSetting } from "../helpers/released-build-gate.js";
import { startToolCallingModelStandIn, toolSteps, TOOL_STAND_IN_MODEL, knowledgeFoldersIn, type ToolStep } from "../helpers/tool-calling-model-stand-in.js";

// Files an application's runs kept BEFORE the update, opened after it (autobyteus-978 REQ-005, REQ-007, AC-008, AC-011).
// A RELEASED build writes the data through its public surfaces: an application starts its own agent and team, the user
// starts the application's agent and an agent of his own, all on the native runtime; only the model is scripted. The
// agents write a knowledge note into the folder their prompt names, write a file in the workspace, publish the note,
// and send it to a teammate as a reference file. The released node stops and THIS build starts on the data root. Every
// file opens as before through the same surfaces, the conversations keep their words, platform files are untouched, no
// stored path field names an old folder, a resumed run edits the moved note, and the application can be removed and
// added again.
// Gated: APPLICATION_MEMORY_UPGRADE_BASE_APP=<the released build's autobyteus-server-ts/dist/app.js>, and a current
// build of this checkout. Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" APPLICATION_MEMORY_UPGRADE_BASE_APP=<path> \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/app-data-migrations/application-memory-folders-files.e2e.test.ts --no-watch
// Optional: APPLICATION_MEMORY_UPGRADE_KEEP=1 keeps the data root and prints it.
const BASE_APP = builtFileSetting(process.env.APPLICATION_MEMORY_UPGRADE_BASE_APP);
const THIS_APP = builtFileSetting(path.resolve("dist/app.js"));
const MIGRATION_ID = "20261227_application_memory_folders";
const PROBE = "configuration-probe";
const LATE = "late-probe";
const NOTE = "lead-sources.md";
const TEAM_NOTE = "handover.md";

type Family = "agents" | "agent_teams";
type Change = Readonly<{ path: string; sourceTool: string }>;

const entriesOf = (dir: string): Dirent[] => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true, recursive: true }) : []);
const filesOf = (dir: string): string[] => entriesOf(dir).filter((entry) => entry.isFile()).map((entry) => path.join(entry.parentPath, entry.name)).sort();
const filesUnder = (dir: string): Record<string, string> => Object.fromEntries(filesOf(dir)
  .map((file) => [path.relative(dir, file), createHash("sha256").update(readFileSync(file)).digest("hex")]));
const tracesOf = (runDir: string): Rec[] => filesOf(runDir).filter((file) => path.basename(file) === "raw_traces_active.jsonl")
  .flatMap((file) => readFileSync(file, "utf8").split("\n").filter(Boolean)).map((line) => JSON.parse(line) as Rec);
const repliesOf = (runDir: string): string[] => tracesOf(runDir).filter((trace) => trace.trace_type === "assistant").map((trace) => String(trace.content));
/** The words of a run's conversation: what a user reads, which no update may change. */
const wordsOf = (runDir: string): string[] => tracesOf(runDir).map((trace) => `${trace.trace_type}: ${trace.content ?? ""}`);
/** A restored run records its current instructions; that entry is new, not a change of the conversation's words. */
const INSTRUCTIONS = "system_instruction: ";

/** Every string value of a parsed file, with its key path (list positions left out). */
const stringsOf = (value: unknown, keys: string[] = []): Array<[string, string]> => {
  if (typeof value === "string") return [[keys.join("."), value]];
  if (Array.isArray(value)) return value.flatMap((entry) => stringsOf(entry, keys));
  if (value && typeof value === "object") return Object.entries(value).flatMap(([key, entry]) => stringsOf(entry, [...keys, key]));
  return [];
};

describe.skipIf(!BASE_APP || !THIS_APP)("files of application runs a released build wrote, after the update (autobyteus-978 AC-008, AC-011)", () => {
  let workRoot = "";
  let root = "";
  let workspace = "";
  let server: BuiltStudio | null = null;
  let model: Awaited<ReturnType<typeof startToolCallingModelStandIn>>;
  let modelIdentifier = "";
  let applicationId = "";
  let packageId = "";
  let packageRoot = "";
  const definitions = { solo: "", platform: "" };
  /** The application's own agent started by the application, its own agent started by the user, the user's own agent. */
  const runs = { appAgent: "", appAgentBinding: "", userAppAgent: "", platform: "" };
  const team = { runId: "", bindingId: "", members: {} as Record<string, string> };
  const before = {
    changes: new Map<string, Array<{ path: string; content: string }>>(),
    artifacts: [] as Rec[],
    references: [] as Array<{ messageId: string; path: string; content: string }>,
    words: new Map<string, string[]>(),
    platform: {} as Record<string, string>,
  };

  const env = () => ({ AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: model.origin });
  const memory = (...parts: string[]) => path.join(root, "memory", ...parts);
  const applicationMemory = (...parts: string[]) => path.join(root, "applications", PROBE, "memory", ...parts);
  const rest = async (method: string, route: string, body?: unknown): Promise<Rec> => {
    const response = await fetch(`${server!.url}/rest${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    const answer = await response.json().catch(() => null) as Rec;
    expect(response.status, `${method} ${route}: ${JSON.stringify(answer)}`).toBe(200);
    return answer;
  };
  const text = async (route: string): Promise<string> => {
    const response = await fetch(`${server!.url}/rest${route}`);
    const body = await response.text();
    expect(response.status, `${route}: ${body}`).toBe(200);
    return body;
  };
  const enter = () => rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`);
  const appCall = async (query: string, input: Rec): Promise<Rec> => {
    const page = await rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    return (await rest("POST", `${page.pagePath}/backend/queries/${query}`, { input })).result as Rec;
  };
  const config = () => ({ workspaceRootPath: workspace, llmModelIdentifier: modelIdentifier, llmConfig: null, autoExecuteTools: true, runtimeKind: "autobyteus" });
  const done = (runDir: string, count: number) => until(() => repliesOf(runDir).filter((reply) => reply.includes("DONE")).length >= count,
    `DONE ${count} in ${path.relative(root, runDir)}`, 120_000);
  const soloSteps = (noteText: string): ToolStep[] => [
    { name: "write_file", arguments: { path: `{SEMANTIC}/${NOTE}`, content: noteText } },
    { name: "write_file", arguments: { path: path.join(workspace, "report.md"), content: "# Report\n\nWritten in the workspace.\n" } },
    { name: "publish_artifacts", arguments: { artifacts: [{ path: `{SEMANTIC}/${NOTE}`, description: "Knowledge note" }] } },
  ];
  const changesOf = async (runId: string): Promise<Change[]> => (await server!.gql(
    "query($id:String!){getRunFileChanges(runId:$id){path sourceTool}}", { id: runId })).getRunFileChanges as Change[];
  const changeContent = (runId: string, filePath: string) => text(`/runs/${runId}/file-change-content?path=${encodeURIComponent(filePath)}`);
  const teamMessages = () => readParticipantMessages(server!.gql, { rootKind: "agent_team", rootRunId: team.runId, agentRunId: team.members["/probe"]! });
  const referenceContent = (messageId: string, filePath: string) => text(`/collaboration-messages/agent_team/${team.runId}/messages/${messageId}/references/`
    + `${createHash("sha256").update(`${messageId}\0${filePath}`).digest("hex")}/content`);
  const agentDefinition = async (name: string, toolNames: string[]) => (await server!.gql(
    "mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name, role: "assistant", description: name, instructions: "Follow the request.", toolNames } })).createAgentDefinition.id as string;
  const userRun = async (agentDefinitionId: string): Promise<Root> => {
    const created = (await server!.gql("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}",
      { input: { agentDefinitionId, ...config() } })).createAgentRun as Rec;
    expect(created.success, String(created.message)).toBe(true);
    return { kind: "agent", rootId: String(created.runId), managerRunId: String(created.runId) };
  };
  const tell = async (run: Root, content: string) => {
    const channel = await managerOf(server!, run);
    channel.send(content);
    return channel;
  };

  /**
   * The probe application on the native runtime, with agents that may write, publish and send files, a second Team
   * member, and two queries that read a run's published files back, as an application does.
   */
  const buildPackage = async (destination: string, id: string) => {
    const built = buildConfigurationProbePackage({ destination, applicationId: id, agent: true, runtimeKind: "autobyteus", model: modelIdentifier });
    const app = built.applicationRoot;
    const json = async (file: string, change: (value: Rec) => void) => {
      const value = JSON.parse(await fs.readFile(file, "utf8")) as Rec;
      change(value);
      await fs.writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
    };
    const teamRoot = path.join(app, "agent-teams", "probe-team");
    await json(path.join(app, "agents", "probe-solo", "agent-config.json"), (value) => { value.toolNames = ["write_file", "publish_artifacts"]; });
    await json(path.join(teamRoot, "agents", "probe", "agent-config.json"), (value) => { value.toolNames = ["write_file", "send_message_to"]; });
    await fs.cp(path.join(teamRoot, "agents", "probe"), path.join(teamRoot, "agents", "checker"), { recursive: true });
    await fs.writeFile(path.join(teamRoot, "agents", "checker", "agent.md"),
      "---\nname: Checker\ndescription: Checks what it is sent.\ncategory: Testing\nrole: Probe\n---\nYou check what you are sent.\n");
    await json(path.join(teamRoot, "team-config.json"), (value) => {
      value.members = [...value.members, { memberName: "checker", ref: "checker", refScope: "team_local" }];
    });
    const backend = path.join(app, "backend", "dist");
    await fs.rename(path.join(backend, "entry.mjs"), path.join(backend, "base-entry.mjs"));
    await fs.writeFile(path.join(backend, "entry.mjs"), `import base from "./base-entry.mjs";
export default { ...base, queries: { ...base.queries,
  readProbeArtifacts: async (input, context) => Promise.all((await context.publishedArtifacts.list(input.runId)).map(async (artifact) => ({
    path: artifact.path, revisionId: artifact.revisionId,
    text: await context.publishedArtifacts.readRevision({ runId: input.runId, revisionId: artifact.revisionId }) }))),
} };
`);
  };
  const importPackage = async (source: string): Promise<void> => {
    await server!.gql("mutation($input:ImportApplicationPackageInput!){importApplicationPackage(input:$input){packageId}}",
      { input: { sourceKind: "LOCAL_PATH", source } });
  };
  const applicationOf = async (localId: string): Promise<Rec> => ((await server!.gql("{listApplications{id localApplicationId packageId}}"))
    .listApplications as Rec[]).find((app) => app.localApplicationId === localId)!;
  const agentNamed = async (name: string, owner: string): Promise<string> => ((await server!.gql("{agentDefinitions{id name ownerLocalApplicationId}}"))
    .agentDefinitions as Rec[]).find((definition) => definition.name === name && definition.ownerLocalApplicationId === owner)!.id as string;

  const teamRunDir = () => memory("agent_teams", team.runId);
  /** Everything a user (or the application) can open of the runs' files, read through the public surfaces. */
  const opened = async () => {
    const changes = new Map<string, Array<{ path: string; content: string }>>();
    for (const runId of [runs.appAgent, runs.userAppAgent, runs.platform]) {
      changes.set(runId, await Promise.all((await changesOf(runId)).map(async (change) => ({ path: change.path, content: await changeContent(runId, change.path) }))));
    }
    const references: Array<{ messageId: string; path: string; content: string }> = [];
    for (const message of await teamMessages()) {
      for (const file of message.referenceFiles) references.push({ messageId: message.messageId, path: file, content: await referenceContent(message.messageId, file) });
    }
    return { changes, references };
  };

  beforeAll(async () => {
    const tmpRoot = path.resolve("tests/.tmp");
    await fs.mkdir(tmpRoot, { recursive: true });
    workRoot = await fs.realpath(await fs.mkdtemp(path.join(tmpRoot, "app-memory-files-")));
    root = path.join(workRoot, "data");
    workspace = path.join(workRoot, "workspace");
    packageRoot = path.join(workRoot, "package-probe");
    for (const dir of [root, path.join(root, "home"), workspace]) await fs.mkdir(dir, { recursive: true });
    // Nothing listens on the discard port: no request of the test node can reach another node of this computer.
    await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:9\n");

    model = await startToolCallingModelStandIn();
    server = await startBuiltStudio(root, env(), BASE_APP);
    await server.gql(`mutation($value:String!){updateServerSetting(key:"LMSTUDIO_HOSTS",value:$value)}`, { value: model.origin });
    await server.gql(`mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
    modelIdentifier = ((await server.gql(`{providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`))
      .providerModelCatalogSnapshots as Rec[]).flatMap((snapshot) => snapshot.llmModels as Rec[])
      .map((entry) => String(entry.modelIdentifier)).find((identifier) => identifier.startsWith(`${TOOL_STAND_IN_MODEL}:`))!;
    expect(modelIdentifier).toBeDefined();

    await buildPackage(packageRoot, PROBE);
    await importPackage(packageRoot);
    const application = await applicationOf(PROBE);
    applicationId = String(application.id);
    packageId = String(application.packageId);
    await enter();
    definitions.solo = await agentNamed("Probe Solo", PROBE);
    definitions.platform = await agentDefinition("Platform Writer", ["write_file", "publish_artifacts"]);

    // 1. The application starts its own agent.
    const started = await appCall("launchProbeAgentRun", { launchRequestId: "files-agent", text: toolSteps(soloSteps("Note of the application's run.\n")) });
    runs.appAgent = String(started.agentRunId);
    runs.appAgentBinding = String(started.bindingId);
    await done(memory("agents", runs.appAgent), 1);
    // 2. The user starts the application's agent from the Agents page, and 3. an agent of his own.
    for (const [key, definition, note] of [["userAppAgent", definitions.solo, "Note of the user's run of the application's agent.\n"],
      ["platform", definitions.platform, "Note of the platform's agent.\n"]] as const) {
      const run = await userRun(definition);
      runs[key] = run.rootId;
      const channel = await tell(run, toolSteps(soloSteps(note)));
      await done(memory("agents", run.rootId), 1);
      channel.close();
    }
    // 4. The application starts its Team: the coordinator writes a note and sends it to its teammate.
    const teamStart = await appCall("launchProbeRun", { launchRequestId: "files-team", text: toolSteps([
      { name: "write_file", arguments: { path: `{SEMANTIC}/${TEAM_NOTE}`, content: "Hand-over note for the checker.\n" } },
      { name: "send_message_to", arguments: { recipient_address: "/checker", content: "Please check the note.", reference_files: [`{SEMANTIC}/${TEAM_NOTE}`] } },
    ]) });
    team.runId = String(teamStart.teamRunId);
    team.bindingId = String(teamStart.bindingId);
    const tree = (await server.gql("query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}", { id: team.runId })).getTeamRunResumeConfig.executionTree as Rec;
    for (const member of (tree.root_team as Rec).members as Rec[]) team.members[String(member.address)] = String(member.agent_run_id);
    await done(path.join(teamRunDir(), team.members["/probe"]!), 1);
    await until(() => repliesOf(path.join(teamRunDir(), team.members["/checker"]!)).length >= 1, "the checker's reply", 120_000);
    await new Promise((resolve) => setTimeout(resolve, 2_000));

    // What the released build shows of these files, to compare with after the update.
    const released = await opened();
    released.changes.forEach((value, key) => before.changes.set(key, value));
    before.references = released.references;
    before.artifacts = await appCall("readProbeArtifacts", { runId: runs.appAgent }) as unknown as Rec[];
    for (const [name, dir] of runFolders()) before.words.set(name, wordsOf(memory(dir)));

    await server.stop();
    server = null;
    before.platform = filesUnder(memory("agents", runs.platform));
  }, 900_000);

  /** Each run folder by a name, at its place below a memory folder. */
  const runFolders = (): Array<[string, string]> => [
    ["application-started agent run", path.join("agents", runs.appAgent)],
    ["user-started run of the application's agent", path.join("agents", runs.userAppAgent)],
    ["team coordinator", path.join("agent_teams", team.runId, team.members["/probe"]!)],
    ["team checker", path.join("agent_teams", team.runId, team.members["/checker"]!)],
  ];

  afterAll(async () => {
    await server?.stop().catch(() => undefined);
    killBuiltStudios();
    await model?.close();
    if (process.env.APPLICATION_MEMORY_UPGRADE_KEEP === "1") console.log(`data root kept: ${root}`);
    else if (workRoot) await fs.rm(workRoot, { recursive: true, force: true });
  }, 60_000);

  it("the released build kept the application's notes and files in the platform's memory", () => {
    const changed = [...before.changes.values()].flat().map((change) => change.path);
    expect(changed.filter((file) => file.startsWith(memory("semantic"))).length, changed.join("\n")).toBe(3);
    expect(before.references.map((reference) => path.basename(reference.path))).toContain(TEAM_NOTE);
    expect(before.references[0]!.path.startsWith(memory("semantic")), before.references[0]!.path).toBe(true);
    expect(before.artifacts.map((artifact) => artifact.text)).toEqual(["Note of the application's run.\n"]);
  });

  it("opens every changed, published and referenced file as before, from the application's folder (AC-008)", async () => {
    server = await startBuiltStudio(root, env());
    const db = new DatabaseSync(serverDatabasePath(root, "test"));
    try {
      const record = db.prepare("SELECT status, attempts, summary FROM app_data_migration_records WHERE migration_id = ?").get(MIGRATION_ID) as Rec;
      console.log(`application memory migration: ${JSON.stringify(record)}`);
      expect(String(record.status)).toBe("SUCCEEDED");
    } finally { db.close(); }
    await enter();

    const now = await opened();
    const moved = (file: string) => file.startsWith(memory("semantic"))
      ? applicationMemory(path.relative(memory(), file)) : file;
    for (const runId of [runs.appAgent, runs.userAppAgent]) {
      const expected = before.changes.get(runId)!.map((change) => ({ path: moved(change.path), content: change.content }));
      expect(now.changes.get(runId), runId).toEqual(expected);
      console.log(`changed files of ${runId}: ${now.changes.get(runId)!.map((change) => path.relative(root, change.path)).join(", ")}`);
    }
    expect(now.changes.get(runs.platform), "the platform's run is as before").toEqual(before.changes.get(runs.platform));
    expect(now.references).toEqual(before.references.map((reference) => ({ ...reference, path: moved(reference.path) })));
    console.log(`reference files of the team: ${now.references.map((reference) => path.relative(root, reference.path)).join(", ")}`);
    expect(await appCall("readProbeArtifacts", { runId: runs.appAgent })).toEqual(before.artifacts);
    for (const [name, dir] of runFolders()) {
      const words = wordsOf(applicationMemory(dir));
      const kept = before.words.get(name)!;
      expect(words.slice(0, kept.length), `words of ${name}`).toEqual(kept);
      for (const added of words.slice(kept.length)) {
        expect(added.startsWith(INSTRUCTIONS), `${name} appended: ${added.slice(0, 80)}`).toBe(true);
        expect(added, name).toContain(applicationMemory("semantic") + path.sep);
        expect(added, name).not.toContain(memory("semantic") + path.sep);
      }
    }
    expect(filesUnder(memory("agents", runs.platform))).toEqual(before.platform);
  }, 600_000);

  it("leaves no stored path naming an old folder, apart from words and records nothing reads (AC-011)", () => {
    const movedSemantic = readdirSync(applicationMemory("semantic"));
    const oldPlaces = [...runFolders().slice(0, 2).map(([, dir]) => memory(dir)), memory("agent_teams", team.runId),
      ...movedSemantic.map((name) => memory("semantic", name) + path.sep)];
    for (const name of movedSemantic) expect(existsSync(memory("semantic", name)), name).toBe(false);
    const names = (value: string) => oldPlaces.some((place) => value.includes(place));
    const found = new Set<string>();
    for (const file of filesOf(applicationMemory())) {
      const relative = path.basename(file);
      const content = readFileSync(file, "utf8");
      if (!names(content)) continue;
      if (/\.jsonl?$/.test(relative)) {
        const documents = relative.endsWith(".jsonl") ? content.split("\n").filter(Boolean) : [content];
        for (const document of documents) {
          for (const [key, value] of stringsOf(JSON.parse(document))) if (names(value)) found.add(`${relative.replace(/_\d+\./, "_N.")}: ${key}`);
        }
      } else found.add(`${relative}: (text)`);
    }
    console.log(`old folders still named under:\n  ${[...found].sort().join("\n  ")}`);
    // Words of the conversation, and what the data contract 9.1 and design line 190 keep: `memoryDir` (not read) and a
    // published artifact's source path, which is part of the ID applications keep (its content is opened by the
    // snapshot's relative path). A change entry's stored `id` holds the old path too; every read derives it anew.
    const words = /: (\(text\)|content|messages\.content|messages\.reasoning_content|messages\.tool_payload\..*|tool_args\..*|tool_result.*|tool_error.*|memoryDir)$/;
    const kept = /^(published_artifacts\.json: (summaries|revisions)\.(path|id|artifactId)|file_changes\.json: entries\.id)$/;
    expect([...found].filter((entry) => !words.test(entry) && !kept.test(entry)).sort()).toEqual([]);
  });

  it("resumes an old run, which edits the same note in the application's folder (REQ-003, AC-008)", async () => {
    await server!.gql(`mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
    const asked = model.requests.length;
    await appCall("sendProbeInput", { bindingId: runs.appAgentBinding, text: toolSteps([
      { name: "write_file", arguments: { path: `{SEMANTIC}/${NOTE}`, content: "Updated after the update.\n" } }]) });
    await done(applicationMemory("agents", runs.appAgent), 2);
    const folders = knowledgeFoldersIn(model.requests[asked]!.messages as Rec[]);
    console.log(`the resumed run is told: ${path.relative(root, folders.semantic)} and ${path.relative(root, folders.global)}`);
    expect(folders.semantic.startsWith(applicationMemory("semantic") + path.sep), folders.semantic).toBe(true);
    expect(folders.global).toBe(applicationMemory("semantic-global"));
    expect(readFileSync(path.join(folders.semantic, NOTE), "utf8")).toBe("Updated after the update.\n");
    const notes = (await changesOf(runs.appAgent)).filter((change) => path.basename(change.path) === NOTE);
    expect(notes.map((change) => change.path), "one entry for the one note").toEqual([path.join(folders.semantic, NOTE)]);
    expect(await changeContent(runs.appAgent, notes[0]!.path)).toBe("Updated after the update.\n");
    expect(existsSync(memory("agents", runs.appAgent))).toBe(false);
  }, 600_000);

  it("keeps the files when the application is removed and added again (UC-008)", async () => {
    const own = runs.userAppAgent;
    const expected = (await changesOf(own)).map((change) => change.path);
    await appCall("stopProbeBinding", { bindingId: runs.appAgentBinding });
    await appCall("stopProbeBinding", { bindingId: team.bindingId });
    await server!.gql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: own });
    await server!.gql("mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}", { id: runs.platform });
    await server!.gql("mutation($id:String!){removeApplicationPackage(packageId:$id){packageId}}", { id: packageId });
    for (const filePath of expected) await changeContent(own, filePath);
    await importPackage(packageRoot);
    packageId = String((await applicationOf(PROBE)).packageId);
    applicationId = String((await applicationOf(PROBE)).id);
    await enter();
    expect((await changesOf(own)).map((change) => change.path)).toEqual(expected);
    expect((await appCall("readProbeArtifacts", { runId: runs.appAgent }) as unknown as Rec[]).map((artifact) => artifact.text))
      .toEqual(["Note of the application's run.\n"]);
  }, 600_000);

  it("shows an application installed on the running node in every memory view (UC-001, AC-008)", async () => {
    const lateRoot = path.join(workRoot, "package-late");
    await buildPackage(lateRoot, LATE);
    await importPackage(lateRoot);
    const late = await applicationOf(LATE);
    const lateDefinition = await agentNamed("Probe Solo", LATE);
    const run = await userRun(lateDefinition);
    const channel = await tell(run, toolSteps([{ name: "write_file", arguments: { path: `{SEMANTIC}/${NOTE}`, content: "Note of a later application.\n" } }]));
    const runDir = path.join(root, "applications", LATE, "memory", "agents", run.rootId);
    await done(runDir, 1);
    channel.close();
    expect(existsSync(memory("agents", run.rootId)), String(late.id)).toBe(false);
    // The page reads the episode catalog, which takes a new run up after its journal changes (5 to 30 seconds).
    const written = Date.now();
    await until(async () => ((await server!.gql("{listAgentsWithMemory(pageSize:100){entries{agentDefinitionId runCount}}}"))
      .listAgentsWithMemory.entries as Rec[]).find((agent) => agent.agentDefinitionId === lateDefinition)?.runCount === 1,
      "the late application's run on the Memory page", 90_000);
    console.log(`the late application's run was on the Memory page ${Math.round((Date.now() - written) / 1000)} s after its turn`);
    const view = (await server!.gql("query($id:String!){getAgentRunMemoryView(runId:$id, includeRawTraces:true){rawTraces{traceType}}}", { id: run.rootId }))
      .getAgentRunMemoryView;
    expect((view.rawTraces as Rec[]).map((trace) => trace.traceType)).toContain("assistant");
    expect((await changesOf(run.rootId)).map((change) => path.relative(root, change.path).split(path.sep).slice(0, 3))).toEqual([["applications", LATE, "memory"]]);
  }, 600_000);

  it("opens the same files after another start, which changes nothing (AC-011)", async () => {
    await server!.stop();
    server = null;
    const folders = () => filesUnder(applicationMemory("agent_teams"));
    const stored = folders();
    server = await startBuiltStudio(root, env());
    await enter();
    expect((await opened()).references.map((reference) => reference.content)).toEqual(before.references.map((reference) => reference.content));
    expect(folders()).toEqual(stored);
  }, 600_000);
});
