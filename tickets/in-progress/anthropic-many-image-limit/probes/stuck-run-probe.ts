// Probe (autobyteus-127): a long native-runtime history with many images, a few of them over 3000 px, sent
// through the product path (MemoryManager + LLMRequestAssembler + AnthropicLLM streaming) with the team's test
// key (never printed). Synthetic images only; the history is built without model calls (synthetic assistant
// turns), then ONE real request is sent, then the failure card's Continue ("Continue the task where it was left
// off.") as a new turn. The run's memory folder is kept: it is "a history built like the founder's" for the
// recovery check (copy it, then run this probe with AB_ONLY_CONTINUE=1 on the copy).
// Run from autobyteus-ts:
//   AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault node <vite-node.mjs> <this file> <outdir>
//   AB_ONLY_CONTINUE=1 ... <this file> <outdir of a copy>     (restore the stored history, then Continue)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { writeSyntheticPng } from './synthetic-png.ts';

const SRC = process.env.AB_SRC ?? path.resolve('src');
const { AnthropicLLM } = await import(`${SRC}/llm/api/anthropic-llm.ts`);
const { anthropicSupportedModelDefinitions } = await import(`${SRC}/llm/anthropic-supported-model-definitions.ts`);
const { LLMModel } = await import(`${SRC}/llm/models.ts`);
const { LLMConfig } = await import(`${SRC}/llm/utils/llm-config.ts`);
const { LLMUserMessage } = await import(`${SRC}/llm/user-message.ts`);
const { LLMRequestAssembler } = await import(`${SRC}/agent/llm-request-assembler.ts`);
const { MemoryManager } = await import(`${SRC}/memory/memory-manager.ts`);
const { FileMemoryStore } = await import(`${SRC}/memory/store/file-store.ts`);
const { WorkingContextSnapshotStore } = await import(`${SRC}/memory/store/working-context-snapshot-store.ts`);
const { WorkingContextSnapshotBootstrapper, WorkingContextSnapshotBootstrapOptions } =
  await import(`${SRC}/memory/restore/working-context-snapshot-bootstrapper.ts`);
const { CompleteResponse } = await import(`${SRC}/llm/utils/response-types.ts`);

const outDir = process.argv[2] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ab127-stuck-'));
fs.mkdirSync(outDir, { recursive: true });
const modelId = process.env.AB_MODEL ?? 'claude-sonnet-5-5';
const row = anthropicSupportedModelDefinitions.find((d: any) => d.value === modelId)!;
const llm = new AnthropicLLM(
  new LLMModel({ name: modelId, value: modelId, canonicalName: modelId, provider: row.provider, maxOutputTokens: 512 }),
  new LLMConfig({ extraParams: { thinking_enabled: false } }),
);
const SYSTEM = 'You are a marketing content agent in a probe. Keep every answer to one short sentence.';
const memoryDir = path.join(outDir, 'memory');
const imgDir = path.join(outDir, 'workspace-images');
fs.mkdirSync(memoryDir, { recursive: true });
fs.mkdirSync(imgDir, { recursive: true });

const openMemory = () => new MemoryManager({
  store: new FileMemoryStore(memoryDir, 'agent_probe'),
  workingContextSnapshotStore: new WorkingContextSnapshotStore(memoryDir, 'agent_probe'),
});
let memory = openMemory();
let assembler = new LLMRequestAssembler(memory, llm.model.multimodalCapabilities);
const log: any[] = [];
const say = (entry: any) => { log.push(entry); console.log(JSON.stringify(entry)); };

/** One turn: the input (optionally with images) and, for a synthetic turn, a canned reply instead of a model call. */
async function turn(text: string, images: string[], real: boolean) {
  const turnId = memory.startTurn();
  const message = new LLMUserMessage({ content: text, image_urls: images.length ? images : undefined });
  const traceId = memory.ingestUserMessage(message, turnId, 'LLMUserMessageReadyEvent', []);
  assembler.prepareForRequest([], SYSTEM);
  const request = await assembler.assembleRequest([{ message, rawTraceIds: [traceId] }], { turnId, requestId: `${turnId}:llm:1` }, []);
  const imageCount = request.outboundMessages.reduce((n: number, m: any) => n + m.image_urls.length, 0);
  if (!real) {
    memory.ingestAssistantResponse(new CompleteResponse({ content: 'Noted.', usage: null }), turnId, 'LlmPhase');
    memory.commitLlmRequestRecoverySnapshot(request.recoverySnapshot);
    return { ok: true, imageCount };
  }
  let reply = '';
  try {
    for await (const chunk of llm.streamMessages(request.outboundMessages, {}, { promptCacheScope: 'conversation' })) reply += chunk.content ?? '';
  } catch (error: any) {
    // The product's rollback for a non-size failure: the turn's own media is dropped, the history stays.
    memory.restoreLlmRequestRecoverySnapshot(request.recoverySnapshot, { reason: 'probe: provider error', sourceEvent: 'LlmPhase.stream' });
    const failure = String(error?.message ?? error);
    say({ input: text, ok: false, imageCount, messages: request.outboundMessages.length,
      error: failure.replace(/req_[A-Za-z0-9]+/g, 'req_…').slice(0, 700) });
    return { ok: false, imageCount };
  }
  memory.ingestAssistantResponse(new CompleteResponse({ content: reply, usage: null }), turnId, 'LlmPhase');
  memory.commitLlmRequestRecoverySnapshot(request.recoverySnapshot);
  say({ input: text, ok: true, imageCount, messages: request.outboundMessages.length, reply: reply.slice(0, 80) });
  return { ok: true, imageCount };
}

if (process.env.AB_ONLY_CONTINUE !== '1') {
  // 30 turns with an image each; turns 6, 9, 12 and 25 carry phone-photo sizes over 3000 px (the founder's paths
  // were messages 59, 62, 65, 129, 365, 377 of a longer history; the shape is what matters: > 20 images, some > 3000).
  const large: Record<number, [number, number]> = { 6: [3024, 4032], 9: [4032, 3024], 12: [1440, 3200], 25: [3264, 2448] };
  for (let i = 1; i <= 30; i += 1) {
    const [w, h] = large[i] ?? [1236, 2750]; // a phone screenshot, as in the Task's attachments
    const file = writeSyntheticPng(path.join(imgDir, `image-${i}.png`), w, h, 'gradient', i).file;
    await turn(`Here is picture ${i} for the campaign.`, [file], false);
  }
  say({ event: 'history built', turns: 30, images: 30, over3000: Object.keys(large).length });
  // The next request of the run: it now holds 31 images (a new one at the end, as read_file attaches one).
  const last = writeSyntheticPng(path.join(imgDir, 'image-31.png'), 3024, 4032, 'gradient', 31).file;
  await turn('Here is picture 31. Describe the campaign style in one sentence.', [last], true);
  // The failure card's Continue: a new turn with this exact text, no media.
  await turn('Continue the task where it was left off.', [], true);
} else {
  // Recovery on a COPY of a stuck history: restore it from disk as a restart does, then Continue.
  memory = openMemory();
  new WorkingContextSnapshotBootstrapper().bootstrap(memory, SYSTEM, new WorkingContextSnapshotBootstrapOptions());
  assembler = new LLMRequestAssembler(memory, llm.model.multimodalCapabilities);
  say({ event: 'restored from the stored snapshot', messages: memory.getWorkingContextMessages().length });
  await turn('Continue the task where it was left off.', [], true);
}
fs.writeFileSync(path.join(outDir, 'stuck-run-probe.json'),
  JSON.stringify({ at: new Date().toISOString(), modelId, log }, null, 2));
console.log('wrote', path.join(outDir, 'stuck-run-probe.json'));
