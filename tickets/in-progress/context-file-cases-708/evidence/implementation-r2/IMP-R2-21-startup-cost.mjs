#!/usr/bin/env node
// IMP-R2-21 (autobyteus-708, guideline §9): the start-up cost of 20261203_old_team_member_attachment_links_v1 and the runner's
// resume path, on a SYNTHETIC data root the size of 677's IMP-05 (autobyteus-500's measure: 7,514 trace files, 8.6 GB, largest
// 42 MB). Synthetic data only; never a user's data. Run under `env -i` with an owned TMPDIR, after the server's build:
//   node IMP-R2-21-startup-cost.mjs <worktree>
// Part 1, a real built server (`dist/app.js`) on that root with every migration done but the repair, then started again
// unchanged: each stdout line timed from the spawn, and `/rest/health` polled every 250 ms (when the server serves).
// Part 2, the runner in-process on the same root with the candidate files written back unconverted: a first start (links to
// convert), an unchanged second start, the resume of an interrupted (RUNNING) record, and a clean run on an install with no
// link to convert. Prints one JSON document. Warm cache: the files were just written; cold not measured.
import fs from 'node:fs';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const worktree = path.resolve(process.argv[2] ?? '.');
const server = path.join(worktree, 'autobyteus-server-ts');
const dist = (relative) => import(pathToFileURL(path.join(server, 'dist', relative)).href);
const ID = '20261203_old_team_member_attachment_links_v1';

const root = fs.mkdtempSync(path.join(process.env.TMPDIR, 'k-cost-'));
const memoryDir = path.join(root, 'memory');
fs.writeFileSync(path.join(root, '.env'), 'APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n');
const database = path.join(root, 'db', 'test.db');

// ---- the built server ----
const credential = `own_${randomBytes(32).toString('base64url')}`;
const startServer = async (label) => {
  const at = Date.now();
  const lines = [];
  const child = spawn(process.execPath, ['dist/app.js', '--data-dir', root, '--host', '127.0.0.1', '--port', '0'],
    { cwd: server, env: { ...process.env, AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: credential }, stdio: ['ignore', 'pipe', 'pipe'] });
  let buffered = '';
  const capture = (chunk) => {
    buffered += chunk.toString();
    const parts = buffered.split('\n'); buffered = parts.pop();
    for (const text of parts) lines.push({ ms: Date.now() - at, text });
  };
  child.stdout.on('data', capture); child.stderr.on('data', capture);
  const exited = new Promise((resolve) => child.once('exit', resolve));
  let origin = null, healthMs = null;
  while (healthMs === null) {
    if (child.exitCode !== null) throw new Error(`${label}: the server exited\n${lines.map((l) => l.text).join('\n')}`);
    const listening = lines.map((l) => /Server listening at (http:\/\/127\.0\.0\.1:\d+)/.exec(l.text)).filter(Boolean).at(-1);
    if (listening) origin = listening[1];
    if (origin) {
      const ok = await fetch(`${origin}/rest/health`).then((r) => r.status === 200, () => false);
      if (ok) healthMs = Date.now() - at;
    }
    if (healthMs === null) await new Promise((resolve) => setTimeout(resolve, 250));
  }
  child.kill('SIGTERM');
  await exited;
  const find = (pattern) => lines.find((l) => pattern.test(l.text)) ?? null;
  return { label, healthMs,
    repairLine: find(new RegExp(`${ID}: \\d+ trace file\\(s\\) scanned`)),
    listeningLine: find(/Server listening at/),
    firstLine: lines[0] ?? null };
};
const forgetRepair = () => {
  const db = new DatabaseSync(database);
  db.prepare('DELETE FROM app_data_migration_records WHERE migration_id = ?').run(ID);
  const left = db.prepare("SELECT COUNT(*) AS n FROM app_data_migration_records WHERE status NOT IN ('SUCCEEDED', 'SUCCEEDED_WITH_WARNINGS')").get().n;
  db.close();
  return left;
};

// ---- the synthetic data ----
const FILE = 'ctx_0123456789ab__image.png';
const line = (turn, seq, type, content, extra = {}) => JSON.stringify({ id: `rt_${turn}_${seq}`, ts: 1795168800 + seq, turn_id: `turn_${turn}`, seq, trace_type: type, content, ...extra });
const filler = `${line(9, 1, 'assistant', 'x'.repeat(900))}\n`;
const body = (bytes) => Buffer.from(filler.repeat(Math.max(1, Math.round(bytes / filler.length))));
const FILES = 7514, TOTAL = 8.6e9, LARGE = 3, LARGE_BYTES = 42e6, CANDIDATES = 440, PARSE_ONLY = 40;
const average = (TOTAL - LARGE * LARGE_BYTES) / (FILES - LARGE);
const shared = body(average);
const teamOf = (index) => `team_${Math.floor(index / 30)}`;
const placeOf = (index) => index % 3 === 2
  ? { kind: 'team_member', folder: path.join(memoryDir, 'agent_teams', teamOf(index), `member_${index}`), name: 'raw_traces_active.jsonl' }
  : { kind: 'own_run', folder: path.join(memoryDir, 'agents', `run_${index}`), name: index % 7 === 0 ? 'raw_traces_000001.jsonl' : 'raw_traces_active.jsonl' };
/** A candidate's link: K1 for a Team member; K2, K4, K5 in turn for a run of its own. */
const linkOf = (index) => {
  if (index % 3 === 2) return `/rest/team-runs/${teamOf(index)}/members/%2Fm_${index}/context-files/${FILE}`;
  return [`/rest/team-runs/old_team/members/%2Fsolo/context-files/${FILE}`,
    `/rest/team-runs/old_team/agent-runs/run_${index}/context-files/${FILE}`,
    `/rest/agent-org-runs/old_org/agent-runs/run_${index}/context-files/${FILE}`][Math.floor(index / 3) % 3];
};
const headOf = (index) => {
  if (index < CANDIDATES) return `${line(1, 1, 'user', 'see', { media: { images: [linkOf(index)] } })}\n`;
  // Parsed, nothing converted: another run's served Team-route link in a run of its own (a hub's delegated child).
  if (index < CANDIDATES + PARSE_ONLY && index % 3 !== 2) return `${line(1, 1, 'user', 'see', { media: { images: [`/rest/team-runs/team_0/agent-runs/member_2/context-files/${FILE}`] } })}\n`;
  return `${line(1, 1, 'user', 'Please draft the plan.')}\n`;
};
const writeTrace = (index) => {
  const place = placeOf(index);
  fs.mkdirSync(place.folder, { recursive: true });
  const head = Buffer.from(headOf(index));
  const rest = index < LARGE ? body(LARGE_BYTES) : shared;
  fs.writeFileSync(path.join(place.folder, place.name), Buffer.concat([head, rest]));
  return head.length + rest.length;
};
const synthesize = () => {
  const started = Date.now();
  let bytes = 0, largest = 0;
  const teams = new Map();
  for (let index = 0; index < FILES; index += 1) {
    const size = writeTrace(index);
    bytes += size; largest = Math.max(largest, size);
    const place = placeOf(index);
    if (index < CANDIDATES) {
      fs.mkdirSync(path.join(place.folder, 'context_files'), { recursive: true });
      fs.writeFileSync(path.join(place.folder, 'context_files', FILE), 'png');
    }
    if (place.kind === 'team_member') {
      if (!teams.has(teamOf(index))) teams.set(teamOf(index), []);
      teams.get(teamOf(index)).push({ address: `/m_${index}`, agentRunId: `member_${index}`, role: null });
    }
  }
  for (const [team, members] of teams) {
    fs.writeFileSync(path.join(memoryDir, 'agent_teams', team, 'team_run_execution_tree.json'),
      JSON.stringify({ rootTeam: { address: '/', coordinatorAddress: members[0].address, members } }));
  }
  return { files: FILES, bytes, largestBytes: largest, candidates: CANDIDATES, parseOnlyFiles: Array.from({ length: PARSE_ONLY }, (_, i) => CANDIDATES + i).filter((index) => index % 3 !== 2).length, ms: Date.now() - started };
};

// ---- the runner in-process ----
class Ledger {
  constructor(seed) { this.records = new Map(seed.map((id) => [id, { migrationId: id, displayName: id, status: 'SUCCEEDED', attempts: 1, startedAt: new Date(), completedAt: new Date(), summary: 'done', errorMessage: null, logPath: null }])); }
  async getRecord(id) { return this.records.get(id) ?? null; }
  async listRecords() { return [...this.records.values()]; }
  async markRunning(input) { const r = { migrationId: input.migrationId, displayName: input.displayName, status: 'RUNNING', attempts: (this.records.get(input.migrationId)?.attempts ?? 0) + 1, startedAt: input.startedAt, completedAt: null, summary: null, errorMessage: null, logPath: null }; this.records.set(input.migrationId, r); return r; }
  async complete(input) { const p = this.records.get(input.migrationId); const r = { ...input, attempts: p?.attempts ?? 1, startedAt: p?.startedAt ?? null }; this.records.set(input.migrationId, r); return r; }
  async markFailed(input) { return this.complete({ ...input, status: 'FAILED' }); }
}

const report = { case: 'IMP-R2-21 start-up cost', date: new Date().toISOString(), platform: `${process.platform}-${process.arch}`, node: process.version };
try {
  // Part 1: a real server. Its first start on the empty root runs every migration; then the data; then only the repair is pending.
  report.serverEmptyRootFirstStart = await startServer('empty root, every migration');
  report.data = synthesize();
  report.pendingBesidesRepair = forgetRepair();
  report.serverRepairStart = await startServer('the repair pending, links to convert');
  report.serverUnchangedSecondStart = await startServer('unchanged second start');

  // Part 2: the runner in-process, the candidate files written back unconverted.
  for (let index = 0; index < CANDIDATES + PARSE_ONLY; index += 1) writeTrace(index);
  fs.rmSync(path.join(root, 'app-data-migration-backups'), { recursive: true, force: true });
  const { OldTeamMemberAttachmentLinksV1AppDataMigration, OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREREQUISITES } = await dist('app-data-migrations/migrations/old-team-member-attachment-links-v1/old-team-member-attachment-links-v1-app-data-migration.js');
  const { AppDataMigrationRegistry } = await dist('app-data-migrations/app-data-migration-registry.js');
  const { AppDataMigrationRunner } = await dist('app-data-migrations/app-data-migration-runner.js');
  const ledger = new Ledger(OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREREQUISITES);
    // The repair's prerequisites are registered before it, as in the real registry; the ledger records them done, so they never run.
  const done = (id) => ({ id, displayName: id, description: id, requiredOnStartup: true, executionPolicy: 'STARTUP_ONLY', prerequisiteMigrationIds: [],
    execute: async () => { throw new Error(`${id} must not run here`); } });
  const runner = new AppDataMigrationRunner(new AppDataMigrationRegistry([...OLD_TEAM_MEMBER_ATTACHMENT_LINKS_PREREQUISITES.map(done), new OldTeamMemberAttachmentLinksV1AppDataMigration(root, memoryDir)]), ledger, { logsDir: path.join(root, 'cost-logs') });
  const quiet = { info: console.info, warn: console.warn };
  console.info = () => undefined; console.warn = () => undefined;
  const start = async (label) => {
    const at = process.hrtime.bigint();
    const status = (await runner.runPending()).find((candidate) => candidate.migrationId === ID);
    const record = await ledger.getRecord(ID);
    return { label, ms: Number(process.hrtime.bigint() - at) / 1e6, status: status?.status ?? null, attempts: record?.attempts ?? null, summary: record?.summary ?? null };
  };
  report.runner = [];
  report.runner.push(await start('first start: links to convert'));
  report.runner.push(await start('unchanged second start (record SUCCEEDED)'));
  ledger.records.set(ID, { ...ledger.records.get(ID), status: 'RUNNING', completedAt: null });
  report.runner.push(await start('resume: an interrupted (RUNNING) record, every file already current'));
  ledger.records.delete(ID);
  report.runner.push(await start('clean run: no link to convert (the same root, every file current)'));
  console.info = quiet.info; console.warn = quiet.warn;
  report.backupsLeft = fs.existsSync(path.join(root, 'app-data-migration-backups', ID));
} catch (error) {
  report.error = String(error?.stack ?? error);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
report.cache = 'warm (the files were just written); cold not measured';
report.passes = 'every trace file: one full read for the byte pre-check; a file with a marker: parse; a converted file: a copy (write + fsync + rename), the rewrite (write + fsync + rename), one re-read, the copy deleted';
console.log(JSON.stringify(report, null, 2));
