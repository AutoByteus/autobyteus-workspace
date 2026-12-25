#!/usr/bin/env node
// autobyteus-925, API/E2E round 3: the app's message box sends to a working agent (UC-016, REQ-011, AC-015; AC-001 and
// AC-003 from the box), in an isolated desktop app built from this worktree, with real runtimes. Ticket automation, not a
// suite.
//
// Input is the user's own: typed, pressed and clicked through the window over CDP (trusted events). The node is asked
// over GraphQL only to set up definitions and runs, with the window's own request headers, held in memory and never
// written.
//
// Prerequisites: an instance from `pnpm isolated-app start --build`, its JSON answer in `$BOX_DIR/iso.json`.
// Run: node api-box-journeys.mjs setup
//      node api-box-journeys.mjs a|b|c <claude|codex|grok|autobyteus>
//      node api-box-journeys.mjs team|org|mention|refuse|queued|phone
//      node api-box-journeys.mjs stopq <antigravity|deepseek>
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import net from 'node:net';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../../..');
const require = createRequire(path.join(REPO, 'autobyteus-web/package.json'));
const { chromium } = require('playwright-core');

const BOX = process.env.BOX_DIR ?? '/private/tmp/api925r3';
const OUT = path.resolve(HERE, '../evidence/api-e2e/R3');
const WORKSPACE = path.join(BOX, 'ws');
const STATE_FILE = path.join(BOX, 'state.json');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PHONE_HOST = '192.168.77.10';

const SEND = 'Send message';
const STOP = 'Stop generation';
const STOPPING = 'Stopping…';

const RUNTIMES = {
  claude: { kind: 'claude_agent_sdk', model: 'sonnet', config: null, word: 'PLUM-4821', label: 'CL' },
  codex: { kind: 'codex_app_server', model: 'gpt-6.1-terra', config: { reasoning_effort: 'medium' }, word: 'KIWI-7305', label: 'CX' },
  grok: { kind: 'grok_build', model: 'grok-4.7', config: null, word: 'FIG-1968', label: 'GK' },
  autobyteus: { kind: 'autobyteus', model: 'gpt-6.1-terra', config: { reasoning_effort: 'medium' }, word: 'DATE-5540', label: 'AB' },
};
const REVIEWERS = ['Ash', 'Birch', 'Cedar', 'Elm', 'Fir', 'Hazel', 'Larch', 'Maple', 'Oak'].map((tree) => `${tree} Reviewer`);

const M_SUM = 'What is 17 + 25? Answer now. Your command stays valid.';
const M_CHANGED = 'The input changed: the command must count to 5, not to 300. Use the new input now and tell me its last line.';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (label, predicate, ms = 30_000, every = 100) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) {
    try { const value = await predicate(); if (value) return value; } catch (error) { last = error; }
    await sleep(every);
  }
  throw new Error(`timed out after ${ms} ms: ${label}${last ? ` (${last.message})` : ''}`);
};

const iso = () => JSON.parse(fs.readFileSync(path.join(BOX, 'iso.json'), 'utf8')).result;
const state = () => JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
const commit = () => execFileSync('git', ['-C', REPO, 'rev-parse', '--short=10', 'HEAD']).toString().trim();
/** Processes of the job script, by their argument (`job.sh 150`). */
const jobs = (count) => execFileSync('ps', ['-Ao', 'pid=,command=']).toString().split('\n')
  .filter((line) => new RegExp(`job\\.sh ${count}(\\s|$|'|")`).test(line)).map((line) => line.trim().split(/\s+/)[0]);

// ---------------------------------------------------------------- record

const record = (id, title, envLine) => {
  const started = Date.now();
  const timeline = []; const checks = []; const extra = [];
  const at = () => ((Date.now() - started) / 1000).toFixed(1);
  const note = (text) => { timeline.push(`- t+${at()} s ${text}`); console.log(`[${id}] t+${at()} ${text}`); };
  const check = (name, ok, detail = '') => {
    const text = typeof detail === 'string' ? detail : JSON.stringify(detail);
    checks.push({ name, ok: Boolean(ok), text });
    console.log(`[${id}] ${ok ? 'PASS' : 'FAIL'} ${name}${ok ? '' : ` :: ${text}`}`);
    return Boolean(ok);
  };
  const block = (heading, lines) => extra.push(`\n## ${heading}\n\n\`\`\`text\n${lines.join('\n')}\n\`\`\``);
  const save = async (error) => {
    const failed = checks.filter((c) => !c.ok).length;
    const result = error ? 'Did not complete' : failed ? 'Fail' : 'Pass';
    const rows = checks.map((c) => `| ${c.name} | ${c.ok ? 'Pass' : 'Fail'} | ${c.text.replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 400)} |`);
    await fsp.writeFile(path.join(OUT, `${id}.md`), [
      `# ${id}: ${title}`, '',
      `- Command: \`node probes/api-box-journeys.mjs ${process.argv.slice(2).join(' ')}\``,
      `- Commit: \`${commit()}\``, `- Environment: ${envLine}`, `- Date: ${new Date(started).toISOString()}`,
      `- Result: **${result}** (${checks.length - failed} of ${checks.length} checks)`,
      error ? `- Stopped by: ${String(error.message).slice(0, 500)}` : '', '',
      '## Checks', '', '| Check | Result | Observed |', '| --- | --- | --- |', ...rows, '', '## Timeline', '', ...timeline, ...extra, '',
    ].join('\n'));
    console.log(`[${id}] ${result}`);
    return result;
  };
  return { id, note, check, block, save };
};

// ---------------------------------------------------------------- the window

const connectDesktop = async () => {
  const { backendUrl, controlEndpoint } = iso();
  const browser = await chromium.connectOverCDP(controlEndpoint);
  const page = browser.contexts()[0].pages().find((p) => !p.url().startsWith('devtools'));
  let headers = null;
  page.on('request', (request) => {
    if (!request.url().startsWith(backendUrl) || headers) return;
    request.allHeaders().then((all) => {
      headers = Object.fromEntries(Object.entries(all).filter(([name]) => !name.startsWith(':') && !['content-length', 'host', 'content-type', 'accept-encoding'].includes(name)));
    }).catch(() => undefined);
  });
  const frames = recordFrames(page);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await appReady(page);
  await until('the window\'s own request to its node', () => headers, 60_000);
  const rest = async (method, route, body) => {
    const response = await fetch(`${backendUrl}${route}`, { method, headers: { ...headers, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const text = await response.text();
    let parsed = null; try { parsed = JSON.parse(text); } catch { /* not JSON */ }
    return { status: response.status, body: parsed };
  };
  const gql = async (query, variables = {}) => {
    const { body, status } = await rest('POST', '/graphql', { query, variables });
    if (!body || body.errors?.length) throw new Error(`graphql ${status}: ${JSON.stringify(body?.errors ?? null).slice(0, 600)}`);
    return body.data;
  };
  return { browser, page, frames, gql, rest, backendUrl };
};

const appReady = (page) => page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$router), null, { timeout: 180_000 });

/** The run sockets' frames a case reads. Only sockets opened after this call are seen. */
const recordFrames = (page) => {
  const frames = [];
  const keep = /^(SEND_MESSAGE|INTERRUPT_GENERATION|AGENT_COMMAND_ACK|AGENT_STATUS|ERROR|TURN_[A-Z_]+|TOOL_[A-Z_]+|BACKGROUND_TASK_UPDATED|SEGMENT_CONTENT|SEGMENT_CONTENT_BATCH)$/;
  page.on('websocket', (socket) => {
    const route = socket.url().replace(/^wss?:\/\/[^/]+/, '').split('?')[0];
    if (!/\/ws\/(agent|agent-team|agent-org)\//.test(route)) return;
    // Only the run under test: the app keeps other runs' sockets open, and their turns are not this case's.
    const mine = () => !frames.only || route.includes(frames.only);
    const take = (dir) => (event) => {
      if (!mine()) return;
      let frame; try { frame = JSON.parse(String(event.payload)); } catch { return; }
      if (!keep.test(frame?.type ?? '')) return;
      const p = frame.payload ?? {};
      if (frame.type === 'SEGMENT_CONTENT_BATCH') {
        for (const item of p.items ?? []) frames.push({ at: Date.now(), dir, route, type: 'SEGMENT_CONTENT', turn: item.turn_id ?? null, delta: String(item.delta ?? '') });
        return;
      }
      const text = (value) => (value == null ? null : typeof value === 'object' ? JSON.stringify(value).slice(0, 120) : value);
      frames.push({ at: Date.now(), dir, route, type: frame.type, status: text(p.status ?? p.new_status), code: typeof p.code === 'string' ? p.code : null,
        state: p.state ?? null, accepted: p.accepted ?? null, command: p.command_type ?? null, turn: String(p.turn_id ?? p.turnId ?? '') || null,
        delta: frame.type === 'SEGMENT_CONTENT' ? String(p.delta ?? '') : null,
        tool: p.tool_name ?? null, content: typeof p.content === 'string' ? p.content.slice(0, 90) : null,
        message: typeof p.message === 'string' ? p.message.slice(0, 160) : null });
    };
    socket.on('framesent', take('up'));
    socket.on('framereceived', take('down'));
  });
  return frames;
};

const frameLines = (frames, since) => frames.filter((f) => f.at >= since && f.type !== 'SEGMENT_CONTENT').map((f) => `${((f.at - since) / 1000).toFixed(1)} ${f.dir} ${f.type}${[f.command, f.state, f.accepted === false ? 'rejected' : null, f.code, f.status, f.tool, f.turn ? `turn=…${f.turn.slice(-10)}` : null, f.content ? `"${f.content}"` : null, f.message ? `(${f.message})` : null].filter(Boolean).map((v) => ` ${v}`).join('')}`);

const ui = (page) => {
  const box = () => page.locator('textarea.composer-text:visible').last();
  const button = () => page.locator(`button[aria-label="${SEND}"]:visible, button[aria-label="${STOP}"]:visible, button[aria-label="${STOPPING}"]:visible`).last();
  const buttonState = async () => `${await button().getAttribute('aria-label')}${await button().isEnabled() ? '' : ' (disabled)'}`;
  const open = () => page.evaluate(() => {
    const context = document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$pinia._s.get('activeContext')?.activeAgentContext;
    if (!context) return null;
    const run = context.state;
    const part = (segment) => segment.type === 'error' ? `[error ${segment.code}: ${segment.message}]`
      : segment.invocationId ? `[${segment.toolName ?? segment.type} ${segment.status}]` : String(segment.content ?? '');
    return { status: run.currentStatus, sending: context.submissionPending,
      tray: (run.pendingMessages ?? []).map((m) => m.text),
      said: run.conversation.messages.filter((m) => m.type !== 'user').map((m) => m.segments.filter((s) => !s.invocationId && s.type === 'text').map((s) => String(s.content ?? '')).join(' ')).join('\n'),
      rows: run.conversation.messages.map((m) => m.type === 'user' ? `user: ${m.text.replace(/\s+/g, ' ').slice(0, 200)}` : `agent: ${m.segments.map(part).join(' ').replace(/\s+/g, ' ').slice(0, 300)}`) };
  });
  const now = async () => ({ button: await buttonState(), box: await box().inputValue(), ...(await open()) });
  const type = async (text) => { await box().click(); await page.keyboard.type(text, { delay: 2 }); };
  const clear = async () => { await box().click(); await page.keyboard.press('Meta+A'); await page.keyboard.press('Backspace'); };
  const waitButton = (label, ms = 30_000) => until(`button "${label}"`, async () => (await buttonState()) === label, ms);
  const running = (status) => /running/i.test(String(status));
  return { box, button, buttonState, open, now, type, clear, waitButton, running };
};

const goto = async (page, route) => {
  await page.evaluate((to) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(to), route);
  await page.locator('textarea.composer-text:visible').last().waitFor({ timeout: 90_000 });
  await sleep(2_500);
};

const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.png`) }).catch(() => undefined);

// ---------------------------------------------------------------- setup

const launchOf = (s, rt) => ({ workspaceRootPath: WORKSPACE, llmModelIdentifier: s.models[rt], llmConfig: RUNTIMES[rt].config, autoExecuteTools: true, runtimeKind: RUNTIMES[rt].kind });

const createRun = async (desk, s, rt, definitionId = s.ids.engineer) => {
  const created = (await desk.gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}',
    { input: { agentDefinitionId: definitionId, ...launchOf(s, rt) } })).createAgentRun;
  if (!created.success) throw new Error(created.message);
  return created.runId;
};

const setup = async () => {
  await fsp.mkdir(WORKSPACE, { recursive: true });
  await fsp.writeFile(path.join(WORKSPACE, 'job.sh'), '#!/bin/sh\ni=1\nwhile [ $i -le "$1" ]; do echo "line $i of $1"; i=$((i+1)); sleep 1; done\necho "JOB FINISHED $1"\n', { mode: 0o755 });
  const painter = await chromium.launch({ executablePath: CHROME, headless: true });
  const canvas = await painter.newPage({ viewport: { width: 480, height: 200 } });
  for (const [rt, { word }] of Object.entries(RUNTIMES)) {
    await canvas.setContent(`<body style="margin:0;background:#fff;display:flex;align-items:center;justify-content:center;height:100vh;font:bold 44px Helvetica">CODE WORD: ${word}</body>`);
    await canvas.screenshot({ path: path.join(BOX, `picture-${rt}.png`) });
  }
  await painter.close();

  const desk = await connectDesktop();
  const kinds = (await desk.gql('{ runtimeAvailabilityKinds }')).runtimeAvailabilityKinds;
  const availability = {};
  for (const kind of kinds) availability[kind] = (await desk.gql('query($k:String!){runtimeAvailability(runtimeKind:$k){enabled reason}}', { k: kind })).runtimeAvailability;
  console.log(JSON.stringify({ availability }, null, 1));
  const models = {}; const offered = {};
  for (const [rt, { kind, model }] of Object.entries(RUNTIMES)) {
    const found = (await desk.gql('query($k:String){providerModelCatalogSnapshots(runtimeKind:$k){llmModels{modelIdentifier}}}', { k: kind }))
      .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((m) => m.modelIdentifier));
    offered[rt] = found;
    models[rt] = model ? found.find((id) => id === model) ?? found.find((id) => id.includes(model)) ?? null : found[0] ?? null;
  }
  console.log(JSON.stringify({ models, offered: Object.fromEntries(Object.entries(offered).map(([k, v]) => [k, v.slice(0, 12)])) }, null, 1));

  await desk.gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: WORKSPACE } }).catch(() => undefined);
  const define = async (name, description, instructions, toolNames = ['run_bash', 'read_file']) => (await desk.gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name, role: 'engineer', description, instructions, toolNames } })).createAgentDefinition.id;
  const how = 'You are a helpful engineer. Run shell commands exactly as asked, in the foreground unless told otherwise.';
  const ids = { engineer: await define('Box Engineer', 'Runs commands', how), lead: await define('Box Lead', 'Leads', how), mate: await define('Box Mate', 'Helps', how), worker: await define('Box Worker', 'Org worker', how) };
  for (const name of REVIEWERS) await define(name, `${name}: reads changes`, 'You review changes when asked.', []);
  ids.team = (await desk.gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: { name: 'Box Crew', description: 'Box crew',
    instructions: 'Work together.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: ids.lead, refScope: 'SHARED' }, { memberName: 'mate', ref: ids.mate, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  ids.org = (await desk.gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}',
    { i: { name: 'Box Office', description: 'Box office', instructions: 'Work together.', handoffs: [], members: [{ memberName: 'worker', ref: ids.worker, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
  fs.writeFileSync(STATE_FILE, JSON.stringify({ ids, models, availability }, null, 2), { mode: 0o600 });
  await desk.browser.close();
};

// ---------------------------------------------------------------- shared steps

const envLine = (s, rt, surface = 'desktop window') => `isolated app \`${iso().instanceId}\` built from this worktree, ${surface}; ${rt} \`${s.models[rt]}\`${RUNTIMES[rt].config ? ` ${RUNTIMES[rt].config.reasoning_effort}` : ''}; macOS arm64`;

/** The first message, sent from the box to the idle run, then the wait until its command has run for 10 s. */
const startJob = async (page, view, rec, count, ask = 'When it ends, tell me its last line.') => {
  await view.type(`Run this command in the foreground and wait for it: \`./job.sh ${count}\` ${ask}`);
  await view.waitButton(SEND);
  await page.keyboard.press('Enter');
  await until(`the command job.sh ${count} is running`, () => jobs(count).length, 120_000, 300);
  const startedAt = Date.now();
  rec.note(`the command ./job.sh ${count} is running`);
  await sleep(10_000);
  return startedAt;
};

/** One send from the box to the working run; returns when it was sent. */
const sendWorking = async (page, view, rec, text, how, label) => {
  await view.type(text);
  await view.waitButton(SEND, 30_000).catch(() => undefined);
  const typed = await view.now();
  rec.check(`${label}: with text typed the button is Send`, typed.button === SEND, typed.button);
  const at = Date.now();
  if (how === 'Enter') await page.keyboard.press('Enter'); else await view.button().click();
  rec.note(`${label} sent with ${how === 'Enter' ? 'Enter' : 'the button'}: "${text.slice(0, 80)}"`);
  const emptied = await until('the box empty', async () => (await view.box().inputValue()) === '', 15_000).catch(() => false);
  await sleep(700);
  const after = await view.now();
  rec.check(`${label}: the box is empty after the send`, emptied && after.box === '', after.box.slice(0, 120));
  rec.check(`${label}: the run still shows working and the button is Stop`, view.running(after.status) && after.button === STOP, { status: after.status, button: after.button, sending: after.sending });
  return at;
};

/** Enter on the empty box of the working run: nothing is sent, nothing is stopped. */
const emptyEnter = async (page, view, rec, frames) => {
  const at = Date.now();
  await view.box().click();
  await page.keyboard.press('Enter');
  await sleep(2_000);
  const after = await view.now();
  const up = frames.filter((f) => f.at >= at && f.dir === 'up').map((f) => f.type);
  rec.check('empty box: Enter sends nothing and stops nothing', up.length === 0 && view.running(after.status) && after.button === STOP, { up, status: after.status, button: after.button });
};

/** How much the agent has said so far, so a later search sees only what it says after a send. */
const saidSoFar = async (view) => (await view.open()).said.length;
const saidAfter = (view, needle, ms, from = 0) => until(`the agent says "${needle}"`, async () => (await view.open()).said.slice(from).includes(needle), ms, 200).then(() => Date.now()).catch(() => null);
const turnEnds = (frames, since) => frames.filter((f) => f.at >= since && f.dir === 'down' && /^TURN_(COMPLETED|INTERRUPTED|FAILED|ENDED|CANCELLED)$/.test(f.type));
const turnStarts = (frames, since) => frames.filter((f) => f.at >= since && f.dir === 'down' && f.type === 'TURN_STARTED');
/** The turn running at `at`, and the turn whose text, sent after `at`, holds `needle`. */
const turnAt = (frames, at) => frames.filter((f) => f.at <= at && f.type === 'TURN_STARTED').at(-1)?.turn ?? null;
const turnSaying = (frames, at, needle) => {
  const byTurn = new Map();
  for (const f of frames) if (f.at >= at && f.type === 'SEGMENT_CONTENT') byTurn.set(f.turn, (byTurn.get(f.turn) ?? '') + f.delta);
  return [...byTurn].find(([, text]) => text.includes(needle))?.[0] ?? null;
};
const sameTurn = (rec, name, frames, sentAt, needle) => {
  const running = turnAt(frames, sentAt); const answering = turnSaying(frames, sentAt, needle);
  return rec.check(name, running && answering === running, { runningAtSend: running?.slice(-12) ?? null, answeredIn: answering?.slice(-12) ?? null });
};
const sends = (frames, since) => frames.filter((f) => f.at >= since && f.dir === 'up' && f.type === 'SEND_MESSAGE');
const interrupts = (frames, since) => frames.filter((f) => f.at >= since && f.dir === 'up' && f.type === 'INTERRUPT_GENERATION');

const finish = async (desk, rec, view, since, error) => {
  const last = await view.now().catch(() => null);
  if (last) rec.block('Conversation at the end', last.rows ?? []);
  rec.block('Run stream frames (seconds after the run was opened)', frameLines(desk.frames, since).slice(-90));
  if (error) await shot(desk.page, `${rec.id}-failure`);
  const result = await rec.save(error);
  await desk.browser.close();
  if (result !== 'Pass') process.exitCode = 1;
};

const standalone = async (id, title, rt, body) => {
  const s = state();
  const desk = await connectDesktop();
  const rec = record(id, title, envLine(s, rt));
  const view = ui(desk.page);
  const since = Date.now();
  let failure;
  try {
    const runId = await createRun(desk, s, rt);
    desk.frames.only = runId;
    await goto(desk.page, `/chat?id=${runId}`);
    rec.note(`run ${runId} opened in the chat view`);
    await body({ s, desk, rec, view, page: desk.page, frames: desk.frames, since, runId });
  } catch (error) { failure = error; }
  await finish(desk, rec, view, since, failure);
};

// ---------------------------------------------------------------- journeys

/** AC-001 and AC-015: a long command, two messages from the box (the second with a picture), the command ends. */
const journeyA = (rt) => standalone(`R3-J3-${RUNTIMES[rt].label}-A`, `AC-001, AC-015 from the message box, ${rt}`, rt, async ({ rec, view, page, frames }) => {
  const count = 150;
  const startedAt = await startJob(page, view, rec, count);
  const idle = await view.now();
  rec.check('while the command runs, the empty box shows Stop', idle.button === STOP && idle.box === '' && view.running(idle.status), { button: idle.button, status: idle.status });
  await shot(page, `${rec.id}-1-empty-box-stop`);
  await emptyEnter(page, view, rec, frames);

  const word = RUNTIMES[rt].word;
  const sum = { text: M_SUM, needle: '42', picture: false };
  const picture = { text: 'What is the code word in the attached picture? Answer with the word now. Your command stays valid.', needle: word, picture: true };
  // Codex can answer and end its turn within a second, sooner than a file uploads; so there the picture goes first.
  const order = rt === 'codex' ? [picture, sum] : [sum, picture];
  const attach = async () => {
    await page.locator('input[type="file"]').last().setInputFiles(path.join(BOX, `picture-${rt}.png`));
    await until('the attachment listed', async () => (await page.getByText(/Context Files \(1\)/).count()) > 0, 30_000);
    rec.note('a picture attached (it shows a code word the text never says)');
  };
  const sendOne = async (message, how, label) => {
    if (message.picture) await attach();
    message.sentAt = await sendWorking(page, view, rec, message.text, how, `${label}${message.picture ? ' (with a picture)' : ''}`);
    return message.sentAt;
  };
  const mark = Date.now();
  const base = await saidSoFar(view);
  const first = await sendOne(order[0], 'Enter', 'message 1');
  const second = await sendOne(order[1], 'button', 'message 2');
  rec.check('message 2 was sent into the same running turn', turnEnds(frames, first).filter((f) => f.at <= second).length === 0 && turnAt(frames, second) === turnAt(frames, first), { endsBetween: turnEnds(frames, first).filter((f) => f.at <= second).length });
  await shot(page, `${rec.id}-2-both-sent`);
  const answered = await saidAfter(view, '42', 90_000, base);
  const seconds = answered ? ((answered - sum.sentAt) / 1000).toFixed(1) : null;
  rec.check('AC-001: the answer appears within about 15 s', answered && answered - sum.sentAt <= 17_000, `${seconds} s after the send`);
  rec.check('AC-001: the command still runs when the answer appears', jobs(count).length > 0, { processes: jobs(count).length });
  sameTurn(rec, 'AC-001: the answer is in the turn that was running', frames, sum.sentAt, '42');
  const read = await saidAfter(view, word, 120_000, base);
  rec.check('the agent reads the attached picture', Boolean(read), read ? `${word} said ${((read - picture.sentAt) / 1000).toFixed(1)} s after its send` : `${word} not said`);
  sameTurn(rec, 'the picture is answered in the turn that was running', frames, picture.sentAt, word);
  rec.check('the command still runs when both are answered', jobs(count).length > 0, { processes: jobs(count).length });
  await shot(page, `${rec.id}-3-answered-while-running`);

  await until('the command ends', () => jobs(count).length === 0, 240_000, 500);
  const ran = (Date.now() - startedAt) / 1000;
  rec.note('the command ended');
  rec.check('AC-001: the command ran to its end', ran >= count - 3, `${ran.toFixed(0)} s for ${count} one-second lines`);
  const last = new RegExp(`line ${count} of ${count}|JOB FINISHED ${count}`, 'i');
  const reports = async (ms) => until('the last line reported', async () => last.test((await view.open()).said.slice(base)), ms, 500).then(() => true).catch(() => false);
  let reported = await reports(rt === 'codex' ? 20_000 : 150_000);
  if (rt === 'codex' && !reported) {
    // Codex is not woken when a command outlives its turn (AC-004 leaves it out), so the user asks.
    await until('the run idle', async () => !view.running((await view.open()).status), 120_000, 500);
    await view.type('Did the command finish? Tell me its last line.');
    await view.waitButton(SEND);
    await page.keyboard.press('Enter');
    rec.note('the agent was not woken; the user asks for the last line');
    reported = await reports(120_000);
  }
  await until('the turn ends', async () => !view.running((await view.open()).status), 180_000, 500);
  await sleep(2_000);
  const done = await view.open();
  rec.check(rt === 'codex' ? 'AC-001: the command\'s full output is there (asked afterwards)' : 'AC-001, AC-004: the agent reports the command\'s last line', reported, done.said.slice(-200));
  const both = sends(frames, mark).filter((f) => f.at <= second + 2_000).length;
  rec.check('both messages left once each, and no Stop was sent', both === 2 && interrupts(frames, mark).length === 0, { sends: both, stops: interrupts(frames, mark).length });
  rec.note(`turns after message 1: ${turnStarts(frames, mark).length} started, ${turnEnds(frames, mark).map((f) => f.type).join(', ') || 'none'} ended`);
  rec.check('neither message stopped a turn', !turnEnds(frames, mark).some((f) => f.type !== 'TURN_COMPLETED'), turnEnds(frames, mark).map((f) => f.type));
  await shot(page, `${rec.id}-4-end`);
});

/** AC-003 from the box: the message says the input changed. */
const journeyB = (rt) => standalone(`R3-J3-${RUNTIMES[rt].label}-B`, `AC-003 from the message box, ${rt}`, rt, async ({ rec, view, page, frames }) => {
  await startJob(page, view, rec, 300);
  const old = jobs(300);
  const mark = Date.now();
  const sent = await sendWorking(page, view, rec, M_CHANGED, 'Enter', 'the changed input');
  const gone = await until('the first command\'s processes are gone', () => jobs(300).length === 0, 180_000, 300).then(() => Date.now()).catch(() => null);
  rec.check('AC-003: the first command\'s processes are gone', Boolean(gone), gone ? `${old.length} process(es) gone ${((gone - sent) / 1000).toFixed(1)} s after Enter` : `still running: ${jobs(300).length}`);
  const ran = await saidAfter(view, 'JOB FINISHED 5', 60_000) ?? await saidAfter(view, '5 of 5', 60_000);
  await until('the turn ends', async () => !view.running((await view.open()).status), 180_000, 500);
  await sleep(2_000);
  const done = await view.open();
  rec.check('AC-003: the adjusted command ran and its last line is reported', Boolean(ran) || /JOB FINISHED 5\b|line 5 of 5/i.test(done.said), done.said.slice(-240));
  const calls = frames.filter((f) => f.at >= sent && f.type === 'TOOL_EXECUTION_STARTED' && /run_bash|bash|terminal|shell|command/i.test(f.tool ?? '')).map((f) => f.tool);
  rec.check('the adjusted command is a new command call, made after the message', calls.length >= 1, calls);
  rec.check('no Stop was sent; one turn', interrupts(frames, mark).length === 0 && turnStarts(frames, mark).length === 0, { stops: interrupts(frames, mark).length, turnStarts: turnStarts(frames, mark).length });
  await shot(page, `${rec.id}-end`);
});

/** AC-015's Stop half: an empty box offers Stop, Enter does nothing, the button stops; while stopping nothing is sent. */
const journeyC = (rt) => standalone(`R3-J3-${RUNTIMES[rt].label}-C`, `AC-015 Stop from the message box, ${rt}`, rt, async ({ rec, view, page, frames }) => {
  // Each runtime its own line count, so a command one of them leaves behind is never counted for another.
  const count = { autobyteus: 121, claude: 122, codex: 123, grok: 124 }[rt];
  const startedAt = await startJob(page, view, rec, count);
  await view.type('a draft');
  await view.waitButton(SEND);
  rec.check('with a draft the button is Send', (await view.buttonState()) === SEND, await view.buttonState());
  await view.clear();
  await sleep(500);
  const emptied = await view.now();
  rec.check('the draft deleted: the button is Stop again', emptied.button === STOP && emptied.box === '', { button: emptied.button, box: emptied.box });
  await emptyEnter(page, view, rec, frames);
  await view.box().click();
  const mark = Date.now();
  await view.button().click();
  const atClick = await view.buttonState();
  await page.keyboard.insertText('and then this');
  const atEnter = await view.buttonState();
  await page.keyboard.press('Enter');
  const afterEnter = await view.buttonState();
  rec.note(`the button after the click: "${atClick}"; when Enter was pressed: "${atEnter}"; right after: "${afterEnter}"`);
  await until('the turn stopped', async () => !view.running((await view.open()).status), 60_000, 200);
  await sleep(3_000);
  const stopped = await view.now();
  rec.check('the button stopped the turn (one Stop)', interrupts(frames, mark).length === 1 && !view.running(stopped.status), { stops: interrupts(frames, mark).length, status: stopped.status });
  if (atEnter.startsWith(STOPPING)) {
    rec.check('during "Stopping…" Enter sends nothing and the text stays', sends(frames, mark).length === 0 && stopped.box === 'and then this', { sends: sends(frames, mark).length, box: stopped.box });
  } else {
    rec.note(`"Stopping…" had already passed when Enter was pressed (${atEnter}); the Enter then sent: ${sends(frames, mark).length}`);
  }
  await until('the command of the stopped turn is gone', () => jobs(count).length === 0, 30_000, 500).catch(() => undefined);
  if (rt === 'codex') {
    // Codex keeps its own exec session when a turn is interrupted; this ticket changes no Codex source.
    rec.note(`30 s after Stop the command's process ${jobs(count).length ? 'still runs' : 'is gone'} (observed, not required: REQ-008 keeps Stop as it was)`);
    await until('it ends by itself', () => jobs(count).length === 0, 200_000, 1_000);
    rec.note(`the process ended ${((Date.now() - startedAt) / 1000).toFixed(0)} s after the command started`);
  } else {
    rec.check('the stopped turn\'s command is gone', jobs(count).length === 0, { processes: jobs(count).length });
  }
  await view.clear();
  await shot(page, `${rec.id}-stopped`);
});

/** AC-015 on a member run: two messages right after each other, Enter on an empty box, Stop. */
const memberJourney = async (id, title, openMember) => {
  const s = state();
  const desk = await connectDesktop();
  const rec = record(id, title, envLine(s, 'autobyteus'));
  const view = ui(desk.page);
  const since = Date.now();
  let failure;
  try {
    const { page, frames } = desk;
    await openMember(desk, s, rec);
    await startJob(page, view, rec, 90);
    const idle = await view.now();
    rec.check('while the command runs, the empty box shows Stop', idle.button === STOP && view.running(idle.status), { button: idle.button, status: idle.status });
    const mark = Date.now();
    const base = await saidSoFar(view);
    const first = await sendWorking(page, view, rec, M_SUM, 'Enter', 'message 1');
    await sendWorking(page, view, rec, 'Also, what is 100 - 1? Answer now. Your command stays valid.', 'button', 'message 2');
    const one = await saidAfter(view, '42', 90_000, base);
    const two = await saidAfter(view, '99', 60_000, base);
    rec.check('both messages are answered while the command runs', one && two && jobs(90).length > 0, { first: one ? ((one - first) / 1000).toFixed(1) : null, second: Boolean(two), processes: jobs(90).length });
    sameTurn(rec, 'message 1 is answered in the turn that was running', frames, first, '42');
    rec.check('no other turn started', turnStarts(frames, mark).length === 0, { starts: turnStarts(frames, mark).length });
    rec.check('two messages left, both accepted', sends(frames, mark).length === 2 && !frames.some((f) => f.at >= mark && (f.type === 'ERROR' || f.accepted === false || f.code)), frameLines(frames, mark).filter((l) => /_ACK|ERROR|SEND_MESSAGE/.test(l)));
    await emptyEnter(page, view, rec, frames);
    await shot(page, `${rec.id}-1-two-answered`);
    const stopMark = Date.now();
    await view.button().click();
    await until('the turn stopped', async () => !view.running((await view.open()).status), 60_000, 200);
    await sleep(3_000);
    const stopped = await view.now();
    rec.check('the button with an empty box stops the turn', interrupts(frames, stopMark).length === 1 && !view.running(stopped.status), { stops: interrupts(frames, stopMark).length, status: stopped.status, button: stopped.button });
    await shot(page, `${rec.id}-2-stopped`);
  } catch (error) { failure = error; }
  await finish(desk, rec, view, since, failure);
};

const team = () => memberJourney('R3-J3-TEAM', 'AC-015, a Team member (the coordinator)', async (desk, s, rec) => {
  const launch = launchOf(s, 'autobyteus');
  const created = (await desk.gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: { teamDefinitionId: s.ids.team,
    teamConfigs: [{ teamAddress: '/', ...launch }], memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: s.ids.lead, ...launch }, { memberAddress: '/mate', agentDefinitionId: s.ids.mate, ...launch }] } })).createAgentTeamRun;
  if (!created.success) throw new Error(created.message);
  const tree = (await desk.gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: created.teamRunId })).getTeamRunResumeConfig.executionTree;
  const lead = tree.root_team.members.find((m) => m.address === '/lead').agent_run_id;
  desk.frames.only = created.teamRunId;
  await goto(desk.page, `/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${created.teamRunId}&workspaceExecutionAgentRunId=${lead}`);
  rec.note(`team run ${created.teamRunId}, member /lead opened`);
});

const org = () => memberJourney('R3-J3-ORG', 'AC-015, an Org member', async (desk, s, rec) => {
  const created = (await desk.gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
    { i: { agentOrgDefinitionId: s.ids.org, rootConfiguration: launchOf(s, 'autobyteus'), agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
  if (!created.success) throw new Error(created.message);
  desk.frames.only = created.agentOrgRunId;
  await desk.page.evaluate((to) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(to), `/workspace?rootSubjectKind=agent_org&definitionId=${s.ids.org}&orgRunId=${created.agentOrgRunId}&mode=active`);
  await desk.page.locator('button[aria-label^="worker,"]').first().click({ timeout: 90_000 });
  await desk.page.locator('textarea.composer-text:visible').last().waitFor({ timeout: 90_000 });
  await sleep(2_500);
  rec.note(`org run ${created.agentOrgRunId}, member worker opened`);
});

/** Chooses agents in the `@` menu as the user does: type `@`, part of the name, Enter. */
const mention = async (page, view, name) => {
  await view.box().click();
  await page.keyboard.press('End');
  await page.keyboard.type(`@${name.split(' ')[0]}`, { delay: 30 });
  await sleep(900);
  await page.keyboard.press('Enter');
  await until(`@${name} in the box`, async () => (await view.box().inputValue()).includes(`@${name} `), 10_000);
};

/** UC-016 with `@`: a message that mentions one agent, sent to the working run (held until the node accepts it). */
const mentionOne = () => standalone('R3-J3-MENTION', 'a message with one @ mention to a working agent', 'autobyteus', async ({ rec, view, page, frames }) => {
  await startJob(page, view, rec, 90);
  const mark = Date.now();
  await view.box().click();
  await mention(page, view, REVIEWERS[0]);
  await page.keyboard.type('is our reviewer. What is 17 + 25? Answer now. Your command stays valid.', { delay: 2 });
  await view.waitButton(SEND);
  const base = await saidSoFar(view);
  const at = Date.now();
  await page.keyboard.press('Enter');
  rec.note('the message with the mention sent with Enter');
  await until('the box empty', async () => (await view.box().inputValue()) === '', 30_000);
  rec.note(`the box emptied after ${((Date.now() - at) / 1000).toFixed(1)} s`);
  const answered = await saidAfter(view, '42', 90_000, base);
  await sleep(700);
  const after = await view.now();
  rec.check('the message is sent once and accepted', sends(frames, mark).length === 1 && !frames.some((f) => f.at >= mark && (f.type === 'ERROR' || f.accepted === false || f.code)), frameLines(frames, mark).filter((l) => /SEND|ACK|ERROR/.test(l)));
  rec.check('answered while the command runs', answered && jobs(90).length > 0, { seconds: answered ? ((answered - at) / 1000).toFixed(1) : null, processes: jobs(90).length });
  sameTurn(rec, 'answered in the turn that was running', frames, at, '42');
  rec.check('the run keeps working and shows no error', view.running(after.status) && !after.rows.join(' ').includes('[error'), { status: after.status });
  await shot(page, `${rec.id}-sent`);
  await view.button().click();
  await until('the turn stopped', async () => !view.running((await view.open()).status), 60_000, 200);
});

/** AC-015's boundary: the node refuses a send (nine mentions, the limit is eight) while the command runs. */
const refuse = () => standalone('R3-J3-REFUSE', 'a send the node refuses while the agent works (nine @ mentions)', 'autobyteus', async ({ rec, view, page, frames }) => {
  await startJob(page, view, rec, 120);
  const mark = Date.now();
  await view.box().click();
  for (const name of REVIEWERS) await mention(page, view, name);
  await page.keyboard.type('please all review the change.', { delay: 2 });
  await view.waitButton(SEND);
  await page.keyboard.press('Enter');
  rec.note('one message with nine mentions sent with Enter');
  await until('the refusal shown', async () => (await view.open()).rows.join(' ').includes('[error'), 30_000, 200);
  await sleep(3_000);
  const after = await view.now();
  const errors = after.rows.join('\n').match(/\[error [^\]]+\]/g) ?? [];
  const answers = frameLines(frames, mark).filter((l) => /SEND|ACK|ERROR/.test(l));
  rec.check('the node refused it', frames.some((f) => f.at >= mark && f.dir === 'down' && f.code === 'COLLABORATOR_MENTION_INVALID'), answers);
  rec.check('the message and its error are shown', after.rows.some((r) => r.startsWith('user:') && r.includes('@Ash Reviewer')) && errors.length >= 1, { errors });
  rec.note(`error rows shown: ${errors.length}`);
  rec.check('the agent still shows working', view.running(after.status), after.status);
  rec.check('the empty box shows Stop', after.box === '' && after.button === STOP, { button: after.button, box: after.box.slice(0, 80), sending: after.sending });
  rec.check('the command keeps running and no Stop was sent', jobs(120).length > 0 && interrupts(frames, mark).length === 0, { processes: jobs(120).length, stops: interrupts(frames, mark).length });
  await shot(page, `${rec.id}-1-refused`);
  const next = Date.now();
  const base = await saidSoFar(view);
  const at = await sendWorking(page, view, rec, M_SUM, 'Enter', 'the next message');
  const answered = await saidAfter(view, '42', 90_000, base);
  rec.check('the next message is answered', answered, { seconds: answered ? ((answered - at) / 1000).toFixed(1) : null });
  sameTurn(rec, 'the next message is answered in the turn that was running', frames, at, '42');
  await shot(page, `${rec.id}-2-next-answered`);
  await view.button().click();
  await until('the turn stopped', async () => !view.running((await view.open()).status), 60_000, 200);
});

/** UC-010 from the box: a runtime that cannot take a message mid-turn queues it and runs it after the turn. */
const queued = async () => {
  const s = state();
  RUNTIMES.antigravity = { kind: 'antigravity_cli', model: null, config: null, label: 'AGY' };
  const desk = await connectDesktop();
  const found = (await desk.gql('query($k:String){providerModelCatalogSnapshots(runtimeKind:$k){llmModels{modelIdentifier}}}', { k: 'antigravity_cli' }))
    .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((m) => m.modelIdentifier));
  const rec = record('R3-J3-UC010', 'a message from the box to a working Antigravity agent', `isolated app \`${iso().instanceId}\`, desktop window; antigravity \`${s.models.antigravity = found.find((m) => /flash/i.test(m)) ?? found[0]}\``);
  const view = ui(desk.page);
  const since = Date.now();
  let failure;
  try {
    const { page, frames } = desk;
    const runId = await createRun(desk, s, 'antigravity');
    frames.only = runId;
    await goto(page, `/chat?id=${runId}`);
    await startJob(page, view, rec, 60);
    const mark = Date.now();
    await sendWorking(page, view, rec, M_SUM, 'Enter', 'the message');
    const waiting = await view.now();
    await shot(page, `${rec.id}-1-queued`);
    rec.check('the message waits (shown in the tray)', waiting.tray.some((t) => t.includes('17 + 25')), { tray: waiting.tray, rows: waiting.rows.slice(-2) });
    rec.check('the command keeps running', jobs(60).length > 0, { processes: jobs(60).length });
    const answered = await saidAfter(view, '42', 240_000);
    rec.check('delivered after the turn and answered', Boolean(answered) && turnEnds(frames, mark).length >= 1, { ends: turnEnds(frames, mark).map((f) => f.type) });
    await until('idle', async () => !view.running((await view.open()).status), 120_000, 500);
    await shot(page, `${rec.id}-2-delivered`);
  } catch (error) { failure = error; }
  await finish(desk, rec, view, since, failure);
};

/** UC-010 and Stop: a message waiting for the turn's end when the user presses Stop must not be lost. */
const stopQueued = async (rt) => {
  const kind = { antigravity: 'antigravity_cli', deepseek: 'deepseek_harness' }[rt];
  const s = state();
  const desk = await connectDesktop();
  const found = (await desk.gql('query($k:String){providerModelCatalogSnapshots(runtimeKind:$k){llmModels{modelIdentifier}}}', { k: kind }))
    .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((m) => m.modelIdentifier));
  const model = found.find((m) => /flash/i.test(m)) ?? found[0];
  RUNTIMES[rt] = { kind, model: null, config: null };
  s.models[rt] = model;
  const rec = record(`R3-J3-STOPQ-${rt === 'antigravity' ? 'AGY' : 'DS'}`, `Stop while a message from the box waits, ${rt}`, `isolated app \`${iso().instanceId}\`, desktop window; ${rt} \`${model}\``);
  const view = ui(desk.page);
  const since = Date.now();
  let failure;
  try {
    const { page, frames } = desk;
    const runId = await createRun(desk, s, rt);
    frames.only = runId;
    await goto(page, `/chat?id=${runId}`);
    await startJob(page, view, rec, 100);
    await sendWorking(page, view, rec, M_SUM, 'Enter', 'the message');
    const waiting = await view.now();
    rec.check('the message waits (shown in the tray)', waiting.tray.some((t) => t.includes('17 + 25')), { tray: waiting.tray });
    await shot(page, `${rec.id}-1-queued`);
    const mark = Date.now();
    await view.button().click();
    rec.note('Stop pressed with the empty box');
    await until('Stop answered', () => frames.some((f) => f.at >= mark && f.dir === 'down' && f.type === 'TURN_INTERRUPTED'), 60_000).catch(() => undefined);
    await sleep(25_000);
    const after = await view.now();
    await shot(page, `${rec.id}-2-after-stop`);
    const shown = after.rows.some((r) => r.startsWith('user:') && r.includes('17 + 25')) || after.tray.some((t) => t.includes('17 + 25'));
    const answered = after.said.includes('42');
    const errors = after.rows.join('\n').match(/\[error [^\]]+\]/g) ?? [];
    rec.check('the waiting message is not lost: answered, still shown, or back in the box', answered || shown || after.box.includes('17 + 25'), { answered, shown, box: after.box.slice(0, 60), errors, status: after.status });
    await view.clear().catch(() => undefined);
    if (view.running((await view.open()).status)) { await view.button().click(); await sleep(5_000); }
  } catch (error) { failure = error; }
  await finish(desk, rec, view, since, failure);
};

// ---------------------------------------------------------------- phone

/** A plain TCP forwarder to the node: the phone's link. `cut()` closes every connection and takes no new one. */
const forwarder = async (targetPort) => {
  const sockets = new Set(); let down = false;
  const server = net.createServer((client) => {
    if (down) { client.destroy(); return; }
    const upstream = net.connect(targetPort, '127.0.0.1');
    for (const socket of [client, upstream]) { sockets.add(socket); socket.on('close', () => sockets.delete(socket)); socket.on('error', () => undefined); }
    client.pipe(upstream); upstream.pipe(client);
    client.on('close', () => upstream.destroy()); upstream.on('close', () => client.destroy());
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  return { port: server.address().port, cut: () => { down = true; for (const s of sockets) s.destroy(); }, restore: () => { down = false; }, close: () => { for (const s of sockets) s.destroy(); server.close(); } };
};

const phoneJourneys = async () => {
  const s = state();
  const desk = await connectDesktop();
  const link = await forwarder(Number(new URL(desk.backendUrl).port));
  const origin = `http://${PHONE_HOST}:${link.port}`;
  const chrome = await chromium.launch({ headless: true, executablePath: CHROME, args: [`--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
  const context = await chrome.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US' });
  await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
  const page = await context.newPage();
  const frames = recordFrames(page);
  const view = ui(page);
  try {
    const on = await desk.rest('PUT', '/rest/remote-access/settings', { phoneAccessEnabled: true });
    if (on.status !== 200) throw new Error(`Phone Access on: ${on.status}`);
    const pairing = await desk.rest('POST', '/rest/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: origin, serverName: 'Round 3 node', trustedPrivateHttpAcknowledged: true });
    if (pairing.status !== 201 || !pairing.body?.mobileUrl) throw new Error(`pairing session ${pairing.status}`);
    await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
    const pairButton = page.locator('[data-testid="mobile-pair-button"]');
    await pairButton.tap({ timeout: 60_000 });
    await pairButton.waitFor({ state: 'detached', timeout: 60_000 });
    await sleep(3_000);

    const openRun = async (rec) => {
      const runId = await createRun(desk, s, 'autobyteus');
      frames.only = runId;
      await page.goto(`${origin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      const row = page.locator(`[data-testid="mobile-run-row-agent:${runId}"]`);
      await row.waitFor({ timeout: 60_000 });
      await row.locator('[data-testid="mobile-run-open"]').tap();
      await view.box().waitFor({ timeout: 60_000 });
      await sleep(2_500);
      rec.note(`run ${runId} opened on the phone page (390x844, paired through Phone Access)`);
    };

    const run = async (id, title, body) => {
      const rec = record(id, title, envLine(s, 'autobyteus', 'headless Chrome 390x844 with touch, paired to the app\'s node through Phone Access'));
      const since = Date.now();
      let failure;
      try { await openRun(rec); await body(rec); } catch (error) { failure = error; await shot(page, `${id}-failure`); }
      link.restore();
      const last = await view.now().catch(() => null);
      if (last) rec.block('Conversation at the end', last.rows ?? []);
      rec.block('Run stream frames (seconds after the run was opened)', frameLines(frames, since).slice(-60));
      if ((await rec.save(failure)) !== 'Pass') process.exitCode = 1;
    };
    const tapButton = () => view.button().tap();
    const phoneSend = async (rec, text, how, label) => {
      await view.box().tap();
      await page.keyboard.type(text, { delay: 2 });
      const typed = await view.now();
      rec.check(`${label}: with text typed the button is Send`, typed.button === SEND, typed.button);
      const at = Date.now();
      if (how === 'Enter') await page.keyboard.press('Enter'); else await tapButton();
      rec.note(`${label} sent with ${how === 'Enter' ? 'Enter' : 'a tap on the button'}`);
      await until('the box empty', async () => (await view.box().inputValue()) === '', 15_000).catch(() => undefined);
      await sleep(700);
      const after = await view.now();
      rec.check(`${label}: the box is empty, the run working, the button Stop`, after.box === '' && view.running(after.status) && after.button === STOP, { box: after.box.slice(0, 80), status: after.status, button: after.button });
      return at;
    };

    await run('R3-J3-PHONE', 'AC-015 at phone size', async (rec) => {
      await view.box().tap();
      await page.keyboard.type('Run this command in the foreground and wait for it: ./job.sh 90 When it ends, tell me its last line.', { delay: 2 });
      await view.waitButton(SEND);
      await tapButton();
      await until('the command running', () => jobs(90).length, 120_000, 300);
      await sleep(10_000);
      const idle = await view.now();
      rec.check('while the command runs, the empty box shows Stop', idle.button === STOP && view.running(idle.status), { button: idle.button, status: idle.status });
      await shot(page, `${rec.id}-1-empty-stop`);
      const mark = Date.now();
      const first = await phoneSend(rec, M_SUM, 'tap', 'message 1');
      await phoneSend(rec, 'Also, what is 100 - 1? Answer now. Your command stays valid.', 'Enter', 'message 2');
      const one = await saidAfter(view, '42', 90_000); const two = await saidAfter(view, '99', 60_000);
      rec.check('both answered while the command runs', one && two && jobs(90).length > 0, { first: one ? ((one - first) / 1000).toFixed(1) : null, processes: jobs(90).length });
      sameTurn(rec, 'answered in the turn that was running', frames, first, '42');
      const before = Date.now();
      await view.box().tap(); await page.keyboard.press('Enter'); await sleep(2_000);
      rec.check('empty box: Enter sends nothing and stops nothing', frames.filter((f) => f.at >= before && f.dir === 'up').length === 0 && (await view.buttonState()) === STOP, await view.buttonState());
      await shot(page, `${rec.id}-2-two-answered`);
      const stopMark = Date.now();
      await tapButton();
      await until('the turn stopped', async () => !view.running((await view.open()).status), 60_000, 200);
      await sleep(2_000);
      rec.check('the button stops the turn', interrupts(frames, stopMark).length === 1, { stops: interrupts(frames, stopMark).length, status: (await view.open()).status });
      await shot(page, `${rec.id}-3-stopped`);
    });

    await run('R3-J3-LOSS', 'a send that fails: the phone loses its link while the agent works', async (rec) => {
      await view.box().tap();
      await page.keyboard.type('Run this command in the foreground and wait for it: ./job.sh 150 When it ends, tell me its last line.', { delay: 2 });
      await view.waitButton(SEND);
      await tapButton();
      await until('the command running', () => jobs(150).length, 120_000, 300);
      await sleep(10_000);
      const mark = Date.now();
      link.cut();
      rec.note('the link between the phone and the node is cut');
      await sleep(1_500);
      await view.box().tap();
      await page.keyboard.type(M_SUM, { delay: 2 });
      rec.check('with the link gone and text typed the button is Send', (await view.buttonState()) === SEND, await view.buttonState());
      await tapButton();
      rec.note('send tapped');
      await sleep(14_000);
      const failed = await view.now();
      const notice = await page.locator('[data-test="message-not-delivered-text"]').first().textContent().catch(() => null);
      await shot(page, `${rec.id}-1-not-delivered`);
      rec.check('the text is back in the box with a notice', failed.box === M_SUM && Boolean(notice), { box: failed.box.slice(0, 80), notice });
      rec.check('with the text back the button is Send', failed.button === SEND, failed.button);
      rec.check('the agent is still shown working', view.running(failed.status), failed.status);
      rec.check('the command keeps running', jobs(150).length > 0, { processes: jobs(150).length });
      await view.box().tap(); await page.keyboard.press('Meta+A'); await page.keyboard.press('Backspace');
      await sleep(700);
      const emptied = await view.now();
      rec.check('once the box is empty the button is Stop', emptied.button.startsWith(STOP), emptied.button);
      link.restore();
      rec.note('the link is back');
      await sleep(8_000);
      const back = await view.now();
      rec.check('after the link is back the run shows working', view.running(back.status), { status: back.status, button: back.button });
      const at = await phoneSend(rec, M_SUM, 'tap', 'the message sent again');
      const answered = await saidAfter(view, '42', 90_000);
      rec.check('it is answered while the command runs', answered && jobs(150).length > 0, { seconds: answered ? ((answered - at) / 1000).toFixed(1) : null, processes: jobs(150).length });
      sameTurn(rec, 'it is answered in the turn that was running', frames, at, '42');
      rec.check('no Stop was sent', interrupts(frames, mark).length === 0, { stops: interrupts(frames, mark).length });
      await shot(page, `${rec.id}-2-sent-after-return`);
      await tapButton();
      await until('the turn stopped', async () => !view.running((await view.open()).status), 60_000, 200);
    });
  } finally {
    await chrome.close().catch(() => undefined);
    link.close();
    const revoked = await desk.rest('DELETE', '/rest/remote-access/devices').catch((e) => ({ status: e.message }));
    const off = await desk.rest('PUT', '/rest/remote-access/settings', { phoneAccessEnabled: false }).catch((e) => ({ status: e.message }));
    console.log(`phone cleanup: devices ${revoked.status}, Phone Access off ${off.status}`);
    await desk.browser.close();
  }
};

await fsp.mkdir(OUT, { recursive: true });
const [phase, rt] = process.argv.slice(2);
const phases = { setup, a: () => journeyA(rt), b: () => journeyB(rt), c: () => journeyC(rt), team, org, mention: mentionOne, refuse, queued, stopq: () => stopQueued(rt), phone: phoneJourneys };
if (!phases[phase] || (['a', 'b', 'c'].includes(phase) && !RUNTIMES[rt])) throw new Error('usage: setup | a|b|c <claude|codex|grok|autobyteus> | team | org | mention | refuse | queued | phone');
await phases[phase]();
process.exit(process.exitCode ?? 0);
