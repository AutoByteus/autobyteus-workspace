/**
 * Running, stopping and entering an application through the BUILT Studio server (autobyteus-732, API/E2E).
 *
 * Purpose: the node side of "leave it running, stop it on purpose" through the transports the desktop uses, with a real
 * application worker, real app-started team runs and a real restart:
 * - ARC-01 (AC-009, REQ-012): an imported application's folder is `applications/<its own id>/`; a second package with
 *   the same local ID gets `-2`; the team runs the application starts work in its `workspace/` folder, which holds none of
 *   the engine's files or the application's data (`db/`, `logs/`, `engine-*`).
 * - ARC-02 (AC-003, REQ-005, DEC-008): `/ws/applications/running` sends the running list on connect and on every change,
 *   to every connection (a second window), with the working-agent count; a connection with an invalid credential gets
 *   nothing.
 * - ARC-03 (REQ-011, DEC-017, SR-007): Agent activity names one Working and one Done run; the user's single-run stop of
 *   an app's team (`terminateAgentTeamRun`) ends it as Stopped through the application host; a member run of an app's
 *   team cannot be stopped on its own (`RUN_OWNED_BY_APPLICATION`).
 * - ARC-04 (AC-005, REQ-007, BEH-008): Stop (`POST …/backend/stop`, the route the Stop dialog calls) with one working
 *   and one done run: the answer is `stopped` without a failure; the worker process is gone; the feed lists the app as
 *   stopped by the user in both windows; Agent activity turns the Working run into Stopped and keeps Done; page traffic
 *   to the stopped app answers 409 `APPLICATION_STOPPED` and does not start it.
 * - ARC-05 (AC-005, REQ-007): after a restart of the node the app is still stopped (feed, status, page traffic), its ended
 *   runs are still hidden from the run list; Enter (`POST …/backend/ensure-ready`) starts a NEW worker, the stop mark
 *   goes, and the setting saved before the Stop is still there.
 * - ARC-06 (AC-011, REQ-011, DEC-016): the user's run list and Workspaces show the user's own run and folder, never the
 *   app's runs or folder; deleting an app's run is refused while the app is installed; "Show application runs" lists them
 *   under the app's name; after the app is removed its runs are ordinary history and can be deleted.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root (its own database), the configuration fixture
 * package with a backend job (`buildConfigurationProbePackage({ job: true })`: a timer-driven counter and its worker's
 * process id), and the scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`): `HOLD_TURN` keeps a turn working until
 * its run ends, any other text answers at once. No model, no account, no key.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-run-control.e2e.test.ts --no-watch
 * Optional: APPLICATION_RUN_CONTROL_EVIDENCE_DIR=<dir> keeps a JSON receipt of what each case read.
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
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

const AGY_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agy-failure-cli.mjs");
const SHOW_APPLICATION_RUNS = "AUTOBYTEUS_SHOW_APPLICATION_RUNS";
const WAIT_MS = 90_000;

const receipt: Record<string, unknown> = {};
const note = (key: string, value: unknown): void => { receipt[key] = value; };
const tempFolders: string[] = [];
const tempFolder = (label: string): string => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `arc-${label}-`)));
  tempFolders.push(folder);
  return folder;
};
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Polls `read` until `accept` holds; the label names what was awaited when it times out. */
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
const processAlive = (pid: number): boolean => {
  try { process.kill(pid, 0); return true; } catch { return false; }
};

/** One `/ws/applications/running` connection, as one desktop window holds it. */
class FeedConnection {
  readonly messages: Json[] = [];
  readonly socket: WebSocket;
  readonly opened: Promise<void>;
  closed = false;
  closeCode: number | null = null;

  constructor(serverUrl: string, authorization: string) {
    this.socket = new WebSocket(`${serverUrl.replace("http", "ws")}/ws/applications/running`, { headers: { authorization } });
    this.socket.on("message", (data) => { this.messages.push(JSON.parse(String(data)) as Json); });
    this.socket.on("close", (code) => { this.closed = true; this.closeCode = code; });
    this.opened = new Promise<void>((resolve, reject) => { this.socket.once("open", () => resolve()); this.socket.once("error", reject); });
  }

  latest(): Json | undefined { return this.messages.at(-1)?.payload as Json | undefined; }

  entry(applicationId: string): Json | undefined {
    return (this.latest()?.applications as Json[] | undefined)?.find((app) => app.applicationId === applicationId);
  }

  async waitFor(label: string, accept: (payload: Json) => boolean): Promise<Json> {
    return waitUntil(`feed: ${label}`, () => this.latest(), (payload) => Boolean(payload) && accept(payload!)) as Promise<Json>;
  }

  close(): void { this.socket.close(); }
}

class Studio {
  constructor(readonly server: RunningServer, readonly runtimeRoot: string) {}

  get url(): string { return this.server.serverUrl; }
  get applicationsRoot(): string { return path.join(this.runtimeRoot, "applications"); }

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

  async importPackage(source: string): Promise<{ packageId: string }> {
    const data = await this.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source } });
    const packageId = (data.importApplicationPackage as Json[]).find((entry) => entry.applicationCount > 0)?.packageId as string;
    expect(packageId).toBeTruthy();
    return { packageId };
  }

  async applications(): Promise<Json[]> {
    return (await this.graphql("{ listApplications { id localApplicationId name packageId } }")).listApplications as Json[];
  }

  status(applicationId: string) { return this.rest("GET", `/applications/${encodeURIComponent(applicationId)}/backend/status`); }
  enter(applicationId: string) { return this.rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/ensure-ready`); }
  stopApplication(applicationId: string) { return this.rest("POST", `/applications/${encodeURIComponent(applicationId)}/backend/stop`); }

  /** A backend query as the application's page sends it: under the page path the node gives the page. */
  async pageQuery(applicationId: string, name: string, input: unknown = {}) {
    const page = await this.rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    if (page.status !== 200) return page;
    return this.rest("POST", `${page.body.pagePath as string}/backend/queries/${name}`, { input });
  }

  async activity(applicationId: string): Promise<Json[]> {
    return (await this.graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId runKind name request status lastActivityAt } }`,
      { id: applicationId })).applicationAgentActivity as Json[];
  }

  async runHistory(): Promise<Json[]> {
    return (await this.graphql(`{ listWorkspaceRunHistory(limitPerAgent: null) {
      workspaceRootPath workspaceName application { applicationId name }
      agentDefinitions { agentDefinitionId runs { runId application { applicationId name } } }
      teamDefinitions { teamDefinitionId runs { teamRunId workspaceRootPath application { applicationId name }
        members { memberAddress agentRunId workspaceRootPath } } }
    } }`)).listWorkspaceRunHistory as Json[];
  }

  async workspaces(): Promise<Json[]> {
    return (await this.graphql("{ workspaces { workspaceId absolutePath workspaceRootPath } }")).workspaces as Json[];
  }

  setShowApplicationRuns(on: boolean) {
    return on
      ? this.graphql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "true") }`)
      : this.graphql(`mutation { updateServerSetting(key: "${SHOW_APPLICATION_RUNS}", value: "false") }`);
  }
}

const teamRunsOf = (groups: Json[]): Json[] => groups.flatMap((group) => (group.teamDefinitions as Json[]).flatMap((team) => team.runs as Json[]));
const agentRunsOf = (groups: Json[]): Json[] => groups.flatMap((group) => (group.agentDefinitions as Json[]).flatMap((agent) => agent.runs as Json[]));
const statusOf = (rows: Json[], runId: string): string | undefined => rows.find((row) => row.runId === runId)?.status;

describe("running, stopping and entering an application through the built Studio server", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-run-control-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const home = tempFolder("home");
  const userWorkspace = tempFolder("user-workspace");
  const feeds: FeedConnection[] = [];
  let port = 0;
  let studio: Studio;
  let applicationId = "";
  let packageId = "";
  let secondApplicationId = "";
  let workingRunId = "";
  let doneRunId = "";
  let singleStopRunId = "";
  let userRunId = "";
  let firstWorker: Json = {};
  let appFolder = "";

  const start = async (): Promise<Studio> => {
    const server = await startBuiltTestServer({
      runtimeRoot,
      port,
      timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: home,
        OLLAMA_HOSTS: "http://127.0.0.1:9",
        LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        ANTIGRAVITY_CLI_COMMAND: AGY_CLI,
        RUN_AGY_FAILURE_E2E: "1",
        AGY_FAKE_CASE: "linked_skills",
      }),
    });
    return new Studio(server, runtimeRoot);
  };
  const feed = async (): Promise<FeedConnection> => {
    const connection = new FeedConnection(studio.url, `Bearer ${studio.server.ownerCredential}`);
    feeds.push(connection);
    await connection.opened;
    return connection;
  };
  const launch = async (text: string): Promise<string> => {
    const started = await studio.pageQuery(applicationId, "launchProbeRun", { launchRequestId: `arc-${randomBytes(4).toString("hex")}`, text });
    expect(started.status, JSON.stringify(started.body)).toBe(200);
    return started.body.result.teamRunId as string;
  };

  beforeAll(async () => {
    port = await reserveLoopbackPort();
    studio = await start();
  }, 300_000);

  afterAll(async () => {
    for (const connection of feeds) connection.close();
    const directory = process.env["APPLICATION_RUN_CONTROL_EVIDENCE_DIR"];
    if (directory) {
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, "application-run-control-receipt.json"), `${JSON.stringify({ at: new Date().toISOString(), ...receipt }, null, 2)}\n`);
    }
    if (studio?.server.child.exitCode === null) await studio.server.stop().catch(() => studio.server.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
  }, 60_000);

  it("ARC-01 gives an imported application its own short folder, -2 to a second package with the same ID, and runs its agents in workspace/ (AC-009)", async () => {
    const first = buildConfigurationProbePackage({ destination: path.join(tempFolder("pkg-a"), "package"), job: true });
    packageId = (await studio.importPackage(first.packageRoot)).packageId;
    const second = buildConfigurationProbePackage({ destination: path.join(tempFolder("pkg-b"), "package") });
    await studio.importPackage(second.packageRoot);
    const apps = (await studio.applications()).filter((app) => app.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID);
    expect(apps).toHaveLength(2);
    applicationId = apps.find((app) => app.packageId === packageId)!.id as string;
    secondApplicationId = apps.find((app) => app.packageId !== packageId)!.id as string;

    const folders = fs.readdirSync(studio.applicationsRoot).filter((name) => name !== "_global").sort();
    note("ARC-01.folders", folders);
    expect(folders).toEqual([CONFIGURATION_PROBE_APPLICATION_ID, `${CONFIGURATION_PROBE_APPLICATION_ID}-2`]);
    appFolder = path.join(studio.applicationsRoot, CONFIGURATION_PROBE_APPLICATION_ID);
    note("ARC-01.appFolderAfterImport", fs.readdirSync(appFolder).sort());
    expect(fs.existsSync(path.join(appFolder, "workspace"))).toBe(true);
    // The launch configuration names the app's own workspace/ as its default folder (record L).
    const configurations = await studio.rest("GET", `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations`);
    expect(configurations.status, JSON.stringify(configurations.body)).toBe(200);
    expect(JSON.stringify(configurations.body)).toContain(`"defaultWorkspaceRootPath":${JSON.stringify(path.join(appFolder, "workspace"))}`);

    const entered = await studio.enter(applicationId);
    expect(entered.status, JSON.stringify(entered.body)).toBe(200);
    expect(entered.body.state).toBe("ready");
    note("ARC-01.appFolderAfterEnter", fs.readdirSync(appFolder).sort());
    expect(fs.existsSync(path.join(appFolder, "db", "platform.sqlite"))).toBe(true);
    firstWorker = (await studio.pageQuery(applicationId, "jobStatus")).body.result as Json;
    expect(firstWorker.pid).toBeGreaterThan(0);

    doneRunId = await launch("hello from ARC");
    await studio.setShowApplicationRuns(true);
    const run = await waitUntil("the app's team run in the run list (switch on)", () => studio.runHistory(),
      (groups) => teamRunsOf(groups).some((entry) => entry.teamRunId === doneRunId));
    const teamRun = teamRunsOf(run).find((entry) => entry.teamRunId === doneRunId)!;
    note("ARC-01.teamRun", { workspaceRootPath: teamRun.workspaceRootPath, members: teamRun.members });
    expect(teamRun.workspaceRootPath).toBe(path.join(appFolder, "workspace"));
    for (const member of teamRun.members as Json[]) expect(member.workspaceRootPath).toBe(path.join(appFolder, "workspace"));
    await studio.setShowApplicationRuns(false);
    const workspaceEntries = fs.readdirSync(path.join(appFolder, "workspace"));
    note("ARC-01.workspaceEntries", workspaceEntries);
    for (const forbidden of ["engine.lock", "engine-status.json", "db", "logs", "runtime"]) expect(workspaceEntries).not.toContain(forbidden);
    expect(fs.existsSync(path.join(appFolder, "runtime", "engine-status.json"))).toBe(true);
  }, 300_000);

  it("ARC-02 the running feed lists the app on connect and on change, with its working agents, in every window; a wrong credential gets nothing (AC-003)", async () => {
    const windowA = await feed();
    const running = await windowA.waitFor("the app RUNNING", () => windowA.entry(applicationId)?.state === "RUNNING");
    expect(running.stoppedApplicationIds).toEqual([]);
    expect(windowA.entry(secondApplicationId), "an app nobody entered is not running").toBeUndefined();

    workingRunId = await launch("HOLD_TURN");
    await windowA.waitFor("one working agent", () => windowA.entry(applicationId)?.workingAgentCount === 1);
    const windowB = await feed();
    const onConnect = await windowB.waitFor("the second window's first message", () => true);
    expect(windowB.messages[0]!.type).toBe("RUNNING_APPLICATIONS");
    expect((onConnect.applications as Json[]).find((app) => app.applicationId === applicationId))
      .toEqual({ applicationId, state: "RUNNING", workingAgentCount: 1, agentActivityRevision: 0 });
    note("ARC-02.secondWindowOnConnect", onConnect);

    const intruder = new FeedConnection(studio.url, `Bearer own_${"x".repeat(43)}`);
    // The gated route takes the upgrade, then closes with the refusal code before sending anything.
    await intruder.opened.catch(() => undefined);
    await waitUntil("the invalid credential's connection closed", () => intruder.closed, (closed) => closed);
    note("ARC-02.invalidCredential", { closeCode: intruder.closeCode, messages: intruder.messages.length });
    expect(intruder.messages).toEqual([]);
    expect([4401, 4403]).toContain(intruder.closeCode);
  }, 180_000);

  it("ARC-03 Agent activity says Working and Done; the user's stop of one app run ends it as Stopped through the app; a member run alone cannot be stopped (REQ-011, SR-007)", async () => {
    const rows = await waitUntil("activity: one Working, one Done", () => studio.activity(applicationId),
      (list) => statusOf(list, workingRunId) === "WORKING" && statusOf(list, doneRunId) === "DONE");
    note("ARC-03.activity", rows);
    expect(rows.every((row) => row.runKind === "AGENT_TEAM" && row.name === "Probe Team")).toBe(true);
    // "What it was asked" (REQ-011): the first input the app sent (SR-010).
    expect(rows.find((row) => row.runId === workingRunId)!.request).toContain("HOLD_TURN");
    expect(rows.find((row) => row.runId === doneRunId)!.request).not.toBe("");
    expect(rows.map((row) => row.runId)).toEqual([...rows].sort((a, b) => String(b.lastActivityAt).localeCompare(String(a.lastActivityAt))).map((row) => row.runId));

    singleStopRunId = await launch("HOLD_TURN");
    await waitUntil("the third run working", () => studio.activity(applicationId), (list) => statusOf(list, singleStopRunId) === "WORKING");
    await studio.setShowApplicationRuns(true);
    const memberRunId = (teamRunsOf(await studio.runHistory()).find((entry) => entry.teamRunId === singleStopRunId)!.members as Json[])[0]!.agentRunId as string;
    await studio.setShowApplicationRuns(false);
    const memberStop = (await studio.graphql(`mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message code } }`, { id: memberRunId })).terminateAgentRun as Json;
    note("ARC-03.memberStop", memberStop);
    expect(memberStop).toMatchObject({ success: false, code: "RUN_OWNED_BY_APPLICATION" });
    const teamStop = (await studio.graphql(`mutation($id: String!) { terminateAgentTeamRun(teamRunId: $id) { success message } }`, { id: singleStopRunId })).terminateAgentTeamRun as Json;
    expect(teamStop.success, teamStop.message).toBe(true);
    const after = await waitUntil("the single-stopped run reads Stopped", () => studio.activity(applicationId), (list) => statusOf(list, singleStopRunId) === "STOPPED");
    expect(statusOf(after, workingRunId)).toBe("WORKING");
    expect(statusOf(after, doneRunId)).toBe("DONE");
  }, 180_000);

  it("ARC-04 Stop ends the working run as Stopped, keeps Done, stops the worker, marks the app stopped in every window and refuses page traffic (AC-005)", async () => {
    const saved = await studio.rest("PUT", `/applications/${encodeURIComponent(applicationId)}/configuration`,
      { changes: [{ key: "greeting", action: "SET_VALUE", value: "kept through Stop" }] });
    expect(saved.status, JSON.stringify(saved.body)).toBe(200);
    const [windowA, windowB] = feeds;
    expect(windowA!.entry(applicationId)?.workingAgentCount).toBe(1);
    const job = (await studio.pageQuery(applicationId, "jobStatus")).body.result as Json;
    expect(job.pid).toBe(firstWorker.pid);
    expect(job.ticks).toBeGreaterThan(firstWorker.ticks);

    const stopped = await studio.stopApplication(applicationId);
    note("ARC-04.stopAnswer", stopped);
    expect(stopped.status).toBe(200);
    expect(stopped.body).toMatchObject({ applicationId, state: "stopped", lastFailure: null });
    for (const window of [windowA!, windowB!]) {
      const payload = await window.waitFor("the app stopped by the user", (message) => (message.stoppedApplicationIds as string[]).includes(applicationId));
      expect(window.entry(applicationId)).toBeUndefined();
      note(`ARC-04.feed.${window === windowA ? "A" : "B"}`, payload);
    }
    await waitUntil("the worker process to exit", () => processAlive(firstWorker.pid as number), (alive) => !alive, 30_000);
    const rows = await waitUntil("activity after Stop", () => studio.activity(applicationId),
      (list) => statusOf(list, workingRunId) === "STOPPED");
    note("ARC-04.activity", rows);
    expect(statusOf(rows, doneRunId)).toBe("DONE");
    expect(statusOf(rows, singleStopRunId)).toBe("STOPPED");
    expect(rows.some((row) => row.status === "WORKING")).toBe(false);

    const traffic = await studio.pageQuery(applicationId, "readConfiguration");
    note("ARC-04.pageTraffic", traffic);
    expect(traffic.status).toBe(409);
    expect(JSON.stringify(traffic.body)).toContain("APPLICATION_STOPPED");
    expect((await studio.status(applicationId)).body.state).toBe("stopped");
    await sleep(1500);
    expect(windowA!.entry(applicationId), "page traffic did not start the app").toBeUndefined();
  }, 180_000);

  it("ARC-05 after a restart the app is still stopped and its ended runs still hidden; Enter starts a new worker and keeps its settings (AC-005)", async () => {
    for (const connection of feeds.splice(0)) connection.close();
    await studio.server.stop();
    studio = await start();
    const window = await feed();
    const first = await window.waitFor("the first message after the restart", () => true);
    note("ARC-05.feedAfterRestart", first);
    expect(first.stoppedApplicationIds).toContain(applicationId);
    expect(window.entry(applicationId)).toBeUndefined();
    expect((await studio.status(applicationId)).body.state).not.toBe("ready");
    const traffic = await studio.pageQuery(applicationId, "readConfiguration");
    expect(traffic.status).toBe(409);
    expect(JSON.stringify(traffic.body)).toContain("APPLICATION_STOPPED");
    const history = await waitUntil("the run list after the restart", () => studio.runHistory(), () => true);
    expect(teamRunsOf(history).map((entry) => entry.teamRunId)).not.toContain(workingRunId);
    expect(teamRunsOf(history).map((entry) => entry.teamRunId)).not.toContain(doneRunId);

    const entered = await studio.enter(applicationId);
    expect(entered.status, JSON.stringify(entered.body)).toBe(200);
    expect(entered.body.state).toBe("ready");
    const worker = (await studio.pageQuery(applicationId, "jobStatus")).body.result as Json;
    note("ARC-05.workers", { beforeStop: firstWorker, afterEnter: worker });
    expect(worker.pid).not.toBe(firstWorker.pid);
    expect(worker.startedAt).not.toBe(firstWorker.startedAt);
    const settings = await studio.pageQuery(applicationId, "readConfiguration");
    expect(JSON.stringify(settings.body.result)).toContain("kept through Stop");
    await window.waitFor("the app RUNNING again, no stop mark", (message) =>
      window.entry(applicationId)?.state === "RUNNING" && !(message.stoppedApplicationIds as string[]).includes(applicationId));
    const rows = await studio.activity(applicationId);
    expect(statusOf(rows, workingRunId)).toBe("STOPPED");
    expect(statusOf(rows, doneRunId)).toBe("DONE");
  }, 420_000);

  it("ARC-06 the run list and Workspaces keep only the user's runs; app runs are listed under the app with the switch, cannot be deleted, and are ordinary once the app is removed (AC-011)", async () => {
    const definition = (await studio.graphql(`mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }`, {
      input: { name: `arc-user-${Date.now()}`, role: "User", description: "The user's own agent", instructions: "Answer.", category: "api-e2e" },
    })).createAgentDefinition.id as string;
    const created = (await studio.graphql(`mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }`, {
      input: { agentDefinitionId: definition, workspaceRootPath: userWorkspace, llmModelIdentifier: "gemini-3.8-flash-low",
        autoExecuteTools: true, runtimeKind: "antigravity_cli" },
    })).createAgentRun as Json;
    expect(created.success, created.message).toBe(true);
    userRunId = created.runId as string;
    const appRuns = [workingRunId, doneRunId, singleStopRunId];

    const hidden = await waitUntil("the user's run listed", () => studio.runHistory(), (groups) => agentRunsOf(groups).some((run) => run.runId === userRunId));
    note("ARC-06.switchOff", hidden.map((group) => ({ workspaceRootPath: group.workspaceRootPath, application: group.application })));
    expect(teamRunsOf(hidden).filter((run) => appRuns.includes(run.teamRunId as string))).toEqual([]);
    expect(hidden.filter((group) => String(group.workspaceRootPath).startsWith(appFolder))).toEqual([]);
    expect(hidden.find((group) => group.workspaceRootPath === userWorkspace)?.application).toBeNull();
    const hiddenWorkspaces = (await studio.workspaces()).map((entry) => String(entry.absolutePath ?? entry.workspaceRootPath));
    expect(hiddenWorkspaces).toContain(userWorkspace);
    expect(hiddenWorkspaces.filter((entry) => entry.startsWith(appFolder))).toEqual([]);

    const refused = (await studio.graphql(`mutation($id: String!) { deleteStoredTeamRun(teamRunId: $id) { success message code } }`, { id: doneRunId })).deleteStoredTeamRun as Json;
    note("ARC-06.deleteRefused", refused);
    expect(refused).toMatchObject({ success: false, code: "RUN_OWNED_BY_APPLICATION" });

    await studio.setShowApplicationRuns(true);
    const shown = await studio.runHistory();
    const appGroup = shown.find((group) => group.workspaceRootPath === path.join(appFolder, "workspace"));
    note("ARC-06.switchOn", { application: appGroup?.application, runs: teamRunsOf(appGroup ? [appGroup] : []).map((run) => ({ id: run.teamRunId, application: run.application })) });
    expect(appGroup?.application).toEqual({ applicationId, name: "Configuration Probe" });
    for (const runId of appRuns) {
      expect(teamRunsOf([appGroup!]).find((run) => run.teamRunId === runId)?.application).toEqual({ applicationId, name: "Configuration Probe" });
    }
    expect((await studio.workspaces()).some((entry) => String(entry.absolutePath ?? entry.workspaceRootPath).startsWith(appFolder))).toBe(true);
    await studio.setShowApplicationRuns(false);

    expect((await studio.stopApplication(applicationId)).body.state).toBe("stopped");
    const removed = await studio.graphql(`mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }`, { id: packageId });
    expect(removed.removeApplicationPackage).toBeTruthy();
    const ordinary = await waitUntil("the removed app's runs listed as ordinary", () => studio.runHistory(),
      (groups) => appRuns.every((runId) => teamRunsOf(groups).some((run) => run.teamRunId === runId)));
    for (const runId of appRuns) expect(teamRunsOf(ordinary).find((run) => run.teamRunId === runId)!.application).toBeNull();
    const deleted = (await studio.graphql(`mutation($id: String!) { deleteStoredTeamRun(teamRunId: $id) { success message code } }`, { id: doneRunId })).deleteStoredTeamRun as Json;
    note("ARC-06.deleteAfterRemoval", deleted);
    expect(deleted.success, deleted.message).toBe(true);
  }, 300_000);
});
