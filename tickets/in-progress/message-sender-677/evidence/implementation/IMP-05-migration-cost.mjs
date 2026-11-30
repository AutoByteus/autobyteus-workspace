#!/usr/bin/env node
// IMP-05 (autobyteus-677 S-6, guideline §9): the one-time cost of 20261130_message_sender_marks on a synthesized data
// root the size of the founder's (autobyteus-500's measure: 7,514 trace files, 8.6 GB, largest 42 MB). Synthetic data
// only; never a user's data. Measures the first conversion and a retry (every file current); prints one JSON line.
// Run: node IMP-05-migration-cost.mjs <worktree>   (after `pnpm -C autobyteus-server-ts build`)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const worktree = path.resolve(process.argv[2] ?? '.');
const { MessageSenderMarksMigration } = await import(pathToFileURL(path.join(worktree,
  'autobyteus-server-ts/dist/app-data-migrations/migrations/message-sender-marks/message-sender-marks-app-data-migration.js')).href);

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'msm-cost-'));
const appDataDir = path.join(root, 'app-data');
const memoryDir = path.join(appDataDir, 'memory');
const line = (turn, seq, type, content) => JSON.stringify({ id: `rt_${turn}_${seq}`, ts: 1795168800 + seq, turn_id: `turn_${turn}`, seq, trace_type: type, content, source_event: 'AgentRun.postUserMessage' });
const filler = `${line(9, 1, 'assistant', 'x'.repeat(900))}\n`;
const PACKET = 'You have a new task from the agent with sender address "/lead" and sender run id "lead_run_1".\nWhen you finish, or need something you can\'t get yourself, tell that agent using send_message_to with recipient_address set to that sender address or target_agent_run_id set to that sender run id (one of them, not both).\n\nDescription:\nDraft the plan.';
const PEER = 'From the owner of node "studio":\n\nstatus?';
const body = (bytes) => Buffer.from(filler.repeat(Math.max(1, Math.round(bytes / filler.length))));

const FILES = 7514, TOTAL = 8.6e9, LARGE = 3, LARGE_BYTES = 42e6, PACKETS = 400, PEERS = 40;
const average = (TOTAL - LARGE * LARGE_BYTES) / (FILES - LARGE);
const started = Date.now();
let bytes = 0, largest = 0;
const shared = body(average);
for (let index = 0; index < FILES; index += 1) {
  const place = index % 3 === 2
    ? path.join(memoryDir, 'agent_teams', `team_${Math.floor(index / 30)}`, `member_${index}`, 'raw_traces_active.jsonl')
    : path.join(memoryDir, 'agents', `run_${index}`, index % 7 === 0 ? 'raw_traces_000001.jsonl' : 'raw_traces_active.jsonl');
  fs.mkdirSync(path.dirname(place), { recursive: true });
  const head = index < PACKETS ? `${line(1, 1, 'user', PACKET)}\n` : index < PACKETS + PEERS ? `${line(1, 1, 'user', PEER)}\n` : `${line(1, 1, 'user', 'Please draft the plan.')}\n`;
  const rest = index < LARGE ? body(LARGE_BYTES) : shared;
  fs.writeFileSync(place, Buffer.concat([Buffer.from(head), rest]));
  bytes += head.length + rest.length; largest = Math.max(largest, head.length + rest.length);
}
const synthesizedMs = Date.now() - started;

const run = async () => {
  const at = process.hrtime.bigint();
  const result = await new MessageSenderMarksMigration(appDataDir, memoryDir).execute();
  return { ms: Number(process.hrtime.bigint() - at) / 1e6, status: result.status, scanned: result.summary.scannedCount,
    migrated: result.summary.migratedCount, failed: result.summary.failedCount };
};
const first = await run();
const retry = await run();
const backupsLeft = fs.existsSync(path.join(appDataDir, 'app-data-migration-backups'));
fs.rmSync(root, { recursive: true, force: true });
console.log(JSON.stringify({ case: 'IMP-05 migration cost', date: new Date().toISOString(), platform: `${process.platform}-${process.arch}`, node: process.version,
  data: { files: FILES, bytes, largestBytes: largest, candidates: PACKETS + PEERS, synthesizedMs },
  firstConversion: first, retryAllCurrent: retry, backupsLeft,
  passes: 'every file: one full read (a byte pre-check on its text); a candidate file: parse, then per converted file one copy (write + fsync + rename), one rewrite (write + fsync + rename), one re-read, one copy delete',
  cache: 'warm (the files were just written); cold not measured' }, null, 2));
