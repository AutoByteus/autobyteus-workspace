import test from 'node:test';
import assert from 'node:assert/strict';
import { APPLICATION_AGENT_COMMUNICATION_PROTOCOL as protocol } from '../../autobyteus-application-sdk-contracts/dist/index.js';
import { createApplicationBackendMountTransport, createApplicationClient, ApplicationAgentConnectionError } from '../dist/index.js';
import { offerLanguage } from '../dist/application-language.js';
import { mountAgentChat } from '../dist/agent-chat/index.js';
import { installFakeDocument, languageSource, panelWords } from './agent-chat-fake-dom.mjs';

const address = { bindingId: 'garden', memberAddress: null };
const page = { address, earlier: null, working: false, ended: true, entries: [] };
const flush = () => new Promise((resolve) => setImmediate(resolve));
const by = (id) => document.body.byTestId('agent-chat-' + id);
const click = (id) => by(id).dispatch('click');
const send = (value) => { by('input').value = value; by('input').parent.dispatch('submit'); };
const chinese = (...expected) => {
  const words = panelWords(document.body);
  for (const text of expected) assert.ok(words.includes(text), text + ' missing in ' + words);
  // Only names and messages the fixture supplies may remain in English.
  assert.doesNotMatch(words.replace(/AutoByteus|Orchid|Oak|River|Node reply|Node reason/g, ''), /[A-Za-z]/);
};
const mount = (t, { agent, conversation = { address }, language, host = languageSource('zh-CN') } = {}) => {
  installFakeDocument();
  const client = { agentCommunication: agent ?? { readConversation: async () => page } };
  offerLanguage(client, host);
  const chat = mountAgentChat({ client, agentName: '小园', conversation, language });
  t.after(() => chat.dispose());
  return { chat, host };
};

test('the client language supplies even the closed launcher; an override replaces its subscription', async (t) => {
  const language = languageSource('en-GB');
  const { chat, host } = mount(t, { language });
  assert.equal(host.count(), 0);
  assert.equal(language.count(), 1);
  host.change('zh');
  assert.equal(by('launcher').title, 'Chat with the agent');
  language.change('zh-SG');
  chinese('与智能体对话', '正在加载对话…', '与 小园 对话', '给智能体发消息', '给 小园 发消息', '最新消息');
  chat.open();
  await flush();
  chinese('向 小园 提问', '发送', '关闭对话');
  chat.dispose();
  assert.equal(language.count(), 0);
});

test('phone sizes, earlier page, notices, steps, ongoing work, queued text, stop and new reply redraw in place', async (t) => {
  let fire;
  const agent = {
    readConversation: async (_, opts) => opts?.before ? new Promise(() => {}) : {
      ...page, earlier: 'more', ended: false, entries: [
        { kind: 'USER_MESSAGE', text: '开始', at: new Date().toISOString() },
        { kind: 'AGENT_TEXT', text: 'Node reply' },
        { kind: 'NOTICE', notice: 'MODEL_CHANGED', text: 'Node reason' },
        { kind: 'NOTICE', notice: 'CONTINUED', text: '' },
        { kind: 'TOOL_CALL', entryId: 't', toolName: '查询', invocationId: 'q', outcome: 'SUCCEEDED' },
        { kind: 'TURN_FAILURE', message: 'Node reason' },
      ],
    },
    connect: () => ({
      ready: Promise.resolve(), close() {}, onClose: () => () => {},
      onEvent(listener) { fire = (type, rest) => listener({ event: { type, ...rest } }); return () => {}; },
    }),
  };
  const { chat, host } = mount(t, { agent, conversation: { address, send: async () => {} } });
  document.defaultView.matchMedia().matches = false;
  chat.open();
  await flush();
  chinese('今天', '放大对话', '智能体运行时已更换', '出错后继续', '1 个步骤', '智能体未能完成', '重试', 'Node reason', 'Node reply');
  assert.equal(document.body.querySelector('.abc-bubble').lang, '');
  assert.equal(document.body.querySelector('.abc-agent').lang, '');
  document.body.querySelector('.abc-size').dispatch('click');
  by('log').dispatch('scroll');
  chinese('缩小对话', '正在加载更早的消息…');
  fire('TURN_STARTED');
  chinese('正在工作…', '智能体正在工作…', '停止');
  fire('TOOL_STARTED', { invocationId: 'w', toolName: '浇水', arguments: null });
  chat.addNote({ text: '开花', action: { label: '查看', run() {} } });
  document.body.querySelector('.abc-note-action').dispatch('click');
  chinese('显示对话', '正在工作：浇水', '工作中');
  fire('TEXT_DELTA', { delta: '春天' });
  chinese('正在撰写…');
  send('明天呢');
  chinese('智能体工作时发送，它接下来会读取。');
  fire('TURN_INTERRUPTED');
  chinese('已停止。智能体目前的结果已保留。');
  chat.close();
  fire('TURN_STARTED');
  chinese('智能体正在工作…');
  fire('TURN_COMPLETED');
  chinese('与智能体对话，有新回复');
  host.change('en');
  assert.equal(by('launcher').title, 'Chat with the agent, new reply');
  assert.match(by('log').textContent, /开花/);
});

const model = { runtimeKind: 'one', runtimeName: 'River', llmModelIdentifier: 'oak', modelName: 'Oak', llmConfig: null };
const other = { ...model, llmModelIdentifier: 'orchid', modelName: 'Orchid',
  settings: [{ name: 'thinking_enabled', type: 'boolean' }] };
const choices = { models: [model, other], suggested: other };
const failed = ({ usageLimit = true, resetsAt = new Date(2025, 11, 19, 16, 26).toISOString() } = {}) => ({
  ...page, version: 2, model, entries: [{
    kind: 'TURN_FAILURE', entryId: 'f', turnId: 'turn', at: resetsAt, message: 'Node reason',
    failure: { ...model, usageLimit, resetsAt, continuable: true },
  }],
});

test('dates and reset times follow the shown language, preserving English regional time and open picker choices', async (t) => {
  Object.defineProperty(navigator, 'language', { configurable: true, value: 'en-GB' });
  t.after(() => { delete navigator.language; });
  const agent = { readConversation: async () => failed(), switchOptions: async () => choices,
    switchModel: async () => ({ outcome: 'REFUSED', reason: 'Node reason' }) };
  const { chat, host } = mount(t, { agent });
  chat.open();
  await flush();
  chinese('12月19日', '将于', '16:26', '重置', 'River 用量已达上限', '查看运行时返回的信息', '继续失败的这一轮', '切换模型并继续');
  click('model');
  chinese('正在查找当前可用的模型…');
  await flush();
  chinese('此模型不支持', '模型：Oak，River。切换模型');
  click('picker-model');
  chinese('当前', '按运行时分组的模型');
  const option = (name) => [...by('picker').descendants()].find((node) =>
    node.getAttribute('role') === 'option' && node.textContent === name);
  option('Orchid').dispatch('click');
  document.body.querySelector('.abc-select-compact').dispatch('click');
  chinese('默认', '思考', '开', '关');
  option('开').dispatch('click');
  click('picker-submit');
  chinese('正在切换…');
  await flush();
  chinese('无法切换：Node reason 未做任何更改。');
  host.change('en');
  assert.match(by('log').textContent, /Resets at 19 Dec, 16:26/);
  assert.match(by('model-layer').textContent, /OrchidRiverThinkingOn/);
  assert.match(by('model-layer').textContent, /Couldn’t switch: Node reason Nothing changed/);
  host.change('zh');
  chinese('取消', '切换', 'Orchid', '无法切换：Node reason');
});

test('failed turns without reset times or without usage limits; empty model list', async (t) => {
  const agent = { readConversation: async () => failed({ resetsAt: null }), switchOptions: async () => ({ models: [] }) };
  const { chat } = mount(t, { agent });
  chat.open();
  await flush();
  chinese('请切换模型，或稍后继续。');
  click('switch-model');
  await flush();
  chinese('当前没有其他可用的模型；请在重置后继续。');
  agent.readConversation = async () => failed({ usageLimit: false });
  chat.setConversation({ address });
  await flush();
  chinese('发生错误', 'Node reason', '点击“继续”重试，或切换模型。');
});

for (const [switched, continued, refusal] of [
  [null, 'ALREADY_CONTINUED', '已经继续。'],
  [null, 'NOT_CONTINUABLE', '这一轮已无法继续。'],
  [null, 'NOT_ACCEPTED', '无法继续，未做任何更改，请重试。'],
  ['ALREADY_SWITCHED', null, '运行已在此期间切换到其他模型，未做任何更改。'],
  ['WORKING', null, '无法切换：智能体正在工作。未做任何更改。'],
  ['REFUSED', null, '无法切换：Node reason 未做任何更改。'],
  ['SWITCHED', 'NOT_ACCEPTED', '运行已切换，但无法继续。请点击“继续”。'],
]) {
  test('failed turn: ' + (switched ?? continued), async (t) => {
    const { chat, host } = mount(t, {
      agent: { readConversation: async () => failed(), switchOptions: async () => choices },
      conversation: { address, continueTurn: async () => ({
        switched: switched && { outcome: switched, reason: 'Node reason' },
        continued: continued && { outcome: continued },
      }) },
    });
    chat.open();
    await flush();
    if (switched) {
      click('switch-model');
      await flush();
      chinese('推荐', '切换并继续');
      click('picker-submit');
      chinese('正在切换…');
    } else {
      click('continue');
      chinese('正在继续…');
    }
    await flush();
    chinese(refusal);
    host.change('en');
    if (switched === 'WORKING') {
      assert.equal(by('refusal').textContent, 'Couldn’t switch: The agent is working. Nothing changed.');
      assert.ok(by('picker'));
    }
    host.change('zh');
    chinese(refusal);
  });
}

// Let the SDK construct its real errors. No request goes outside the test.
const service = (fetchImpl, agentCommunicationWebSocketFactory, baseUrl = 'ws://node/ws/application-pages/garden/tok/agent-communication') => createApplicationClient({
  applicationId: 'garden',
  transport: createApplicationBackendMountTransport({
    backendBaseUrl: 'http://node/rest/application-pages/garden/tok/backend',
    agentCommunicationWebSocketBaseUrl: baseUrl,
    fetchImpl, agentCommunicationWebSocketFactory,
  }),
}).agentCommunication;

test('a failed fetch is localized at load, in the picker and at switch, send and stop', async (t) => {
  const agent = service(async () => { throw new Error('offline'); });
  const { chat, host } = mount(t, { agent });
  chat.open();
  await flush();
  const unavailable = '此 AutoByteus 没有对话服务，或无法连接。';
  chinese('无法加载对话', unavailable, '重试');
  agent.readConversation = async () => failed();
  document.body.querySelector('.abc-retry').dispatch('click');
  await flush();
  click('switch-model');
  await flush();
  chinese(unavailable);
  assert.match(by('picker').textContent, /没有对话服务/);
  click('picker-cancel');
  agent.switchOptions = async () => choices;
  click('switch-model');
  await flush();
  click('picker-submit');
  await flush();
  chinese('无法切换：' + unavailable);
  const calls = [];
  agent.readConversation = async () => ({ ...page, working: true });
  chat.setConversation({ address, describeError: (input) => {
    calls.push(input);
    return { title: '错误', reason: input.message };
  } });
  await flush();
  send('');
  await flush();
  chinese('无法停止智能体', unavailable);
  assert.equal(calls.length, 0);
  send('试试');
  await flush();
  chinese('错误', unavailable);
  assert.deepEqual(calls.at(-1), { during: 'send', message: unavailable });
  host.change('en');
  assert.equal(calls.at(-1).message, 'This AutoByteus has no conversation service, or it could not be reached.');
});

const socket = (mode) => {
  const listeners = new Map();
  const message = (frame) => listeners.get('message')({ data: JSON.stringify({ protocol, ...frame }) });
  queueMicrotask(() => {
    if (mode === 'transport') listeners.get('error')();
    else if (mode === 'protocol') message({ type: 'INVALID' });
    else message({ type: 'READY', address });
  });
  return {
    addEventListener: (type, listener) => listeners.set(type, listener),
    removeEventListener: (type) => listeners.delete(type),
    close() {},
    send(data) {
      message({
        type: 'INPUT_REJECTED', requestId: JSON.parse(data).requestId,
        error: { code: 'INPUT_REJECTED', message: 'Node reason', recoverable: true },
      });
    },
  };
};

for (const [mode, reason] of [
  ['missing endpoint', '与智能体的连接失败。'],
  ['transport', '与智能体的连接失败。'],
  ['protocol', '与智能体的连接无效。'],
  ['too large', '消息未能发送给智能体。'],
  ['node rejection', 'Node reason'],
]) {
  test('send refusal: ' + mode, async (t) => {
    const agent = service(async (url) => ({
      status: 200, json: async () => url.includes('/reopen') ? { status: 'ATTACHED' } : page,
    }), () => socket(mode), mode === 'missing endpoint' ? null : undefined);
    const { chat } = mount(t, { agent });
    chat.open();
    await flush();
    send(mode === 'too large' ? '花'.repeat(360000) : '春天');
    await flush();
    chinese('智能体无法启动', reason, '重试');
  });
}

test('even an identical message and code are not a mark on an application error', async (t) => {
  const message = 'Application agent input was rejected.';
  const { chat } = mount(t, { conversation: { address, send: async () => {
    throw new ApplicationAgentConnectionError({ code: 'INPUT_REJECTED', message, recoverable: true });
  } } });
  chat.open();
  await flush();
  send('提问');
  await flush();
  assert.ok(by('error').textContent.includes(message));
});
