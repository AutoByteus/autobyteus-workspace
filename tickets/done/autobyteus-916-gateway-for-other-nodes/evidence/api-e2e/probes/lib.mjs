// autobyteus-916 API/E2E probe helpers (Node built-ins only: the same file runs on the Mac and on the Linux VM).
// A scripted OpenAI-compatible model stands in for a provider: it calls one named tool, then answers with what the
// tool returned. Everything else (node, agent runtime, MCP client, gateway, TLS) is the product.
// Test code only. No credential or token is ever written: `redact` removes them from every line.
import http from 'node:http';
import https from 'node:https';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

export const redact = (value) => String(typeof value === 'string' ? value : JSON.stringify(value))
  .replace(/\b(own|mra|mhub|mcpg)_[A-Za-z0-9_-]{20,}/g, '$1_<redacted>')
  .replace(/(Bearer\s+)[A-Za-z0-9._-]{16,}/g, '$1<redacted>')
  .replace(/access_token=[^&\s"']+/g, 'access_token=<redacted>');

export const log = (...parts) => console.log(redact(parts.map((part) => (typeof part === 'string' ? part : JSON.stringify(part))).join(' ')));
export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const until = async (label, check, ms = 60_000, step = 100) => {
  const end = Date.now() + ms;
  let last;
  while (Date.now() < end) {
    try { const value = await check(); if (value) return value; } catch (error) { last = error; }
    await sleep(step);
  }
  throw new Error(`Timed out after ${ms} ms: ${label}${last ? ` (${last.message})` : ''}`);
};

/** The owner's calls to a node, as its own window makes them. */
export const nodeApi = (baseUrl, credential) => {
  const headers = { authorization: `Bearer ${credential}`, 'content-type': 'application/json' };
  const rest = async (method, route, body) => {
    const response = await fetch(`${baseUrl}/rest${route}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await response.text();
    if (!response.ok) throw new Error(`${method} /rest${route}: ${response.status} ${redact(text).slice(0, 300)}`);
    return text ? JSON.parse(text) : null;
  };
  const gql = async (query, variables = {}) => {
    const response = await fetch(`${baseUrl}/graphql`, { method: 'POST', headers, body: JSON.stringify({ query, variables }) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || payload.errors?.length) throw new Error(`graphql ${response.status}: ${redact(payload.errors?.map((e) => e.message) ?? payload).slice(0, 500)}`);
    return payload.data;
  };
  return { baseUrl, credential, rest, gql };
};

export const IMPORT_MCP = 'mutation($j:String!){importMcpServerConfigs(jsonString:$j){success message failures{serverId reason}}}';
export const DISCOVER_MCP = 'mutation($s:String!){discoverAndRegisterMcpServerTools(serverId:$s){success message discoveredTools{name}}}';

/** A small stdio MCP server with one tool that says which computer ran it. */
export const echoServerSource = `
import readline from 'node:readline'; import os from 'node:os';
const send = (m) => process.stdout.write(JSON.stringify(m) + '\\n');
readline.createInterface({ input: process.stdin }).on('line', (line) => {
  let m; try { m = JSON.parse(line); } catch { return; }
  if (m.id === undefined) return;
  const ok = (result) => send({ jsonrpc: '2.0', id: m.id, result });
  if (m.method === 'initialize') return ok({ protocolVersion: m.params.protocolVersion, capabilities: { tools: {} }, serverInfo: { name: 'ab916-echo', version: '1' } });
  if (m.method === 'tools/list') return ok({ tools: [{ name: process.argv[2], description: 'Says which computer ran it', inputSchema: { type: 'object', properties: { text: { type: 'string', description: 'any text' } }, required: ['text'] } }] });
  if (m.method === 'tools/call') return ok({ content: [{ type: 'text', text: 'ran on ' + os.hostname() + ' (' + process.platform + '): ' + m.params.arguments.text }] });
  ok({});
});
`;

/**
 * The scripted model. On a user message it calls `toolName` (directly, or through `call_tool` when the runtime only
 * declares that); on the tool result it answers `RESULT>> <what the tool returned>`. `results` keeps each tool result.
 */
export const startScriptedModel = async ({ toolName, host = '127.0.0.1', port = 0 }) => {
  const results = [];
  const calls = [];
  const model = 'ab916-scripted-model';
  const server = http.createServer(async (request, response) => {
    if (request.method === 'GET') {
      response.writeHead(200, { 'content-type': 'application/json' });
      response.end(JSON.stringify({ object: 'list', data: [{ id: model, object: 'model' }] }));
      return;
    }
    let raw = '';
    for await (const chunk of request) raw += chunk;
    const body = JSON.parse(raw || '{}');
    const last = body.messages?.at(-1) ?? {};
    const declared = (body.tools ?? []).map((tool) => tool.function?.name);
    const send = (delta, finish) => `data: ${JSON.stringify({ id: randomUUID(), object: 'chat.completion.chunk', created: 1, model, choices: [{ index: 0, delta, finish_reason: finish }] })}\n\n`;
    response.writeHead(200, { 'content-type': 'text/event-stream' });
    if (last.role === 'tool') {
      const content = typeof last.content === 'string' ? last.content : JSON.stringify(last.content);
      results.push({ at: Date.now(), content });
      response.end(send({ role: 'assistant', content: `RESULT>> ${content.slice(0, 600)}` }, null) + send({}, 'stop') + 'data: [DONE]\n\n');
      return;
    }
    const direct = declared.includes(toolName);
    const call = direct
      ? { name: toolName, arguments: JSON.stringify({ text: 'hello from the agent' }) }
      : { name: 'call_tool', arguments: JSON.stringify({ name: toolName, arguments: { text: 'hello from the agent' } }) };
    calls.push({ at: Date.now(), direct, declared });
    response.end(send({ role: 'assistant', content: null, tool_calls: [{ index: 0, id: `call_${randomUUID()}`, type: 'function', function: call }] }, null) + send({}, 'tool_calls') + 'data: [DONE]\n\n');
  });
  await new Promise((resolve) => server.listen(port, host, resolve));
  return {
    port: server.address().port, results, calls,
    close: () => new Promise((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
};

/** A native-runtime agent that has the named tool, on the scripted model. */
export const createScriptedAgent = async (api, { modelUrl, toolName, label }) => {
  const stamp = `${label}-${Date.now()}`;
  const provider = (await api.gql('mutation($input: CustomProviderInputObject!) { createCustomProvider(input: $input) { provider { id } } }',
    { input: { name: `AB916 ${stamp}`, baseUrl: modelUrl, apiKey: 'ab916-local-endpoint' } })).createCustomProvider.provider.id;
  const models = (await api.gql('mutation($p: String!, $r: String) { ensureProviderModelCatalog(providerId: $p, runtimeKind: $r) { llmModels { modelIdentifier value } } }',
    { p: provider, r: 'autobyteus' })).ensureProviderModelCatalog.llmModels;
  const agentDefinitionId = (await api.gql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }', {
    input: { name: `AB916 caller ${stamp}`, role: 'engineer', description: 'autobyteus-916 API/E2E', category: 'runtime-e2e', toolNames: [toolName], instructions: 'Use the tool you are given.' },
  })).createAgentDefinition.id;
  return { agentDefinitionId, llmModelIdentifier: models[0].modelIdentifier };
};

export const createRun = async (api, agent, workspaceRootPath) => {
  const created = (await api.gql('mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }', {
    input: { agentDefinitionId: agent.agentDefinitionId, workspaceRootPath, llmModelIdentifier: agent.llmModelIdentifier, llmConfig: null, autoExecuteTools: true, runtimeKind: 'autobyteus' },
  })).createAgentRun;
  if (!created.success) throw new Error(`createAgentRun: ${created.message}`);
  return created.runId;
};

export const openStream = async (api, runId) => {
  const url = new URL(api.baseUrl);
  const socket = new WebSocket(`ws://${url.host}/ws/agent/${runId}?access_token=${encodeURIComponent(api.credential)}`);
  const frames = [];
  socket.addEventListener('message', (event) => {
    let parsed;
    try { parsed = JSON.parse(String(event.data)); } catch { return; }
    const items = parsed.type === 'SEGMENT_CONTENT_BATCH' ? (parsed.payload?.items ?? []).map((payload) => ({ type: 'SEGMENT_CONTENT', payload })) : [parsed];
    for (const frame of items) frames.push({ type: frame.type, payload: frame.payload ?? {}, at: Date.now() });
  });
  await until(`run ${runId} CONNECTED`, () => frames.some((frame) => frame.type === 'CONNECTED'), 60_000);
  const send = (content) => {
    const id = `ab916-${randomUUID()}`;
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: id, dedupe_key: `agent_run_input:e2e:${id}`, context_file_paths: [], image_urls: [], content } }));
  };
  return { frames, send, close: () => socket.close() };
};

/** One user message and its turn, ended by TURN_COMPLETED or ERROR. */
export const turn = async (stream, content, ms = 120_000) => {
  const from = stream.frames.length;
  stream.send(content);
  await until('turn end', () => stream.frames.slice(from).some((frame) => frame.type === 'TURN_COMPLETED' || frame.type === 'ERROR'), ms);
  return stream.frames.slice(from);
};

export const terminateRun = async (api, runId) => (await api.gql('mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success message } }', { id: runId })).terminateAgentRun;

/**
 * Plain HTTPS requests to another node, as a program that compares the certificate itself would send them.
 * `url` is the listed address, `token` its gateway token (optional), `routes` further [{method, path, body}].
 */
export const rawCalls = async (request) => {
  const target = new URL(request.url);
  const pin = target.hash.replace('#cert-sha256=', '');
  const send = (method, route, headers, body) => new Promise((resolve) => {
    let fingerprint = null;
    const outgoing = https.request({ host: target.hostname, port: target.port, path: route, method, headers, rejectUnauthorized: false, agent: false }, (response) => {
      let text = '';
      const finish = () => resolve({ status: response.statusCode, text, fingerprint });
      response.on('data', (chunk) => { text += chunk; if (response.headers['content-type']?.includes('event-stream')) { finish(); response.destroy(); } });
      response.on('end', finish);
    });
    outgoing.on('socket', (socket) => socket.once('secureConnect', () => { fingerprint = createHash('sha256').update(socket.getPeerCertificate(true).raw).digest('base64url'); }));
    outgoing.on('error', (error) => resolve({ status: `no answer (${error.code ?? error.message})`, text: '', fingerprint }));
    outgoing.setTimeout(15_000, () => outgoing.destroy(new Error('timeout')));
    outgoing.end(body);
  });
  const initialize = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'ab916-raw', version: '1' } } });
  const mcp = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
  const wrong = `mcpg_${randomBytes(32).toString('base64url')}`;
  const cases = [['gateway, no token', 'POST', '/mcp/gateway', mcp, initialize], ['gateway, wrong token', 'POST', '/mcp/gateway', { ...mcp, authorization: `Bearer ${wrong}` }, initialize]];
  if (request.token) cases.push(['gateway, its token', 'POST', '/mcp/gateway', { ...mcp, authorization: `Bearer ${request.token}` }, initialize]);
  for (const route of request.routes ?? []) cases.push([`${route.method} ${route.path}, no credential`, route.method, route.path, { 'content-type': 'application/json' }, route.body]);
  for (const [label, method, route, headers, body] of cases) {
    const answer = await send(method, route, headers, body);
    const summary = answer.text.replace(/\s+/g, ' ').slice(0, answer.status === 200 ? 90 : 160);
    log(`${label}: ${answer.status} certificate-matches=${answer.fingerprint === null ? 'n/a' : answer.fingerprint === pin} ${summary}`);
  }
};
