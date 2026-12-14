/**
 * What an application's team actually launches with after its Configure settings are saved (autobyteus-774, API/E2E).
 *
 * The Configure panel decides WHAT to save (web rules W1–W6, `utils/application/applicationRunSettings.ts`); the node
 * decides what a saved row MEANS when the app's own backend starts its team (stored reader → normalizer with member
 * realignment → overlay → `requireRunnable(slotKey)` → `startAgentTeam`). Web specs prove the first half, server unit
 * tests each step of the second; this file proves the second half end to end: each case saves a launch override as the
 * web writes it (or places a row as a released build wrote it), lets the application's backend start its team, and
 * reads every launched member's runtime, model and model settings from the node's own record of that team run
 * (`getTeamRunResumeConfig(teamRunId).executionTree`).
 *
 * - LS-01 (AC-015, AC-016 package, REQ-016): a package whose agent/team entry still carries `name`, `description`,
 *   `required`, `allowedExecutionResourceKinds`, `allowedExecutionResourceSources` and a `supportedLaunchConfig` that
 *   allows nothing imports; its view names the team by its own name and holds only `slotKey` and the default; a saved
 *   runtime/model change is accepted and the next run starts with it; Reset returns to the app's own values.
 * - LS-02 (AC-013, walks (a)/(b)): a member's Thinking saved on the inherited model (W2: stored with that model) runs on
 *   it; then the team Model change as the web saves it (W1, W5: the member follows, its Thinking goes) runs every member
 *   on the new model with no settings.
 * - LS-03 (walk (c)): a member's Thinking saved with its model, then an app update changes the app's own team model:
 *   that member keeps the model its Thinking was chosen for, the others run the new model.
 * - LS-04 (AC-017, REQ-015): saved settings for members A and B; the app's team becomes A and C: A keeps its own model,
 *   B's settings are dropped, C follows the team, with no issue and no repair; then A's agent changes: A follows.
 * - LS-05 (AC-016, REQ-014): a row a released build wrote for an earlier choice of another (shared) team: the app uses
 *   its own team, the team values of the row are kept, the other team's member is dropped, and the run starts so.
 *
 * - LS-06 (CR-005, SR-008/SR-009): the team set to Antigravity, then to Grok. Signed in, the application is runnable;
 *   signed out, every readiness issue carries a SIGN_IN_REQUIRED cause with the runtime's own signed-out answer
 *   (Antigravity: "Run `agy` to sign in"; Grok: "You are not authenticated."), none says unsupported or not
 *   installed, and the application's backend cannot start the team.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root (its own database), a folder-installed
 * application built from the configuration fixture with a two-member team, and the scripted Codex, Antigravity and
 * Grok CLIs (`tests/fixtures/agent-runtimes-fake-cli.mjs`). No model, no account, no key.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-config/application-launch-settings.e2e.test.ts --no-watch
 * Optional: APPLICATION_LAUNCH_SETTINGS_EVIDENCE_DIR=<dir> keeps a JSON receipt of what each case read.
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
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
  CONFIGURATION_PROBE_TEAM_SLOT,
} from "../../../fixtures/application-configuration/build-package.mjs";

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Json = Record<string, any>;

// The scripted runtimes (`tests/fixtures/agent-runtimes-fake-cli.mjs`, linked as `codex`, `agy` and `grok`; the link's name
// picks the runtime). Codex: signed in, its `model/list` offers M1..M3 with a reasoning effort (the Thinking row of a
// Codex model); its turns end at once. Antigravity and Grok answer their sign-in reads from the state folder
// (`agy-account`, `grok-account`), which LS-06 switches.
const FAKE_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agent-runtimes-fake-cli.mjs");
const CODEX = "codex_app_server";
const M1 = "gpt-5.6-luna";
const M2 = "gpt-774-m2";
const M3 = "gpt-774-m3";
const HIGH = { reasoning_effort: "medium" };
const APPLICATION_ID = "launch-settings-probe";
const SLOT = CONFIGURATION_PROBE_TEAM_SLOT;
const WAIT_MS = 90_000;

const receipt: Record<string, unknown> = {};
const note = (key: string, value: unknown): void => { receipt[key] = value; };
const tempFolders: string[] = [];
const tempFolder = (label: string): string => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `als-${label}-`)));
  tempFolders.push(folder);
  return folder;
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const waitUntil = async <T>(label: string, read: () => Promise<T> | T, accept: (value: T) => boolean, timeoutMs = WAIT_MS): Promise<T> => {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = await read();
    if (accept(last)) return last;
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${label}; last value: ${JSON.stringify(last)?.slice(0, 1500)}`);
};

/** The package folder: the configuration fixture with a team of the given members (each its own team-local agent). */
class PackageFolder {
  readonly packageRoot: string;
  readonly applicationRoot: string;

  constructor(root: string) {
    const built = buildConfigurationProbePackage({ destination: path.join(root, "package"), applicationId: APPLICATION_ID, runtimeKind: CODEX, model: M1 });
    this.packageRoot = built.packageRoot;
    this.applicationRoot = built.applicationRoot;
    // The entry as an old published package writes it (Lead Radar's shape): every retired key, and a
    // `supportedLaunchConfig` that allowed nothing. The node reads `slotKey` and `defaultExecutionResourceRef` only.
    const manifestPath = path.join(this.applicationRoot, "application.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as Json;
    manifest.executionResourceSlots = [{
      slotKey: SLOT,
      name: "Drafting Team",
      description: "Drafts and reviews.",
      required: true,
      allowedExecutionResourceKinds: ["AGENT_TEAM"],
      allowedExecutionResourceSources: ["bundle", "shared"],
      supportedLaunchConfig: { AGENT_TEAM: { runtimeKind: false, llmModelIdentifier: false, llmConfig: false, workspaceRootPath: false } },
      defaultExecutionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "probe-team" },
    }];
    fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    this.setTeam({ model: M1, members: [["writer", "writer"], ["reviewer", "reviewer"]] });
  }

  private get teamRoot(): string { return path.join(this.applicationRoot, "agent-teams", "probe-team"); }

  /** The app's team as an app update or a developer's edit leaves it: members `[memberName, agent folder]`, team model. */
  setTeam(input: { model: string; members: Array<[string, string]> }): void {
    const agentsRoot = path.join(this.teamRoot, "agents");
    fs.rmSync(agentsRoot, { recursive: true, force: true });
    for (const [, folder] of input.members) {
      const agentRoot = path.join(agentsRoot, folder);
      fs.mkdirSync(agentRoot, { recursive: true });
      fs.writeFileSync(path.join(agentRoot, "agent.md"),
        `---\nname: ${folder}\ndescription: The ${folder}.\ncategory: Testing\nrole: ${folder}\n---\nYou answer what you are asked.\n`);
      fs.writeFileSync(path.join(agentRoot, "agent-config.json"), `${JSON.stringify({
        toolNames: [], skillNames: [], defaultLaunchConfig: { runtimeKind: CODEX, llmModelIdentifier: M1 },
      }, null, 2)}\n`);
    }
    fs.writeFileSync(path.join(this.teamRoot, "team-config.json"), `${JSON.stringify({
      coordinatorMemberName: input.members[0]![0],
      members: input.members.map(([memberName, folder]) => ({ memberName, ref: folder, refScope: "team_local" })),
      handoffs: [],
      avatarUrl: null,
      defaultLaunchConfig: { runtimeKind: CODEX, llmModelIdentifier: input.model, llmConfig: null },
    }, null, 2)}\n`);
  }
}

class Studio {
  constructor(readonly server: RunningServer) {}

  get url(): string { return this.server.serverUrl; }

  async graphql(query: string, variables: Record<string, unknown> = {}): Promise<Json> {
    const response = await fetch(`${this.url}/graphql`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }),
    });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  }

  async rest(method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.url}/rest${route}`, {
      method,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  async applications(): Promise<Json[]> {
    return (await this.graphql("{ listApplications { id localApplicationId name packageId } }")).listApplications as Json[];
  }
}

/**
 * Each launched member's own launch configuration, from the node's record of the team run (`root_team.members[]`:
 * `address`, `agent_run_id`, `launch_configuration.{runtime_kind, llm_model_identifier, llm_config}`), by member name.
 */
const launchedMembers = (tree: unknown): Record<string, { runtimeKind: unknown; llmModelIdentifier: unknown; llmConfig: unknown }> => {
  const found: Record<string, { runtimeKind: unknown; llmModelIdentifier: unknown; llmConfig: unknown }> = {};
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) { node.forEach(visit); return; }
    if (!node || typeof node !== "object") return;
    const record = node as Json;
    if (typeof record.address === "string" && typeof record.agent_run_id === "string" && record.launch_configuration) {
      const launch = record.launch_configuration as Json;
      found[record.address.replace(/^\//, "")] = {
        runtimeKind: launch.runtime_kind ?? null,
        llmModelIdentifier: launch.llm_model_identifier ?? null,
        llmConfig: launch.llm_config ?? null,
      };
    }
    for (const value of Object.values(record)) visit(value);
  };
  visit(tree);
  return found;
};

describe("what an application's team launches with after its Configure settings (built Studio server)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-launch-settings-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const home = tempFolder("home");
  let studio: Studio;
  let folder: PackageFolder;
  let applicationId = "";
  let packageId = "";
  const encodedId = () => encodeURIComponent(applicationId);

  const view = async (): Promise<Json> => {
    const response = await studio.rest("GET", `/applications/${encodedId()}/execution-resource-configurations`);
    expect(response.status, JSON.stringify(response.body)).toBe(200);
    return response.body as Json;
  };
  const save = async (launchOverride: Json | null): Promise<Json> => {
    const response = await studio.rest("PUT", `/applications/${encodedId()}/execution-resource-configurations/${SLOT}`, { launchOverride });
    expect(response.status, JSON.stringify(response.body).slice(0, 2000)).toBe(200);
    return response.body as Json;
  };
  const reset = async (): Promise<void> => {
    const response = await studio.rest("DELETE", `/applications/${encodedId()}/execution-resource-configurations/${SLOT}`);
    expect(response.status, JSON.stringify(response.body)).toBe(200);
  };
  const reload = async (): Promise<void> => {
    await studio.graphql("mutation($id: String!) { reloadApplicationPackage(packageId: $id) { packageId } }", { id: packageId });
  };
  /** The application's own backend starts its team (`requireRunnable` → `startAgentTeam`), as its page would ask it to. */
  const launch = async (label: string): Promise<Record<string, Json>> => {
    // Enter (idempotent): a package reload may have stopped the application's backend.
    const entered = await studio.rest("POST", `/applications/${encodedId()}/backend/ensure-ready`);
    expect(entered.status, JSON.stringify(entered.body)).toBe(200);
    const page = await studio.rest("GET", `/applications/${encodedId()}/page`);
    expect(page.status, JSON.stringify(page.body)).toBe(200);
    const started = await studio.rest("POST", `${page.body.pagePath as string}/backend/queries/launchProbeRun`,
      { input: { launchRequestId: `als-${randomBytes(4).toString("hex")}`, text: `hello from ${label}` } });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    const teamRunId = started.body.result.teamRunId as string;
    const config = await waitUntil(`${label}: the team run's record`, async () => (await studio.graphql(
      "query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { teamRunId executionTree } }", { id: teamRunId },
    )).getTeamRunResumeConfig as Json | null, (value) => Boolean(value?.executionTree));
    const members = launchedMembers(config!.executionTree);
    note(`${label}.launched`, { teamRunId, members });
    return members;
  };
  const leavesOf = (current: Json): Record<string, Json> => Object.fromEntries(
    (current.slots[0].effectiveConfiguration.leaves as Json[]).map((leaf) => [String(leaf.memberAddress).replace(/^\//, ""), leaf]));
  const identity = (leaf: Json) => ({ memberAddress: leaf.memberAddress, displayName: leaf.displayName, agentDefinitionId: leaf.agentDefinitionId });

  const fakeRoot = tempFolder("fake");
  const fakeBin = path.join(fakeRoot, "bin");
  const fakeState = path.join(fakeRoot, "state");

  beforeAll(async () => {
    fs.mkdirSync(fakeBin, { recursive: true });
    fs.mkdirSync(fakeState, { recursive: true });
    for (const name of ["codex", "agy", "grok"]) fs.symlinkSync(FAKE_CLI, path.join(fakeBin, name));
    fs.writeFileSync(path.join(fakeState, "codex-account"), "signedIn");
    fs.writeFileSync(path.join(fakeState, "codex-models"), [M1, M2, M3].join(","));
    fs.writeFileSync(path.join(fakeState, "codex-turn"), "complete");
    fs.writeFileSync(path.join(fakeState, "agy-account"), "signedIn");
    fs.writeFileSync(path.join(fakeState, "grok-account"), "signedIn");
    const port = await reserveLoopbackPort();
    const server = await startBuiltTestServer({
      runtimeRoot,
      port,
      timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: home,
        OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        CODEX_APP_SERVER_COMMAND: path.join(fakeBin, "codex"),
        ANTIGRAVITY_CLI_COMMAND: path.join(fakeBin, "agy"),
        GROK_BUILD_COMMAND: path.join(fakeBin, "grok"),
        FAKE_RUNTIME_STATE_DIR: fakeState,
      }),
    });
    studio = new Studio(server);
    folder = new PackageFolder(tempFolder("pkg"));
  }, 300_000);

  afterAll(async () => {
    const directory = process.env["APPLICATION_LAUNCH_SETTINGS_EVIDENCE_DIR"];
    if (directory) {
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, "application-launch-settings-receipt.json"), `${JSON.stringify({ at: new Date().toISOString(), ...receipt }, null, 2)}\n`);
      if (studio) fs.writeFileSync(path.join(directory, "application-launch-settings-server.log"), studio.server.output());
    }
    if (studio?.server.child.exitCode === null) await studio.server.stop().catch(() => studio.server.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    for (const entry of tempFolders) fs.rmSync(entry, { recursive: true, force: true });
  }, 60_000);

  it("LS-01 a package whose entry carries every retired key and allows nothing imports; any change saves and the next run starts with it (AC-015, AC-016, REQ-016)", async () => {
    const before = new Set((await studio.applications()).map((app) => app.id as string));
    const imported = (await studio.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`,
      { input: { sourceKind: "LOCAL_PATH", source: folder.packageRoot } })).importApplicationPackage as Json[];
    const added = (await studio.applications()).filter((app) => !before.has(app.id as string));
    expect(added.map((app) => app.localApplicationId)).toEqual([APPLICATION_ID]);
    applicationId = added[0]!.id as string;
    packageId = added[0]!.packageId as string;
    expect(imported.some((entry) => entry.packageId === packageId)).toBe(true);

    const current = await view();
    note("LS-01.view", { slot: current.slots[0].slot, resourceName: current.slots[0].resourceName, readiness: current.readiness, issues: current.slots[0].issues });
    expect(current.slots).toHaveLength(1);
    expect(Object.keys(current.slots[0].slot).sort()).toEqual(["defaultExecutionResourceRef", "slotKey"]);
    expect(current.slots[0].resourceName).toBe("Probe Team");
    expect(current.slots[0]).not.toHaveProperty("selectedResourceBaseline");
    expect(current.readiness).toEqual({ status: "RUNNABLE", issues: [] });
    expect(Object.keys(leavesOf(current)).sort()).toEqual(["reviewer", "writer"]);

    const entered = await studio.rest("POST", `/applications/${encodedId()}/backend/ensure-ready`);
    expect(entered.status, JSON.stringify(entered.body)).toBe(200);
    expect(await launch("LS-01.defaults")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: null },
      reviewer: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: null },
    });

    // The entry's `supportedLaunchConfig` allowed no field: the owner may still change runtime, model and settings.
    const saved = await save({ kind: "AGENT_TEAM", defaults: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: HIGH }, memberProfiles: [] });
    note("LS-01.saved", saved.slots?.[0]?.savedOverride ?? saved);
    expect(await launch("LS-01.saved")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: HIGH },
      reviewer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: HIGH },
    });
    await reset();
    expect(await launch("LS-01.reset")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: null },
      reviewer: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: null },
    });
  }, 300_000);

  it("LS-02 a member's Thinking on the inherited model runs on that model; the team Model change as the web saves it runs everyone on the new model without it (AC-013, walks (a)/(b))", async () => {
    const leaves = leavesOf(await view());
    // W2: Thinking High on /writer while it follows the team (M1) is saved with that model, in the member's scope.
    await save({ kind: "AGENT_TEAM", defaults: {}, memberProfiles: [{ ...identity(leaves.writer!), runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: HIGH }] });
    const afterThinking = leavesOf(await view());
    note("LS-02.leavesAfterThinking", afterThinking);
    expect(afterThinking.writer).toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: HIGH });
    expect(afterThinking.reviewer).toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: null });
    expect(await launch("LS-02.thinking")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: HIGH },
      reviewer: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: null },
    });

    // Walk (a)/(b): the owner then picks team Model M2. W1 stores the team's runtime and model without settings; W5 sees
    // /writer's model equal to the team's previous model, so it follows: no entry for it is saved (W6).
    await save({ kind: "AGENT_TEAM", defaults: { runtimeKind: CODEX, llmModelIdentifier: M2 }, memberProfiles: [] });
    expect(await launch("LS-02.teamModel")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: null },
      reviewer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: null },
    });
    await reset();
  }, 300_000);

  it("LS-03 a member's Thinking saved with its model keeps that model when an app update changes the team's own model; the others run the new model (walk (c))", async () => {
    const leaves = leavesOf(await view());
    await save({ kind: "AGENT_TEAM", defaults: {}, memberProfiles: [{ ...identity(leaves.writer!), runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: HIGH }] });
    // The app update: the same members, the app's own team model is now M3.
    folder.setTeam({ model: M3, members: [["writer", "writer"], ["reviewer", "reviewer"]] });
    await reload();
    const current = await view();
    note("LS-03.view", { leaves: leavesOf(current), issues: current.slots[0].issues, readiness: current.readiness });
    expect(current.readiness).toEqual({ status: "RUNNABLE", issues: [] });
    expect(leavesOf(current).writer).toMatchObject({ llmModelIdentifier: M1, llmConfig: HIGH });
    expect(leavesOf(current).reviewer).toMatchObject({ llmModelIdentifier: M3, llmConfig: null });
    expect(await launch("LS-03.afterUpdate")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: HIGH },
      reviewer: { runtimeKind: CODEX, llmModelIdentifier: M3, llmConfig: null },
    });
    await reset();
  }, 300_000);

  it("LS-04 saved settings follow a changed team: A keeps its own model, B's are dropped, C follows the team, no issue; then A's agent changes and A follows (AC-017, REQ-015)", async () => {
    const leaves = leavesOf(await view());
    await save({
      kind: "AGENT_TEAM", defaults: {}, memberProfiles: [
        { ...identity(leaves.writer!), runtimeKind: CODEX, llmModelIdentifier: M2 },
        { ...identity(leaves.reviewer!), runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: HIGH },
      ],
    });
    // The app's team now has A (writer) and C (editor): B (reviewer) removed, C added. The team model stays M3.
    folder.setTeam({ model: M3, members: [["writer", "writer"], ["editor", "editor"]] });
    await reload();
    const realigned = await view();
    const savedMembers = (realigned.slots[0].savedOverride?.launchOverride?.memberProfiles ?? []) as Json[];
    note("LS-04.realigned", { savedMembers, leaves: leavesOf(realigned), issues: realigned.slots[0].issues, savedOverrideState: realigned.slots[0].savedOverrideState, readiness: realigned.readiness });
    expect(savedMembers.map((member) => member.memberAddress)).toEqual([leaves.writer!.memberAddress]);
    expect(realigned.slots[0].issues).toEqual([]);
    expect(realigned.readiness).toEqual({ status: "RUNNABLE", issues: [] });
    expect(Object.keys(leavesOf(realigned)).sort()).toEqual(["editor", "writer"]);
    expect(await launch("LS-04.realigned")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: null },
      editor: { runtimeKind: CODEX, llmModelIdentifier: M3, llmConfig: null },
    });

    // A's agent changes (the member `writer` is now another agent): its saved settings no longer fit, so it follows.
    folder.setTeam({ model: M3, members: [["writer", "writer-v2"], ["editor", "editor"]] });
    await reload();
    const changed = await view();
    note("LS-04.agentChanged", { savedOverride: changed.slots[0].savedOverride, leaves: leavesOf(changed), issues: changed.slots[0].issues });
    expect((changed.slots[0].savedOverride?.launchOverride?.memberProfiles ?? []) as Json[]).toEqual([]);
    expect(changed.slots[0].issues).toEqual([]);
    expect(await launch("LS-04.agentChanged")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M3, llmConfig: null },
      editor: { runtimeKind: CODEX, llmModelIdentifier: M3, llmConfig: null },
    });
    await reset();
  }, 300_000);

  it("LS-05 a row a released build wrote for another (shared) team: the app runs its own team with the row's team values; the other team's member is dropped (AC-016, REQ-014)", async () => {
    const leaves = leavesOf(await view());
    // A save creates the row; the row is then given the released shape of an earlier other-team choice.
    await save({ kind: "AGENT_TEAM", defaults: { runtimeKind: CODEX, llmModelIdentifier: M2 }, memberProfiles: [] });
    const databases = fs.readdirSync(path.join(runtimeRoot, "applications"))
      .map((name) => path.join(runtimeRoot, "applications", name, "db", "platform.sqlite"))
      .filter((candidate) => fs.existsSync(candidate)
        && new DatabaseSync(candidate, { readOnly: true }).prepare("SELECT count(*) AS n FROM sqlite_master WHERE name = '__autobyteus_resource_configurations'").get()!.n === 1);
    expect(databases).toHaveLength(1);
    const releasedProfile = {
      kind: "AGENT_TEAM",
      defaults: { runtimeKind: CODEX, llmModelIdentifier: M2 },
      memberProfiles: [
        { memberAddress: "/x", displayName: "X", agentDefinitionId: "a-x", llmModelIdentifier: M1 },
        { ...identity(leaves.editor!), runtimeKind: CODEX, llmModelIdentifier: M1 },
      ],
    };
    const db = new DatabaseSync(databases[0]!);
    db.exec("PRAGMA busy_timeout = 5000");
    db.prepare("UPDATE __autobyteus_resource_configurations SET resource_ref_json = ?, launch_profile_json = ? WHERE slot_key = ?")
      .run(JSON.stringify({ source: "shared", kind: "AGENT_TEAM", definitionId: "t-9" }), JSON.stringify(releasedProfile), SLOT);
    const row = db.prepare("SELECT resource_ref_json, launch_profile_json FROM __autobyteus_resource_configurations WHERE slot_key = ?").get(SLOT);
    db.close();
    note("LS-05.storedRow", row);

    const current = await view();
    const slot = current.slots[0];
    note("LS-05.view", { resourceName: slot.resourceName, savedOverride: slot.savedOverride, savedOverrideState: slot.savedOverrideState, issues: slot.issues, leaves: leavesOf(current) });
    expect(slot.resourceName).toBe("Probe Team");
    expect(slot.savedOverride).not.toHaveProperty("executionResourceRef");
    expect(slot.effectiveConfiguration.executionResourceRef).toMatchObject({ source: "bundle", kind: "AGENT_TEAM" });
    expect(slot.savedOverride.launchOverride.defaults).toMatchObject({ runtimeKind: CODEX, llmModelIdentifier: M2 });
    expect((slot.savedOverride.launchOverride.memberProfiles as Json[]).map((member) => member.memberAddress)).toEqual([leaves.editor!.memberAddress]);
    expect(slot.issues).toEqual([]);
    expect(await launch("LS-05.releasedRow")).toEqual({
      writer: { runtimeKind: CODEX, llmModelIdentifier: M2, llmConfig: null },
      editor: { runtimeKind: CODEX, llmModelIdentifier: M1, llmConfig: null },
    });
    await reset();
  }, 300_000);
  it("LS-06 a team on Antigravity or on Grok: runnable while its runtime is signed in; signed out, the readiness asks for its sign-in, not \"unavailable\", and the team does not start (CR-005)", async () => {
    const cases = [
      { runtimeKind: "antigravity_cli", model: "gemini-3.8-flash-low", account: "agy-account", signedOutDetail: /Run `agy` to sign in/ },
      { runtimeKind: "grok_build", model: "grok-4.7", account: "grok-account", signedOutDetail: /You are not authenticated/ },
    ];
    for (const entry of cases) {
      await save({ kind: "AGENT_TEAM", defaults: { runtimeKind: entry.runtimeKind, llmModelIdentifier: entry.model }, memberProfiles: [] });
      fs.writeFileSync(path.join(fakeState, entry.account), "signedIn");
      const signedIn = await view();
      note(`LS-06.${entry.runtimeKind}.signedIn`, { readiness: signedIn.readiness, issues: signedIn.slots[0].issues });
      expect(signedIn.readiness).toEqual({ status: "RUNNABLE", issues: [] });

      fs.writeFileSync(path.join(fakeState, entry.account), "signedOut");
      const signedOut = await waitUntil(`LS-06.${entry.runtimeKind}: signed out read`, () => view(),
        (current) => current.readiness.status !== "RUNNABLE");
      const issues = signedOut!.readiness.issues as Json[];
      note(`LS-06.${entry.runtimeKind}.signedOut`, { readiness: signedOut!.readiness });
      expect(signedOut!.readiness.status).toBe("HOST_REQUIREMENT_MISSING");
      expect(issues.length).toBeGreaterThan(0);
      // Every issue is the sign-in one (the web shows its sign-in notice from this cause), none says the runtime is
      // missing or unsupported.
      for (const issue of issues) {
        expect(JSON.stringify(issue)).toContain("SIGN_IN_REQUIRED");
        expect(JSON.stringify(issue)).toContain(entry.runtimeKind);
        expect(String(issue.message)).toMatch(entry.signedOutDetail);
        expect(String(issue.message)).not.toMatch(/unsupported|not installed|runtime is unavailable/i);
      }
      const ensured = await studio.rest("POST", `/applications/${encodedId()}/backend/ensure-ready`);
      const page = ensured.status === 200 ? await studio.rest("GET", `/applications/${encodedId()}/page`) : null;
      const started = page?.status === 200
        ? await studio.rest("POST", `${page.body.pagePath as string}/backend/queries/launchProbeRun`,
          { input: { launchRequestId: `als-${randomBytes(4).toString("hex")}`, text: "signed out" } })
        : ensured;
      note(`LS-06.${entry.runtimeKind}.launchSignedOut`, { status: started.status, body: started.body });
      expect(started.status).not.toBe(200);
      fs.writeFileSync(path.join(fakeState, entry.account), "signedIn");
    }
    await reset();
  }, 300_000);
});
