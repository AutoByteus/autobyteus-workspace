// AC-009. Run from a built autobyteus-ts with Node 22.23+ and a clean environment.
// --live requires AUTOBYTEUS_TEST_VAULT; --loopback uses an ephemeral local SDK endpoint and no vault.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { writeSyntheticPng } from './synthetic-png.ts';

const mode = process.argv[2];
assert(['--live', '--loopback'].includes(mode));
const live = mode === '--live';
if (live) assert(path.isAbsolute(process.env.AUTOBYTEUS_TEST_VAULT ?? ''), 'Set the test vault');
else assert(!process.env.AUTOBYTEUS_TEST_VAULT);

const model = 'gpt-5.4-mini';
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'openai-image-'));
const src = path.resolve('dist');
const digest = data => createHash('sha256').update(data).digest('hex');
const originalFetch = globalThis.fetch;
let receiver, received, sent, status, requests = 0;
let step = 'setup';
function imageBytes(body) {
  const images = body.input.flatMap(m => Array.isArray(m.content)
    ? m.content.filter(block => block.type === 'input_image') : []);
  assert.equal(images.length, 1);
  const prefix = 'data:image/png;base64,';
  assert(images[0].image_url.startsWith(prefix));
  return Buffer.from(images[0].image_url.slice(prefix.length), 'base64');
}

try {
  const { LLMFactory } = await import(src + '/llm/llm-factory.js');
  const { LLMRequestAssembler } = await import(src + '/agent/llm-request-assembler.js');
  const { LLMUserMessage } = await import(src + '/llm/user-message.js');
  const { MemoryManager } = await import(src + '/memory/memory-manager.js');
  const { FileMemoryStore } = await import(src + '/memory/store/file-store.js');
  const { WorkingContextSnapshotStore } = await import(src + '/memory/store/working-context-snapshot-store.js');
  const file = writeSyntheticPng(path.join(stage, 'image.png'), 1440, 3200).file;
  const original = fs.readFileSync(file);
  assert(original.readUInt32BE(20) > 3000);

  let resolver, endpoint;
  if (!live) {
    const { SecretValue } = await import(src + '/secrets/secret-value.js');
    resolver = { resolve: async () => SecretValue.fromString('synthetic-placeholder') };
    receiver = http.createServer(async (req, res) => {
      try {
        const parts = [];
        for await (const part of req) parts.push(part);
        received = imageBytes(JSON.parse(Buffer.concat(parts)));
        res.writeHead(200, { 'content-type': 'text/event-stream' });
        for (const event of [{ type: 'response.output_text.delta', delta: 'OK' },
          { type: 'response.completed', response: { status: 'completed', output: [] } }]) {
          res.write('event: ' + event.type + '\ndata: ' + JSON.stringify(event) + '\n\n');
        }
        res.end();
      } catch { res.destroy(); }
    });
    await new Promise(resolve => receiver.listen(0, '127.0.0.1', resolve));
    endpoint = { baseUrl: 'http://127.0.0.1:' + receiver.address().port };
  }
  // Inspect the SDK's serialized image, never headers. No retry, redirect or alternate destination.
  globalThis.fetch = async (url, init) => {
    step = 'wire assertions';
    assert.equal(++requests, 1);
    assert.equal(String(url), (endpoint?.baseUrl ?? 'https://api.openai.com') + '/v1/responses');
    assert.equal(init.method, 'POST');
    const body = JSON.parse(init.body);
    assert.equal(body.model, model);
    assert.equal(body.max_output_tokens, 64);
    sent = imageBytes(body);
    assert.equal(digest(sent), digest(original));
    assert(sent.equals(original));
    step = 'response';
    const response = await originalFetch(url, { ...init, redirect: 'error' });
    status = response.status;
    return response;
  };
  const llm = await LLMFactory.createLLM(model, { reasoning_effort: 'none' }, resolver, undefined, endpoint);
  const memory = new MemoryManager({
    store: new FileMemoryStore(stage, 'probe'),
    workingContextSnapshotStore: new WorkingContextSnapshotStore(stage, 'probe')
  });
  const assembler = new LLMRequestAssembler(memory, llm.model);
  const turnId = memory.startTurn();
  const message = new LLMUserMessage({ content: 'Reply only OK.', image_urls: [file] });
  const trace = memory.ingestUserMessage(message, turnId, 'LLMUserMessageReadyEvent', []);
  assembler.prepareForRequest([], 'Reply in one word.');
  const request = await assembler.assembleRequest([{ message, rawTraceIds: [trace] }],
    { turnId, requestId: turnId + ':llm:1' }, []);
  step = 'SDK stream';
  let reply = '';
  for await (const chunk of llm.streamMessages(request.outboundMessages, {},
    { maxOutputTokens: 64, retryMode: 'single_attempt', signal: AbortSignal.timeout(60000) })) {
    reply += chunk.content ?? '';
  }
  step = 'acceptance';
  assert.equal(requests, 1);
  assert.equal(status, 200);
  assert(reply.trim());
  if (!live) assert(received.equals(original));
  console.log('PASS', { mode, model, requests, status, replyChars: reply.length, png: '1440x3200',
    original: digest(original), wire: digest(sent), loopback: received && digest(received) });
} catch {
  // A raw SDK failure may contain sensitive fields.
  console.error('FAIL', { mode, model, step, requests, status });
  process.exitCode = 1;
} finally {
  globalThis.fetch = originalFetch;
  receiver?.close();
  fs.rmSync(stage, { recursive: true, force: true });
}
