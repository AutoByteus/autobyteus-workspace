import { serverDatabasePath } from "../../../src/config/server-database-location.js";
import fs from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, statSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";
import { memoryFoldersUnder } from "../../helpers/memory-folders-on-disk.js";
import { builtFileSetting } from "../helpers/released-build-gate.js";
import { buildConfigurationProbePackage } from "../../fixtures/application-configuration/build-package.mjs";

// The upgrade of application folders a BASE build wrote (autobyteus-732 REQ-012, REQ-013, AC-010; API/E2E). The base
// build's `dist/app.js` (as a child process on its own data root, the agent runtime scripted by agy-failure-cli.mjs) imports
// two packages with the same local ID (`configuration-probe`) and a third it never starts; it enters the first two, saves
// a setting and a custom launch folder inside the first app's folder (with a file in it), and each app starts a team run.
// The base node stops; a pristine copy is kept. THIS build's `dist/app.js` then starts on the data root, in place:
//   UP-01 `20261204_application_short_folders` gives the two apps `configuration-probe` and `configuration-probe-2`
//         (application-ID order), records them in `__autobyteus_application_folders`, adds `workspace/`, keeps every file
//         of the old folder byte-identical at the new path, rewrites every run reference, `workspaces.json` and the saved
//         launch folder, and leaves no old folder path anywhere; the setting is kept; the base runs are listed under their
//         app (Agent activity, and the run history with "Show application runs" on) and read Done; Enter works and a new
//         run starts in the rewritten custom folder. The app it never started (no `db/`) is left where it is with a
//         warning (accepted residual C-08). A second start changes nothing.
//   UP-02 (macOS only; skipped elsewhere) a failed rename: the base data root is put back and the first app's folder
//         cannot be renamed (the macOS user-immutable flag, `chflags uchg`; its contents stay writable, as a folder held
//         open on Windows): that app keeps its old folder
//         (recorded under its old name, a warning names it), its references and saved launch folder stay, and it enters and
//         runs where it is; the second app still moves. (A read-only `applications/` instead also refuses the folder this
//         build makes for the never-started app, and the node does not start: not a state a user's data is in.)
// Gated: APPLICATION_FOLDERS_UPGRADE_BASE_APP=<the base build's autobyteus-server-ts/dist/app.js> (v1.5.15-beta.11, the
// last release with the old folders, built from its tag in its own checkout), and a current build of this checkout
// (pnpm -C autobyteus-server-ts build). Run:
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" APPLICATION_FOLDERS_UPGRADE_BASE_APP=<path> \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts --no-watch
// Optional: APPLICATION_FOLDERS_UPGRADE_EVIDENCE_DIR=<dir> keeps a JSON receipt; APPLICATION_FOLDERS_UPGRADE_KEEP=1 keeps the data roots.

const BASE_APP = builtFileSetting(process.env.APPLICATION_FOLDERS_UPGRADE_BASE_APP);
const THIS_APP = builtFileSetting(path.resolve("dist/app.js"));
const ENABLED = Boolean(BASE_APP) && Boolean(THIS_APP);
const EVIDENCE_DIR = process.env.APPLICATION_FOLDERS_UPGRADE_EVIDENCE_DIR?.trim() || "";
const KEEP = process.env.APPLICATION_FOLDERS_UPGRADE_KEEP === "1";
const MIGRATION_ID = "20261204_application_short_folders";
const AGY = path.resolve("tests/fixtures/agy-failure-cli.mjs");
const SHOW_APPLICATION_RUNS = "AUTOBYTEUS_SHOW_APPLICATION_RUNS";

type Json = Record<string, any>;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, ms = 60_000): Promise<T> => {
  const deadline = Date.now() + ms;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = await read();
    if (accept(last)) return last;
    await wait(200);
  }
  throw new Error(`Timed out: ${label}; last: ${JSON.stringify(last)?.slice(0, 1500)}`);
};
const freePort = () => new Promise<number>((resolve, reject) => {
  const server = net.createServer(); server.once("error", reject);
  server.listen(0, "127.0.0.1", () => { const { port } = server.address() as net.AddressInfo; server.close(() => resolve(port)); });
});
const filesUnder = (dir: string): string[] => {
  const found: string[] = [];
  const walk = (current: string) => {
    let names: string[] = [];
    try { names = readdirSync(current); } catch { return; }
    for (const name of names) { const full = path.join(current, name); if (statSync(full).isDirectory()) walk(full); else found.push(full); }
  };
  walk(dir);
  return found.sort();
};
const sha = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");
/** Every file below `dir` but those `skip` names, by its path relative to `dir`, with its hash. */
const hashesUnder = (dir: string, skip: (relative: string) => boolean = () => false): Record<string, string> =>
  Object.fromEntries(filesUnder(dir).map((file) => path.relative(dir, file)).filter((relative) => !skip(relative))
    .map((relative) => [relative, sha(path.join(dir, relative))]));
const appFolders = (root: string) => readdirSync(path.join(root, "applications")).filter((name) => name !== "_global").sort();
/** Files that hold a run or folder reference (the migration's list) and `workspaces.json`. */
const REFERENCE_FILE_NAMES = new Set(["run_metadata.json", "team_run_execution_tree.json", "agent_org_run_execution_tree.json",
  "team_run_metadata.json", "run_history_index.json", "team_run_history_index.json", "agent_org_run_history_index.json"]);
const referenceFiles = (root: string) => [
  // An application's runs are in its own `memory/` since this build's later migration (autobyteus-978).
  ...memoryFoldersUnder(root).flatMap(filesUnder).filter((file) => REFERENCE_FILE_NAMES.has(path.basename(file))),
  ...[path.join(root, "workspaces.json")].filter((file) => existsSync(file)),
];
const folderRows = (root: string) => {
  const db = new DatabaseSync(path.join(root, "applications", "_global", "db", "orchestration.sqlite"));
  try {
    const table = db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = '__autobyteus_application_folders'").get();
    return table ? db.prepare("SELECT application_id, folder_name FROM __autobyteus_application_folders ORDER BY application_id").all() as Json[] : [];
  } finally { db.close(); }
};
const ledgerRow = (root: string) => {
  const db = new DatabaseSync(serverDatabasePath(root, "test"));
  try { return db.prepare("SELECT migration_id, status, attempts, summary, error_message FROM app_data_migration_records WHERE migration_id = ?").get(MIGRATION_ID) as Json | undefined; }
  finally { db.close(); }
};

/** One node: a build's `dist/app.js` on a data root. */
class Node {
  child: ChildProcess | null = null;
  logs = "";
  port = 0;
  constructor(readonly label: string, public root: string, public app: string) {}
  get url() { return `http://127.0.0.1:${this.port}`; }
  async start(): Promise<void> {
    await this.stop();
    if (!this.port) this.port = await freePort();
    await fs.mkdir(path.join(this.root, "home"), { recursive: true });
    await fs.writeFile(path.join(this.root, ".env"), `APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=${this.url}\n`);
    const env = Object.fromEntries(["PATH", "USER", "LANG", "LC_ALL", "TMPDIR", "SHELL", "TERM"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
    Object.assign(env, { HOME: path.join(this.root, "home"), AUTOBYTEUS_AGENT_PACKAGE_ROOTS: "", OLLAMA_HOSTS: "http://127.0.0.1:9",
      LMSTUDIO_HOSTS: "http://127.0.0.1:9", ANTIGRAVITY_CLI_COMMAND: AGY, RUN_AGY_FAILURE_E2E: "1", AGY_FAKE_CASE: "linked_skills" });
    this.logs = "";
    this.child = spawn(process.execPath, [this.app, "--data-dir", this.root, "--host", "127.0.0.1", "--port", String(this.port)],
      { cwd: path.dirname(path.dirname(this.app)), env: { ...env, ...builtServerLaunchEnvironment() }, stdio: ["ignore", "pipe", "pipe"] });
    this.child.stdout!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    this.child.stderr!.on("data", (data: Buffer) => { this.logs += data.toString(); });
    await until(`${this.label} serves`, async () => {
      if (this.child!.exitCode !== null) throw new Error(`${this.label} exited: ${this.logs.slice(-3000)}`);
      return fetch(`${this.url}/rest/health`).then((response) => response.ok, () => false);
    }, (ok) => ok, 240_000);
  }
  async stop(): Promise<void> {
    const child = this.child;
    if (!child || child.exitCode !== null) { this.child = null; return; }
    child.kill("SIGTERM");
    await Promise.race([new Promise((resolve) => child.once("close", resolve)), wait(20_000).then(() => child.kill("SIGKILL"))]);
    this.child = null;
  }
  async graphql(query: string, variables: Json = {}): Promise<Json> {
    const response = await fetch(`${this.url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as Json;
    if (body.errors?.length) throw new Error(`${this.label} GraphQL: ${JSON.stringify(body.errors).slice(0, 1500)}`);
    return body.data as Json;
  }
  async rest(method: string, route: string, body?: unknown): Promise<{ status: number; body: Json }> {
    const response = await fetch(`${this.url}/rest${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: await response.json().catch(() => null) as Json };
  }
  async applicationIds(): Promise<string[]> {
    return ((await this.graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
      .filter((app) => app.localApplicationId === "configuration-probe").map((app) => String(app.id)).sort();
  }
  async enter(applicationId: string): Promise<Json> {
    const answer = await this.rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`);
    expect(answer.status, JSON.stringify(answer.body)).toBe(200);
    return answer.body;
  }
  async launch(applicationId: string, text: string): Promise<string> {
    const page = await this.rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    expect(page.status, JSON.stringify(page.body)).toBe(200);
    const started = await this.rest("POST", `${page.body.pagePath}/backend/queries/launchProbeRun`,
      { input: { launchRequestId: `up-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, text } });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    return String(started.body.result.teamRunId);
  }
  async teamRuns(): Promise<Json[]> {
    const groups = (await this.graphql(`{ listWorkspaceRunHistory(limitPerAgent: null) { workspaceRootPath
      teamDefinitions { runs { teamRunId summary workspaceRootPath members { memberAddress workspaceRootPath } } } } }`)).listWorkspaceRunHistory as Json[];
    return groups.flatMap((group) => (group.teamDefinitions as Json[]).flatMap((team) => team.runs as Json[]));
  }

}

/** How many `assistant` traces a team run's members have in the data root's memory (`raw_traces_active.jsonl`). */
const answeredTraces = (dataRoot: string, teamRunId: string): number => {
  const runFolder = path.join(dataRoot, "memory", "agent_teams", teamRunId);
  if (!existsSync(runFolder)) return 0;
  return readdirSync(runFolder, { withFileTypes: true }).filter((entry) => entry.isDirectory())
    .map((entry) => path.join(runFolder, entry.name, "raw_traces_active.jsonl")).filter((file) => existsSync(file))
    .flatMap((file) => readFileSync(file, "utf8").split("\n").filter(Boolean))
    .filter((line) => { try { return (JSON.parse(line) as Json).trace_type === "assistant"; } catch { return false; } }).length;
};

const describeUpgrade = ENABLED ? describe : describe.skip;

describeUpgrade("application folders a base build wrote, upgraded by this build (autobyteus-732 AC-010)", () => {
  const receipt: Json = { at: new Date().toISOString(), baseApp: BASE_APP, thisApp: THIS_APP };
  const note = (key: string, value: unknown) => { receipt[key] = value; };
  let workRoot = "";
  let pristine = "";
  let root = "";
  const base: Json = {};
  /** The probe packages, at the same paths for both builds: an application's ID comes from its package's path. */
  const writePackages = (releasedFormat?: "v1.5.15-beta.11") => ["a", "b", "never-started"].map((name) =>
    buildConfigurationProbePackage({ destination: path.join(workRoot, `package-${name}`), releasedFormat }));

  beforeAll(async () => {
    const tmpRoot = path.resolve("tests/.tmp");
    await fs.mkdir(tmpRoot, { recursive: true });
    workRoot = realpathSync(mkdtempSync(path.join(tmpRoot, "app-folders-upgrade-")));
    pristine = path.join(workRoot, "pristine");
    const packages = writePackages("v1.5.15-beta.11");

    const node = new Node("base", pristine, BASE_APP);
    try {
      await node.start();
      const importPackage = (pkg: { packageRoot: string }) => node.graphql(
        `mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`,
        { input: { sourceKind: "LOCAL_PATH", source: pkg.packageRoot } });
      await importPackage(packages[0]!);
      await importPackage(packages[1]!);
      const started = await node.applicationIds();
      expect(started).toHaveLength(2);
      for (const id of started) await node.enter(id);
      base.started = started;
      const [first, second] = started as [string, string];
      // The third package is imported and never started: its folder has no db/ (accepted residual C-08).
      await importPackage(packages[2]!);
      base.neverStartedId = (await node.applicationIds()).find((id) => !started.includes(id));
      const folders = appFolders(pristine);
      note("base.folders", folders);
      expect(folders).toHaveLength(3);
      note("base.foldersWithDb", Object.fromEntries(folders.map((folder) => [folder, existsSync(path.join(pristine, "applications", folder, "db", "platform.sqlite"))])));

      // The first app's own setting, and a custom launch folder inside its own folder with a file in it.
      const saved = await node.rest("PUT", `/applications/${encodeURIComponent(first)}/configuration`,
        { changes: [{ key: "greeting", action: "SET_VALUE", value: "kept through the upgrade" }] });
      expect(saved.status, JSON.stringify(saved.body)).toBe(200);
      const view = await node.rest("GET", `/applications/${encodeURIComponent(first)}/execution-resource-configurations`);
      expect(view.status, JSON.stringify(view.body)).toBe(200);
      const slot = (view.body.slots as Json[])[0]!;
      note("base.slotBefore", { slotKey: slot.slot?.slotKey, savedOverride: slot.savedOverride, teamScopes: slot.effectiveConfiguration?.teamScopes });
      // The base launches its runs in `<app folder>/runtime`: the effective folder names the app's old folder.
      const oldRuntime = String((slot.effectiveConfiguration?.teamScopes as Json[] | undefined)?.[0]?.workspaceRootPath ?? "");
      base.firstOldFolder = path.dirname(oldRuntime);
      expect(path.dirname(base.firstOldFolder)).toBe(path.join(pristine, "applications"));
      base.customFolder = path.join(base.firstOldFolder, "runtime", "notes");
      await fs.mkdir(base.customFolder, { recursive: true });
      await fs.writeFile(path.join(base.customFolder, "kept.txt"), "a file in the custom folder\n");
      const put = await node.rest("PUT", `/applications/${encodeURIComponent(first)}/execution-resource-configurations/${encodeURIComponent(slot.slot.slotKey)}`, {
        executionResourceRef: slot.savedOverride?.executionResourceRef ?? { source: "bundle", kind: "AGENT_TEAM", localId: "probe-team" },
        launchOverride: { kind: "AGENT_TEAM", defaults: { workspaceRootPath: base.customFolder, runtimeKind: "antigravity_cli", llmModelIdentifier: "gemini-3.8-flash-low" },
          memberProfiles: (slot.effectiveConfiguration.leaves as Json[]).map((leaf) => ({ memberAddress: leaf.memberAddress, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId })) },
      });
      note("base.launchOverrideSaved", put);
      expect(put.status, JSON.stringify(put.body)).toBe(200);

      base.firstRun = await node.launch(first, "Find leads for this target: before the upgrade");
      base.secondRun = await node.launch(second, "hello from the base build");
      const runs = await until("both base runs listed", () => node.teamRuns(), (list) =>
        [base.firstRun, base.secondRun].every((id) => list.some((run) => run.teamRunId === id)));
      base.firstRunFolder = runs.find((run) => run.teamRunId === base.firstRun)!.workspaceRootPath;
      base.secondRunFolder = runs.find((run) => run.teamRunId === base.secondRun)!.workspaceRootPath;
      note("base.runFolders", { first: base.firstRunFolder, second: base.secondRunFolder });
      expect(base.firstRunFolder).toBe(base.customFolder);
      // The base node stops only after both first turns ended, by its own record: a member's raw traces hold the answer
      // (an `assistant` trace; the scripted turn answers "OK"). Its run history cannot tell: an application's run is not
      // held by the Studio's run manager there, so its members read `offline` throughout.
      const ended = await until("the base runs' first turns ended (an assistant trace in each run's memory)",
        () => [base.firstRun, base.secondRun].map((id) => answeredTraces(pristine, id as string)), (counts) => counts.every((count) => count > 0), 120_000);
      note("base.answeredTracesAtStop", ended);
    } finally {
      await node.stop();
    }
    note("base.referenceFilesHoldingOldFolders", referenceFiles(pristine).filter((file) => readFileSync(file, "utf8").includes(`${path.join(pristine, "applications")}/bundle-app__`)).map((file) => path.relative(pristine, file)));
  }, 600_000);

  afterAll(async () => {
    if (EVIDENCE_DIR) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "application-short-folders-upgrade-receipt.json"), `${JSON.stringify(receipt, null, 2)}\n`);
    }
    if (workRoot && !KEEP) {
      if (base.firstOldFolder) { try { execFileSync("chflags", ["nouchg", base.firstOldFolder]); } catch { /* not locked */ } }
      await fs.rm(workRoot, { recursive: true, force: true });
    }
  });

  /**
   * The base data root, in place: every path it stores names it, as the user's data names his own folder. UP-01 upgrades
   * it; a byte copy taken before (`saved`) is put back at the same path for UP-02. Before this build starts, the packages
   * are written again in today's format, as by a user who updates the application (this build refuses the released one).
   */
  const dataRootFor = async (name: "up01" | "up02"): Promise<string> => {
    writePackages();
    const saved = path.join(workRoot, "saved");
    if (name === "up01") {
      await fs.cp(pristine, saved, { recursive: true });
    } else {
      await fs.rename(pristine, path.join(workRoot, "up01-result"));
      await fs.rename(saved, pristine);
    }
    return pristine;
  };

  it("UP-01 gives each app a short folder, keeps its files, settings and runs, rewrites every reference, and a second start changes nothing", async () => {
    root = await dataRootFor("up01");
    const applications = path.join(root, "applications");
    const oldFolders = appFolders(root);
    const startedFolders = oldFolders.filter((folder) => existsSync(path.join(applications, folder, "db", "platform.sqlite")));
    const neverStartedFolder = oldFolders.find((folder) => !startedFolders.includes(folder))!;
    const before = Object.fromEntries(startedFolders.map((folder) => [folder, hashesUnder(path.join(applications, folder), (relative) => relative.startsWith("logs/"))]));

    const node = new Node("this build", root, THIS_APP);
    try {
      await node.start();
      const rows = folderRows(root);
      note("UP-01.folderRows", rows);
      note("UP-01.folders", appFolders(root));
      // Short names in application-ID order; the never-started folder (no db/) is left where it is (C-08).
      const startedIds = [...base.started as string[]].sort();
      const expected = startedIds.map((id, index) => ({ application_id: id, folder_name: index === 0 ? "configuration-probe" : "configuration-probe-2" }));
      expect(rows.filter((row) => startedIds.includes(row.application_id))).toEqual(expected);
      expect(appFolders(root)).toEqual(expect.arrayContaining(["configuration-probe", "configuration-probe-2", neverStartedFolder]));
      for (const folder of startedFolders) expect(existsSync(path.join(applications, folder)), `${folder} moved away`).toBe(false);

      const ledger = ledgerRow(root);
      note("UP-01.ledger", ledger);
      expect(ledger?.status).toBe("SUCCEEDED_WITH_WARNINGS");
      expect(ledger?.attempts).toBe(1);
      expect(node.logs).toContain(`${MIGRATION_ID}: ${neverStartedFolder}: left as it is`);

      // Every file of each old folder is byte-identical at its new path (its db/ too: the move does not open it to write
      // except for the saved launch folder of the first app); workspace/ is added.
      const firstNew = path.join(applications, rows.find((row) => row.application_id === base.started[0])!.folder_name);
      const secondNew = path.join(applications, rows.find((row) => row.application_id === base.started[1])!.folder_name);
      const firstOld = path.basename(base.firstOldFolder);
      const secondOld = startedFolders.find((folder) => folder !== firstOld)!;
      for (const [oldFolder, newFolder] of [[firstOld, firstNew], [secondOld, secondNew]] as const) {
        const after = hashesUnder(newFolder, (relative) => relative.startsWith("logs/"));
        const changed = Object.keys(before[oldFolder]!).filter((relative) => after[relative] !== before[oldFolder]![relative]);
        note(`UP-01.changedFiles.${path.basename(newFolder)}`, changed);
        expect(changed.filter((relative) => !relative.startsWith("db/"))).toEqual([]);
        expect(statSync(path.join(newFolder, "workspace")).isDirectory()).toBe(true);
      }
      expect(readFileSync(path.join(firstNew, "runtime", "notes", "kept.txt"), "utf8")).toBe("a file in the custom folder\n");

      // No stored reference names an old folder.
      const oldPrefixes = startedFolders.map((folder) => path.join(applications, folder));
      const stale = referenceFiles(root).filter((file) => oldPrefixes.some((prefix) => readFileSync(file, "utf8").includes(prefix)));
      note("UP-01.referencesStillOld", stale.map((file) => path.relative(root, file)));
      expect(stale).toEqual([]);

      // The setting and the saved launch folder, now in the new folder; the default folder is the app's workspace/.
      const [first, second] = base.started as [string, string];
      const configuration = await node.rest("GET", `/applications/${encodeURIComponent(first)}/configuration`);
      note("UP-01.configuration", configuration.body);
      expect(JSON.stringify(configuration.body)).toContain("kept through the upgrade");
      const view = await node.rest("GET", `/applications/${encodeURIComponent(first)}/execution-resource-configurations`);
      const slot = (view.body.slots as Json[])[0]!;
      note("UP-01.launchView", { defaultWorkspaceRootPath: view.body.defaultWorkspaceRootPath, savedOverride: slot.savedOverride });
      expect(view.body.defaultWorkspaceRootPath).toBe(path.join(firstNew, "workspace"));
      expect(slot.savedOverride.launchOverride.defaults.workspaceRootPath).toBe(path.join(firstNew, "runtime", "notes"));

      // The base runs: listed under their app, Done, with the rewritten folders.
      for (const [id, runId] of [[first, base.firstRun], [second, base.secondRun]] as const) {
        const activity = (await node.graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId runKind name request status } }`, { id })).applicationAgentActivity as Json[];
        note(`UP-01.activity.${id === first ? "first" : "second"}`, activity);
        expect(activity.find((row) => row.runId === runId)?.status).toBe("DONE");
      }
      await node.graphql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "true") }`);
      const runs = await node.teamRuns();
      const firstRun = runs.find((run) => run.teamRunId === base.firstRun);
      const secondRun = runs.find((run) => run.teamRunId === base.secondRun);
      note("UP-01.runHistory", { firstRun, secondRun });
      expect(firstRun?.workspaceRootPath).toBe(path.join(firstNew, "runtime", "notes"));
      expect(secondRun?.workspaceRootPath).toBe(path.join(secondNew, "runtime"));
      await node.graphql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "false") }`);

      // Enter works; a new run starts in the rewritten custom folder.
      expect((await node.enter(first)).state).toBe("ready");
      const newRun = await node.launch(first, "after the upgrade");
      await node.graphql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "true") }`);
      const listed = await until("the new run listed", () => node.teamRuns(), (list) => list.some((run) => run.teamRunId === newRun));
      note("UP-01.newRunFolder", listed.find((run) => run.teamRunId === newRun)!.workspaceRootPath);
      expect(listed.find((run) => run.teamRunId === newRun)!.workspaceRootPath).toBe(path.join(firstNew, "runtime", "notes"));
      await node.graphql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "false") }`);
      // The node stops after the new run's first turn ended, by its own Agent activity.
      await until("the new run's first turn ended (Agent activity Done)", async () =>
        (await node.graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId status } }`, { id: first })).applicationAgentActivity as Json[],
      (rows) => rows.some((row) => row.runId === newRun && row.status === "DONE"), 120_000);
    } finally {
      await node.stop();
    }

    // A second start changes nothing the migration owns: folders, record A, the ledger row, every reference file.
    const snapshot = () => ({
      folders: appFolders(root),
      rows: folderRows(root),
      ledger: ledgerRow(root),
      references: Object.fromEntries(referenceFiles(root).map((file) => [path.relative(root, file), sha(file)])),
      runtime: Object.fromEntries(appFolders(root).map((folder) => [folder, hashesUnder(path.join(applications, folder), (relative) => !relative.startsWith("runtime/") && !relative.startsWith("workspace/"))])),
    });
    const afterFirst = snapshot();
    const again = new Node("this build, second start", root, THIS_APP);
    try {
      await again.start();
      // Startup recovery has run once the applications are listed (the health route answers before it).
      await until("second start: both applications listed after recovery", () => again.applicationIds(), (ids) => ids.length >= 2, 120_000);
    } finally { await again.stop(); }
    const afterSecond = snapshot();
    note("UP-01.secondStartSame", JSON.stringify(afterFirst) === JSON.stringify(afterSecond));
    expect(afterSecond).toEqual(afterFirst);
  }, 600_000);

  // macOS only: the lock is the user-immutable flag (`chflags uchg`), which other systems do not have.
  it.skipIf(process.platform !== "darwin")("UP-02 a folder that cannot be renamed keeps its old name, with a warning, and the app enters and runs where it is; the other app still moves", async () => {
    const copy = await dataRootFor("up02");
    const applications = path.join(copy, "applications");
    const lockedName = path.basename(base.firstOldFolder);
    const locked = path.join(applications, lockedName);
    // A folder the system will not rename while its contents stay writable (as a folder held open on Windows): the
    // macOS user-immutable flag on the folder; its workspace/ is made first, as the flag also refuses new entries in it.
    const secondOldName = appFolders(copy).find((folder) => folder !== lockedName && existsSync(path.join(applications, folder, "db", "platform.sqlite")))!;
    await fs.mkdir(path.join(locked, "workspace"));
    execFileSync("chflags", ["uchg", locked]);
    const node = new Node("this build, one folder locked", copy, THIS_APP);
    try {
      await node.start();
      const rows = folderRows(copy);
      note("UP-02.folderRows", rows);
      note("UP-02.folders", appFolders(copy));
      const ledger = ledgerRow(copy);
      note("UP-02.ledger", ledger);
      expect(ledger?.status).toBe("SUCCEEDED_WITH_WARNINGS");
      const [first, second] = base.started as [string, string];
      expect(rows.find((row) => row.application_id === first)?.folder_name).toBe(lockedName);
      expect(rows.find((row) => row.application_id === second)?.folder_name).toMatch(/^configuration-probe(-2)?$/);
      expect(node.logs).toContain(`${MIGRATION_ID}: ${lockedName}: kept its old name: the folder could not be renamed to 'configuration-probe`);
      // The locked app's references stay; the moved app's are rewritten.
      const staleSecond = referenceFiles(copy).filter((file) => readFileSync(file, "utf8").includes(path.join(applications, secondOldName)));
      note("UP-02.referencesNamingTheMovedFolder", staleSecond.map((file) => path.relative(copy, file)));
      expect(staleSecond).toEqual([]);
      expect(referenceFiles(copy).some((file) => readFileSync(file, "utf8").includes(locked)), "the locked app's references stay").toBe(true);
      const view = await node.rest("GET", `/applications/${encodeURIComponent(first)}/execution-resource-configurations`);
      expect(view.body.defaultWorkspaceRootPath).toBe(path.join(locked, "workspace"));
      expect((view.body.slots as Json[])[0]!.savedOverride.launchOverride.defaults.workspaceRootPath).toBe(base.customFolder);
      expect((await node.enter(first)).state).toBe("ready");
      const runId = await node.launch(first, "with the old folder");
      await node.graphql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "true") }`);
      const listed = await until("the run listed", () => node.teamRuns(), (list) => list.some((run) => run.teamRunId === runId));
      const folder = listed.find((run) => run.teamRunId === runId)!.workspaceRootPath;
      note("UP-02.newRunFolder", folder);
      expect(folder).toBe(base.customFolder);
    } finally {
      await node.stop();
      execFileSync("chflags", ["nouchg", locked]);
    }
  }, 600_000);
});
