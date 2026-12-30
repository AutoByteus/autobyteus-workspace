#!/usr/bin/env node
// Runs the scripted runtime CLI as `codex` and holds its model lists back by the milliseconds in
// $FAKE_RUNTIME_STATE_DIR/model-list-delay (`never`: they are never answered). Counts the model lists asked.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import readline from 'node:readline';
const dir = process.env.FAKE_RUNTIME_STATE_DIR;
const child = spawn(process.execPath, [path.join(dir, '..', 'cli', 'codex'), ...process.argv.slice(2)], { stdio: ['pipe', 'pipe', 'inherit'] });
const listIds = new Set();
readline.createInterface({ input: process.stdin }).on('line', (line) => {
  try { const m = JSON.parse(line); if (m.method === 'model/list') { listIds.add(m.id); fs.appendFileSync(path.join(dir, 'model-lists.log'), `${Date.now()}\n`); } } catch {}
  child.stdin.write(`${line}\n`);
}).on('close', () => child.stdin.end());
const delay = () => { try { return fs.readFileSync(path.join(dir, 'model-list-delay'), 'utf8').trim(); } catch { return '0'; } };
readline.createInterface({ input: child.stdout }).on('line', (line) => {
  let id = null; try { id = JSON.parse(line).id; } catch {}
  if (!listIds.has(id)) { process.stdout.write(`${line}\n`); return; }
  const ms = delay(); if (ms !== 'never') setTimeout(() => process.stdout.write(`${line}\n`), Number(ms));
});
child.on('exit', (code) => process.exit(code ?? 0));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { child.kill(s); });
