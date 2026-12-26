// autobyteus-97 API-24 control: the event order logged from real Codex (a bare `error` status before TURN_FAILED and
// ERROR) replayed into the single-agent reporter of the ticket's HEAD build and of base `a7fef927d4`. Also the other
// order (ERROR before the status). Deterministic; no server. From the repository root, after a build:
//   node .../probes/failure-text-order.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../..');
const ts = createRequire(path.join(REPO, 'autobyteus-server-ts/package.json'))('typescript');
const services = path.join(REPO, 'autobyteus-server-ts/dist/agent-execution/services');
const baseFile = path.join(services, `ab97-base-observer-${process.pid}.mjs.js`);
const source = execFileSync('git', ['-C', REPO, 'show', 'a7fef927d4:autobyteus-server-ts/src/agent-execution/services/agent-run-lifecycle-observer.ts']).toString();
fs.writeFileSync(baseFile, ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext } }).outputText);
try {
  const load = async (file) => (await import(pathToFileURL(file).href)).observeRunLifecycle;
  const { AgentRunEventType } = await import(pathToFileURL(path.join(services, '../domain/agent-run-event.js')).href);
  const sides = { base: await load(baseFile), head: await load(path.join(services, 'agent-run-lifecycle-observer.js')) };
  const status = (value) => [AgentRunEventType.AGENT_STATUS, { status: value }];
  const turn = 'turn-1';
  const failed = [AgentRunEventType.TURN_FAILED, { turn_id: turn, code: 'RUNTIME_ERROR', message: 'the reason' }];
  const error = [AgentRunEventType.ERROR, { code: 'RUNTIME_ERROR', message: 'the reason', error_scope: 'turn', error_effect: 'terminal', turn_id: turn }];
  const orders = {
    'bare status first (as logged)': [status('running'), status('error'), failed, error, status('error'), error, status('error')],
    'ERROR first': [status('running'), failed, error, status('error'), error, status('error')],
  };
  for (const [order, events] of Object.entries(orders)) {
    for (const [side, observe] of Object.entries(sides)) {
      let listener;
      const run = { runId: 'run-1', isActive: () => true, getStatusSnapshot: () => ({ status: 'idle' }),
        subscribeToEvents: (next) => { listener = next; return () => {}; } };
      const told = [];
      const close = observe({ followRun: (_id, follow) => { follow(run); return () => {}; }, whenSettled: async () => {} }, run,
        (event) => { if (event.phase === 'FAILED') told.push(event.errorMessage ?? null); });
      for (const [eventType, payload] of events) listener?.({ eventType, runId: 'run-1', payload, statusHint: null });
      close();
      console.log(`${order} | ${side}: RUN_FAILED texts ${JSON.stringify(told)}`);
    }
  }
} finally {
  fs.rmSync(baseFile, { force: true });
}
process.exit(0);
