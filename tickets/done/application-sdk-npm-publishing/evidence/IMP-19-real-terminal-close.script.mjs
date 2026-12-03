// Closes the terminal that runs the real devkit `start` against the real workspace server folder.
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = '/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing';
const { openTerminalWindow, commandLine } = await import(`${root}/autobyteus-application-devkit/tests/helpers/terminal-window.mjs`);
const port = 18809;
const cwd = path.join(root, 'applications/brief-studio');
const line = `cd ${commandLine(cwd)} && ${commandLine(process.execPath, `${root}/autobyteus-application-devkit/dist/cli.js`, 'start', '--autobyteus', `${root}/autobyteus-server-ts`, '--port', String(port))}`;
const ps = (pattern) => spawnSync('bash', ['-c', `ps -eo pid=,ppid=,args= | grep -F -e ${JSON.stringify(pattern)} | grep -v grep`], { encoding: 'utf8' }).stdout.trim();
const window = await openTerminalWindow(line, 'Standalone application ready', { env: { ...process.env, HOME: '/root', CODEX_HOME: '/root/.codex' } });
console.log('terminal: start is ready;', 'GET / ->', (await fetch(`http://127.0.0.1:${port}/`)).status);
console.log('engine runner processes before closing the terminal:', ps('autobyteus-engine-runner').split('\n').filter(Boolean).length);
const startedAt = Date.now();
await window.closeWindow();
let left;
for (let i = 0; i < 100; i += 1) {
  left = ps('autobyteus-engine-runner');
  if (!left) break;
  await new Promise((resolve) => setTimeout(resolve, 200));
}
console.log(`engine runner processes after closing the terminal: ${left ? left.split('\n').length : 0} (waited ${Date.now() - startedAt} ms)`);
let refused = false;
try { await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) }); } catch { refused = true; }
console.log('connection refused after the terminal closed:', refused);
console.log('devkit cli processes after closing the terminal:', ps(`${root}/autobyteus-application-devkit/dist/cli.js`).split('\n').filter(Boolean).length);
