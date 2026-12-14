// The agent chat panel's controller (`mountAgentChat`) with a fake `agentCommunication` and the fake DOM
// (autobyteus-789 CR-010): a connection that never becomes ready, or that closes for any reason but BINDING_ENDED,
// leaves the panel at the stored conversation (DS-F4), never Working on a turn that has ended.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument } from './agent-chat-fake-dom.mjs';

const doc = installFakeDocument();
const { mountAgentChat } = await import('../dist/agent-chat/index.js');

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
