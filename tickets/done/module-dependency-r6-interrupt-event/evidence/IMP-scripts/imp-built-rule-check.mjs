// Built-path check for Round 6 (autobyteus-99): the server's BUILT rule resolves core's new subpath and still treats
// core's stored source event as interrupted, and core's BUILT memory manager writes it under a reason the rule does not know.
// usage (from the server package, after `pnpm -C autobyteus-server-ts build`): node imp-built-rule-check.mjs <repo root>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.argv[2] ?? '.');
const load = (rel) => import(pathToFileURL(path.join(root, rel)).href);
const { isInterruptedToolResult } = await load('autobyteus-server-ts/dist/agent-memory/domain/tool-result-interruption.js');
const { AGENT_TURN_INTERRUPTED_SOURCE_EVENT } = await load('autobyteus-ts/dist/memory/turn-interruption-trace.js');
const { MemoryManager } = await load('autobyteus-ts/dist/memory/memory-manager.js');
const { FileMemoryStore } = await load('autobyteus-ts/dist/memory/store/file-store.js');
const { ToolInvocation } = await load('autobyteus-ts/dist/agent/tool-invocation.js');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'imp-built-rule-'));
try {
  const store = new FileMemoryStore(dir, 'run-1', { agentRootSubdir: '' });
  const manager = new MemoryManager({ store });
  const turnId = manager.startTurn();
  manager.ingestToolIntents([new ToolInvocation('run_bash', { command: 'sleep 600' }, 'call-open', turnId)], turnId);
  manager.finalizePendingToolCallsForTurn(turnId, 'agreement-test-stop');
  const result = store.listRawTraceDicts().find((r) => r.trace_type === 'tool_result' && r.tool_call_id === 'call-open');
  const checks = [
    ['constant value is the stored value', AGENT_TURN_INTERRUPTED_SOURCE_EVENT === 'AgentTurnInterruptedEvent'],
    ['built manager stored the constant as source_event', result?.source_event === AGENT_TURN_INTERRUPTED_SOURCE_EVENT],
    ['stored error is the reason', result?.tool_error === 'agreement-test-stop'],
    ['guard: error alone is not interrupted', isInterruptedToolResult({ error: result?.tool_error }) === false],
    ['built rule: stored { sourceEvent, error } is interrupted', isInterruptedToolResult({ sourceEvent: result?.source_event, error: result?.tool_error }) === true],
  ];
  let failed = 0;
  for (const [name, ok] of checks) { console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`); if (!ok) failed++; }
  console.log(`built-path checks: ${checks.length - failed} PASS, ${failed} FAIL`);
  process.exitCode = failed ? 1 : 0;
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
