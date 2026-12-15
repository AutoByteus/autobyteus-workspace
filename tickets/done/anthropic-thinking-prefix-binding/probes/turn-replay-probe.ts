// Probe (autobyteus-102): replay the shape of the failed turn through the product's own path
// (MemoryManager + LLMRequestAssembler + AnthropicLLM streaming) against the real API with the
// team's test key (never printed). Synthetic content only. Logs, per request: ok/error, the
// response's block types, and where thinking blocks sit in the rendered messages.
// Run: AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node <vite-node> turn-replay-probe.ts <outdir>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SRC = process.env.AB_SRC ?? '/home/autobyteus/workspace/autobyteus-workspace/autobyteus-ts/src';
const { AnthropicLLM } = await import(`${SRC}/llm/api/anthropic-llm.ts`);
const { anthropicSupportedModelDefinitions } = await import(`${SRC}/llm/anthropic-supported-model-definitions.ts`);
const { LLMModel } = await import(`${SRC}/llm/models.ts`);
const { LLMConfig } = await import(`${SRC}/llm/utils/llm-config.ts`);
const { LLMUserMessage } = await import(`${SRC}/llm/user-message.ts`);
const { LLMRequestAssembler } = await import(`${SRC}/agent/llm-request-assembler.ts`);
const { MemoryManager } = await import(`${SRC}/memory/memory-manager.ts`);
const { FileMemoryStore } = await import(`${SRC}/memory/store/file-store.ts`);
const { WorkingContextSnapshotStore } = await import(`${SRC}/memory/store/working-context-snapshot-store.ts`);
const { ToolInvocation } = await import(`${SRC}/agent/tool-invocation.ts`);
const { ToolResultEvent } = await import(`${SRC}/agent/events/agent-events.ts`);
const { CompleteResponse } = await import(`${SRC}/llm/utils/response-types.ts`);
const { AnthropicPromptRenderer } = await import(`${SRC}/llm/prompt-renderers/anthropic-prompt-renderer.ts`);
const { leadingSystemMessages } = await import(`${SRC}/llm/utils/messages.ts`);

const outDir = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ab102-probe-'));
fs.mkdirSync(outDir, { recursive: true });
const modelId = process.env.AB_MODEL ?? 'claude-sonnet-5-5';
const row = anthropicSupportedModelDefinitions.find((d: any) => d.value === modelId)!;
const llm = new AnthropicLLM(
  new LLMModel({ name: modelId, value: modelId, canonicalName: modelId, provider: row.provider, maxOutputTokens: 32000 }),
  new LLMConfig({ extraParams: { reasoning_effort: process.env.AB_EFFORT ?? 'medium' } }),
);
const IMG = '/tmp/ab102/img';
const SYSTEM = [
  'You are a careful operator agent. You work only through your tools.',
  ...Array.from({ length: 40 }, (_, i) => `Rule ${i + 1}: verify every step with a tool before you rely on it; keep answers short.`),
].join('\n');
const tools = [
  { name: 'run_bash', description: 'Run a shell command and return its output.',
    input_schema: { type: 'object', properties: { command: { type: 'string' } }, required: ['command'] } },
  { name: 'read_file', description: 'Read a file. An image file is returned to you as an image.',
    input_schema: { type: 'object', properties: { path: { type: 'string' } }, required: ['path'] } },
];
const TASK = process.env.AB_TASK ?? (
  `Eight image panels are in ${IMG} (panel1.png .. panel8.png). Each shows "Panel N: A x B". ` +
  'Process them in order, two panels per step: in each step call read_file on the two next panels in parallel. ' +
  'After each step, think carefully: compute A*B for each panel you just saw and keep a running total. ' +
  'At the start, call run_bash once with `ls` on the folder. At the end, answer with the total only.');

const dir = path.join(outDir, 'memory');
fs.mkdirSync(dir, { recursive: true });
let memory = new MemoryManager({ store: new FileMemoryStore(dir, 'agent_probe'),
  workingContextSnapshotStore: new WorkingContextSnapshotStore(dir, 'agent_probe') });
let assembler = new LLMRequestAssembler(memory, llm.model.multimodalCapabilities);
const renderer = new AnthropicPromptRenderer();
const log: any[] = [];
const say = (entry: any) => { log.push(entry); console.log(JSON.stringify(entry)); };

const { execFileSync } = await import('node:child_process');
const WORK = '/tmp/ab102/work';
fs.mkdirSync(WORK, { recursive: true });
const SHOT = /^cp \/tmp\/ab102\/img\/panel\d\.png \/tmp\/ab102\/work\/screen\.png$/;
const runBash = (command: string) => {
  const c = command.trim();
  if (SHOT.test(c)) { const [, from, to] = c.split(/\s+/); execFileSync('cp', [from!, to!]); return { exitCode: 0, stdout: '' }; }
  return { exitCode: 0, stdout: c.includes('ls') ? fs.readdirSync(IMG).join('\n') : 'ok' };
};

async function runTurn(task: string, maxRequests: number) {
  const turnId = memory.startTurn();
  const traceId = memory.ingestUserMessage(new LLMUserMessage({ content: task }), turnId, 'LLMUserMessageReadyEvent', []);
  let inputs: any[] = [{ message: new LLMUserMessage({ content: task }), rawTraceIds: [traceId] }];
  for (let k = 1; k <= maxRequests; k += 1) {
    assembler.prepareForRequest(tools, SYSTEM);
    const request = await assembler.assembleRequest(inputs, { turnId, requestId: `${turnId}:llm:${k}` }, tools);
    inputs = [];
    const outbound = request.outboundMessages;
    const remaining = outbound.slice(leadingSystemMessages(outbound).length);
    const rendered: any[] = await renderer.render(remaining);
    const thinkingAt = rendered.flatMap((m: any, i: number) => Array.isArray(m.content) && m.content.some((b: any) => b.type === 'thinking') ? [i] : []);
    let text = ''; let reasoning = ''; let native: any = null;
    try {
      for await (const chunk of llm.streamMessages(outbound, { tools }, { promptCacheScope: 'conversation' })) {
        text += chunk.content ?? ''; reasoning += chunk.reasoning ?? '';
        if (chunk.providerNativeAssistantTurn) native = chunk.providerNativeAssistantTurn;
      }
    } catch (error: any) {
      memory.restoreLlmRequestRecoverySnapshot(request.recoverySnapshot, { reason: 'probe: provider error', sourceEvent: 'LlmPhase.stream' });
      say({ turnId, request: k, ok: false, apiMessages: rendered.length, thinkingAt, error: String(error?.message ?? error).slice(0, 420) });
      return { failed: true, turnId };
    }
    const uses = (native?.blocks ?? []).filter((b: any) => b.type === 'tool_use');
    say({ turnId, request: k, ok: true, apiMessages: rendered.length, thinkingAt, blocks: (native?.blocks ?? []).map((b: any) => b.type), textOnly: !native });
    const invocations = uses.map((b: any) => new ToolInvocation(b.name, b.input, b.id, turnId));
    const response = new CompleteResponse({ content: text, reasoning: reasoning || null, providerNativeAssistantTurn: native });
    if (!invocations.length) {
      memory.ingestAssistantResponse(response, turnId, 'LlmPhase');
      memory.commitLlmRequestRecoverySnapshot(request.recoverySnapshot);
      return { failed: false, turnId };
    }
    memory.ingestAssistantToolResponse(response, invocations, turnId, 'LlmPhase');
    memory.commitLlmRequestRecoverySnapshot(request.recoverySnapshot);
    const images: string[] = [];
    const events = uses.map((b: any) => {
      if (b.name === 'read_file') {
        const p = String(b.input.path);
        if (p.endsWith('.png') && fs.existsSync(p)) images.push(p);
        return new ToolResultEvent('read_file', { uri: p, file_type: 'image' }, b.id, undefined, b.input, turnId);
      }
      return new ToolResultEvent('run_bash', runBash(String(b.input.command)), b.id, undefined, b.input, turnId);
    });
    memory.ingestToolResults(events, turnId);
    if (images.length) {
      const summary = `The read_file tool call completed successfully.\nAttached files:\n${images.map((p) => `- ${p}`).join('\n')}`;
      inputs = [{ message: new LLMUserMessage({ content: summary, image_urls: images }), rawTraceIds: [] }];
    }
  }
  return { failed: false, turnId };
}

const first = await runTurn(TASK, Number(process.env.AB_MAX ?? 10));
if (first.failed) {
  // The failure card's Continue: a new turn with the same text the product sends.
  const cont = await runTurn('Continue the task where it was left off.', 1);
  if (cont.failed && process.env.AB_RESTORE === '1') {
    const { WorkingContextSnapshotBootstrapper, WorkingContextSnapshotBootstrapOptions } = await import(`${SRC}/memory/restore/working-context-snapshot-bootstrapper.ts`);
    memory = new MemoryManager({ store: new FileMemoryStore(dir, 'agent_probe'), workingContextSnapshotStore: new WorkingContextSnapshotStore(dir, 'agent_probe') });
    new WorkingContextSnapshotBootstrapper().bootstrap(memory, SYSTEM, new WorkingContextSnapshotBootstrapOptions());
    assembler = new LLMRequestAssembler(memory, llm.model.multimodalCapabilities);
    say({ event: 'restored from the persisted snapshot' });
    await runTurn('Continue the task where it was left off.', 3);
  }
}
fs.writeFileSync(path.join(outDir, 'probe-log.json'), JSON.stringify({ at: new Date().toISOString(), modelId, log }, null, 2));
console.log('wrote', path.join(outDir, 'probe-log.json'));
