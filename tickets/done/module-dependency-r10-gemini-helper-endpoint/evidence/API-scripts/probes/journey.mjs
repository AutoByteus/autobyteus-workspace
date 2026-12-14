// Real-SDK journey: the built core (dist), the real helper and the real @google/genai over real HTTP to a loopback relay.
// env: DIST (absolute path of an autobyteus-ts build output inside the clone), SHAPE (head|base: how a transport is spelled for a direct helper call), ONLY (comma list of scenario ids, optional)
import http from 'node:http';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
const DIST = process.env.DIST; const SHAPE = process.env.SHAPE; const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;
const imp = (p) => import(pathToFileURL(`${DIST}/${p}`).href);
const { GeminiLLM } = await imp('llm/api/gemini-llm.js');
const { LLMModel } = await imp('llm/models.js');
const { LLMProvider } = await imp('llm/providers.js');
const { LLMConfig } = await imp('llm/utils/llm-config.js');
const { Message, MessageRole } = await imp('llm/utils/messages.js');
const { SecretValue } = await imp('secrets/secret-value.js');
const { initializeGeminiClientWithRuntime } = await imp('utils/gemini-helper.js');
const sdkVersion = JSON.parse(fs.readFileSync(`${DIST}/../node_modules/@google/genai/package.json`, 'utf8')).version;

const log = []; let mode = 'ok';
const server = http.createServer((req, res) => {
  const chunks = []; req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    log.push({ method: req.method, url: req.url, key: req.headers['x-goog-api-key'] ?? null, auth: req.headers.authorization ?? null, body: Buffer.concat(chunks).length });
    if (mode === '503') { res.writeHead(503, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: { code: 503, message: 'synthetic overload', status: 'UNAVAILABLE' } })); return; }
    const body = { candidates: [{ content: { role: 'model', parts: [{ text: 'relay says hi' }] }, finishReason: 'STOP', index: 0 }], usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 3, totalTokenCount: 6 } };
    if (req.url.includes(':streamGenerateContent')) { res.writeHead(200, { 'content-type': 'text/event-stream' }); res.write('data: ' + JSON.stringify(body) + '\n\n'); res.end(); return; }
    res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(body));
  });
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const RELAY = `http://127.0.0.1:${port}/relay/gemini`, ENVBASE = `http://127.0.0.1:${port}/envbase`, VTXENV = `http://127.0.0.1:${port}/vtxenv`;
console.log(`INFO node ${process.version}; @google/genai ${sdkVersion}; shape ${SHAPE}; dist ${DIST.split('/').slice(-2).join('/')}; relay on loopback, port not recorded`);

const model = new LLMModel({ name: 'journey-model', value: 'journey-model', canonicalName: 'journey-model', provider: LLMProvider.GEMINI });
const msgs = [new Message(MessageRole.USER, { content: 'Synthetic journey message.' })];
const KEYS = { geminiAiStudioApiKey: 'synthetic-ai-studio-key', geminiVertexExpressApiKey: 'synthetic-vertex-express-key' };
const spy = () => { const calls = []; return { calls, async resolve(provider, slot = 'apiKey') { calls.push(`${provider}:${slot}`); const v = KEYS[slot]; if (v === undefined) throw new Error('SYNTHETIC_API_KEY_MISSING'); return SecretValue.fromString(v); } }; };
const llmFor = (runtime, endpoint, resolver) => new GeminiLLM(model, new LLMConfig({ maxTokens: 50 }), resolver, async () => runtime, endpoint);
const AI = { kind: 'aiStudio' }, VX = { kind: 'vertexExpress' }, VP = { kind: 'vertexProject', project: 'synthetic-project', location: 'synthetic-location' }, UN = { kind: 'unconfigured' };
const transportFor = (singleAttempt, base) => SHAPE === 'head' ? { singleAttempt, ...(base === undefined ? {} : { baseUrl: base }) } : { singleAttempt, ...(base === undefined ? {} : { endpoint: { baseUrl: base } }) };
const obs = (sc, k, v) => console.log(`OBS ${sc} | ${k} = ${v}`);
const reqs = (sc) => { obs(sc, 'relay requests', log.length); log.forEach((r, i) => { obs(sc, `request ${i + 1}`, `${r.method} ${r.url}`); obs(sc, `request ${i + 1} x-goog-api-key`, r.key); obs(sc, `request ${i + 1} authorization`, r.auth); }); };
const sdkOpts = (client) => { try { const o = client.apiClient.clientOptions.httpOptions ?? {}; return JSON.stringify({ baseUrl: o.baseUrl ?? null, retryOptions: o.retryOptions ?? null }).split(String(port)).join('<port>'); } catch (e) { return `unreadable: ${e.message}`; } };
const errOf = (e) => `${e?.constructor?.name}: ${String(e?.message).split('\n')[0].slice(0, 90)}`;
const scenarios = {
  async S1() { const r = await llmFor(AI, { baseUrl: RELAY }, spy()).sendMessages(msgs); obs('S1', 'content', r.content); reqs('S1'); },
  async S2() { let t = ''; for await (const c of llmFor(AI, { baseUrl: RELAY }, spy()).streamMessages(msgs)) t += c.content ?? ''; obs('S2', 'streamed text', t); reqs('S2'); },
  async S3() { for (const [n, b] of [['one trailing slash', `${RELAY}/`], ['two trailing slashes', `${RELAY}//`]]) { log.length = 0; await llmFor(AI, { baseUrl: b }, spy()).sendMessages(msgs); obs('S3', n, log.map((r) => r.url).join(' ')); } },
  async S4() {
    mode = '503';
    for (const [n, fn] of [['send', (l) => l.sendMessages(msgs, {}, { retryMode: 'single_attempt' })], ['stream', async (l) => { for await (const _ of l.streamMessages(msgs, {}, { retryMode: 'single_attempt' })) { /* drain */ } }]]) {
      log.length = 0; let e = null; try { await fn(llmFor(AI, { baseUrl: RELAY }, spy())); } catch (x) { e = x; }
      obs('S4', `${n} single_attempt on 503: rejected`, e ? 'yes' : 'no'); obs('S4', `${n} single_attempt on 503: relay requests`, log.length);
    }
    mode = 'ok';
  },
  async S4b() { mode = '503'; log.length = 0; const t0 = Date.now(); let e = null; try { await llmFor(AI, { baseUrl: RELAY }, spy()).sendMessages(msgs); } catch (x) { e = x; } console.log(`INFO S4b default retry took ${Math.round((Date.now() - t0) / 1000)} s`); obs('S4b', 'default (no retryMode) on 503: rejected', e ? 'yes' : 'no'); obs('S4b', 'default (no retryMode) on 503: relay requests', log.length); mode = 'ok'; },
  async S5() {
    for (const single of [true, false]) {
      log.length = 0; const r = spy(); const { client, runtimeInfo } = await initializeGeminiClientWithRuntime(AI, r, transportFor(single, RELAY));
      obs('S5', `helper singleAttempt=${single}: runtimeInfo`, JSON.stringify(runtimeInfo)); obs('S5', `helper singleAttempt=${single}: key slots resolved`, r.calls.join(','));
      obs('S5', `helper singleAttempt=${single}: the real SDK client's httpOptions`, sdkOpts(client));
      const ok = await client.models.generateContent({ model: 'journey-model', contents: 'hi' }); obs('S5', `helper singleAttempt=${single}: 200 request`, log.map((x) => `${x.method} ${x.url}`).join(' ') + ` -> ${ok.text}`);
      mode = '503'; log.length = 0; const t0 = Date.now(); let e = null; try { await client.models.generateContent({ model: 'journey-model', contents: 'hi' }); } catch (x) { e = x; }
      console.log(`INFO S5 singleAttempt=${single} 503 took ${Math.round((Date.now() - t0) / 1000)} s`); obs('S5', `helper singleAttempt=${single} on 503 (no request-level pin): rejected`, e ? 'yes' : 'no'); obs('S5', `helper singleAttempt=${single} on 503 (no request-level pin): relay requests`, log.length); mode = 'ok';
    }
  },
  async S12() {
    for (const [n, rt, ep] of [['AI Studio + endpoint', AI, { baseUrl: RELAY }], ['AI Studio + endpoint with a trailing slash', AI, { baseUrl: `${RELAY}/` }], ['AI Studio, no endpoint', AI, undefined], ['Vertex Express, no endpoint', VX, undefined], ['Vertex Project, no endpoint', VP, undefined]]) {
      const l = llmFor(rt, ep, spy());
      const a = await l.initializeClient(true); const b = await l.initializeClient(false);
      obs('S12', `${n}: GeminiLLM single-attempt client, SDK httpOptions`, sdkOpts(a.client)); obs('S12', `${n}: GeminiLLM default client, SDK httpOptions`, sdkOpts(b.client)); obs('S12', `${n}: runtimeInfo`, JSON.stringify(b.runtimeInfo));
      const c = a.client.apiClient.clientOptions; obs('S12', `${n}: SDK client mode`, `vertexai=${c.vertexai ?? false} project=${c.project ?? null} location=${c.location ?? null}`);
    }
  },
  async S6() { process.env.GOOGLE_GEMINI_BASE_URL = ENVBASE; try { await llmFor(AI, undefined, spy()).sendMessages(msgs); } finally { delete process.env.GOOGLE_GEMINI_BASE_URL; } reqs('S6'); },
  async S7() { process.env.GOOGLE_GEMINI_BASE_URL = ENVBASE; try { await llmFor(AI, { baseUrl: '' }, spy()).sendMessages(msgs); } finally { delete process.env.GOOGLE_GEMINI_BASE_URL; } reqs('S7'); },
  async S8() {
    for (const [n, rt] of [['Vertex Express', VX], ['Vertex Project', VP], ['unconfigured', UN]]) for (const [en, ep] of [['relay base', { baseUrl: RELAY }], ['empty base', { baseUrl: '' }]]) {
      log.length = 0; const r = spy(); let e = null; try { await llmFor(rt, ep, r).sendMessages(msgs); } catch (x) { e = x; }
      obs('S8', `${n} + ${en}`, `${e ? errOf(e) : 'NO ERROR'}; key slots resolved: [${r.calls.join(',')}]; relay requests: ${log.length}`);
    }
  },
  async S9() { process.env.GOOGLE_VERTEX_BASE_URL = VTXENV; const r = spy(); try { const x = await llmFor(VX, undefined, r).sendMessages(msgs); obs('S9', 'content', x.content); } finally { delete process.env.GOOGLE_VERTEX_BASE_URL; } obs('S9', 'key slots resolved', r.calls.join(',')); reqs('S9'); },
  async S10() { process.env.GOOGLE_GEMINI_BASE_URL = ENVBASE; try { const r = spy(); const { client } = await initializeGeminiClientWithRuntime(AI, r); const ok = await client.models.generateContent({ model: 'journey-model', contents: 'hi' }); obs('S10', 'content', ok.text); obs('S10', 'key slots resolved', r.calls.join(',')); } finally { delete process.env.GOOGLE_GEMINI_BASE_URL; } reqs('S10'); },
  async S11() { process.env.GOOGLE_VERTEX_BASE_URL = VTXENV; try { const { client } = await initializeGeminiClientWithRuntime(VX, spy(), transportFor(true, undefined)); mode = '503'; log.length = 0; let e = null; try { await client.models.generateContent({ model: 'journey-model', contents: 'hi' }); } catch (x) { e = x; } obs('S11', 'Vertex Express, single attempt, no base URL, on 503: rejected', e ? 'yes' : 'no'); obs('S11', 'Vertex Express, single attempt, no base URL, on 503: relay requests', log.length); mode = 'ok'; } finally { delete process.env.GOOGLE_VERTEX_BASE_URL; } },
};
for (const [id, fn] of Object.entries(scenarios)) {
  if (ONLY && !ONLY.includes(id)) continue;
  log.length = 0; mode = 'ok'; console.log(`## ${id}`);
  try { await fn(); } catch (e) { obs(id, 'SCENARIO ERROR', errOf(e)); }
}
server.close(); console.log('INFO done');
process.exit(0);
