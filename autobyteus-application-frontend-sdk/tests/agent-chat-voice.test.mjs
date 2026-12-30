// The chat panel's voice controls (autobyteus-39, app chat voice), through `mountAgentChat` with a fake DOM and a voice
// service the test drives as AutoByteus would.
import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDocument, languageSource, panelWords } from './agent-chat-fake-dom.mjs';

const doc = installFakeDocument('en-US');
const { mountAgentChat } = await import('../dist/agent-chat/index.js');
const { offerVoiceInput } = await import('../dist/application-voice-input.js');
const { joinDictatedWords } = await import('../dist/agent-chat/agent-chat-voice.js');

const flush = async () => { for (let i = 0; i < 5; i += 1) await new Promise((resolve) => setImmediate(resolve)); };

const fakeVoiceInput = () => {
  const requests = [];
  let listeners = [];
  return {
    requests,
    listenerCount: () => listeners.length,
    request: (request) => requests.push(request),
    subscribe: (listener) => { listeners.push(listener); return () => { listeners = listeners.filter((item) => item !== listener); }; },
    dispose: () => { listeners = []; },
    send: (update) => { for (const listener of listeners) listener(update); },
    status(available, busy = false) { this.send({ kind: 'status', available, busy }); },
    /** The dictation ID of the last `start`. */
    lastId: () => requests.findLast((request) => request.kind === 'start')?.dictationId,
    kinds: () => requests.map((request) => request.kind),
    phase(phase, dictationId = this.lastId()) { this.send({ kind: 'phase', dictationId, phase }); },
    ended(text, dictationId = this.lastId()) { this.send({ kind: 'ended', dictationId, text }); },
  };
};

const agentCalls = [];
const agent = new Proxy({}, {
  get: (_target, name) => {
    if (name === 'readConversation') return async (address) => ({ address, entries: [], earlier: null, working: false, ended: true });
    return (...args) => { agentCalls.push([name, ...args]); return Promise.resolve({}); };
  },
});

const mount = async (t, { voice = fakeVoiceInput(), wide = true, open = true, language } = {}) => {
  doc.body.replaceChildren();
  doc.defaultView.matchMedia().matches = wide;
  agentCalls.length = 0;
  const client = { agentCommunication: agent };
  if (voice) offerVoiceInput(client, voice);
  const handle = mountAgentChat({ client, language, agentName: 'Lead Finder', conversation: { address: { bindingId: 'b1', memberAddress: null } } });
  t.after(() => { handle.dispose(); doc.defaultView.matchMedia().matches = true; });
  if (open) handle.open();
  await flush();
  const element = (id) => doc.body.byTestId(id);
  return {
    handle,
    voice,
    mic: element('agent-chat-mic'),
    input: element('agent-chat-input'),
    send: element('agent-chat-send'),
    status: element('agent-chat-voice-status'),
  };
};
const name = (button) => button.getAttribute('aria-label');
const off = (button) => button.getAttribute('aria-disabled') === 'true';
const click = (button) => button.dispatch('click');
const timeShown = (status) => status.children.find((node) => node.className === 'abc-voice-time');
const slowNote = (status) => status.children.find((node) => node.className === 'abc-voice-slow');

test('without a voice service there is no microphone', async (t) => {
  const { mic, status } = await mount(t, { voice: null });
  assert.equal(mic.hidden, true);
  assert.equal(status.textContent, '');
});

test('the panel asks at mount and at each opening, and shows the button only while dictation is available', async (t) => {
  const { handle, voice, mic, input } = await mount(t, { open: false });
  assert.deepEqual(voice.kinds(), ['watch']);
  handle.open();
  assert.deepEqual(voice.kinds(), ['watch', 'watch']);
  assert.equal(mic.hidden, true, 'no answer, no button');

  voice.status(true);
  assert.equal(mic.hidden, false);
  assert.equal(name(mic), 'Start voice input');
  assert.equal(off(mic), false);
  assert.equal(mic.type, 'button', 'it does not submit the message form');
  // Left of Send, after the box.
  assert.deepEqual(input.parent.children.map((node) => node.dataset.testid),
    ['agent-chat-voice-status', 'agent-chat-input', 'agent-chat-mic', 'agent-chat-send']);
  voice.status(false);
  assert.equal(mic.hidden, true);
});

test('while another dictation runs in the window the button is off, and a click does nothing', async (t) => {
  const { voice, mic } = await mount(t);
  voice.status(true, true);
  assert.equal(off(mic), true);
  click(mic);
  assert.equal(voice.kinds().includes('start'), false);
});

test('one dictation: starting, recording with its time, transcribing with the slow note, then the words in the box, unsent', async (t) => {
  const { voice, mic, input, send, status } = await mount(t);
  voice.status(true);
  input.value = 'Please';
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });

  click(mic);
  assert.match(voice.lastId(), /^dictation-\d+-[a-z0-9]+$/);
  assert.equal(name(mic), 'Starting microphone...');
  assert.equal(mic.children.some((node) => node.className === 'abc-spin'), true);
  assert.equal(off(mic), true);
  assert.equal(status.getAttribute('role'), 'status');
  assert.match(status.textContent, /Starting microphone\.\.\./);
  click(mic);
  assert.equal(voice.kinds().filter((kind) => kind === 'start').length, 1, 'a click while starting does nothing');

  voice.status(true, true);
  voice.phase('recording');
  assert.equal(name(mic), 'Stop recording');
  assert.equal(off(mic), false, 'its own dictation is not "another" one');
  assert.equal(mic.classList.contains('abc-mic-recording'), true);
  assert.match(status.textContent, /Recording\.\.\. Tap stop when you are done\./);
  assert.equal(timeShown(status).textContent, '0:00');
  assert.equal(timeShown(status).getAttribute('aria-hidden'), 'true');
  t.mock.timers.tick(65_000);
  assert.equal(timeShown(status).textContent, '1:05');

  click(mic);
  assert.deepEqual(voice.requests.at(-1), { kind: 'stop', dictationId: voice.lastId() });
  voice.phase('transcribing');
  assert.equal(name(mic), 'Transcribing...');
  assert.equal(off(mic), true);
  assert.equal(timeShown(status).hidden, true);
  assert.equal(slowNote(status).hidden, true);
  t.mock.timers.tick(2_000);
  assert.equal(slowNote(status).hidden, false);
  assert.match(status.textContent, /Still transcribing\. The first recording after a pause can take up to 30 seconds\./);

  voice.ended('find five more in Berlin ');
  assert.equal(input.value, 'Please find five more in Berlin');
  assert.equal(send.disabled, false);
  assert.equal(status.textContent, '');
  assert.equal(name(mic), 'Start voice input');
  voice.status(true, false);
  assert.equal(off(mic), false);
  assert.deepEqual(agentCalls, [], 'nothing is sent by dictation');
});

test('a dictation that ends without words leaves the box as it was, and the next one works', async (t) => {
  const { voice, mic, input, status } = await mount(t);
  voice.status(true);
  input.value = 'draft';
  click(mic);
  const first = voice.lastId();
  voice.ended(null);
  assert.equal(input.value, 'draft');
  assert.equal(status.textContent, '');
  assert.equal(name(mic), 'Start voice input');
  click(mic);
  assert.notEqual(voice.lastId(), first);
});

test('the button stays while the panel owns a dictation, even when availability turns false', async (t) => {
  const { voice, mic, input } = await mount(t);
  voice.status(true);
  click(mic);
  voice.phase('recording');
  voice.status(false, true);
  assert.equal(mic.hidden, false);
  assert.equal(name(mic), 'Stop recording');
  voice.ended('still here');
  assert.equal(input.value, 'still here');
  assert.equal(mic.hidden, true);
});

test('words and phases of a dictation the panel does not hold are dropped', async (t) => {
  const { voice, mic, input } = await mount(t);
  voice.status(true);
  voice.ended('from nowhere', 'dictation-0-x');
  voice.phase('recording', 'dictation-0-x');
  assert.equal(input.value, '');
  assert.equal(name(mic), 'Start voice input');
});

const goingAway = [
  ['closing the chat', ({ handle }) => handle.close()],
  ['disposing the panel', ({ handle }) => handle.dispose()],
];
for (const [what, leave] of goingAway) {
  test(`${what} cancels the dictation, and its late words go nowhere`, async (t) => {
    const panel = await mount(t);
    const { voice, mic, input } = panel;
    voice.status(true);
    click(mic);
    voice.phase('recording');
    const id = voice.lastId();
    leave(panel);
    assert.deepEqual(voice.requests.find((request) => request.kind === 'cancel'), { kind: 'cancel', dictationId: id });
    voice.ended('too late', id);
    assert.equal(input.value, '');
  });
}

test('a phone\'s sheet reduced to its bar cancels the dictation', async (t) => {
  const { handle, voice, mic, input } = await mount(t, { wide: false });
  handle.addNote({ text: '2 new leads added', action: { label: 'Show', run: () => undefined } });
  voice.status(true);
  click(mic);
  voice.phase('recording');
  const id = voice.lastId();
  const show = [...doc.body.byTestId('agent-chat-log').descendants()].find((node) => node.className === 'abc-note-action');
  show.dispatch('click');
  assert.deepEqual(voice.requests.at(-1), { kind: 'cancel', dictationId: id });
  voice.ended('too late', id);
  assert.equal(input.value, '');
});

test('dictated words join a draft as in AutoByteus\'s own box', () => {
  // The same examples as AutoByteus's `mergeTranscriptWithDraft` (utils/voiceInputCapture).
  assert.equal(joinDictatedWords('', '  hello  '), 'hello');
  assert.equal(joinDictatedWords('   ', 'hello'), 'hello');
  assert.equal(joinDictatedWords('Please', 'hello'), 'Please hello');
  assert.equal(joinDictatedWords('Please ', 'hello'), 'Please hello');
  assert.equal(joinDictatedWords('Please\n', 'hello'), 'Please\nhello');
  assert.equal(joinDictatedWords('Please', '   '), 'Please');
});

test('a language switch redraws each dictation phase without restarting or sending it', async (t) => {
  const language = languageSource('zh-CN');
  const { voice, mic, status, input } = await mount(t, { language });
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval', 'Date'] });
  const chinese = (label) => {
    assert.equal(name(mic), label);
    assert.doesNotMatch(panelWords(mic) + panelWords(status), /[A-Za-z]/);
  };
  voice.status(true);
  input.value = '保留';
  chinese('开始语音输入');
  click(mic);
  chinese('正在启动麦克风…');
  voice.phase('recording');
  t.mock.timers.tick(1000);
  chinese('停止录音');
  language.change('en');
  assert.equal(name(mic), 'Stop recording');
  language.change('zh');
  assert.equal(timeShown(status).textContent, '0:01');
  click(mic);
  voice.phase('transcribing');
  t.mock.timers.tick(2000);
  chinese('正在转写…');
  assert.equal(slowNote(status).hidden, false);
  assert.match(slowNote(status).textContent, /仍在转写/);
  language.change('en');
  assert.match(status.textContent, /Still transcribing/);
  voice.ended('原文');
  assert.equal(input.value, '保留 原文');
  assert.deepEqual(voice.kinds(), ['watch', 'watch', 'start', 'stop']);
  assert.deepEqual(agentCalls, []);
});
