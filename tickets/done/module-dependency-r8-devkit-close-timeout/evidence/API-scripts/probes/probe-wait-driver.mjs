// Drives waitForDevelopmentShutdown (built dist of a checkout) in its own process with a real signal.
// usage: node probe-wait-driver.mjs <checkout-root>   (prints one JSON line per scenario/signal and a summary)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = path.resolve(process.argv[2]);
const modulePath = path.join(root, 'autobyteus-application-devkit/dist/development/development-process-lifetime.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'wait-probe-'));
const child = path.join(dir, 'child.mjs');
fs.writeFileSync(child, `
import { waitForDevelopmentShutdown } from ${JSON.stringify(modulePath)};
const scenario = process.argv[2];
const close = scenario === 'never' ? () => new Promise(() => {})
  : scenario === 'fails' ? async () => { throw new Error('close failed'); }
  : async () => undefined;
// stands for the running host that keeps the real commands' event loop alive
const keepAlive = setInterval(() => {}, 1000);
process.stdout.write('READY\\n');
try {
  await waitForDevelopmentShutdown(close, 300);
  process.stdout.write('RESOLVED\\n');
} catch (error) {
  process.stdout.write('REJECTED ' + error.message + '\\n');
  process.exitCode = 7;
}
clearInterval(keepAlive);
`);

const run = (scenario, signal) => new Promise((resolve) => {
  const started = Date.now();
  const proc = spawn(process.execPath, [child, scenario], { stdio: ['ignore', 'pipe', 'pipe'], cwd: dir });
  let stdout = ''; let stderr = ''; let sent = false;
  proc.stdout.on('data', (d) => { stdout += d; if (!sent && stdout.includes('READY')) { sent = true; setTimeout(() => proc.kill(signal), 100); } });
  proc.stderr.on('data', (d) => { stderr += d; });
  const guard = setTimeout(() => proc.kill('SIGKILL'), 8000);
  proc.on('close', (code, sig) => {
    clearTimeout(guard);
    resolve({ scenario, signal, exitCode: code, exitSignal: sig, stdout: stdout.trim().split('\n').slice(-1)[0], stderr: (stderr.trim().split('\n')[0] ?? '').split(dir).join('<tmp>'), tookMs: Date.now() - started });
  });
});

const results = [];
for (const scenario of ['never', 'fails', 'in-time']) {
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    const r = await run(scenario, signal);
    console.log(JSON.stringify({ ...r, tookMs: undefined }));
    results.push(r);
  }
}
const slow = results.filter((r) => r.tookMs > 4000);
console.log(`runs: ${results.length}; any run over 4 s (the 300 ms budget did not fire): ${slow.length}`);
fs.rmSync(dir, { recursive: true, force: true });
