import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContextFileProcessFixture, contextFileFixtureDatabasePath, PNG, until, type Attachment } from "../helpers/context-file-process-fixture.js";

// Run after `pnpm -C autobyteus-server-ts build` with RUN_CONTEXT_FILE_PROCESS_E2E=1.
// External inference is deterministic; HTTP, WS, provider normalization, traces,
// strict package admission, Prisma migration ledger and server restart are real.
const run = process.env.RUN_CONTEXT_FILE_PROCESS_E2E === "1" ? describe : describe.skip;
const migrationId = "20260926_team_context_file_execution_locators_v1";
// The later migrations a retained task agent goes through on that upgrade: moved from its coordinating Team's folder
// into its own-run folder (memory/agents/<agentRunId>), then its own file completed with the launch it ran with.
const taskAgentMigrationIds = ["20261017_task_agent_own_run_v1", "20261019_delegated_copy_own_file_complete_v1"];
// Since autobyteus-461 a Team's tree holds no `taskExecutions`: this migration takes them out of the released tree. The
// released migrations above read the released shape (the frozen validator requires the list), so a stopped copy staged
// as a release before them carries the list again and goes through this one too (autobyteus-708).
const delegatedRunsOwnRunsMigrationId = "20261111_delegated_runs_own_runs_v1";
// autobyteus-708 Round 2 (R2-b): the repair of old Team member links an interrupted upgrade left.
const repairMigrationId = "20261203_old_team_member_attachment_links_v1";
/**
 * A case's short evidence key: its title's first five words (each case's is distinct). The full title made paths longer
 * than the repository's 200-character limit (`scripts/check_repository_artifact_hygiene.py`; autobyteus-708 FU-001).
 */
const evidenceKey = (name: string) => name.split(/[^a-z0-9]+/i).filter(Boolean).slice(0, 5).join("-").toLowerCase();
const hash = (bytes: Buffer | string) => createHash("sha256").update(bytes).digest("hex");
const readJson = async (file: string) => JSON.parse(await fs.readFile(file, "utf8"));
const writeJson = (file: string, value: unknown) => fs.writeFile(file, JSON.stringify(value));

run("Context-file built-process runtime and upgrade", () => {
  let f: ContextFileProcessFixture;
  const copies: string[] = [];
  beforeEach(async () => { f = new ContextFileProcessFixture(); await f.setup(); }, 90_000);
  afterEach(async ({ task }) => {
    const evidence = process.env.CONTEXT_FILE_E2E_EVIDENCE_DIR;
    const failed = task.result?.state === "fail";
    if (evidence) {
      await fs.mkdir(evidence, { recursive: true });
      await fs.writeFile(path.join(evidence, `${evidenceKey(task.name)}.log`), `Fixture root: ${f.root}\n${f.logs}`);
    }
    await f?.cleanup(Boolean(evidence && failed));
    await Promise.all(copies.splice(0).map(dir => fs.rm(dir, { recursive: true, force: true })));
  }, 30_000);

  const launch = (kind: "agent" | "team") => f.launch(kind);
  async function attachments(owner: { runId: string; teamRunId: string | null; directory: string }, failFinalizationOnce = false) {
    const draft = owner.teamRunId ? { kind: "team_member_draft", teamDraftId: "draft", memberAddress: "/worker" }
      : { kind: "agent_draft", draftRunId: "draft" };
    const final = owner.teamRunId ? { kind: "team_member_final", teamRunId: owner.teamRunId, agentRunId: owner.runId }
      : { kind: "agent_final", runId: owner.runId };
    const uploaded = [await f.upload(draft, "image.png", PNG, "image/png"),
      await f.upload(draft, "notes.txt", Buffer.from("original file bytes"), "text/plain")];
    for (const a of uploaded) expect((await fetch(f.origin + a.locator)).status).toBe(200);
    if (failFinalizationOnce) {
      // Real filesystem failure, not a mocked transport response. Draft bytes must survive retry.
      await fs.mkdir(owner.directory, { recursive: true });
      const blocker = path.join(owner.directory, "context_files");
      await fs.writeFile(blocker, "owned finalization blocker", { flag: "wx" });
      try {
        const failed = await fetch(`${f.origin}/rest/context-files/finalize`, {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ draftOwner: draft, finalOwner: final, attachments: uploaded }),
        });
        expect(failed.status).toBe(400);
        await verifyBytes(uploaded);
        expect(f.requests).toHaveLength(0);
      } finally { await fs.unlink(blocker); }
    }
    return f.finalize(draft, final, uploaded);
  }
  async function verifyBytes(files: Attachment[]) {
    for (const [index, file] of files.entries()) {
      const response = await fetch(f.origin + file.locator);
      expect(response.status).toBe(200);
      expect(Buffer.from(await response.arrayBuffer())).toEqual(index === 0 ? PNG : Buffer.from("original file bytes"));
    }
  }

  it.each(["agent", "team"] as const)("delivers %s image/file bytes through HTTP, WS and synchronous provider reads, then survives restart", async kind => {
    const owner = await launch(kind);
    const files = await attachments(owner, kind === "team");
    const events = await f.send(owner.teamRunId ? `/ws/agent-team/${owner.teamRunId}` : `/ws/agent/${owner.runId}`,
      owner.teamRunId ? owner.runId : null, "Validate these disposable attachments.", files);
    await verifyBytes(files);
    const request = JSON.stringify(f.requests.at(-1));
    expect(request).toContain(PNG.toString("base64"));
    expect(request).not.toContain("/rest/team-runs/");
    if (owner.teamRunId) {
      expect(events.find(e => e.type === "MEMBER_INPUT_MESSAGE")?.payload).toMatchObject({
        recipient_agent_run_id: owner.runId,
        context_file_paths: files.map(file => ({ path: file.locator, type: file.displayName.endsWith(".png") ? "image" : "text" })),
      });
    }
    const tracePath = path.join(owner.directory, "raw_traces_active.jsonl");
    const traceBefore = await fs.readFile(tracePath);
    expect(traceBefore.toString()).toContain(files[1]!.locator); // recording keeps file locator while provider gets local path
    await f.stop(); await f.start();
    await verifyBytes(files);
    expect(hash(await fs.readFile(tracePath))).toBe(hash(traceBefore));
  }, 120_000);

  it("rejects uncontained and cross-owner final-file symlinks at HTTP access without blocking valid attachments", async () => {
    const owner = await launch("team"); const files = await attachments(owner);
    const file = path.join(owner.directory, "context_files", files[0]!.storedFilename);
    const outside = path.join(f.root, "outside-memory.txt");
    await fs.writeFile(outside, "must not be returned");
    const other = await launch("agent");
    await fs.mkdir(path.join(other.directory, "context_files"), {recursive:true});
    const otherFile = path.join(other.directory, "context_files", files[0]!.storedFilename);
    await fs.writeFile(otherFile, "other owner bytes");
    for (const target of [outside, otherFile]) {
      await fs.unlink(file); await fs.symlink(target, file);
      expect((await fetch(f.origin + files[0]!.locator)).status).toBe(404);
      expect(await (await fetch(f.origin + files[1]!.locator)).text()).toBe("original file bytes");
    }
    await fs.unlink(file); await fs.writeFile(file, PNG); await verifyBytes(files);
  }, 120_000);

  it("uploads, previews and removes Team drafts before launch, then binds remaining bytes to the returned exact execution", async () => {
    const draft = { kind: "team_member_draft", teamDraftId: "before-launch", memberAddress: "/worker" };
    const removed = await f.upload(draft, "remove.png", PNG, "image/png");
    expect(Buffer.from(await (await fetch(f.origin + removed.locator)).arrayBuffer())).toEqual(PNG);
    expect((await fetch(f.origin + removed.locator, { method: "DELETE" })).status).toBe(204);
    expect((await fetch(f.origin + removed.locator)).status).toBe(404);
    const uploaded = [await f.upload(draft, "image.png", PNG, "image/png"),
      await f.upload(draft, "notes.txt", Buffer.from("original file bytes"), "text/plain")];
    await verifyBytes(uploaded);
    const owner = await launch("team");
    const files = await f.finalize(draft,
      { kind: "team_member_final", teamRunId: owner.teamRunId, agentRunId: owner.runId }, uploaded);
    expect(files.every(file => file.locator.includes(`/agent-runs/${owner.runId}/`))).toBe(true);
    await verifyBytes(files);
    const events = await f.send(`/ws/agent-team/${owner.teamRunId}`, owner.runId, "Prelaunch attachment delivery.", files);
    expect(events.find(event => event.type === "MEMBER_INPUT_MESSAGE")?.payload.recipient_agent_run_id).toBe(owner.runId);
    expect(await fs.readdir(path.join(owner.directory, "context_files"))).not.toContain(removed.storedFilename);
  }, 120_000);

  it("converts a copied retained duplicate-address package before admission and preserves bytes, history and inert released residue across restart", async () => {
    const owner = await launch("team");
    const files = await attachments(owner);
    await f.send(`/ws/agent-team/${owner.teamRunId}`, owner.runId, "Retained image and file history.", files);
    await f.stop();
    const originalRoot = f.root;
    const copyRoot = `${originalRoot}-upgrade`; copies.push(originalRoot);
    await fs.cp(originalRoot, copyRoot, { recursive: true }); f.root = copyRoot;
    const teamDir = path.join(copyRoot, "memory", "agent_teams", owner.teamRunId!);
    const agentDir = path.join(teamDir, owner.runId);
    const treePath = path.join(teamDir, "team_run_execution_tree.json");
    const tree = await readJson(treePath);
    const timestamp = "2026-09-01T00:00:00.000Z";
    tree.rootTeam.taskExecutions = [{ address: "/worker", agentRunId: "retained-task", platformAgentRunId: null, delegatorAgentRunId: owner.runId, startedAt: timestamp }];
    await writeJson(treePath, tree);
    const otherDir = path.join(teamDir, "retained-task", "context_files"); await fs.mkdir(otherDir, { recursive: true });
    for (const file of files) await fs.writeFile(path.join(otherDir, file.storedFilename), `other execution ${file.displayName}`);
    const tracePath = path.join(agentDir, "raw_traces_active.jsonl");
    const rows = (await fs.readFile(tracePath, "utf8")).trim().split("\n").map(line => JSON.parse(line));
    const user = rows.find(row => row.trace_type === "user");
    user.media.images = [`/rest/team-runs/${owner.teamRunId}/members/worker/context-files/${files[0]!.storedFilename}`];
    user.file_attachments[0].uri = `/rest/team-runs/${owner.teamRunId}/members/%2Fworker/context-files/${files[1]!.storedFilename}`;
    const original = rows.map(row => JSON.stringify(row)).join("\n") + "\n";
    await fs.writeFile(tracePath, original);
    // Simulate an upgrade from a version before these migrations in the stopped copy only: the retained task above is
    // in that version's shape (a full record, its files in the Team's folder), so they run on start.
    const db = new PrismaClient({ datasources: { db: { url: `file:${contextFileFixtureDatabasePath(copyRoot)}` } } });
    try {
      await db.$executeRaw`DELETE FROM app_data_migration_records WHERE migration_id = ${migrationId}`;
      for (const id of [...taskAgentMigrationIds, delegatedRunsOwnRunsMigrationId]) await db.$executeRaw`DELETE FROM app_data_migration_records WHERE migration_id = ${id}`;
    }
    finally { await db.$disconnect(); }
    const residueDir = path.join(copyRoot, "app-data-migration-backups", migrationId);
    await fs.mkdir(residueDir, {recursive:true});
    await fs.writeFile(path.join(residueDir, "manifest.json"), "malformed released manifest; not authority");
    await fs.writeFile(path.join(residueDir, "released.original"), original);
    await f.start();
    await verifyBytes(files);
    // The copy's run was running when its original stopped, so this start brings it back (restart-resume), and that writes
    // its system instruction to the member's trace once it is up (autobyteus-708: read before it, the trace raced it).
    await until(() => f.logs.includes("Running runs after the restart:"), "the copy's running run brought back", 30_000);
    // The own-run migration moved the retained task's files into its own-run folder.
    const movedOtherDir = path.join(copyRoot, "memory", "agents", "retained-task", "context_files");
    const converted = (await fs.readFile(tracePath, "utf8")).trim().split("\n").map(line => JSON.parse(line));
    const expected = structuredClone(rows); const expectedUser = expected.find(row => row.trace_type === "user");
    expectedUser.media.images = [files[0]!.locator]; expectedUser.file_attachments[0].uri = files[1]!.locator;
    expect(converted.slice(0, expected.length)).toEqual(expected); // all non-locator values preserved
    expect(converted.slice(expected.length).map(row => row.trace_type)).toEqual(["system_instruction"]); // the run brought back
    // The retained task is a run of its own (autobyteus-461), so its files are served as its own run's (its Team's route
    // serves the runs of its tree, which since autobyteus-469 holds only open Tasks' runs).
    for (const file of files) {
      expect(await (await fetch(`${f.origin}/rest/runs/retained-task/context-files/${file.storedFilename}`)).text()).toBe(`other execution ${file.displayName}`);
    }
    const backup = path.join(copyRoot, "app-data-migration-backups", migrationId);
    expect((await fs.readdir(backup)).sort()).toEqual(["manifest.json", "released.original"]);
    expect(await fs.readFile(path.join(backup, "manifest.json"), "utf8")).toBe("malformed released manifest; not authority");
    expect(await fs.readFile(path.join(backup, "released.original"), "utf8")).toBe(original);
    const after = await fs.readFile(tracePath);
    await f.stop(); await f.start(); await verifyBytes(files);
    expect(hash(await fs.readFile(tracePath))).toBe(hash(after));
    expect(await fs.readFile(path.join(backup, "released.original"), "utf8")).toBe(original);
    await f.gql(`mutation {reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
    // A stopped run's view serves it from its stored file; the first message to one of its members on that view restores it (autobyteus-461 CR-461-008).
    const fresh = await attachments(owner);
    const delivered = await f.send(`/ws/agent-team/${owner.teamRunId}`, owner.runId, "New exact-target message after duplicate-address restore.", fresh);
    expect(delivered.find(event => event.type === "MEMBER_INPUT_MESSAGE")?.payload.recipient_agent_run_id).toBe(owner.runId);
    expect(delivered.some(event => event.payload.agent_run_id === "retained-task")).toBe(false);
    expect((await fs.readdir(movedOtherDir)).sort()).toEqual(files.map(file => file.storedFilename).sort());
    await verifyBytes(files); await verifyBytes(fresh);
  }, 120_000);
  it("resumes an eligible interrupted old/current corpus without a journal or overwriting later current writes", async () => {
    const owner = await launch("team"); const files = await attachments(owner); await f.stop();
    const tracePath = path.join(owner.directory, "raw_traces_active.jsonl");
    const old = files[0]!.locator.replace(`/agent-runs/${owner.runId}/`, "/members/%2Fworker/");
    const original = JSON.stringify({ id: "retained", trace_type: "user", content: "Preserved", media: { images: [old] } }) + "\n";
    await fs.writeFile(tracePath, original);
    // The Team's stopped package as a release before the locator migration stored it (its tree's `taskExecutions` list),
    // so the migration reads it and commits the trace (autobyteus-708: on the current tree it skipped the package).
    const treePath = path.join(path.dirname(owner.directory), "team_run_execution_tree.json");
    const tree = await readJson(treePath);
    tree.rootTeam.taskExecutions = [];
    await writeJson(treePath, tree);
    const databaseUrl = `file:${contextFileFixtureDatabasePath(f.root)}`;
    const db = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    try { for (const id of [migrationId, delegatedRunsOwnRunsMigrationId]) await db.$executeRaw`DELETE FROM app_data_migration_records WHERE migration_id = ${id}`; }
    finally { await db.$disconnect(); }
    const backup = path.join(f.root, "app-data-migration-backups", migrationId);
    await fs.rm(backup, { recursive: true, force: true });
    await expect(f.start({ interruptAfterTraceCommit: true })).rejects.toThrow("SIGKILL");
    expect(JSON.parse(await fs.readFile(tracePath, "utf8")).media.images).toEqual([files[0]!.locator]);
    await expect(fs.access(backup)).rejects.toMatchObject({code:"ENOENT"});
    const later = JSON.stringify({id:"later-current",trace_type:"user",content:"Preserve newer current write"}) + "\n";
    await fs.appendFile(tracePath, later);
    const remaining = path.join(owner.directory, "raw_traces_000001.jsonl");
    await fs.writeFile(remaining, original); // Still-old source in the stopped disposable partial corpus.
    await f.start(); // Active migration lease no longer globally blocks valid current data.
    await verifyBytes(files);
    await f.stop();
    // Model elapsed stale-lock time without waiting 15 minutes; writer/kill/recovery are real.
    const clockDb = new PrismaClient({ datasources: { db: { url: databaseUrl } } });
    try { await clockDb.$executeRaw`UPDATE app_data_migration_records SET started_at = ${new Date(0)} WHERE migration_id = ${migrationId}`; }
    finally { await clockDb.$disconnect(); }
    await f.start(); await verifyBytes(files);
    expect(JSON.parse((await fs.readFile(remaining, "utf8")).trim()).media.images).toEqual([files[0]!.locator]);
    expect(await fs.readFile(tracePath,"utf8")).toContain(later);
    await expect(fs.access(backup)).rejects.toMatchObject({code:"ENOENT"});
  }, 120_000);

  /** The ledger rows of `ids` in the fixture's own database. */
  const ledger = async (ids: readonly string[]) => {
    const db = new PrismaClient({ datasources: { db: { url: `file:${contextFileFixtureDatabasePath(f.root)}` } } });
    try {
      const rows = await db.$queryRawUnsafe<{ migration_id: string; status: string; summary: string | null }[]>(
        `SELECT migration_id, status, summary FROM app_data_migration_records WHERE migration_id IN (${ids.map(() => "?").join(",")})`, ...ids);
      return Object.fromEntries(rows.map((row) => [row.migration_id, row]));
    } finally { await db.$disconnect(); }
  };
  const forget = async (ids: readonly string[]) => {
    const db = new PrismaClient({ datasources: { db: { url: `file:${contextFileFixtureDatabasePath(f.root)}` } } });
    try { for (const id of ids) await db.$executeRaw`DELETE FROM app_data_migration_records WHERE migration_id = ${id}`; }
    finally { await db.$disconnect(); }
  };
  /** Stops a run before the server stops, so the next start brings nothing back that writes to a trace. */
  const terminate = async (owner: { runId: string; teamRunId: string | null }) => owner.teamRunId
    ? f.gql(`mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success}}`, { id: owner.teamRunId })
    : f.gql(`mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}`, { id: owner.runId });

  // autobyteus-708 Round 2 (REQ-R2-2, AC-R2-2): the state an install that went through case 2's defect is left in:
  // `20261111` done, `20260926` skipped the Team's package (today's tree), the member's traces still hold old links.
  it("repairs old Team member links an interrupted upgrade left: converted, served, no backup left, and a second start changes nothing", async () => {
    const owner = await launch("team"); const files = await attachments(owner);
    await terminate(owner); await f.stop();
    const tracePaths = [path.join(owner.directory, "raw_traces_active.jsonl"), path.join(owner.directory, "raw_traces_000001.jsonl")];
    const oldOf = (file: Attachment) => file.locator.replace(`/agent-runs/${owner.runId}/`, "/members/%2Fworker/");
    const row = (id: string) => JSON.stringify({ id, trace_type: "user", content: `Kept ${id}`, media: { images: [oldOf(files[0]!)] },
      file_attachments: [{ uri: oldOf(files[1]!), file_type: "text", file_name: "notes.txt" }] });
    for (const [index, tracePath] of tracePaths.entries()) await fs.writeFile(tracePath, row(`old-${index}`) + "\n");
    // `20260926` runs again and skips today's tree, as in the defect; the repair has not run yet (an install from before it).
    await forget([migrationId, repairMigrationId]);
    await f.start();
    expect(await ledger([migrationId, repairMigrationId])).toMatchObject({
      [migrationId]: { summary: expect.stringMatching(/migrated 0; skipped 1/) },
      [repairMigrationId]: { status: "SUCCEEDED", summary: expect.stringMatching(/migrated 2;/) },
    });
    for (const tracePath of tracePaths) {
      const converted = JSON.parse((await fs.readFile(tracePath, "utf8")).trim());
      expect(converted.media.images).toEqual([files[0]!.locator]);
      expect(converted.file_attachments[0].uri).toBe(files[1]!.locator);
      expect(converted.content).toMatch(/^Kept old-/);
    }
    await verifyBytes(files); // the converted links are served
    await expect(fs.access(path.join(f.root, "app-data-migration-backups", repairMigrationId))).rejects.toMatchObject({ code: "ENOENT" });
    const after = await Promise.all(tracePaths.map(async (tracePath) => hash(await fs.readFile(tracePath))));
    await f.stop(); await f.start(); await verifyBytes(files);
    expect(await Promise.all(tracePaths.map(async (tracePath) => hash(await fs.readFile(tracePath))))).toEqual(after);
  }, 120_000);

  // autobyteus-708 Round 2 (SR-006, K4): an ordinary upgrade. `20260926` converted a task run's links to the Team-route
  // form while the task was in its Team's folder; `20261017` then moved the task to a run of its own. Today's server does
  // not serve that form for a run outside the Team's tree, so the repair converts it to the run's own form.
  it("repairs a moved task run's Team-route links: the stored form is not served, the converted one is", async () => {
    const owner = await launch("team"); const files = await attachments(owner);
    await terminate(owner); await f.stop();
    const teamDir = path.dirname(owner.directory);
    const treePath = path.join(teamDir, "team_run_execution_tree.json");
    const tree = await readJson(treePath);
    // The released shape before `20261017`: the task in the tree's list, its folder inside the Team's.
    tree.rootTeam.taskExecutions = [{ address: "/worker", agentRunId: "moved-task", platformAgentRunId: null, delegatorAgentRunId: owner.runId, startedAt: "2026-10-01T00:00:00.000Z" }];
    await writeJson(treePath, tree);
    const taskDir = path.join(teamDir, "moved-task");
    await fs.mkdir(path.join(taskDir, "context_files"), { recursive: true });
    for (const file of files) await fs.writeFile(path.join(taskDir, "context_files", file.storedFilename), `task ${file.displayName}`);
    const teamRoute = (file: Attachment) => `/rest/team-runs/${owner.teamRunId}/agent-runs/moved-task/context-files/${file.storedFilename}`;
    const ownRoute = (file: Attachment) => `/rest/runs/moved-task/context-files/${file.storedFilename}`;
    await fs.writeFile(path.join(taskDir, "raw_traces_active.jsonl"), JSON.stringify({ id: "task-row", trace_type: "user", content: "Kept task row",
      media: { images: [teamRoute(files[0]!)] }, file_attachments: [{ uri: teamRoute(files[1]!), file_type: "text", file_name: "notes.txt" }] }) + "\n");
    // An install from before these migrations (and the repair); `20260926` had already run.
    await forget([...taskAgentMigrationIds, delegatedRunsOwnRunsMigrationId, repairMigrationId]);
    await f.start();
    // The stored form is not served: the task is no longer in its Team's tree.
    for (const file of files) expect((await fetch(f.origin + teamRoute(file))).status).toBe(404);
    expect(await ledger([taskAgentMigrationIds[0]!, repairMigrationId])).toMatchObject({
      [taskAgentMigrationIds[0]!]: { status: "SUCCEEDED" },
      [repairMigrationId]: { status: "SUCCEEDED", summary: expect.stringMatching(/migrated 1;/) },
    });
    const movedTrace = path.join(f.root, "memory", "agents", "moved-task", "raw_traces_active.jsonl");
    const converted = JSON.parse((await fs.readFile(movedTrace, "utf8")).trim());
    expect(converted).toMatchObject({ id: "task-row", content: "Kept task row" });
    expect(converted.media.images).toEqual([ownRoute(files[0]!)]);
    expect(converted.file_attachments[0].uri).toBe(ownRoute(files[1]!));
    for (const file of files) expect(await (await fetch(f.origin + ownRoute(file))).text()).toBe(`task ${file.displayName}`);
    await expect(fs.access(path.join(f.root, "app-data-migration-backups", repairMigrationId))).rejects.toMatchObject({ code: "ENOENT" });
    const after = hash(await fs.readFile(movedTrace));
    await forget([repairMigrationId]); await f.stop(); await f.start();
    expect((await ledger([repairMigrationId]))[repairMigrationId]).toMatchObject({ status: "SUCCEEDED", summary: expect.stringMatching(/migrated 0;/) });
    expect(hash(await fs.readFile(movedTrace))).toBe(after);
  }, 120_000);

  // autobyteus-708 Round 2 (K5; SR-007 S-5): the v1.5.12 web stored `/rest/agent-org-runs/<org>/agent-runs/<run>/…` for an
  // Org agent the user messaged. After an ordinary upgrade, an Org member's delegated run is a run of its own that today's
  // Org route does not serve; an Org unit (an agent unit, or a Team unit's member) is still served there, and today's app
  // still writes that form for it.
  it("repairs an Org member's delegated runs' Org-route links (S-5); an Org unit's links stay as the app writes them", async () => {
    await f.stop();
    const memory = path.join(f.root, "memory");
    const { writeReleasedDataRoot } = await import("../../fixtures/app-data-migrations/released-task-agent-layout-fixtures.js");
    // The released Org before `20261017` (task lists in its trees, every member's folder inside the Org's), as a release
    // before these migrations stored it.
    await writeReleasedDataRoot(memory);
    const file = "ctx_0123456789ab__image.png";
    const orgRoute = (run: string) => `/rest/agent-org-runs/org-o/agent-runs/${run}/context-files/${file}`;
    const ownRoute = (run: string) => `/rest/runs/${run}/context-files/${file}`;
    const before: Record<string, string> = { "director-o": "agent_orgs/org-o/director-o", "eng-lead-o": "agent_orgs/org-o/eng-o/eng-lead-o",
      "c5-analyst": "agent_orgs/org-o/c5-analyst", "c6-helper": "agent_orgs/org-o/eng-o/c6-helper" };
    for (const [run, folder] of Object.entries(before)) {
      await fs.mkdir(path.join(memory, folder, "context_files"), { recursive: true });
      await fs.writeFile(path.join(memory, folder, "context_files", file), `bytes of ${run}`);
      await fs.appendFile(path.join(memory, folder, "raw_traces_active.jsonl"), JSON.stringify({ id: `${run}-link`, trace_type: "user", content: "Kept",
        media: { images: [orgRoute(run)] } }) + "\n");
    }
    const released = JSON.parse(await fs.readFile(path.resolve("src/app-data-migrations/released-migration-order.json"), "utf8")) as string[];
    await forget([...released.slice(released.indexOf("20261015_collaborators_to_delegated_runs_v1")), repairMigrationId]);
    await f.start();
    const linkIn = async (folder: string, run: string) => (await fs.readFile(path.join(memory, folder, "raw_traces_active.jsonl"), "utf8"))
      .trim().split("\n").map((line) => JSON.parse(line)).find((row) => row.id === `${run}-link`)!.media.images[0] as string;
    // The delegated runs are runs of their own now: their stored Org-route link is not served, so it was converted.
    for (const run of ["c5-analyst", "c6-helper"]) {
      expect((await fetch(f.origin + orgRoute(run))).status).toBe(404);
      expect(await linkIn(`agents/${run}`, run)).toBe(ownRoute(run));
      expect(await (await fetch(f.origin + ownRoute(run))).text()).toBe(`bytes of ${run}`);
    }
    // An Org agent unit (`containedIn`) is a run of its own too, but its Org-route link is served and is the form today's
    // app writes for it: left as it is.
    expect((await readJson(path.join(memory, "agents", "director-o", "run_metadata.json"))).containedIn).toBeTruthy();
    expect(await linkIn("agents/director-o", "director-o")).toBe(orgRoute("director-o"));
    expect(await (await fetch(f.origin + orgRoute("director-o"))).text()).toBe("bytes of director-o");
    // A Team unit's member stays in its Team's folder: its Org-route link is served and left as it is.
    expect(await linkIn("agent_teams/eng-o/eng-lead-o", "eng-lead-o")).toBe(orgRoute("eng-lead-o"));
    expect(await (await fetch(f.origin + orgRoute("eng-lead-o"))).text()).toBe("bytes of eng-lead-o");
    expect((await ledger([repairMigrationId]))[repairMigrationId]).toMatchObject({ status: "SUCCEEDED", summary: expect.stringMatching(/migrated 2;/) });
    await expect(fs.access(path.join(f.root, "app-data-migration-backups", repairMigrationId))).rejects.toMatchObject({ code: "ENOENT" });
  }, 180_000);

  // autobyteus-708 Round 2 (REQ-R2-3, AC-R2-3; AR-006): the user files (memory, the .env, mcps.json, remote-collaboration,
  // the agent definitions) hashed before and after a start that runs the repair; the database and the logs are not.
  it("leaves a fresh and a fully-migrated install byte-identical, its repair converting none (an Org agent unit's current link included)", async () => {
    /**
     * Each user file's hash by its path (a difference names its files). `memory/episodic/` is left out: the episodic
     * catalog is derived from the runs and written by its builder on its own schedule (autobyteus-493), whatever a
     * migration does.
     */
    const userFilesHash = async () => {
      const hashes: Record<string, string> = {};
      const visit = async (relative: string): Promise<void> => {
        if (relative === path.join("memory", "episodic")) return;
        const absolute = path.join(f.root, relative);
        const stat = await fs.stat(absolute).catch(() => null);
        if (!stat) return;
        if (stat.isDirectory()) { for (const name of (await fs.readdir(absolute)).sort()) await visit(path.join(relative, name)); return; }
        hashes[relative] = hash(await fs.readFile(absolute));
      };
      for (const relative of ["memory", ".env", "mcps.json", "remote-collaboration", "agents"]) await visit(relative);
      return hashes;
    };
    const startWithRepair = async () => { await forget([repairMigrationId]); await f.start(); };
    /**
     * AC-R2-3b (SR-007): an Org run of today's app, its agent unit holding a current Org-route link (the form the app writes
     * for an Org agent), served; the run stopped so the next start brings nothing back.
     */
    const orgUnitWithLink = async (name: string) => {
      await f.gql(`mutation {reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
      const models = await f.gql(`query {providerModelCatalogSnapshots(runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
      const model = models.providerModelCatalogSnapshots.flatMap((x: any) => x.llmModels).find((x: any) => x.modelIdentifier.startsWith("attachment-fixture:"))?.modelIdentifier;
      const definition = (await f.gql(`mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}`, { input: {
        name: `${name} Analyst`, role: "assistant", description: "Disposable Org agent", instructions: "Respond briefly.", toolNames: [] } })).createAgentDefinition.id;
      const org = (await f.gql(`mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}`, { input: {
        name: `${name} Org`, description: "Disposable Org", instructions: "Deliver.", handoffs: [],
        members: [{ memberName: "analyst", ref: definition, refType: "AGENT", refScope: "SHARED" }] } })).createAgentOrgDefinition.id;
      const created = (await f.gql(`mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}`, { i: {
        agentOrgDefinitionId: org, rootConfiguration: { workspaceRootPath: f.root, llmModelIdentifier: model, llmConfig: null, autoExecuteTools: false, runtimeKind: "autobyteus" },
        agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
      expect(created.success, created.message).toBe(true);
      const orgRunId = created.agentOrgRunId as string;
      const tree = (await f.gql(`query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}`, { id: orgRunId })).getAgentOrgRunConfig.executionTree;
      const unit = tree.rootOrg.members.find((member: any) => member.address === "/analyst").agentRunId as string;
      await f.gql(`mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success}}`, { id: orgRunId });
      const unitDir = path.join(f.root, "memory", "agents", unit);
      expect((await readJson(path.join(unitDir, "run_metadata.json"))).containedIn).toBeTruthy();
      const file = "ctx_0123456789ab__image.png";
      await fs.mkdir(path.join(unitDir, "context_files"), { recursive: true });
      await fs.writeFile(path.join(unitDir, "context_files", file), PNG);
      const link = `/rest/agent-org-runs/${orgRunId}/agent-runs/${unit}/context-files/${file}`;
      await fs.appendFile(path.join(unitDir, "raw_traces_active.jsonl"), JSON.stringify({ id: `${name}-org-link`, trace_type: "user", content: "Current Org link",
        media: { images: [link] } }) + "\n");
      expect(Buffer.from(await (await fetch(f.origin + link)).arrayBuffer())).toEqual(PNG);
    };
    // A fresh install (what its first start left) where the user started one Org with an attachment.
    await orgUnitWithLink("Fresh");
    await f.stop();
    const fresh = await userFilesHash();
    await startWithRepair();
    expect((await ledger([repairMigrationId]))[repairMigrationId]).toMatchObject({ status: "SUCCEEDED", summary: expect.stringMatching(/^Scanned [1-9]\d*; migrated 0;/) });
    await f.stop();
    expect(await userFilesHash()).toEqual(fresh);
    // A fully-migrated install: an agent run and a Team run with attachments, every link current.
    await f.start();
    await f.gql(`mutation {reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
    await orgUnitWithLink("Migrated");
    const owners = [await launch("agent"), await launch("team")];
    for (const owner of owners) {
      const files = await attachments(owner);
      await f.send(owner.teamRunId ? `/ws/agent-team/${owner.teamRunId}` : `/ws/agent/${owner.runId}`, owner.teamRunId ? owner.runId : null, "Current links.", files);
      await terminate(owner);
    }
    await f.stop();
    const migrated = await userFilesHash();
    await startWithRepair();
    expect((await ledger([repairMigrationId]))[repairMigrationId]).toMatchObject({ status: "SUCCEEDED", summary: expect.stringMatching(/^Scanned [1-9]\d*; migrated 0;/) });
    await f.stop();
    expect(await userFilesHash()).toEqual(migrated);
  }, 180_000);

});
