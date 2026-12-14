// Stored-record probe for Round 6 (autobyteus-99): what core's real MemoryManager writes and reads when a turn is
// interrupted, on core's BUILT `dist` (the path the server build uses). Run before and after the change: the output
// must be byte-identical (ids' clock digits and UUIDs, record clock times and the generated turn id are masked; nothing else is).
//
// usage: node imp-probe-interrupted-records.mjs <path to autobyteus-ts/dist> [output file]
//
// What it drives (the production path the runner takes, minus the runner itself, whose two writes the unchanged
// event-sequence snapshot and the runner unit test pin):
//  - finalizePendingToolCallsForTurn with NO source (the manager's default),
//  - finalizePendingToolCallsForTurn with the runner's explicit options,
//  - appendRawTrace of the operation-boundary note with the source event the runner writes,
//  - projectWorkingContextForNextLlm (the reader finds the note by type and source event),
//  - the stored `raw_traces_active.jsonl` lines, read back from disk.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = path.resolve(process.argv[2] ?? '');
const outFile = process.argv[3];
const load = (rel) => import(pathToFileURL(path.join(dist, rel)).href);

const { MemoryManager } = await load('memory/memory-manager.js');
const { FileMemoryStore } = await load('memory/store/file-store.js');
const { ToolInvocation } = await load('agent/tool-invocation.js');
const { LLMUserMessage } = await load('llm/user-message.js');
const { WorkingContext } = await load('memory/working-context.js');
const { Message, MessageRole } = await load('llm/utils/messages.js');
const { RAW_TRACES_ACTIVE_MEMORY_FILE_NAME } = await load('memory/store/memory-file-names.js');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'imp-probe-r6-'));
try {
  const store = new FileMemoryStore(root, 'probe-run', { agentRootSubdir: '' });
  const manager = new MemoryManager({ store });
  const turnId = manager.startTurn();
  manager.replaceWorkingContext(new WorkingContext([
    new Message(MessageRole.SYSTEM, { content: 'stable system prompt' }),
    new Message(MessageRole.USER, { content: 'interrupted user input' }),
  ]));
  manager.ingestUserMessage(new LLMUserMessage({ content: 'interrupted user input' }), turnId, 'LLMUserMessageReadyEvent', []);
  manager.ingestToolIntents([new ToolInvocation('read_file', { path: '/tmp/a.txt' }, 'call-default', turnId)], turnId);

  // 1. The manager's default source (no `source` option), a reason that is not a known interruption text.
  manager.finalizePendingToolCallsForTurn(turnId, 'agreement-test-stop', { appendToWorkingContext: false });
  // 2. What the runner passes (explicit source), for a second open call.
  manager.ingestToolIntents([new ToolInvocation('read_file', { path: '/tmp/b.txt' }, 'call-explicit', turnId)], turnId);
  manager.finalizePendingToolCallsForTurn(turnId, 'post_llm_interrupt', {
    source: 'AgentTurnInterruptedEvent',
    appendToWorkingContext: false,
  });
  // 3. The boundary note, as the runner appends it.
  manager.appendRawTrace({
    turnId,
    traceType: 'operation_boundary',
    content: manager.buildOperationBoundaryNote({ scope: { kind: 'agent_turn', id: turnId }, reason: 'post_llm_interrupt' }),
    sourceEvent: 'AgentTurnInterruptedEvent',
  });
  // 4. The reader: the next prompt must carry the note.
  await manager.projectWorkingContextForNextLlm({
    mode: 'llm_safe',
    fenceIncompleteToolProtocolScope: { kind: 'agent_turn', id: turnId },
    includeCommittedFacts: true,
  });

  const stored = fs.readFileSync(path.join(root, RAW_TRACES_ACTIVE_MEMORY_FILE_NAME), 'utf8').trim().split('\n');
  const mask = (text) => text.split(turnId).join('<TURN>');
  const maskedRecords = stored.map((line) => {
    const record = JSON.parse(mask(line));
    record.ts = '<TS>';
    // Ids embed the clock (13 digits) and, for user/assistant rows, a random UUID: mask both, nothing else.
    record.id = String(record.id)
      .replace(/\d{13}/g, '<MS>')
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, '<UUID>');
    return record;
  });
  const messages = manager.getWorkingContextMessages().map((message) => ({
    role: message.role,
    content: typeof message.content === 'string' ? mask(message.content) : message.content,
    tool_payload: message.tool_payload ? JSON.parse(mask(JSON.stringify(message.tool_payload))) : undefined,
  }));
  const noteFound = messages.some((message) =>
    typeof message.content === 'string' && message.content.includes('<TURN>') && message.content.includes('interrupted'));
  const out = JSON.stringify({ noteFound, records: maskedRecords, messages }, null, 2) + '\n';
  const sha = crypto.createHash('sha256').update(out).digest('hex');
  if (outFile) fs.writeFileSync(outFile, out);
  else process.stdout.write(out);
  process.stderr.write(`bytes=${Buffer.byteLength(out)} sha256=${sha} records=${maskedRecords.length} noteFound=${noteFound}\n`);
} finally {
  fs.rmSync(root, { recursive: true, force: true });
}
