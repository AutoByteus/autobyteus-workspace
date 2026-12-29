// A `codex` that ends at once (the shim AutoByteus writes for a runtime that is not installed) ends the process that
// started it: the client's write to its closed stdin raises an 'error' nobody listens to (autobyteus-68, SR-005).
// Run from autobyteus-server-ts after `pnpm build`: node ../tickets/in-progress/application-open-runtime-status-68/probes/codex-exits-at-once.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { CodexAppServerClient } = await import(pathToFileURL(path.resolve('dist/runtime-management/codex/client/codex-app-server-client.js')).href);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codex-exits-')); const shim = path.join(dir, 'codex');
fs.writeFileSync(shim, '#!/bin/sh\necho "codex is not installed on this node yet." >&2\nexit 127\n', { mode: 0o755 });
process.on('exit', (code) => { fs.rmSync(dir, { recursive: true, force: true }); console.log(`exit code ${code}`); });
process.on('uncaughtExceptionMonitor', (error) => console.log('UNCAUGHT', error.code, error.syscall));
for (const wait of [0, 50, 300]) {
  const client = new CodexAppServerClient({ command: shim, args: [], cwd: dir, requestTimeoutMs: 3000 });
  await client.start(); await new Promise((r) => setTimeout(r, wait));
  await client.request('initialize', {}).then(() => console.log(wait, 'answered'), (e) => console.log(wait, 'refused:', e.message));
  await new Promise((r) => setTimeout(r, 200));
}
