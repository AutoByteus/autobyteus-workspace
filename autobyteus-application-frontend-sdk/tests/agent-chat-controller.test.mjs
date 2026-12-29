// The agent chat panel's controller (`mountAgentChat`) with a fake `agentCommunication` and the fake DOM
// (autobyteus-789 CR-010): a connection that never becomes ready, or that closes for any reason but BINDING_ENDED,
// leaves the panel at the stored conversation (DS-F4), never Working on a turn that has ended.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument } from './agent-chat-fake-dom.mjs';

const doc = installFakeDocument('en-US');
const { mountAgentChat } = await import('../dist/agent-chat/index.js');
const { offerVoiceInput } = await import('../dist/application-voice-input.js');

const ADDRESS = { bindingId: 'b1', memberAddress: null };
const FIRST_TURN = [
  { kind: 'USER_MESSAGE', entryId: 'u1', turnId: 't1', at: '2026-12-12T09:00:00.000Z', text: 'Find leads' },
  { kind: 'AGENT_TEXT', entryId: 'a1', turnId: 't1', at: '2026-12-12T09:01:00.000Z', text: '3 drafts added.' },
];
const page = (entries, { working, ended }) => ({ address: ADDRESS, entries, earlier: null, working, ended });
const FAILED_SECOND_TURN = page([
  ...FIRST_TURN,
  { kind: 'USER_MESSAGE', entryId: 'u2', turnId: 't2', at: '2026-12-12T09:02:00.000Z', text: 'Rewrite the first draft' },
  { kind: 'TURN_FAILURE', entryId: 'f2', turnId: 't2', at: '2026-12-12T09:02:01.000Z', message: 'The model refused the request.' },
], { working: false, ended: true });

const flush = async () => { for (let i = 0; i < 5; i += 1) await new Promise((resolve) => setTimeout(resolve, 0)); };

/** A connection the test drives: `ready` settles when told, and `close(reason)` fires `onClose` as the SDK does. */
const scriptedConnection = () => {
  let resolveReady;
  let rejectReady;
  const ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
  ready.catch(() => undefined);
  const events = new Set();
  const closes = new Set();
  const connection = {
    state: 'connecting',
    ready,
    onEvent: (listener) => { events.add(listener); return () => events.delete(listener); },
    fireEvent(event) { for (const listener of events) listener({ event }); },
    onError: () => () => {},
    onClose: (listener) => { closes.add(listener); return () => closes.delete(listener); },
    close: () => {},
    sendInput: async () => {},
    becomeReady() { connection.state = 'open'; resolveReady(); },
    refuse(message) {
      connection.state = 'closing';
      rejectReady(Object.assign(new Error(message), { code: 'TARGET_NOT_AVAILABLE' }));
    },
    fireClose(reason) {
      connection.state = 'closed';
      for (const listener of closes) queueMicrotask(() => listener({ reason }));
    },
  };
  return connection;
};

/** A fake `agentCommunication`: `readConversation` answers the pages in order (the last one repeats). */
const fakeAgent = (pages) => {
  const calls = { reads: 0, connects: [], reopens: 0 };
  const agent = {
    readConversation: async () => pages[Math.min(calls.reads++, pages.length - 1)],
    connect: () => { const connection = scriptedConnection(); calls.connects.push(connection); return connection; },
    reopen: async () => { calls.reopens += 1; return { status: 'ATTACHED' }; },
    interrupt: async () => {},
  };
  return { agent, calls };
};

const mount = (agent, conversation) => {
  const handle = mountAgentChat({ client: { agentCommunication: agent }, agentName: 'Lead Finder', conversation });
  handle.open();
  return handle;
};
const typeAndSend = (text) => {
  const input = doc.body.byTestId('agent-chat-input');
  input.value = text;
  input.parent.dispatch('submit');
};
const working = () => doc.body.byTestId('agent-chat-working').hidden === false;
const errorTexts = () => [...doc.body.byTestId('agent-chat-log').descendants()]
  .filter((node) => node.dataset.testid === 'agent-chat-error').map((node) => node.textContent);

test('a custom send whose attach is refused (ESTABLISHMENT_FAILED) settles from the stored turn failure', async (t) => {
  const { agent, calls } = fakeAgent([page(FIRST_TURN, { working: false, ended: true }), FAILED_SECOND_TURN]);
  const sends = [];
  const handle = mount(agent, { address: ADDRESS, send: async (text) => { sends.push(text); } });
  t.after(() => handle.dispose());
  await flush();
  assert.equal(calls.connects.length, 0, 'an ended conversation is not connected at load');

  typeAndSend('Rewrite the first draft');
  await flush();
  assert.equal(working(), true, 'the app accepted the message: the panel works');
  assert.equal(calls.connects.length, 1);

  // The turn failed fast and the binding ended before the attach: the node refuses it, then closes.
  calls.connects[0].refuse('The application agent target is not available.');
  await flush();
  calls.connects[0].fireClose('ESTABLISHMENT_FAILED');
  await flush();

  assert.equal(working(), false, 'Working is off');
  assert.equal(errorTexts().length, 1);
  assert.match(errorTexts()[0], /The model refused the request\./, 'the stored TURN_FAILURE shows');
  assert.deepEqual(sends, ['Rewrite the first draft'], 'sent once: no resend');
  assert.equal(calls.reads, 2, 'one catch-up read after the close');
});

test('a connection that closes after READY with TRANSPORT_FAILED settles from the stored page', async (t) => {
  const { agent, calls } = fakeAgent([
    page([...FIRST_TURN.slice(0, 1)], { working: true, ended: false }),
    page([...FIRST_TURN.slice(0, 1)], { working: true, ended: false }),
    FAILED_SECOND_TURN,
  ]);
  const handle = mount(agent, { address: ADDRESS });
  t.after(() => handle.dispose());
  await flush();
  assert.equal(calls.connects.length, 1, 'a working conversation connects at load');
  calls.connects[0].becomeReady();
  await flush();
  assert.equal(working(), true, 'the READY catch-up read still says working');
  assert.equal(calls.reads, 2);

  // The turn fails while the transport is gone: its ERROR never arrives.
  calls.connects[0].fireClose('TRANSPORT_FAILED');
  await flush();

  assert.equal(working(), false, 'Working is off');
  assert.match(errorTexts().join('\n'), /The model refused the request\./, 'the stored TURN_FAILURE shows');
  assert.equal(calls.reads, 3, 'one catch-up read after the close');
  assert.equal(calls.connects.length, 1, 'no reconnect');
});

test('the default send: a refused attach is still the send\'s error, with the message back in the box', async (t) => {
  const { agent, calls } = fakeAgent([page(FIRST_TURN, { working: false, ended: true })]);
  const handle = mount(agent, { address: ADDRESS });
  t.after(() => handle.dispose());
  await flush();

  typeAndSend('Rewrite the first draft');
  await flush();
  assert.equal(calls.reopens, 1);
  calls.connects[0].refuse('The application agent target is not available.');
  await flush();
  calls.connects[0].fireClose('ESTABLISHMENT_FAILED');
  await flush();

  assert.equal(working(), false);
  assert.equal(errorTexts().length, 1);
  assert.match(errorTexts()[0], /The agent couldn't start/);
  assert.match(errorTexts()[0], /The application agent target is not available\./);
  assert.equal(doc.body.byTestId('agent-chat-input').value, 'Rewrite the first draft', 'the message is back in the box');
  assert.doesNotMatch(doc.body.byTestId('agent-chat-log').textContent, /Rewrite the first draft/, 'not shown as sent');
});

const assertLauncherName = (launcher, name) => {
  assert.equal(launcher.getAttribute('aria-label'), name);
  assert.equal(launcher.title, name);
  assert.equal(launcher.textContent, '');
};

test('the icon-only launcher shows working, then an unseen reply until opened', async (t) => {
  const { agent, calls } = fakeAgent([page(FIRST_TURN, { working: false, ended: false })]);
  const handle = mountAgentChat({ client: { agentCommunication: agent }, agentName: 'Lead Finder', conversation: { address: ADDRESS } });
  t.after(() => handle.dispose());
  await flush();
  const connection = calls.connects[0];
  connection.becomeReady();
  await flush();
  const launcher = doc.body.byTestId('agent-chat-launcher');
  assertLauncherName(launcher, 'Chat with the agent');
  assert.equal(launcher.hidden, false);
  assert.equal(launcher.querySelector('.abc-dot'), null);

  connection.fireEvent({ type: 'TURN_STARTED' });
  assertLauncherName(launcher, 'Agent working…');
  assert.ok(launcher.classList.contains('abc-launcher-working'));
  assert.ok(launcher.querySelector('.abc-spin'));
  assert.equal(launcher.querySelector('.abc-dot'), null);

  connection.fireEvent({ type: 'TURN_COMPLETED' });
  await flush();
  assertLauncherName(launcher, 'Chat with the agent, new reply');
  assert.equal(launcher.classList.contains('abc-launcher-working'), false);
  assert.equal(launcher.querySelector('.abc-spin'), null);
  assert.ok(launcher.querySelector('.abc-dot'));
  launcher.dispatch('click');
  assert.equal(handle.isOpen(), true);
  assert.equal(launcher.hidden, true);
  handle.close();
  assertLauncherName(launcher, 'Chat with the agent');
  assert.equal(launcher.querySelector('.abc-dot'), null);
});

test('a custom launcher label names the button without visible text, and a long hint cannot wrap', (t) => {
  const { agent } = fakeAgent([]);
  const placeholder = 'Ask about these leads, or ask for more';
  const handle = mountAgentChat({
    client: { agentCommunication: agent }, agentName: 'Lead Finder', conversation: null,
    launcherLabel: 'Ask <Lead Finder>', placeholder,
  });
  t.after(() => handle.dispose());
  const launcher = doc.body.byTestId('agent-chat-launcher');
  assertLauncherName(launcher, 'Ask <Lead Finder>');
  handle.showLauncher(false);
  assert.equal(launcher.hidden, true);
  handle.showLauncher(true);
  assert.equal(launcher.hidden, false);
  assert.equal(doc.body.byTestId('agent-chat-input').placeholder, placeholder);
  assert.match(doc.head.textContent, /\.abc-input::placeholder\s*\{[^}]*white-space:\s*nowrap/);
});

// autobyteus-844: the deployed SDK talks to both generations of node. No script below calls a real provider.
const from = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt' };
const model = { ...from, runtimeName: 'Codex App Server', modelName: 'GPT', llmConfig: { service_tier: 'fast' } };
const failure = { ...from, runtimeName: model.runtimeName, usageLimit: true, resetsAt: '2026-12-19T10:26:00Z', continuable: true };
const failed = { ...FAILED_SECOND_TURN, version: 2, model,
  entries: [...FAILED_SECOND_TURN.entries.slice(0, -1), { ...FAILED_SECOND_TURN.entries.at(-1), failure }] };
const suggested = { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'sonnet', llmConfig: null };
const settings = [{ name: 'reasoning_effort', type: 'string', values: ['low', 'high'], default: 'low' }];
const option = { ...suggested, runtimeName: 'Claude Agent SDK', modelName: 'Sonnet', settings };
const by = (id) => doc.body.byTestId('agent-chat-' + id);
const click = (id) => by(id).dispatch('click');
const level = (text) => {
  doc.body.querySelector('.abc-select-compact').dispatch('click');
  [...doc.body.descendants()].find((node) => node.getAttribute('role') === 'option' && node.textContent === text).dispatch('click');
};

test('old node and custom send without a continue handler retain Try again; neither bypasses the app', async () => {
  for (const data of [FAILED_SECOND_TURN, failed]) {
    const { agent } = fakeAgent([data]);
    const sent = [];
    const handle = mount(agent, { address: ADDRESS, send: async (text) => sent.push(text) });
    try {
      await flush();
      assert.equal(by('continue'), null);
      assert.equal(by('model')?.tagName, data.version ? 'DIV' : undefined);
      assert.match(errorTexts()[0], /Try again/);
      doc.body.querySelector('.abc-retry').dispatch('click');
      await flush();
      assert.deepEqual(sent, ['Rewrite the first draft']);
    } finally { handle.dispose(); }
  }
});

test('app-owned continue gets the suggested model and new level; switch refusal keeps the picker and choice', async (t) => {
  const { agent } = fakeAgent([failed]);
  const actions = [];
  agent.switchOptions = async (address, turnId) => {
    assert.deepEqual([address, turnId], [ADDRESS, 't2']);
    return { models: [option], suggested };
  };
  const handle = mount(agent, { address: ADDRESS, send: async () => assert.fail('resent'),
    continueTurn: async (input) => {
      actions.push(input);
      return { switched: { outcome: 'REFUSED', reason: 'Blocked.' }, continued: null };
    } });
  t.after(() => handle.dispose());
  await flush();
  assert.match(by('turn-failure').textContent, /Codex App Server usage limit reachedResets at/);
  assert.equal(by('error'), null);
  click('switch-model');
  assert.match(by('picker').textContent, /Looking for models/);
  await flush();
  assert.match(by('picker-model').textContent, /SonnetSuggested/);
  level('High');
  click('picker-submit');
  assert.equal(by('continue').disabled, true);
  await flush();
  assert.deepEqual(actions, [{ turnId: 't2', from, switchTo: { ...suggested, llmConfig: { reasoning_effort: 'high' } } }]);
  assert.match(by('refusal').textContent, /Blocked. Nothing changed/);
  assert.match(by('picker').textContent, /High/);
  click('picker-cancel');
  assert.equal(by('picker'), null);
});

test('the default switch reopens and connects before continuing; the stored notices replace the actions', async (t) => {
  const { agent } = fakeAgent([failed]);
  const order = [];
  agent.switchOptions = async () => ({ models: [option], suggested });
  agent.switchModel = async (address, change) => {
    order.push(['switch', address, change]);
    return { outcome: 'SWITCHED', reason: null };
  };
  agent.reopen = async () => { order.push('reopen'); return { status: 'ATTACHED' }; };
  agent.connect = () => {
    order.push('connect');
    const connection = scriptedConnection();
    connection.becomeReady();
    connection.sendInput = () => assert.fail('resent');
    return connection;
  };
  agent.continueTurn = async (address, turnId) => {
    order.push(['continue', address, turnId]);
    agent.readConversation = async () => ({ ...failed, model: option, entries: [
      ...failed.entries.slice(0, -1), { ...failed.entries.at(-1), failure: { ...failure, continuable: false } },
      { kind: 'NOTICE', notice: 'MODEL_CHANGED', entryId: 'n1', text: 'Model changed.' },
      { kind: 'NOTICE', notice: 'CONTINUED', entryId: 'n2', text: '' },
    ] });
    return { outcome: 'ACCEPTED', reason: null };
  };
  const handle = mount(agent, { address: ADDRESS });
  t.after(() => handle.dispose());
  await flush();
  click('switch-model');
  await flush();
  click('picker-submit');
  await flush();
  assert.deepEqual(order, [['switch', ADDRESS, { from, to: suggested, turnId: 't2' }], 'reopen', 'connect', ['continue', ADDRESS, 't2']]);
  assert.equal(by('continue'), null);
  assert.match(by('model').textContent, /Sonnet/);
  assert.match(by('log').textContent, /Agent runtime changedModel changed.Continued after an error$/);
});

test('a live failure settles to an ordinary error; no alternative keeps Continue available; stale claim closes actions', async (t) => {
  const { agent, calls } = fakeAgent([{ ...failed, working: true, ended: false, entries: FIRST_TURN }]);
  const handle = mount(agent, { address: ADDRESS, continueTurn: async () => {
    agent.readConversation = async () => ({ ...failed, entries: [{ ...failed.entries.at(-1), failure: { ...failure, continuable: false } }] });
    return { switched: null, continued: { outcome: 'ALREADY_CONTINUED', reason: null } };
  } });
  t.after(() => handle.dispose());
  await flush();
  assert.equal(by('model').tagName, 'DIV');
  calls.connects[0].becomeReady();
  await flush();
  agent.readConversation = async () => ({ ...failed, entries: [{ ...failed.entries.at(-1), failure: { ...failure, usageLimit: false } }] });
  agent.switchOptions = async () => ({ models: [], suggested: null });
  calls.connects[0].fireEvent({ type: 'ERROR', message: 'Error' });
  assert.equal(doc.body.querySelector('.abc-retry'), null);
  await flush();
  assert.match(by('turn-failure').textContent, /An Error OccurredThe model refused/);
  click('switch-model');
  await flush();
  assert.match(by('picker').textContent, /No other model can run now/);
  click('continue');
  await flush();
  assert.equal(by('continue'), null);
  assert.match(by('refusal').textContent, /Already continued/);
});

test('empty conversation hides model; header switches Thinking only and preserves other config, sending nothing', async (t) => {
  const { agent } = fakeAgent([{ ...failed, entries: [] }, failed]);
  const handle = mount(agent, { address: ADDRESS });
  t.after(() => handle.dispose());
  await flush();
  assert.equal(by('model'), null);
  handle.setConversation({ address: ADDRESS });
  await flush();
  const changes = [];
  agent.switchOptions = async () => ({ models: [{ ...model, settings }, option], suggested: null });
  agent.switchModel = async (_, change) => { changes.push(change); return { outcome: 'SWITCHED', reason: null }; };
  click('model');
  await flush();
  assert.equal(by('picker-submit'), null);
  level('High');
  click('picker-submit');
  await flush();
  assert.equal(by('model-layer'), null);
  assert.deepEqual(changes, [{ turnId: null, from, to: { ...from, llmConfig: { service_tier: 'fast', reasoning_effort: 'high' } } }]);
});

// autobyteus-98 (DS-007): this AutoByteus keeps a switched agent's run, so the chat it closed for the pick connects again;
// an older one ends the run, so the page reads ended and the chat waits for the next message.
const LIVE = { ...failed, ended: false, entries: FIRST_TURN };
const pickHigh = async () => {
  click('model');
  await flush();
  level('High');
  click('picker-submit');
  await flush();
};
const switching = (agent) => {
  agent.switchOptions = async () => ({ models: [{ ...model, settings }, option], suggested: null });
  agent.switchModel = async () => ({ outcome: 'SWITCHED', reason: null });
};

test('after a pick on a conversation that has not ended the chat connects again and shows what comes live', async (t) => {
  const { agent, calls } = fakeAgent([LIVE]);
  switching(agent);
  const handle = mount(agent, { address: ADDRESS });
  t.after(() => handle.dispose());
  await flush();
  calls.connects[0].becomeReady();
  await flush();
  await pickHigh();
  assert.equal(calls.connects.length, 2, 'the chat closed its connection for the pick and opened another');
  calls.connects[1].becomeReady();
  await flush();
  calls.connects[1].fireEvent({ type: 'TURN_STARTED' });
  await flush();
  assert.equal(working(), true, 'work that comes after the pick shows');
});

test('after a pick on a node that ends the run the page reads ended and the chat does not connect', async (t) => {
  const { agent, calls } = fakeAgent([LIVE, { ...LIVE, ended: true }]);
  switching(agent);
  const handle = mount(agent, { address: ADDRESS });
  t.after(() => handle.dispose());
  await flush();
  // The first read is the load's; every later one finds the run ended by the pick.
  await pickHigh();
  assert.equal(calls.connects.length, 1);
});

test('after a Continue that is refused behind a switch the chat connects again', async (t) => {
  const { agent, calls } = fakeAgent([{ ...failed, ended: false }]);
  agent.switchOptions = async () => ({ models: [option], suggested });
  const handle = mount(agent, { address: ADDRESS, continueTurn: async () => ({
    switched: { outcome: 'SWITCHED', reason: null }, continued: { outcome: 'NOT_ACCEPTED', reason: 'No key.' } }) });
  t.after(() => handle.dispose());
  await flush();
  calls.connects[0].becomeReady();
  await flush();
  click('switch-model');
  await flush();
  click('picker-submit');
  await flush();
  assert.equal(calls.connects.length, 2, 'the conversation has not ended, so it is connected');
});

// autobyteus-39 (app chat voice): one panel shows many conversations; each keeps its own unsent text.
const draftPanel = async (t, conversation, voice = null) => {
  doc.body.replaceChildren();
  const { agent, calls } = fakeAgent([page([], { working: false, ended: true })]);
  const client = { agentCommunication: agent };
  if (voice) offerVoiceInput(client, voice);
  const handle = mountAgentChat({ client, agentName: 'Lead Finder', conversation });
  t.after(() => handle.dispose());
  handle.open();
  await flush();
  const input = doc.body.byTestId('agent-chat-input');
  return { handle, input, calls, type: (text) => { input.value = text; input.dispatch('input'); } };
};
const conversationOf = (bindingId, memberAddress = null) => ({ address: { bindingId, memberAddress } });

test('each conversation keeps its own unsent text; a sent message leaves none', async (t) => {
  const { handle, input, type } = await draftPanel(t, conversationOf('a'));
  type('for A');
  handle.setConversation(conversationOf('b'));
  assert.equal(input.value, '');
  type('for B');
  handle.setConversation(conversationOf('a'));
  assert.equal(input.value, 'for A');
  handle.setConversation(conversationOf('a', '/researcher'));
  assert.equal(input.value, '', 'a team member\'s conversation is its own');
  handle.setConversation(conversationOf('b'));
  assert.equal(input.value, 'for B');
  input.parent.dispatch('submit');
  await flush();
  handle.setConversation(conversationOf('a'));
  handle.setConversation(conversationOf('b'));
  assert.equal(input.value, '');
});

test('text written while no conversation is shown goes to the next one, unless that one has its own', async (t) => {
  const { handle, input, type } = await draftPanel(t, null);
  type('before any search');
  handle.setConversation(conversationOf('a'));
  assert.equal(input.value, 'before any search');
  handle.setConversation(null);
  assert.equal(input.value, '');
  type('about nothing yet');
  handle.setConversation(conversationOf('a'));
  assert.equal(input.value, 'before any search', 'A has its own');
  handle.setConversation(null);
  assert.equal(input.value, 'about nothing yet');
  handle.setConversation(conversationOf('b'));
  assert.equal(input.value, 'about nothing yet');
  handle.setConversation(null);
  assert.equal(input.value, '', 'it moved to B');
});

/** A panel on `conversation` with a recording running; `prepare` sets the panel up before the microphone is clicked. */
const recordingIn = async (t, conversation, prepare = () => undefined) => {
  const requests = [];
  let listener = () => undefined;
  const voice = { request: (request) => requests.push(request), subscribe: (next) => { listener = next; return () => undefined; }, dispose: () => undefined };
  const panel = await draftPanel(t, conversation, voice);
  listener({ kind: 'status', available: true, busy: false });
  prepare(panel);
  doc.body.byTestId('agent-chat-mic').dispatch('click');
  const dictationId = requests.at(-1).dictationId;
  listener({ kind: 'phase', dictationId, phase: 'recording' });
  return {
    ...panel,
    cancelled: () => requests.some((request) => request.kind === 'cancel' && request.dictationId === dictationId),
    arrive: (text) => listener({ kind: 'ended', dictationId, text }),
  };
};

test('showing another conversation cancels the dictation, and its words reach neither box', async (t) => {
  const panel = await recordingIn(t, conversationOf('a'));
  panel.type('for A');
  panel.handle.setConversation(conversationOf('b'));
  assert.equal(panel.cancelled(), true);
  panel.arrive('too late');
  assert.equal(panel.input.value, '');
  panel.handle.setConversation(conversationOf('a'));
  assert.equal(panel.input.value, 'for A');
});

test('setting the same conversation again keeps the box and the dictation', async (t) => {
  const panel = await recordingIn(t, conversationOf('a'));
  panel.type('for A');
  panel.handle.setConversation(conversationOf('a'));
  assert.equal(panel.cancelled(), false);
  panel.arrive('and more');
  assert.equal(panel.input.value, 'for A and more');
});

test('a dictation begun before any conversation goes on into the first one, with the box\'s text', async (t) => {
  const panel = await recordingIn(t, null);
  panel.handle.setConversation(conversationOf('a'));
  assert.equal(panel.cancelled(), false);
  panel.arrive('find leads');
  assert.equal(panel.input.value, 'find leads');
});

test('a dictation begun with no conversation is cancelled when the next one shown has its own text', async (t) => {
  const panel = await recordingIn(t, conversationOf('b'), ({ handle, type }) => {
    type('B\'s own');
    handle.setConversation(null);
  });
  panel.handle.setConversation(conversationOf('b'));
  assert.equal(panel.cancelled(), true);
  panel.arrive('too late');
  assert.equal(panel.input.value, 'B\'s own');
});

test('setTexts changes only named texts, resets defaults and leaves the box and subtitle alone', async (t) => {
  const panel = await draftPanel(t, conversationOf('garden'));
  const { handle, input } = panel;
  handle.setSubtitle('Notes');
  panel.type('draft');
  handle.close();
  handle.setTexts({
    agentName: 'Garden Guide', placeholder: 'Type here', launcherLabel: 'Ask',
    emptyTitle: 'Garden', emptyText: 'Seedlings', suggestions: ['Plant', 'Water'],
  });
  assertLauncherName(by('launcher'), 'Ask');
  handle.open();
  assert.equal(by('panel').getAttribute('aria-label'), 'Chat with Garden Guide');
  assert.equal(input.getAttribute('aria-label'), 'Message Garden Guide');
  assert.equal(input.placeholder, 'Type here');
  assert.equal(doc.body.querySelector('.abc-avatar').textContent, 'GG');
  assert.equal(by('empty').textContent, 'GGGardenSeedlingsPlantWater');
  handle.setTexts({ agentName: undefined, placeholder: undefined, emptyTitle: undefined, suggestions: ['Prune'] });
  assert.equal(input.placeholder, 'Message the agent');
  assert.equal(by('empty').textContent, 'GGAsk Garden GuideSeedlingsPrune');
  assert.equal(doc.body.querySelector('.abc-title-sub').textContent, 'Notes');
  handle.setTexts({ emptyText: undefined, suggestions: undefined, launcherLabel: undefined });
  assert.equal(by('empty').textContent, 'GGAsk Garden Guide');
  assert.equal(input.value, 'draft');
  handle.close();
  assertLauncherName(by('launcher'), 'Chat with the agent');
  assert.equal(panel.calls.reads, 1);
});

test('setTexts asks the current conversation again for step and error words, not stored user messages', async (t) => {
  const tool = { kind: 'TOOL_CALL', entryId: 's1', turnId: 't1', invocationId: 'tool', at: null,
    toolName: 'read', arguments: { page: 5 }, outcome: 'SUCCEEDED' };
  const { agent, calls } = fakeAgent([{ ...FAILED_SECOND_TURN, entries: [FIRST_TURN[0], tool, FAILED_SECOND_TURN.entries.at(-1)] }]);
  let label = 'first';
  let presented = 0;
  const conversation = {
    address: ADDRESS,
    describeStep: (step) => label + step.arguments.page,
    describeError: ({ during, message }) => ({ title: label + during, reason: label + message }),
    presentUserMessage: ({ text }) => { presented++; return text; },
  };
  const handle = mount(agent, conversation);
  t.after(() => handle.dispose());
  await flush();
  doc.body.querySelector('.abc-activity-toggle').dispatch('click');
  assert.match(by('log').textContent, /first5firstturnfirstThe model/);
  label = 'second';
  handle.setTexts({});
  assert.match(by('log').textContent, /second5secondturnsecondThe model/);
  assert.equal(presented, 1);
  assert.equal(calls.reads, 1);
  handle.setConversation({ address: ADDRESS });
  await flush();
  doc.body.querySelector('.abc-activity-toggle').dispatch('click');
  handle.setTexts({});
  assert.match(by('log').textContent, /readThe agent couldn't finish/);
  assert.doesNotMatch(by('log').textContent, /second/);
});
