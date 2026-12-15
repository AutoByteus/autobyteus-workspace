import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApplicationAgentConversationError,
  ApplicationAgentTargetError,
  createApplicationClient,
  createApplicationBackendMountTransport,
} from '../dist/index.js';
import { AgentChatModel, historyToItems, defaultErrorDescription } from '../dist/agent-chat/agent-chat-model.js';
import { AGENT_CHAT_STYLES } from '../dist/agent-chat/agent-chat-styles.js';

const response = (status, body) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => 'application/json' } });
const PAGE = {
  address: { bindingId: 'b1', memberAddress: null },
  entries: [
    { kind: 'USER_MESSAGE', entryId: 'e1', turnId: 't1', at: '2026-12-12T09:00:01.000Z', text: "The user's request: cal.com" },
    { kind: 'TOOL_CALL', entryId: 'e2', turnId: 't1', at: null, invocationId: 'c1', toolName: 'search_tavily', arguments: { query: 'q' }, outcome: 'SUCCEEDED', error: null },
    { kind: 'TOOL_CALL', entryId: 'e3', turnId: 't1', at: null, invocationId: 'c2', toolName: 'submit_leads', arguments: null, outcome: 'FAILED', error: 'NOT_RUNNING' },
    { kind: 'AGENT_TEXT', entryId: 'e4', turnId: 't1', at: '2026-12-12T09:03:00.000Z', text: 'Found 8 leads' },
    { kind: 'TURN_FAILURE', entryId: 'f1', turnId: 't2', at: '2026-12-12T09:05:00.000Z', message: "Codex isn't signed in." },
  ],
  earlier: 'cursor-1',
  working: false,
  ended: true,
};

const clientWith = (fetchImpl) => {
  const calls = [];
  const transport = createApplicationBackendMountTransport({
    backendBaseUrl: 'http://node/rest/application-pages/app/tok/backend',
    backendNotificationsUrl: null,
    backendWebSocketBaseUrl: null,
    agentCommunicationWebSocketBaseUrl: 'ws://node/ws/application-pages/app/tok/agent-communication',
    fetchImpl: async (input, init) => { calls.push({ input, method: init?.method }); return fetchImpl(input, init); },
  });
  return { client: createApplicationClient({ applicationId: 'app', transport }), calls };
};

test('readConversation, reopen and interrupt use the page routes beside the page base (autobyteus-789)', async () => {
  const { client, calls } = clientWith(async (url) => response(200, url.includes('/reopen') ? { status: 'ATTACHED' } : url.includes('/interrupt') ? {} : PAGE));
  const address = { bindingId: 'b 1', memberAddress: '/lead' };
  assert.deepEqual(await client.agentCommunication.readConversation(address, { before: 'c/1' }), PAGE);
  assert.deepEqual(await client.agentCommunication.reopen(address), { status: 'ATTACHED' });
  await client.agentCommunication.interrupt(address);
  assert.deepEqual(calls, [
    { input: 'http://node/rest/application-pages/app/tok/agent-conversations/b%201?member=%2Flead&before=c%2F1&version=2', method: 'GET' },
    { input: 'http://node/rest/application-pages/app/tok/agent-conversations/b%201/reopen?member=%2Flead', method: 'POST' },
    { input: 'http://node/rest/application-pages/app/tok/agent-conversations/b%201/interrupt?member=%2Flead', method: 'POST' },
  ]);
});

test('a refusal keeps its code and the node reason; an answer outside the contract is refused', async () => {
  const refused = clientWith(async () => response(409, { code: 'RUN_NOT_RESTORED', message: "Codex isn't signed in." })).client;
  await assert.rejects(refused.agentCommunication.reopen({ bindingId: 'b1', memberAddress: null }), (error) => {
    assert.ok(error instanceof ApplicationAgentTargetError);
    assert.equal(error.code, 'RUN_NOT_RESTORED');
    assert.equal(error.message, "Codex isn't signed in.");
    return true;
  });
  const expired = clientWith(async () => response(409, { code: 'HISTORY_PAGE_EXPIRED', message: 'changed' })).client;
  await assert.rejects(expired.agentCommunication.readConversation({ bindingId: 'b1', memberAddress: null }, { before: 'x' }),
    (error) => error instanceof ApplicationAgentConversationError && error.code === 'HISTORY_PAGE_EXPIRED');
  const malformed = clientWith(async () => response(200, { ...PAGE, entries: [{ kind: 'REASONING' }] })).client;
  await assert.rejects(malformed.agentCommunication.readConversation({ bindingId: 'b1', memberAddress: null }),
    (error) => error instanceof ApplicationAgentConversationError && error.code === null);
});

const presenters = {
  describeStep: ({ toolName, arguments: args }) => (args?.query ? `Searching “${args.query}”` : toolName),
  presentUserMessage: ({ text, isFirst }) => (isFirst ? text.replace("The user's request: ", '') : text),
  describeError: defaultErrorDescription,
};

test('history becomes chat items: the first message presented, one folded activity per turn, a failed turn with Try again', () => {
  const items = historyToItems(PAGE.entries, presenters, true);
  assert.deepEqual(items.map((item) => item.kind), ['user', 'activity', 'agent', 'error']);
  assert.equal(items[0].text, 'cal.com');
  assert.deepEqual(items[1].steps, [
    { id: 'c1', label: 'Searching “q”', state: 'done' },
    { id: 'c2', label: 'submit_leads', state: 'failed' },
  ]);
  assert.deepEqual([items[3].title, items[3].reason, items[3].retry], ["The agent couldn't finish", "Codex isn't signed in.", 'cal.com']);
  assert.equal(historyToItems(PAGE.entries, presenters, false)[0].text, "The user's request: cal.com");
});

test('a live turn streams, shows steps, and the settle replaces it with the stored turn, keeping notes and later turns', () => {
  const model = new AgentChatModel(presenters);
  model.settle(PAGE.entries.slice(0, 4), true, 0);
  const pending = model.addPendingMessage('Find 5 more');
  assert.equal(pending.queued, false);
  model.apply({ type: 'TURN_STARTED' });
  assert.equal(model.working, true);
  model.apply({ type: 'TOOL_STARTED', invocationId: 'c9', toolName: 'search_tavily', arguments: { query: 'more' } });
  assert.equal(model.currentStep(), 'Searching “more”');
  model.apply({ type: 'TOOL_FINISHED', invocationId: 'c9', toolName: 'search_tavily', outcome: 'SUCCEEDED', error: null });
  model.addLocal({ kind: 'note', text: '2 new leads added', action: null });
  model.apply({ type: 'TEXT_DELTA', delta: 'Added ' });
  model.apply({ type: 'TEXT_DELTA', delta: 'two.' });
  assert.equal(model.currentStep(), 'Writing…');
  assert.equal(model.apply({ type: 'TURN_COMPLETED' }), 'turn_ended');
  assert.equal(model.working, false);
  const stored = [
    ...PAGE.entries.slice(0, 4),
    { kind: 'USER_MESSAGE', entryId: 'e5', turnId: 't3', at: '2099-01-01T00:00:00.000Z', text: 'Find 5 more' },
    { kind: 'TOOL_CALL', entryId: 'e6', turnId: 't3', at: null, invocationId: 'c9', toolName: 'search_tavily', arguments: { query: 'more' }, outcome: 'SUCCEEDED', error: null },
    { kind: 'AGENT_TEXT', entryId: 'e7', turnId: 't3', at: '2099-01-01T00:01:00.000Z', text: 'Added two.' },
  ];
  model.settle(stored, true, model.turn);
  assert.deepEqual(model.items.map((item) => `${item.from}:${item.kind}`),
    ['history:user', 'history:activity', 'history:agent', 'history:user', 'history:activity', 'local:note', 'history:agent']);
});

test('a note that arrives while the reply streams does not cut the reply in two', () => {
  const model = new AgentChatModel(presenters);
  model.apply({ type: 'TURN_STARTED' });
  model.apply({ type: 'TEXT_DELTA', delta: 'I added ' });
  model.addLocal({ kind: 'note', text: '2 new leads added', action: null });
  model.apply({ type: 'TEXT_DELTA', delta: 'two posts.' });
  assert.deepEqual(model.items.map((item) => `${item.from}:${item.kind}`), ['live:agent', 'local:note']);
  assert.equal(model.items[0].text, 'I added two posts.');
});

test('a message sent while the agent works waits, and a stop ends running steps with the Stopped line', () => {
  const model = new AgentChatModel(presenters);
  model.apply({ type: 'TURN_STARTED' });
  model.apply({ type: 'TOOL_STARTED', invocationId: 'c1', toolName: 'rank_leads', arguments: null });
  const queued = model.addPendingMessage('newest first');
  assert.equal(queued.queued, true);
  assert.equal(model.apply({ type: 'TURN_INTERRUPTED' }), 'turn_ended');
  assert.equal(model.items.find((item) => item.kind === 'activity').steps[0].state, 'failed');
  assert.equal(model.items.at(-1).kind, 'stopped');
  model.settle([], true, model.turn);
  assert.deepEqual(model.items.map((item) => `${item.from}:${item.kind}`), ['pending:user', 'local:stopped']);
});

test('a live error is the turn\'s end and shows in the turn until the stored TURN_FAILURE replaces it', () => {
  const model = new AgentChatModel(presenters);
  model.addPendingMessage('go on');
  model.apply({ type: 'TURN_STARTED' });
  model.apply({ type: 'TOOL_STARTED', invocationId: 'i1', toolName: 'search_web', arguments: null });
  assert.equal(model.apply({ type: 'ERROR', message: 'Tavily refused the key.' }), 'turn_ended');
  assert.deepEqual([model.items.at(-1).kind, model.items.at(-1).retry, model.working], ['error', 'go on', false]);
  assert.equal(model.items.find((item) => item.kind === 'activity').steps[0].state, 'failed');
  model.settle([
    { kind: 'USER_MESSAGE', entryId: 'u', turnId: 't', at: null, text: 'go on' },
    { kind: 'TURN_FAILURE', entryId: 'f', turnId: 't', at: null, message: 'Tavily refused the key.' },
  ], true, model.turn);
  assert.deepEqual(model.items.map((item) => `${item.from}:${item.kind}`), ['history:user', 'history:error']);
});

test('the panel brings its own neutral stylesheet with the --agent-chat-* properties', () => {
  assert.match(AGENT_CHAT_STYLES, /\.abc-panel \{/);
  assert.match(AGENT_CHAT_STYLES, /var\(--agent-chat-accent, #2563eb\)/);
  assert.match(AGENT_CHAT_STYLES, /@media \(max-width: 899px\)/);
});

test('tool events pass the stream validator only in their exact contract shape', async () => {
  const { isApplicationAgentEvent: isEnvelope } = await import('../dist/application-agent-event-validator.js');
  const isApplicationAgentEvent = (event) => isEnvelope({
    sequence: 1, observedAt: '2026-12-12T09:00:00.000Z', applicationId: 'app',
    address: { bindingId: 'b1', memberAddress: null }, runtimeSubject: 'AGENT_RUN',
    producer: { agentRunId: 'run-1', displayName: null }, event,
  });
  assert.equal(isApplicationAgentEvent({ type: 'TOOL_STARTED', invocationId: 'c1', toolName: 'search_tavily', arguments: { query: 'q' } }), true);
  assert.equal(isApplicationAgentEvent({ type: 'TOOL_STARTED', invocationId: 'c1', toolName: 'search_tavily', arguments: null }), true);
  assert.equal(isApplicationAgentEvent({ type: 'TOOL_STARTED', invocationId: 'c1', toolName: 'search_tavily', arguments: 'q' }), false);
  assert.equal(isApplicationAgentEvent({ type: 'TOOL_FINISHED', invocationId: 'c1', toolName: 't', outcome: 'DENIED', error: 'no' }), true);
  assert.equal(isApplicationAgentEvent({ type: 'TOOL_FINISHED', invocationId: 'c1', toolName: 't', outcome: 'DONE', error: null }), false);
  assert.equal(isApplicationAgentEvent({ type: 'TOOL_FINISHED', invocationId: 'c1', toolName: 't', outcome: 'SUCCEEDED', error: null, extra: 1 }), false);
});

test('switching pages, option reads and mutations use the addressed member and validate their answers', async () => {
  const ref = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt' };
  const names = { runtimeName: 'Codex App Server', modelName: 'GPT' };
  const model = { ...ref, ...names, llmConfig: null };
  const failure = { ...ref, runtimeName: names.runtimeName, usageLimit: true, resetsAt: null, continuable: true };
  const notice = { kind: 'NOTICE', entryId: 'n', turnId: 't', at: null, notice: 'CONTINUED', text: '' };
  const page = { ...PAGE, version: 2, model, entries: [{ ...PAGE.entries.at(-1), failure }, notice] };
  const { address } = PAGE;
  const options = { models: [{ ...ref, ...names, providerName: 'OpenAI', settings: null }], suggested: null };
  let body = page;
  const posts = [];
  const { client: { agentCommunication: agent }, calls } = clientWith(async (_, init) => {
    if (init.body) posts.push(JSON.parse(init.body));
    return response(200, body);
  });
  assert.deepEqual(await agent.readConversation(address), page);
  for (const bad of [{ ...page, version: 3 }, { ...page, entries: PAGE.entries }, { ...page, model: ref },
    { ...page, entries: [{ ...notice, notice: 'UNRECOGNIZED' }] }, { ...page, entries: [{ ...page.entries[0], failure: {} }] }]) {
    body = bad;
    await assert.rejects(agent.readConversation(address), ApplicationAgentConversationError);
  }
  body = options;
  const member = { ...address, memberAddress: '/lead' };
  assert.deepEqual(await agent.switchOptions(member, 'turn:1'), options);
  assert.match(calls.at(-1).input, /switch-options\?member=%2Flead&turn=turn%3A1$/);
  const change = { from: ref, to: { ...ref, llmConfig: { reasoning_effort: 'high' } }, turnId: null };
  body = { outcome: 'SWITCHED', reason: null };
  assert.deepEqual(await agent.switchModel(member, change), body);
  assert.match(calls.at(-1).input, /model\?member=%2Flead$/);
  body = { outcome: 'ACCEPTED', reason: null };
  assert.deepEqual(await agent.continueTurn(member, 'turn:1'), body);
  assert.match(calls.at(-1).input, /continue\?member=%2Flead$/);
  assert.deepEqual(posts, [change, { turnId: 'turn:1' }]);
  await assert.rejects(agent.switchModel(address, change), ApplicationAgentConversationError);
  await assert.rejects(agent.switchOptions(address, null), ApplicationAgentConversationError);
});
