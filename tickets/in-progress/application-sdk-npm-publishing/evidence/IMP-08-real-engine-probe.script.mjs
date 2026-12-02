// Starts the real workspace server's engine through the devkit controller, stops it with the IPC stop, reports timings.
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { resolveAutoByteusInstallation } from '/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/autobyteus-application-devkit/dist/engine/autobyteus-installation.js';
import { startEngineHost, validateWithEngine } from '/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing/autobyteus-application-devkit/dist/engine/autobyteus-engine-controller.js';
const root = '/home/autobyteus/workspace/.codex/worktrees/application-sdk-npm-publishing';
const packageRoot = path.join(root, 'applications/socratic-math-teacher/dist/importable-package');
const installation = await resolveAutoByteusInstallation({ explicitPath: path.join(root, 'autobyteus-server-ts') });
console.log('installation:', JSON.stringify({ kind: installation.kind, location: installation.location }));
let t = Date.now();
await validateWithEngine(installation, { packageRoot, localApplicationId: 'socratic-math-teacher' });
console.log(`validate: ok in ${Date.now() - t} ms`);
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ab45-probe-'));
t = Date.now();
const host = await startEngineHost(installation, { packageRoot, localApplicationId: 'socratic-math-teacher', appDataDir: dataDir, host: null, port: 18805, publicBaseUrl: null });
console.log(`host ready at ${host.url} in ${Date.now() - t} ms`);
console.log('GET / ->', (await fetch(host.url)).status);
t = Date.now();
await host.stop();
console.log(`IPC stop: engine process gone in ${Date.now() - t} ms`);
let refused = false;
try { await fetch(host.url, { signal: AbortSignal.timeout(2000) }); } catch { refused = true; }
console.log('connection refused after stop:', refused);
await host.stop();
console.log('second stop() returned (idempotent)');
fs.rmSync(dataDir, { recursive: true, force: true });
