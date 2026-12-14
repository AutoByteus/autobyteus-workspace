/**
 * An application deletes the runs it started, sees its team runs live, and keeps an attached run across a restart,
 * through a BUILT Studio server (autobyteus-80, API/E2E).
 *
 * - ARD-01 (UC-002, REQ-001, AC-005; QR-002): an application deletes a team run it started
 *   (`agentExecution.delete(bindingId)`, the team removal behind it): the team's and its member's folders, their
 *   Runs-list rows, their memory-search entries, the binding's rows (binding, members, event journal) and lookup rows
 *   are gone, Agent activity drops it and the running feed's `agentActivityRevision` changes; a second delete of the
 *   same binding resolves and changes nothing.
 * - ARD-02 (AC-006, REQ-002, QR-001): a second application asks to delete the first one's binding ID, and a run ID of
 *   the user's own run: each call resolves and nothing of either is deleted.
 * - ARD-03 (UC-021, AC-008 node side, AC-002/AC-005 for a team): while an application's team run works, its team view
 *   (`/ws/agent-team/<id>`) and the Runs list status (`/ws/run-status`) show it working; a command from the team view
 *   is refused with `RUN_OWNED_BY_APPLICATION` and reaches no member; the application deletes it while it works: the
 *   run is stopped, then everything goes, and the open views do not show it working.
 * - ARD-04 (AC-014, UC-010, REQ-011): the node restarts while an application's team run and a user run are busy: the
 *   binding stays ATTACHED; the application's next input continues the same member run, which still has the
 *   application's tool (`search_with_key`, given only by the Application profile) and gets no restart reminder, while
 *   the user's run (the control) gets the reminder with its next input.
 *
 * Boundary: `dist/app.js` as a child process on a test-owned runtime root, the configuration fixture package imported
 * twice (two applications), its `launchProbeRun`, `sendProbeInput` and `deleteProbeBinding` queries as the
 * application's page sends them, and the scripted AGY CLI (`tests/fixtures/agy-failure-cli.mjs`): `HOLD_TURN` keeps a
 * turn working until its run ends, `ECHO_INPUT` answers with the exact input, `CALL_TOOL:{…}` calls a tool, any other
 * text answers at once. No model, no account, no key.
 *
 * Prerequisites: `pnpm -C autobyteus-server-ts build` for the current worktree.
 * Run (clean environment, resolved temp HOME):
 *   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-run-deletion.e2e.test.ts --no-watch
 * Optional: APPLICATION_RUN_DELETION_EVIDENCE_DIR=<dir> keeps a JSON receipt of what each case read.
 */
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  createSanitizedTestEnvironment,
  removeOwnedTestRuntime,
  reserveLoopbackPort,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } from "../../../fixtures/application-configuration/build-package.mjs";

type RunningServer = Awaited<ReturnType<typeof startBuiltTestServer>>;
type Json = Record<string, any>;

const AGY_CLI = path.resolve(import.meta.dirname, "../../../fixtures/agy-failure-cli.mjs");
const WAIT_MS = 90_000;
const receipt: Record<string, unknown> = {};
const note = (key: string, value: unknown): void => { receipt[key] = value; };
const tempFolders: string[] = [];
const tempFolder = (label: string): string => {
  const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `ard-${label}-`)));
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

/** A WebSocket of a studio window; every message is kept with its arrival time. */
class Socket {
  readonly messages: Array<Json & { at: number }> = [];
  readonly socket: WebSocket;
  readonly opened: Promise<void>;
  closed = false;
  constructor(url: string, authorization: string) {
    this.socket = new WebSocket(url, { headers: { authorization } });
    this.socket.on("message", (data) => { this.messages.push({ ...(JSON.parse(String(data)) as Json), at: Date.now() }); });
    this.socket.on("close", () => { this.closed = true; });
    this.opened = new Promise<void>((resolve, reject) => { this.socket.once("open", () => resolve()); this.socket.once("error", reject); });
  }
  send(value: unknown): void { this.socket.send(JSON.stringify(value)); }
  close(): void { this.socket.close(); }
}

class Studio {
  constructor(readonly server: RunningServer, readonly runtimeRoot: string) {}
  get url(): string { return this.server.serverUrl; }

  async graphql(query: string, variables: Record<string, unknown> = {}): Promise<Json> {
    const response = await fetch(`${this.url}/graphql`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
    const body = await response.json() as { data?: Json; errors?: Array<{ message: string }> };
    if (body.errors?.length) throw new Error(`GraphQL: ${body.errors.map((entry) => entry.message).join(" | ")}`);
    return body.data!;
  }

  async rest(method: string, route: string, body?: unknown): Promise<{ status: number; body: any }> {
    const response = await fetch(`${this.url}/rest${route}`, {
      method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
  }

  /** A backend query as the application's page sends it; the answer's `result`. */
  async pageQuery(applicationId: string, name: string, input: unknown = {}): Promise<Json> {
    const page = await this.rest("GET", `/applications/${encodeURIComponent(applicationId)}/page`);
    expect(page.status, JSON.stringify(page.body)).toBe(200);
    const reply = await this.rest("POST", `${page.body.pagePath as string}/backend/queries/${name}`, { input });
    expect(reply.status, `${name}: ${JSON.stringify(reply.body)}`).toBe(200);
    return reply.body.result as Json;
  }

  socket(route: string): Socket { return new Socket(`${this.url.replace("http", "ws")}${route}`, `Bearer ${this.server.ownerCredential}`); }

  async activity(applicationId: string): Promise<string[]> {
    return ((await this.graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId } }`, { id: applicationId }))
      .applicationAgentActivity as Json[]).map((row) => row.runId as string);
  }

  async listed(): Promise<string> {
    return JSON.stringify(await this.graphql(`{ listWorkspaceRunHistory(limitPerAgent: null) {
      agentDefinitions { runs { runId } } teamDefinitions { runs { teamRunId members { agentRunId } } } } }`));
  }

  async teamMembers(teamRunId: string): Promise<Json[]> {
    const groups = (await this.graphql(`{ listWorkspaceRunHistory(limitPerAgent: null) { teamDefinitions { runs { teamRunId members { memberAddress agentRunId } } } } }`))
      .listWorkspaceRunHistory as Json[];
    return groups.flatMap((group) => (group.teamDefinitions as Json[]).flatMap((team) => team.runs as Json[]))
      .find((run) => run.teamRunId === teamRunId)?.members ?? [];
  }

  /** Indexes memory again (the Memory page's "Index now") and searches one word; the run IDs found. */
  async memoryRunIds(word: string): Promise<string[]> {
    const status = async (): Promise<Json> => (await this.graphql(`{ memoryIndexStatus { updatedAt steps { state } } }`)).memoryIndexStatus;
    const before = (await status()).updatedAt;
    await waitUntil("a memory indexing pass to start", async () => (await this.graphql(`mutation { startMemoryIndexing }`)).startMemoryIndexing, (started) => started === true);
    await waitUntil("the memory indexing pass to end", status, (now) => now.updatedAt !== before && !(now.steps as Json[]).some((step) => step.state === "RUNNING" || step.state === "WAITING"));
    return ((await this.graphql(`query($q: String!) { memorySearch(query: $q) { results { runId } } }`, { q: word })).memorySearch.results as Json[]).map((row) => row.runId as string);
  }

  async memberTraces(teamRunId: string, agentRunId: string): Promise<string> {
    return JSON.stringify((await this.graphql(`query($t: String!, $a: String!) { getTeamMemberRunMemoryView(teamRunId: $t, agentRunId: $a, includeRawTraces: true) { rawTraces { content } } }`,
      { t: teamRunId, a: agentRunId })).getTeamMemberRunMemoryView);
  }
}

/** Folders under the runtime root named by a run ID (the run's own folder; nothing below it is listed twice). */
const runFolders = (root: string, runId: string): string[] => {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const full = path.join(dir, entry.name);
      if (entry.name === runId) found.push(path.relative(root, full));
      else walk(full);
    }
  };
  walk(root);
  return found;
};

/** Rows of the node's databases that name a binding or its runs (read only). */
const platformRows = (root: string, binding: { bindingId: string; launchRequestId: string; runIds: string[] }): Record<string, number> => {
  const counts: Record<string, number> = {};
  const sqliteFiles = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? sqliteFiles(path.join(dir, entry.name)) : entry.name.endsWith(".sqlite") ? [path.join(dir, entry.name)] : []);
  const queries: Array<[string, string, string[]]> = [
    ["__autobyteus_run_bindings", "binding_id", [binding.bindingId]],
    ["__autobyteus_run_binding_members", "binding_id", [binding.bindingId]],
    ["__autobyteus_execution_event_journal", "launch_request_id", [binding.launchRequestId]],
    ["__autobyteus_application_run_lookup", "run_id", binding.runIds],
  ];
  for (const file of sqliteFiles(root)) {
    const database = new DatabaseSync(file, { readOnly: true });
    try {
      database.exec("PRAGMA busy_timeout = 2000");
      for (const [table, column, values] of queries) {
        try {
          const n = Number((database.prepare(`select count(*) as n from ${table} where ${column} in (${values.map(() => "?").join(",")})`).get(...values) as Json).n);
          counts[table] = (counts[table] ?? 0) + n;
        } catch (error) {
          if (!/no such table/.test(String(error))) throw error;
        }
      }
    } finally {
      database.close();
    }
  }
  return counts;
};
const bindingStatus = (root: string, bindingId: string): string | undefined => {
  const file = path.join(root, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "db", "platform.sqlite");
  const database = new DatabaseSync(file, { readOnly: true });
  try {
    return (database.prepare("select status from __autobyteus_run_bindings where binding_id = ?").get(bindingId) as Json | undefined)?.status as string | undefined;
  } finally {
    database.close();
  }
};

describe("an application deletes its runs, sees its team live, and keeps an attached run across a restart (autobyteus-80)", () => {
  const runtimeRoot = path.join(testRuntimeRoot, `app-run-deletion-${process.pid}-${Date.now()}-${randomBytes(3).toString("hex")}`);
  const home = tempFolder("home");
  const userWorkspace = tempFolder("user-workspace");
  const sockets: Socket[] = [];
  let port = 0;
  let studio: Studio;
  let appA = "";
  let appB = "";
  let feed: Socket;

  const start = async (): Promise<Studio> => {
    const server = await startBuiltTestServer({
      runtimeRoot, port, timeoutMs: 240_000,
      environment: createSanitizedTestEnvironment({
        HOME: home, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9",
        ANTIGRAVITY_CLI_COMMAND: AGY_CLI, RUN_AGY_FAILURE_E2E: "1", AGY_FAKE_CASE: "linked_skills",
      }),
    });
    return new Studio(server, runtimeRoot);
  };
  const open = async (route: string): Promise<Socket> => {
    const socket = studio.socket(route);
    sockets.push(socket);
    await socket.opened;
    return socket;
  };
  const revisionOf = (applicationId: string): number | undefined => {
    const latest = [...feed.messages].reverse().find((message) => Array.isArray(message.payload?.applications));
    return (latest?.payload.applications as Json[] | undefined)?.find((app) => app.applicationId === applicationId)?.agentActivityRevision;
  };
  type Launched = { bindingId: string; teamRunId: string; launchRequestId: string; memberRunId: string };
  const launch = async (applicationId: string, text: string): Promise<Launched> => {
    const launchRequestId = `ard-${randomBytes(4).toString("hex")}`;
    const started = await studio.pageQuery(applicationId, "launchProbeRun", { launchRequestId, text });
    const members = await waitUntil("the team run's member in the Runs list", () => studio.teamMembers(started.teamRunId as string), (list) => list.length === 1);
    return { bindingId: started.bindingId as string, teamRunId: started.teamRunId as string, launchRequestId, memberRunId: members[0]!.agentRunId as string };
  };
  const rowsOf = (run: Launched) => platformRows(runtimeRoot, { bindingId: run.bindingId, launchRequestId: run.launchRequestId, runIds: [run.teamRunId, run.memberRunId] });
  const foldersOf = (run: Launched) => [...runFolders(runtimeRoot, run.teamRunId), ...runFolders(runtimeRoot, run.memberRunId)];

  /** Everything a team run of the application left behind, listed the same way before and after a delete. */
  const holdings = async (applicationId: string, run: Launched, word: string) => {
    const listed = await studio.listed();
    const memory = await studio.memoryRunIds(word);
    return {
      folders: foldersOf(run),
      listedTeam: listed.includes(run.teamRunId), listedMember: listed.includes(run.memberRunId),
      inActivity: (await studio.activity(applicationId)).includes(run.teamRunId),
      inMemory: memory.includes(run.teamRunId) || memory.includes(run.memberRunId),
      rows: rowsOf(run),
    };
  };

  beforeAll(async () => {
    port = await reserveLoopbackPort();
    studio = await start();
    // The same package twice: two applications (the second gets its own ID), each with its own database.
    for (const label of ["pkg-a", "pkg-b"]) {
      const built = buildConfigurationProbePackage({ destination: path.join(tempFolder(label), "package") });
      await studio.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }`,
        { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } });
    }
    const apps = ((await studio.graphql("{ listApplications { id localApplicationId } }")).listApplications as Json[])
      .filter((app) => app.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).map((app) => app.id as string);
    expect(apps).toHaveLength(2);
    [appA, appB] = apps;
    // App A's folder is `configuration-probe/` (first import); its platform database is read by `bindingStatus`.
    for (const app of apps) expect((await studio.rest("POST", `/applications/${encodeURIComponent(app)}/backend/ensure-ready`)).status).toBe(200);
    if (!fs.existsSync(path.join(runtimeRoot, "applications", CONFIGURATION_PROBE_APPLICATION_ID, "db"))) [appA, appB] = [appB, appA];
    await studio.graphql(`mutation { updateServerSetting(key: "AUTOBYTEUS_SHOW_APPLICATION_RUNS", value: "true") }`);
    feed = await open("/ws/applications/running");
    await waitUntil("the feed to list both applications", () => [revisionOf(appA), revisionOf(appB)], (both) => both.every((value) => value !== undefined));
  }, 300_000);

  afterAll(async () => {
    for (const socket of sockets) socket.close();
    const directory = process.env["APPLICATION_RUN_DELETION_EVIDENCE_DIR"];
    if (directory) {
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, "application-run-deletion-receipt.json"), `${JSON.stringify({ at: new Date().toISOString(), ...receipt }, null, 2)}\n`);
    }
    if (studio?.server.child.exitCode === null) await studio.server.stop().catch(() => studio.server.child.kill("SIGKILL"));
    await removeOwnedTestRuntime(runtimeRoot);
    for (const folder of tempFolders) fs.rmSync(folder, { recursive: true, force: true });
  }, 60_000);

  it("ARD-01 an application deletes a team run it started: team and member folders, Runs-list rows, memory, binding, journal and lookup rows go; Agent activity re-reads; a second delete changes nothing", async () => {
    const run = await launch(appA, "hello pelican");
    await waitUntil("the team run idle", async () => bindingStatus(runtimeRoot, run.bindingId), (status) => status === "ATTACHED");
    const before = await waitUntil("everything the run left (memory indexed)", () => holdings(appA, run, "pelican"),
      (held) => held.inMemory && held.rows.__autobyteus_execution_event_journal! > 0);
    note("ARD-01.before", before);
    expect(before.folders.length).toBeGreaterThanOrEqual(2);
    expect(before).toMatchObject({ listedTeam: true, listedMember: true, inActivity: true, inMemory: true });
    expect(before.rows).toMatchObject({ __autobyteus_run_bindings: 1, __autobyteus_run_binding_members: 1, __autobyteus_application_run_lookup: 2 });

    const revision = revisionOf(appA)!;
    expect(await studio.pageQuery(appA, "deleteProbeBinding", { bindingId: run.bindingId })).toEqual({ deleted: true, message: null });
    await waitUntil("the feed's revision to change", () => revisionOf(appA), (now) => now !== undefined && now > revision);
    const after = await holdings(appA, run, "pelican");
    note("ARD-01.after", after);
    expect(after).toEqual({
      folders: [], listedTeam: false, listedMember: false, inActivity: false, inMemory: false,
      rows: { __autobyteus_run_bindings: 0, __autobyteus_run_binding_members: 0, __autobyteus_execution_event_journal: 0, __autobyteus_application_run_lookup: 0 },
    });

    // The same binding again: resolves, nothing else changes, and the feed is not told anything.
    const revisionAfter = revisionOf(appA);
    expect(await studio.pageQuery(appA, "deleteProbeBinding", { bindingId: run.bindingId })).toEqual({ deleted: true, message: null });
    await sleep(1_500); // a late publish would land in this time (the first delete's arrived well within it)
    expect(revisionOf(appA)).toBe(revisionAfter);
  }, 300_000);

  it("ARD-02 a second application cannot delete the first one's binding or the user's run: each call resolves and nothing is deleted (AC-006)", async () => {
    const run = await launch(appA, "hello heron");
    const definition = (await studio.graphql(`mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }`, {
      input: { name: `ard-user-${Date.now()}`, role: "User", description: "The user's own agent", instructions: "Answer.", category: "api-e2e" },
    })).createAgentDefinition.id as string;
    const created = (await studio.graphql(`mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }`, {
      input: { agentDefinitionId: definition, workspaceRootPath: userWorkspace, llmModelIdentifier: "gemini-3.8-flash-low", autoExecuteTools: true, runtimeKind: "antigravity_cli" },
    })).createAgentRun as Json;
    expect(created.success, created.message).toBe(true);
    const userRunId = created.runId as string;
    await waitUntil("the user's run listed", () => studio.listed(), (listed) => listed.includes(userRunId));

    const snapshot = async () => ({
      bindingStatus: bindingStatus(runtimeRoot, run.bindingId), rows: rowsOf(run), folders: foldersOf(run),
      activity: await studio.activity(appA), listed: await studio.listed(), userFolders: runFolders(runtimeRoot, userRunId),
    });
    const before = await snapshot();
    const revisions = [revisionOf(appA), revisionOf(appB)];
    for (const id of [run.bindingId, run.teamRunId, userRunId]) {
      expect(await studio.pageQuery(appB, "deleteProbeBinding", { bindingId: id }), id).toEqual({ deleted: true, message: null });
    }
    const after = await snapshot();
    note("ARD-02", { before: { ...before, listed: undefined }, after: { ...after, listed: undefined } });
    expect(after).toEqual(before);
    expect(before.bindingStatus).toBe("ATTACHED");
    expect(after.listed).toContain(userRunId);
    await sleep(1_500); // a late publish would land in this time
    expect([revisionOf(appA), revisionOf(appB)]).toEqual(revisions);
  }, 300_000);

  it("ARD-03 a working application team shows its real status in its team view and the Runs list, refuses commands, and is stopped then deleted while it works (UC-021, AC-008)", async () => {
    const run = await launch(appA, "HOLD_TURN");
    const status = await open("/ws/run-status");
    status.send({ type: "SUBSCRIBE", payload: { runs: [{ kind: "agent_team", runId: run.teamRunId }, { kind: "agent", runId: run.memberRunId }] } });
    const snapshot = (await waitUntil("the Runs list status snapshot", () => status.messages.find((m) => m.type === "RUN_STATUS_SNAPSHOT"), Boolean))!;
    note("ARD-03.runStatusSnapshot", snapshot.payload);
    const team = await open(`/ws/agent-team/${encodeURIComponent(run.teamRunId)}`);
    // The member's status as the team view shows it: the latest AGENT_STATUS for the member, else its entry in the
    // execution view snapshot's agent_statuses.
    const memberStatus = () => {
      for (const m of [...team.messages].reverse()) {
        if (m.type === "AGENT_STATUS" && m.payload.agent_run_id === run.memberRunId) return m.payload.status as string;
        if (m.type === "TEAM_EXECUTION_VIEW_SNAPSHOT") {
          return ((m.payload.agent_statuses ?? []) as Json[]).find((entry) => entry.agent_run_id === run.memberRunId)?.status as string | undefined;
        }
      }
      return undefined;
    };
    const shown = await waitUntil("the team view's member status", memberStatus, (value) => value !== undefined);
    note("ARD-03.teamViewOnOpen", team.messages.map((m) => ({ type: m.type, payload: JSON.stringify(m.payload).slice(0, 600) })));
    note("ARD-03.memberStatusShown", { memberRunId: run.memberRunId, status: shown });
    expect(shown, "the team view shows the working member as running").toBe("running");
    const teamRow = (snapshot.payload.runs as Json[]).find((entry) => entry.runId === run.teamRunId);
    expect(teamRow).toMatchObject({ answer: "ok", status: "running" });

    // A message from the team view is refused and reaches no member.
    const tracesBefore = await studio.memberTraces(run.teamRunId, run.memberRunId);
    team.send({ type: "SEND_MESSAGE", payload: { content: "ECHO_INPUT from the team view", target_member_name: "probe" } });
    const refusal = (await waitUntil("the refusal", () => team.messages.find((m) => m.type === "ERROR"), Boolean, 15_000))!;
    expect(JSON.stringify(refusal.payload)).toContain("RUN_OWNED_BY_APPLICATION");
    await sleep(1_500);
    expect(await studio.memberTraces(run.teamRunId, run.memberRunId)).toBe(tracesBefore);

    // Deleted while it works: the node stops it, then removes it.
    const deletedAt = Date.now();
    expect(await studio.pageQuery(appA, "deleteProbeBinding", { bindingId: run.bindingId })).toEqual({ deleted: true, message: null });
    expect(foldersOf(run)).toEqual([]);
    expect(rowsOf(run)).toEqual({ __autobyteus_run_bindings: 0, __autobyteus_run_binding_members: 0, __autobyteus_execution_event_journal: 0, __autobyteus_application_run_lookup: 0 });
    expect(await studio.activity(appA)).not.toContain(run.teamRunId);
    await waitUntil("the open views to leave running", () => ({
      team: team.closed || team.messages.some((m) => m.at >= deletedAt),
      status: [...status.messages].reverse().find((m) => m.type === "RUN_STATE_CHANGED" && m.payload.runId === run.teamRunId)?.payload.status,
    }), (now) => now.team && now.status !== undefined && now.status !== "running", 30_000);
    note("ARD-03.teamViewAfterDelete", team.messages.filter((m) => m.at >= deletedAt).map((m) => ({ type: m.type, payload: JSON.stringify(m.payload).slice(0, 300) })));
    note("ARD-03.runStatusAfterDelete", status.messages.filter((m) => m.at >= deletedAt).map((m) => m.type + ":" + (m.payload.status ?? "")));
  }, 300_000);

  it("ARD-04 the node restarts while an application team run and a user run are busy: the binding stays ATTACHED; the application's next input continues the same member run with the application's tool and no restart reminder, while the user's run gets one (AC-014)", async () => {
    await studio.rest("PUT", `/applications/${encodeURIComponent(appA)}/configuration`, { changes: [{ key: "apiKey", action: "SET_SECRET", secret: "ard-key-1" }] });
    const run = await launch(appA, "HOLD_TURN");
    expect(bindingStatus(runtimeRoot, run.bindingId)).toBe("ATTACHED");
    // The user's own run, busy too (the control: it must get the restart reminder).
    const definition = (await studio.graphql(`mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }`, {
      input: { name: `ard-restart-user-${Date.now()}`, role: "User", description: "The user's own agent", instructions: "Answer.", category: "api-e2e" },
    })).createAgentDefinition.id as string;
    const created = (await studio.graphql(`mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }`, {
      input: { agentDefinitionId: definition, workspaceRootPath: userWorkspace, llmModelIdentifier: "gemini-3.8-flash-low", autoExecuteTools: true, runtimeKind: "antigravity_cli" },
    })).createAgentRun as Json;
    expect(created.success, created.message).toBe(true);
    const userRunId = created.runId as string;
    const userView = await open(`/ws/agent/${encodeURIComponent(userRunId)}`);
    const send = (socket: Socket, content: string) => socket.send({ type: "SEND_MESSAGE", payload: { content, message_id: `m-${randomBytes(4).toString("hex")}`, dedupe_key: `d-${randomBytes(4).toString("hex")}` } });
    send(userView, "HOLD_TURN");
    // The busy-run record is what the next start reminds from; wait until it holds the user's run (it is rewritten every 2 s).
    const busyRecord = path.join(runtimeRoot, "restart-resume", "busy-runs.json");
    const recorded = await waitUntil("the busy-run record to hold the user's run", () => (fs.existsSync(busyRecord) ? fs.readFileSync(busyRecord, "utf8") : ""),
      (text) => text.includes(userRunId));
    note("ARD-04.busyRecordBeforeRestart", JSON.parse(recorded));
    expect(recorded).not.toContain(run.memberRunId);
    expect(recorded).not.toContain(run.teamRunId);

    for (const socket of sockets) socket.close();
    await studio.server.stop();
    studio = await start();
    expect((await studio.rest("POST", `/applications/${encodeURIComponent(appA)}/backend/ensure-ready`)).status).toBe(200);
    expect(bindingStatus(runtimeRoot, run.bindingId), "the binding after the restart").toBe("ATTACHED");

    // The application's next input continues the same member run: no reminder, and the application's tool is there.
    await studio.pageQuery(appA, "sendProbeInput", { bindingId: run.bindingId, text: "ECHO_INPUT after the restart" });
    const echoed = await waitUntil("the application run's echo", () => studio.memberTraces(run.teamRunId, run.memberRunId), (traces) => traces.includes("ECHO:"));
    const echo = echoed.slice(echoed.lastIndexOf("ECHO:"));
    note("ARD-04.applicationEcho", echo.slice(0, 1500));
    expect(echo).toContain("after the restart");
    expect(echo, "no restart reminder for the application's run").not.toContain("[Platform notice — application restarted]");
    await studio.pageQuery(appA, "sendProbeInput", { bindingId: run.bindingId, text: 'CALL_TOOL:{"name":"search_with_key","arguments":{}}' });
    const called = await waitUntil("the application's tool result", () => studio.memberTraces(run.teamRunId, run.memberRunId), (traces) => traces.includes("searched with key="));
    // The tool read the application's secret; the run's memory keeps it redacted (as application-configuration.e2e checks).
    expect(called).toContain("searched with key=<redacted-secret>");
    expect(called).not.toContain("ard-key-1");
    expect(bindingStatus(runtimeRoot, run.bindingId)).toBe("ATTACHED");
    expect((await studio.teamMembers(run.teamRunId)).map((member) => member.agentRunId)).toEqual([run.memberRunId]);

    // The control: the user's run gets the reminder with its next input.
    const userAgain = await open(`/ws/agent/${encodeURIComponent(userRunId)}`);
    send(userAgain, "ECHO_INPUT after the restart");
    const userTraces = await waitUntil("the user run's echo", async () => JSON.stringify((await studio.graphql(
      `query($r: String!) { getAgentRunMemoryView(runId: $r, includeRawTraces: true) { rawTraces { content } } }`, { r: userRunId })).getAgentRunMemoryView),
    (traces) => traces.includes("ECHO:"));
    const userEcho = userTraces.slice(userTraces.lastIndexOf("ECHO:"));
    note("ARD-04.userEcho", userEcho.slice(0, 1500));
    expect(userEcho, "the user's run is reminded").toContain("[Platform notice — application restarted]");
  }, 420_000);
});
