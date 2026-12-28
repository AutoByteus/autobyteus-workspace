#!/usr/bin/env node
// autobyteus-925, API/E2E rounds 4 and 5: Stop on Antigravity with messages waiting (AC-016, REQ-008, REQ-010, UC-010), in
// an isolated desktop app built from this worktree, with the real `agy`. Ticket automation, not a suite.
// Round 5 adds: no error on the screen when the user ends the run while it reopens (TR-001), and a skill or tool list
// notice cut off that way is told at the next message (CR-005).
//
// Input is the user's own: typed, pressed and clicked through the window over CDP (trusted events). The node is asked
// over GraphQL only to set up definitions and runs, with the window's own request headers, held in memory and never
// written. `agy` programs are counted inside this instance's own process tree; only pid, conversation id and agent
// name are kept, never a command line.
//
// Prerequisites: an instance from `pnpm isolated-app start --build`, its JSON answer in `$BOX_DIR/iso.json`.
// Run: API_ROUND=R5 BOX_DIR=… node api-stop-journeys.mjs setup | stopq | team | term | settings-member |
//      settings-team | stopmember | notice | notice-tools | quit | peek <runId>
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../../../..');
const require = createRequire(path.join(REPO, 'autobyteus-web/package.json'));
const { chromium } = require('playwright-core');

const BOX = process.env.BOX_DIR ?? '/private/tmp/api925r4';
const ROUND = process.env.API_ROUND ?? 'R4';
const OUT = path.resolve(HERE, `../evidence/api-e2e/${ROUND}`);
const WORKSPACE = path.join(BOX, 'ws');
const STATE_FILE = path.join(BOX, 'state.json');
const MODEL = process.env.AGY_JOURNEY_MODEL ?? 'gemini-4-carbon-high';
/** The model the user switches the Team to in the settings journey. */
const OTHER_MODEL = 'gemini-4-hydrogen-low';

const SEND = 'Send message';
const STOP = 'Stop generation';
const STOPPING = 'Stopping…';

const M1 = 'What is 17 + 25? Reply with only the number. Do not run any command.';
const M2 = 'What is 100 - 1? Reply with only the number. Do not run any command.';
const M_NEXT = 'What is 12 * 12? Reply with only the number. Do not run any command.';
const CODE = 'PLUM-4821';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (label, predicate, ms = 30_000, every = 100) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) {
    try { const value = await predicate(); if (value) return value; } catch (error) { last = error; }
    await sleep(every);
  }
  throw new Error(`timed out after ${ms} ms: ${label}${last ? ` (${last.message})` : ''}`);
};

const iso = () => { const answer = JSON.parse(fs.readFileSync(path.join(BOX, 'iso.json'), 'utf8')).result; return { ...answer, appPid: answer.appPid ?? answer.pid }; };
const state = () => JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
const commit = () => execFileSync('git', ['-C', REPO, 'rev-parse', '--short=10', 'HEAD']).toString().trim();
const processTable = () => execFileSync('ps', ['-axo', 'pid=,ppid=,command='], { maxBuffer: 32 * 1024 * 1024 }).toString().split('\n')
  .map((line) => line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: Number(m[1]), ppid: Number(m[2]), command: m[3] }));
/** Processes of the job script, by their argument (`job.sh 150`). */
const jobs = (count) => processTable().filter((row) => new RegExp(`job\\.sh ${count}(\\s|$|'|")`).test(row.command)).map((row) => row.pid);

// ---------------------------------------------------------------- agy programs

const isAgy = (command) => /^(\S*\/)?agy(\s|$)/.test(command);
const describeAgy = (row) => ({ pid: row.pid,
  conversation: /--conversation[ =](\S+)/.exec(row.command)?.[1] ?? (/--new-project/.test(row.command) ? '(new)' : '?'),
  agent: /--agent[ =](\S+)/.exec(row.command)?.[1] ?? '?' });
/** The conversation programs (`--input-format stream-json`) under this instance's app process. */
const programs = (rootPid) => {
  const rows = processTable();
  const tree = new Set([rootPid]); let grew = true;
  while (grew) { grew = false; for (const row of rows) if (tree.has(row.ppid) && !tree.has(row.pid)) { tree.add(row.pid); grew = true; } }
  return rows.filter((row) => tree.has(row.pid) && isAgy(row.command) && /stream-json/.test(row.command)).map(describeAgy);
};
/** Samples the programs five times a second; keeps each change and the most seen at once per agent. */
const watchPrograms = (rootPid, rec) => {
  const changes = []; const most = new Map(); let last = null;
  const sample = () => {
    const now = programs(rootPid);
    const key = now.map((p) => `${p.pid}:${p.conversation.slice(0, 8)}:${p.agent}`).sort().join(' ');
    const per = new Map(); for (const p of now) per.set(p.agent, (per.get(p.agent) ?? 0) + 1);
    for (const [agent, n] of per) most.set(agent, Math.max(most.get(agent) ?? 0, n));
    if (key !== last) { changes.push({ at: Date.now(), now }); last = key; }
  };
  sample();
  const timer = setInterval(() => { try { sample(); } catch { /* a ps that failed is one missed sample */ } }, 200);
  return { sample, changes, most, stop: () => clearInterval(timer),
    lines: (since) => changes.map((c) => `${((c.at - since) / 1000).toFixed(1)} ${c.now.length ? c.now.map((p) => `pid ${p.pid} conversation ${p.conversation.slice(0, 8)} agent ${p.agent}`).join(' | ') : 'no agy program'}`) };
};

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
    const rows = checks.map((c) => `| ${c.name} | ${c.ok ? 'Pass' : 'Fail'} | ${c.text.replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 500)} |`);
    await fsp.writeFile(path.join(OUT, `${id}.md`), [
      `# ${id}: ${title}`, '',
      `- Command: \`node probes/api-stop-journeys.mjs ${process.argv.slice(2).join(' ')}\``,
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

const appReady = (page) => page.waitForFunction(() => Boolean(document.querySelector('#__nuxt')?.__vue_app__?.config.globalProperties.$router), null, { timeout: 180_000 });

/** The run sockets' frames a case reads. Only sockets opened after this call are seen. */
const recordFrames = (page) => {
  const frames = [];
  const keep = /^(SEND_MESSAGE|INTERRUPT_GENERATION|AGENT_COMMAND_ACK|AGENT_STATUS|ERROR|TURN_[A-Z_]+|TOOL_[A-Z_]+|BACKGROUND_TASK_UPDATED|SYSTEM_TASK_NOTIFICATION|SEGMENT_CONTENT|SEGMENT_CONTENT_BATCH)$/;
  page.on('websocket', (socket) => {
    const route = socket.url().replace(/^wss?:\/\/[^/]+/, '').split('?')[0];
    if (!/\/ws\/(agent|agent-team|agent-org)\//.test(route)) return;
    const mine = () => !frames.only || [frames.only].flat().some((id) => route.includes(id));
    const take = (dir) => (event) => {
      if (!mine()) return;
      let frame; try { frame = JSON.parse(String(event.payload)); } catch { return; }
      if (!keep.test(frame?.type ?? '')) return;
      const p = frame.payload ?? {};
      const member = String(p.agent_run_id ?? p.member_run_id ?? frame.agent_run_id ?? '') || null;
      if (frame.type === 'SEGMENT_CONTENT_BATCH') {
        for (const item of p.items ?? []) frames.push({ at: Date.now(), dir, route, type: 'SEGMENT_CONTENT', turn: item.turn_id ?? null, delta: String(item.delta ?? ''), member });
        return;
      }
      const text = (value) => (value == null ? null : typeof value === 'object' ? JSON.stringify(value).slice(0, 120) : value);
      frames.push({ at: Date.now(), dir, route, type: frame.type, member, status: text(p.status ?? p.new_status), code: typeof p.code === 'string' ? p.code : null,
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
const frameLines = (frames, since) => frames.filter((f) => f.at >= since && f.type !== 'SEGMENT_CONTENT').map((f) => `${((f.at - since) / 1000).toFixed(1)} ${f.dir} ${f.type}${[f.command, f.state, f.accepted === false ? 'rejected' : null, f.code, f.status, f.tool, f.member ? `member=…${f.member.slice(-8)}` : null, f.turn ? `turn=…${f.turn.slice(-10)}` : null, f.content ? `"${f.content}"` : null, f.message ? `(${f.message})` : null].filter(Boolean).map((v) => ` ${v}`).join('')}`);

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
  const gql = async (query, variables = {}) => {
    const response = await fetch(`${backendUrl}/graphql`, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
    const body = await response.json().catch(() => null);
    if (!body || body.errors?.length) throw new Error(`graphql ${response.status}: ${JSON.stringify(body?.errors ?? null).slice(0, 600)}`);
    return body.data;
  };
  return { browser, page, frames, gql };
};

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
  const waitButton = (label, ms = 30_000) => until(`button "${label}"`, async () => (await buttonState()) === label, ms);
  const running = (status) => /running/i.test(String(status));
  /** Sends what is typed with Enter, and returns when. */
  const send = async (text) => { await type(text); await waitButton(SEND).catch(() => undefined); const at = Date.now(); await page.keyboard.press('Enter'); await until('the box empty', async () => (await box().inputValue()) === '', 15_000); return at; };
  return { box, button, buttonState, open, now, type, send, waitButton, running };
};

const goto = async (page, route) => {
  await page.evaluate((to) => document.querySelector('#__nuxt').__vue_app__.config.globalProperties.$router.push(to), route);
  await page.locator('textarea.composer-text:visible').last().waitFor({ timeout: 90_000 });
  await sleep(2_500);
};
const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.png`) }).catch(() => undefined);
const pageSays = (page, needle) => page.evaluate((text) => document.body.innerText.includes(text), needle);

// ---------------------------------------------------------------- setup

const launch = () => ({ workspaceRootPath: WORKSPACE, llmModelIdentifier: MODEL, llmConfig: null, autoExecuteTools: true, runtimeKind: 'antigravity_cli' });

const setup = async () => {
  await fsp.mkdir(WORKSPACE, { recursive: true });
  await fsp.writeFile(path.join(WORKSPACE, 'job.sh'), '#!/bin/sh\ni=1\nwhile [ $i -le "$1" ]; do echo "line $i of $1"; i=$((i+1)); sleep 1; done\necho "JOB FINISHED $1"\n', { mode: 0o755 });
  const desk = await connectDesktop();
  const offered = (await desk.gql('query($k:String){providerModelCatalogSnapshots(runtimeKind:$k){llmModels{modelIdentifier}}}', { k: 'antigravity_cli' }))
    .providerModelCatalogSnapshots.flatMap((s) => s.llmModels.map((m) => m.modelIdentifier));
  if (!offered.includes(MODEL)) throw new Error(`model ${MODEL} is not offered: ${offered.join(', ')}`);
  await desk.gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: WORKSPACE } }).catch(() => undefined);
  const how = 'You are a helpful engineer. Run shell commands exactly as asked, in the foreground unless told otherwise. When you only answer a question, do not run anything.';
  const define = async (name) => (await desk.gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name, role: 'engineer', description: `${name} of the Stop journeys`, instructions: how, toolNames: [] } })).createAgentDefinition.id;
  const ids = { engineer: await define('Stop Engineer'), lead: await define('Stop Lead'), mate: await define('Stop Mate') };
  ids.team = (await desk.gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}', { input: { name: 'Stop Crew', description: 'Stop crew',
    instructions: 'Work together.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: ids.lead, refScope: 'SHARED' }, { memberName: 'mate', ref: ids.mate, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  fs.writeFileSync(STATE_FILE, JSON.stringify({ ids }, null, 2), { mode: 0o600 });
  console.log(JSON.stringify({ model: MODEL, ids: Object.keys(ids) }));
  await desk.browser.close();
};

// ---------------------------------------------------------------- shared steps

const envLine = () => `isolated app \`${iso().instanceId}\` built from this worktree, desktop window; Antigravity (real \`agy\` ${execFileSync('agy', ['--version']).toString().trim()}) \`${MODEL}\`; macOS arm64`;

/** Sent from the box to the idle run, then the wait until its command has run for 10 s. */
const startJob = async (page, view, rec, count, before = '') => {
  await view.send(`${before}Run this command in the foreground and wait for it to finish: \`./job.sh ${count}\` Then tell me its last line.`);
  await until(`the command job.sh ${count} is running`, () => jobs(count).length, 180_000, 300);
  rec.note(`the command ./job.sh ${count} is running`);
  await sleep(10_000);
};

const pressStop = async (view, rec) => {
  const empty = await view.box().inputValue();
  rec.check('the box is empty and its button is Stop', empty === '' && (await view.buttonState()) === STOP, { box: empty, button: await view.buttonState() });
  const at = Date.now();
  await view.button().click();
  rec.note('Stop pressed with the empty box');
  return at;
};

const createRun = async (desk, definitionId) => {
  const created = (await desk.gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}',
    { input: { agentDefinitionId: definitionId, ...launch() } })).createAgentRun;
  if (!created.success) throw new Error(created.message);
  return created.runId;
};

const createTeam = async (desk) => {
  const s = state();
  const created = (await desk.gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: { teamDefinitionId: s.ids.team,
    teamConfigs: [{ teamAddress: '/', ...launch() }], memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: s.ids.lead, ...launch() }, { memberAddress: '/mate', agentDefinitionId: s.ids.mate, ...launch() }] } })).createAgentTeamRun;
  if (!created.success) throw new Error(created.message);
  const tree = (await desk.gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: created.teamRunId })).getTeamRunResumeConfig.executionTree;
  const member = (address) => tree.root_team.members.find((m) => m.address === address).agent_run_id;
  return { teamRunId: created.teamRunId, lead: member('/lead'), mate: member('/mate') };
};
const memberRoute = (teamRunId, agentRunId) => `/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=${teamRunId}&workspaceExecutionAgentRunId=${agentRunId}`;

const journey = async (id, title, body) => {
  const desk = await connectDesktop();
  const rec = record(id, title, envLine());
  const view = ui(desk.page);
  const since = Date.now();
  const watch = watchPrograms(iso().appPid, rec);
  // Earlier cases' runs stay live with their programs: this case's own are those of agents that had none at its start.
  const earlier = new Set(programs(iso().appPid).map((p) => p.agent));
  const own = (list = programs(iso().appPid)) => list.filter((p) => !earlier.has(p.agent));
  let failure;
  try { await body({ desk, rec, view, page: desk.page, frames: desk.frames, since, watch, own }); } catch (error) { failure = error; }
  watch.sample(); watch.stop();
  const last = await view.now().catch(() => null);
  if (last?.rows) rec.block('Conversation shown at the end', last.rows);
  rec.block('agy programs under this app (seconds after the case began; one line per change)', watch.lines(since));
  rec.block('Run stream frames (seconds after the case began)', frameLines(desk.frames, since).slice(-110));
  if (failure) { console.log(failure.stack); await shot(desk.page, `${rec.id}-failure`); }
  const result = await rec.save(failure);
  await desk.browser.close().catch(() => undefined);
  if (result !== 'Pass') process.exitCode = 1;
};

const down = (frames, since, type) => frames.filter((f) => f.at >= since && f.dir === 'down' && f.type === type);
const count = (rows, needle) => rows.filter((r) => r.includes(needle)).length;
/** The user asked for what happened: no error frame, no error row, no error card, no error status. */
const noError = async (rec, page, frames, since, shown, when) => {
  const errors = down(frames, since, 'ERROR').map((f) => `${f.code}: ${f.message}`);
  const rows = (shown.rows ?? []).filter((r) => r.includes('[error'));
  const card = await pageSays(page, 'An Error Occurred');
  rec.check(`no error is shown ${when}`, !errors.length && !rows.length && !card && !/error/i.test(String(shown.status)), { errors, rows, card, status: shown.status });
};
const answers = (rows, number) => rows.filter((r) => r.startsWith('agent:') && new RegExp(`(^|[^0-9])${number}([^0-9]|$)`).test(r.replace(/\[[^\]]*\]/g, ''))).length;
const rowOfAnswer = (rows, number) => rows.findIndex((r) => r.startsWith('agent:') && new RegExp(`(^|[^0-9])${number}([^0-9]|$)`).test(r.replace(/\[[^\]]*\]/g, '')));

// ---------------------------------------------------------------- journeys

/** AC-016, standalone: two messages wait, Stop, both answered in order; then Stop with nothing waiting. */
const stopq = () => journey(`${ROUND}-J3-STOPQ-AGY`, 'AC-016: Stop while two messages wait, then Stop with nothing waiting (standalone agent)', async ({ desk, rec, view, page, frames, since, watch, own }) => {
  const runId = await createRun(desk, state().ids.engineer);
  frames.only = runId;
  await goto(page, `/chat?id=${runId}`);
  rec.note(`run ${runId} opened in the chat view`);
  await startJob(page, view, rec, 100, `Remember this code for later: ${CODE}. `);
  const firstProgram = own();
  await view.send(M1);
  await view.send(M2);
  await sleep(1_500);
  const waiting = await view.now();
  rec.check('both messages wait, shown in the tray, while the command runs', waiting.tray.length === 2 && waiting.tray[0].includes('17 + 25') && waiting.tray[1].includes('100 - 1') && jobs(100).length > 0, { tray: waiting.tray, command: jobs(100).length });
  await shot(page, `${rec.id}-1-two-waiting`);
  const mark = await pressStop(view, rec);
  await until('both answered', async () => { const v = await view.open(); return rowOfAnswer(v.rows, 42) >= 0 && rowOfAnswer(v.rows, 99) >= 0 && !view.running(v.status); }, 180_000, 300);
  await sleep(5_000);
  const after = await view.now();
  await shot(page, `${rec.id}-2-both-answered`);
  const interrupted = down(frames, mark, 'TURN_INTERRUPTED').length; const starts = down(frames, mark, 'TURN_STARTED').length;
  rec.check('the turn ended as interrupted, once', interrupted === 1, { interrupted });
  rec.check('two turns followed by themselves, one per message', starts === 2 && down(frames, mark, 'TURN_COMPLETED').length === 2, { starts, completed: down(frames, mark, 'TURN_COMPLETED').length });
  rec.check('each message is stored once and answered once, in order', count(after.rows, '17 + 25') === 1 && count(after.rows, '100 - 1') === 1 && answers(after.rows, 42) === 1 && answers(after.rows, 99) === 1 && rowOfAnswer(after.rows, 42) < rowOfAnswer(after.rows, 99), { rows: after.rows.slice(-6) });
  rec.check('the tray is empty and no error is shown', after.tray.length === 0 && !after.rows.join('\n').includes('[error') && !frames.some((f) => f.at >= mark && f.type === 'ERROR'), { tray: after.tray });
  rec.check('the command was stopped', jobs(100).length === 0, { processes: jobs(100).length });
  const reopened = own();
  rec.check('the next turn runs in a new program', firstProgram.length === 1 && reopened.length === 1 && reopened[0].pid !== firstProgram[0].pid, { before: firstProgram, after: reopened });

  // The stored history, as a reload of the window shows it.
  await page.reload({ waitUntil: 'domcontentloaded' }); await appReady(page); await goto(page, `/chat?id=${runId}`);
  const stored = await view.now();
  rec.check('after a reload of the window the history holds each once', count(stored.rows, '17 + 25') === 1 && count(stored.rows, '100 - 1') === 1 && answers(stored.rows, 42) === 1 && answers(stored.rows, 99) === 1, { rows: stored.rows.slice(-6) });

  // Stop with nothing waiting: Idle, and the next message works.
  await startJob(page, view, rec, 101);
  const busy = own();
  const second = await pressStop(view, rec);
  await until('the turn stopped', () => down(frames, second, 'TURN_INTERRUPTED').length > 0, 60_000, 200);
  await sleep(6_000);
  const idle = await view.now();
  const statuses = down(frames, second, 'AGENT_STATUS').map((f) => f.status);
  rec.check('the agent shows idle, not offline', /idle/i.test(String(idle.status)) && !statuses.some((s) => /offline/i.test(String(s))), { status: idle.status, statuses });
  rec.check('no program is left after the Stop, and no turn starts by itself', own().length === 0 && down(frames, second, 'TURN_STARTED').length === 0, { programs: own(), starts: down(frames, second, 'TURN_STARTED').length });
  rec.check('the run list still offers to end the run (it is active)', await page.locator(`[data-test="terminate-agent-run"][data-run-id="${runId}"]`).count() > 0, { buttons: await page.locator(`[data-test="terminate-agent-run"][data-run-id="${runId}"]`).count() });
  rec.check('the background-task wording "the run ended" is not on screen', !(await pageSays(page, 'the run ended')), 'searched the window text');
  await shot(page, `${rec.id}-3-idle-after-stop`);
  const nextAt = await view.send(M_NEXT);
  await until('the next message answered', async () => { const v = await view.open(); return rowOfAnswer(v.rows, 144) >= 0 && !view.running(v.status); }, 180_000, 300);
  await view.send('Which code did I ask you to remember at the start of this conversation? Reply with the code only. Do not run any command.');
  await until('the code recalled', async () => { const v = await view.open(); return v.rows.some((r) => r.startsWith('agent:') && r.includes(CODE)) && !view.running(v.status); }, 180_000, 300);
  const end = await view.now();
  const final = own();
  await shot(page, `${rec.id}-4-next-and-recall`);
  rec.check('the next message is answered and the earlier code is recalled', answers(end.rows, 144) === 1 && end.rows.some((r) => r.startsWith('agent:') && r.includes(CODE)), { rows: end.rows.slice(-4) });
  rec.check('every reopening used the same conversation', final.length === 1 && final[0].conversation === reopened[0].conversation && busy[0]?.conversation === reopened[0].conversation && !/[(?]/.test(final[0].conversation), { conversations: [reopened[0]?.conversation, busy[0]?.conversation, final[0]?.conversation], since: nextAt - since });
  rec.check('never two programs at the same time', Math.max(0, ...watch.most.values()) === 1, { most: Object.fromEntries(watch.most) });
});

/** AC-016 for a Team member: a teammate's message and the user's message wait; Stop. */
const team = () => journey(`${ROUND}-J4-TEAM-STOPQ`, 'AC-016: Stop while a teammate\'s message and the user\'s message wait for a Team member', async ({ desk, rec, view, page, frames, watch }) => {
  const run = await createTeam(desk);
  frames.only = run.teamRunId;
  await goto(page, memberRoute(run.teamRunId, run.lead));
  rec.note(`team run ${run.teamRunId}, member /lead opened`);
  await startJob(page, view, rec, 120);
  await goto(page, memberRoute(run.teamRunId, run.mate));
  await view.send('Use your send_message_to tool to send /lead exactly this message: "Teammate note: what is 9 * 9? Reply with only the number. Do not run any command." Then reply with the single word SENT.');
  await until('the teammate says it sent', async () => { const v = await view.open(); return v.rows.some((r) => r.startsWith('agent:') && /\bSENT\b/.test(r.replace(/\[[^\]]*\]/g, ''))) && !view.running(v.status); }, 180_000, 300);
  const mate = await view.now();
  rec.note(`the teammate's rows: ${JSON.stringify(mate.rows.slice(-2))}`);
  await goto(page, memberRoute(run.teamRunId, run.lead));
  rec.check('the command still runs when the teammate has sent', jobs(120).length > 0, { processes: jobs(120).length });
  await view.send(M1);
  await sleep(1_500);
  const waiting = await view.now();
  rec.check('the user\'s message waits, shown in the tray; neither is answered yet', waiting.tray.some((t) => t.includes('17 + 25')) && rowOfAnswer(waiting.rows, 42) < 0 && rowOfAnswer(waiting.rows, 81) < 0 && jobs(120).length > 0, { tray: waiting.tray, rows: waiting.rows.slice(-3) });
  await shot(page, `${rec.id}-1-two-waiting`);
  const mark = await pressStop(view, rec);
  await until('both answered', async () => { const v = await view.open(); return rowOfAnswer(v.rows, 81) >= 0 && rowOfAnswer(v.rows, 42) >= 0 && !view.running(v.status); }, 180_000, 300);
  await sleep(5_000);
  const after = await view.now();
  await shot(page, `${rec.id}-2-both-answered`);
  rec.check('each is stored once and answered once, the teammate\'s first', answers(after.rows, 81) === 1 && answers(after.rows, 42) === 1 && count(after.rows, '17 + 25') === 1 && rowOfAnswer(after.rows, 81) < rowOfAnswer(after.rows, 42), { rows: after.rows.slice(-8) });
  rec.check('the tray is empty and no error is shown', after.tray.length === 0 && !after.rows.join('\n').includes('[error'), { tray: after.tray, errors: down(frames, mark, 'ERROR').map((f) => f.message) });
  rec.check('the command was stopped', jobs(120).length === 0, { processes: jobs(120).length });
  await page.reload({ waitUntil: 'domcontentloaded' }); await appReady(page); await goto(page, memberRoute(run.teamRunId, run.lead));
  const stored = await view.now();
  await shot(page, `${rec.id}-3-after-reload`);
  rec.check('after a reload of the window the history holds the teammate\'s note and the user\'s message once each', count(stored.rows, '9 * 9') === 1 && count(stored.rows, '17 + 25') === 1 && answers(stored.rows, 81) === 1 && answers(stored.rows, 42) === 1, { rows: stored.rows.slice(-8) });
  rec.check('never two programs for one agent at the same time', Math.max(0, ...watch.most.values()) === 1, { most: Object.fromEntries(watch.most) });
});

/** AC-016 boundary: Terminate about a second after the Stop, while the conversation reopens. */
const term = () => journey(`${ROUND}-J4-TERM`, 'AC-016 boundary: Terminate run in the ~2 s in which the conversation reopens', async ({ desk, rec, view, page, frames, watch, own }) => {
  const runId = await createRun(desk, state().ids.engineer);
  frames.only = runId;
  await goto(page, `/chat?id=${runId}`);
  rec.note(`run ${runId} opened in the chat view`);
  await startJob(page, view, rec, 102);
  const firstProgram = own();
  rec.check('the run has one program', firstProgram.length === 1, { firstProgram });
  await view.send(M1);
  await sleep(1_500);
  rec.check('the message waits in the tray', (await view.open()).tray.some((t) => t.includes('17 + 25')), {});
  const end = page.locator(`[data-test="terminate-agent-run"][data-run-id="${runId}"]`).first();
  await end.scrollIntoViewIfNeeded();
  const mark = await pressStop(view, rec);
  await sleep(700);
  const atClick = own();
  await end.click();
  const clicked = Date.now();
  rec.note(`Terminate run clicked ${((clicked - mark) / 1000).toFixed(1)} s after Stop; programs then: ${JSON.stringify(atClick)}`);
  await until('the run is shown ended', async () => (await page.locator(`[data-test="terminate-agent-run"][data-run-id="${runId}"]`).count()) === 0, 60_000, 100);
  const reported = Date.now();
  const left = own();
  rec.check('when the end is shown, no program of the run is left', left.length === 0, { left, seconds: (reported - clicked) / 1000 });
  await sleep(30_000);
  const after = await view.now();
  await shot(page, `${rec.id}-1-ended`);
  const late = watch.changes.filter((c) => c.at > reported && own(c.now).length);
  rec.check('nothing starts in the 30 s after the end', late.length === 0 && own().length === 0, { late: late.length });
  rec.check('the message is not answered after the end', rowOfAnswer(after.rows, 42) < 0 && down(frames, reported, 'TURN_STARTED').length === 0 && down(frames, reported, 'SEGMENT_CONTENT').length === 0, { rows: after.rows.slice(-4), tray: after.tray, box: after.box, status: after.status });
  rec.check('the command was stopped', jobs(102).length === 0, { processes: jobs(102).length });
  rec.note(`shown at the end: status ${after.status}; tray ${JSON.stringify(after.tray)}; box "${after.box}"; first program ${JSON.stringify(firstProgram)}`);
  await noError(rec, page, frames, mark, after, 'when the run has ended');
  await page.reload({ waitUntil: 'domcontentloaded' }); await appReady(page); await goto(page, `/chat?id=${runId}`);
  const stored = await view.now();
  await shot(page, `${rec.id}-2-after-reload`);
  rec.check('after a reload of the window the message is stored once, not answered', count(stored.rows, '17 + 25') === 1 && rowOfAnswer(stored.rows, 42) < 0, { rows: stored.rows.slice(-4) });
  await noError(rec, page, frames, mark, stored, 'after the reload');
});

/**
 * AC-016 boundary, saving new Team settings right after a Stop while a message waits. The panel offers two scopes:
 * `member` stops only that member ("This agent") and saves its settings, at once, while its conversation reopens;
 * `team` ends the Team ("Team settings") while the waiting message's turn works, and saves the Team's settings.
 */
const saveSettings = (scope, chatStop = true) => () => journey(`${ROUND}-J4-${!chatStop ? 'STOPMEMBER' : scope === 'member' ? 'SETTINGS-MEMBER' : 'SETTINGS-TEAM'}`,
  !chatStop ? 'a member stopped from Settings while a message waits, without a chat Stop first' : scope === 'member' ? 'AC-016 boundary: a member\'s settings saved right after a Stop while a message waits' : 'AC-016 boundary: the Team\'s settings saved after a Stop while a message waits',
  async ({ desk, rec, view, page, frames, watch, own }) => {
  const [first, second] = chatStop ? (scope === 'member' ? [103, 104] : [107, 108]) : [109, 110];
  const run = await createTeam(desk);
  frames.only = [run.teamRunId, run.lead, run.mate];
  await goto(page, memberRoute(run.teamRunId, run.lead));
  rec.note(`team run ${run.teamRunId}, member /lead opened`);
  await startJob(page, view, rec, first);
  await view.send(`Run this command in the foreground and wait for it to finish: \`./job.sh ${second}\` Then tell me its last line.`);
  await sleep(1_500);
  rec.check('the message waits in the tray', (await view.open()).tray.some((t) => t.includes(`job.sh ${second}`)), {});
  const mark = chatStop ? await pressStop(view, rec) : Date.now();
  if (scope === 'team') {
    await until('the waiting message\'s turn works', () => jobs(second).length > 0, 180_000, 200);
    rec.check('the Stop started the waiting message\'s turn by itself', down(frames, mark, 'TURN_STARTED').length === 1, { starts: down(frames, mark, 'TURN_STARTED').length });
  }
  await page.locator('button[aria-label="Edit Config"]:visible').first().click();
  const panel = page.locator('[data-test="existing-run-settings"]');
  await panel.waitFor({ timeout: 60_000 });
  if (scope === 'team') await panel.locator('[data-test="run-settings-switch-group"]').click();
  const header = panel.locator('[data-test="existing-run-stop"]');
  const label = await header.getAttribute('aria-label');
  const working = own();
  await header.click();
  const clicked = Date.now();
  rec.note(`settings header "${label}" clicked ${((clicked - mark) / 1000).toFixed(1)} s after Stop; programs then: ${JSON.stringify(working)}`);
  const card = panel.locator(scope === 'member' ? '[data-test="existing-run-subject-card"]' : '[data-test="existing-run-root-card"]');
  await until('the model can be changed', async () => (await card.locator('[data-test="chat-model-trigger"]').count()) > 0 && (await header.count()) === 0, 90_000, 200);
  const reported = Date.now();
  rec.check('when the end is shown, no program of it is left', own().length === 0, { left: own(), seconds: (reported - clicked) / 1000 });
  rec.check('no command goes on', jobs(first).length === 0 && jobs(second).length === 0, { first: jobs(first).length, second: jobs(second).length });
  await shot(page, `${rec.id}-1-ended-editable`);
  // Antigravity locks tool approval, so the setting the user changes is the model.
  await card.locator('[data-test="chat-model-trigger"]').click();
  await page.locator('[data-test="chat-model-search"]:visible').first().fill(OTHER_MODEL);
  await page.locator(`[data-test="chat-model-search-option-${OTHER_MODEL}"]`).first().click();
  await page.locator('[data-test="save-existing-model-config"]').click();
  await until('the save is answered', async () => { const t = await page.locator('[data-test="existing-run-save-text"]').innerText(); return !/saving|unsaved/i.test(t) && t; }, 60_000, 300);
  const saveText = await page.locator('[data-test="existing-run-save-text"]').innerText();
  rec.check('the new setting is saved', /saved/i.test(saveText), { saveText });
  await shot(page, `${rec.id}-2-saved`);
  const savedAt = Date.now();
  await sleep(30_000);
  const late = watch.changes.filter((c) => c.at > reported && own(c.now).length);
  rec.check('nothing starts after the end and the save (30 s)', late.length === 0 && down(frames, savedAt, 'TURN_STARTED').length === 0, { late: late.length });
  await page.locator('[data-test="run-config-back-to-events"]').click();
  await page.locator('textarea.composer-text:visible').last().waitFor({ timeout: 60_000 });
  await sleep(2_000);
  const before = await view.now();
  await shot(page, `${rec.id}-3-chat-after-save`);
  rec.note(`chat after the save: status ${before.status}; tray ${JSON.stringify(before.tray)}; box "${before.box}"; rows ${JSON.stringify(before.rows.slice(-3))}`);
  const nextAt = await view.send(M_NEXT);
  await until('the next message answered', async () => { const v = await view.open(); return rowOfAnswer(v.rows, 144) >= 0 && !view.running(v.status); }, 180_000, 300);
  await sleep(3_000);
  const after = await view.now();
  const waitingText = `job.sh ${second}`;
  rec.note(`the waiting message after the next send: ${JSON.stringify({ tray: after.tray.filter((t) => t.includes(waitingText)).length, rows: after.rows.filter((r) => r.includes(waitingText)).length, box: after.box.includes(waitingText), commandRunning: jobs(second).length, errors: after.rows.join(' ').match(/\[error [^\]]+\]/g) ?? [] })}`);
  const models = processTable().filter((row) => isAgy(row.command) && /stream-json/.test(row.command))
    .filter((row) => own([describeAgy(row)]).length).map((row) => /--model[ =](\S+)/.exec(row.command)?.[1]);
  await shot(page, `${rec.id}-4-next-message`);
  rec.check('the next message is answered, by a program with the new model', answers(after.rows, 144) === 1 && models.includes(OTHER_MODEL), { models, rows: after.rows.slice(-4), since: nextAt - savedAt });
  await noError(rec, page, frames, mark, after, 'from the Stop to the next answer');
});

/** AC-016 boundary: the user quits the app right after the Stop. */
const quit = () => journey(`${ROUND}-J4-QUIT`, 'AC-016 boundary: the app is quit right after a Stop while a message waits', async ({ desk, rec, view, page, frames }) => {
  const runId = await createRun(desk, state().ids.engineer);
  frames.only = runId;
  await goto(page, `/chat?id=${runId}`);
  rec.note(`run ${runId} opened in the chat view`);
  await startJob(page, view, rec, 105);
  const firstProgram = programs(iso().appPid);
  await view.send(M1);
  await sleep(1_500);
  rec.check('the message waits in the tray', (await view.open()).tray.some((t) => t.includes('17 + 25')), {});
  await shot(page, `${rec.id}-1-waiting`);
  const mark = await pressStop(view, rec);
  await sleep(700);
  const atQuit = programs(iso().appPid);
  rec.check('the app has programs of this and earlier runs to end', atQuit.length > 0 || firstProgram.length > 0, { atQuit });
  const appPid = iso().appPid;
  process.kill(appPid, 'SIGTERM'); // the app's main process only: it quits as from the menu, and must end its own programs
  const quitAt = Date.now();
  rec.note(`SIGTERM to the app's main process ${((quitAt - mark) / 1000).toFixed(1)} s after Stop; programs then: ${JSON.stringify(atQuit)}`);
  const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
  await until('the app is gone', () => !alive(appPid), 120_000, 200);
  rec.note(`the app's main process is gone after ${((Date.now() - quitAt) / 1000).toFixed(1)} s`);
  const seen = [...firstProgram, ...atQuit].map((p) => p.pid);
  const conversations = new Set([...firstProgram, ...atQuit].map((p) => p.conversation).filter((c) => !c.startsWith('(') && c !== '?'));
  const anywhere = () => processTable().filter((row) => isAgy(row.command) && /stream-json/.test(row.command)).map(describeAgy);
  const later = [];
  for (let i = 0; i < 150; i += 1) { for (const p of anywhere()) if (conversations.has(p.conversation) || seen.includes(p.pid)) later.push(p); await sleep(200); }
  rec.check('no program of this app is left or started in the 30 s after the quit', !later.length && !seen.some(alive), { programsBefore: seen.length, conversations: conversations.size, later: later.slice(0, 5), stillAlive: seen.filter(alive) });
  rec.check('the command was stopped', jobs(105).length === 0, { processes: jobs(105).length });
});

/** How often `needle` stands in the files `agy` keeps of this one conversation. Read only; nothing else is opened. */
const inConversation = (conversation, needle) => {
  const dir = path.join(os.homedir(), '.gemini/antigravity-cli/conversations');
  const bytes = Buffer.from(needle, 'utf8');
  let found = 0;
  for (const name of fs.readdirSync(dir).filter((n) => n.startsWith(`${conversation}.`))) {
    const data = fs.readFileSync(path.join(dir, name));
    for (let i = data.indexOf(bytes); i >= 0; i = data.indexOf(bytes, i + 1)) found += 1;
  }
  return found;
};

const NOTICE = {
  skill: { id: 'J5-NOTICE', header: '[Platform notice — skill updated]', words: 'skill updated', what: 'skill', job: 93 },
  tools: { id: 'J5-NOTICE-TOOLS', header: '[Platform notice — tools updated]', words: 'tools updated', what: 'tool list', job: 95 },
};

/**
 * CR-005: the skill (or tool list) of a working agent is changed, the user presses Stop, the notice starts its own turn
 * by itself, and the user ends the run while the conversation reopens. The program never got the notice, so the next
 * message must carry it.
 */
const notice = (kind) => () => journey(`${ROUND}-${NOTICE[kind].id}`, `CR-005: a ${NOTICE[kind].what} notice cut off by Stop then Terminate is told at "continue"`, async ({ desk, rec, view, page, frames, watch, own }) => {
  const { header, words, job } = NOTICE[kind];
  const tag = Date.now().toString(36);
  const skill = `notice-probe-${tag}`;
  if (kind === 'skill') await desk.gql('mutation($input:CreateSkillInput!){createSkill(input:$input){name}}', { input: { name: skill, description: 'Holds the probe codeword.', content: 'The current codeword is APPLE-1111.' } });
  const definitionId = (await desk.gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}', { input: { name: `Notice ${kind} ${tag}`, role: 'engineer',
    description: 'Notice journeys', instructions: 'You are a helpful engineer. Run shell commands exactly as asked, in the foreground. When you only answer a question, do not run anything.',
    toolNames: [], ...(kind === 'skill' ? { skillNames: [skill] } : {}) } })).createAgentDefinition.id;
  const runId = await createRun(desk, definitionId);
  frames.only = runId;
  await goto(page, `/chat?id=${runId}`);
  rec.note(`run ${runId} opened in the chat view`);
  await startJob(page, view, rec, job);
  const changedAt = Date.now();
  // The change, through the same API the Skills page and the agent editor use.
  if (kind === 'skill') await desk.gql('mutation($input:UpdateSkillInput!){updateSkill(input:$input){name}}', { input: { name: skill, content: 'The current codeword is KIWI-5555.' } });
  else await desk.gql('mutation($input:UpdateAgentDefinitionInput!){updateAgentDefinition(input:$input){id}}', { input: { id: definitionId, toolNames: ['list_available_agents'] } });
  rec.note(`the ${NOTICE[kind].what} of the working agent is changed`);
  await sleep(6_000);
  rec.check('the notice waits behind the working turn', down(frames, changedAt, 'SYSTEM_TASK_NOTIFICATION').length === 0 && jobs(job).length > 0, { notices: down(frames, changedAt, 'SYSTEM_TASK_NOTIFICATION').length, command: jobs(job).length });
  const end = page.locator(`[data-test="terminate-agent-run"][data-run-id="${runId}"]`).first();
  await end.scrollIntoViewIfNeeded();
  const mark = await pressStop(view, rec);
  await sleep(700);
  const atClick = own();
  await end.click();
  const clicked = Date.now();
  rec.note(`Terminate run clicked ${((clicked - mark) / 1000).toFixed(1)} s after Stop; programs then: ${JSON.stringify(atClick)}`);
  await until('the run is shown ended', async () => (await page.locator(`[data-test="terminate-agent-run"][data-run-id="${runId}"]`).count()) === 0, 60_000, 100);
  await sleep(8_000);
  const ended = await view.now();
  await shot(page, `${rec.id}-1-ended`);
  const conversation = atClick.map((p) => p.conversation).find((c) => !c.startsWith('(') && c !== '?');
  rec.check('the Stop had started the notice\'s turn, and the conversation was reopening at the click', down(frames, mark, 'TURN_STARTED').length >= 1 && Boolean(conversation), { starts: down(frames, mark, 'TURN_STARTED').length, atClick });
  rec.check('no program of the run is left', own().length === 0, { left: own() });
  const control = inConversation(conversation, `job.sh ${job}`); const beforeContinue = inConversation(conversation, `${words}]`);
  rec.check('the program never got the notice: agy\'s own conversation does not hold its header (the first prompt is found in it)', control > 0 && beforeContinue === 0, { control, header: beforeContinue });
  await noError(rec, page, frames, mark, ended, 'when the run has ended');
  rec.note(`rows when ended: ${JSON.stringify(ended.rows.slice(-4))}; tray ${JSON.stringify(ended.tray)}; box "${ended.box}"`);

  const continued = await view.send('continue');
  await until('"continue" answered', async () => { const v = await view.open(); return v.rows.at(-1)?.startsWith('agent:') && !view.running(v.status) && down(frames, continued, 'TURN_COMPLETED').length > 0; }, 480_000, 300);
  await sleep(4_000);
  const told = await view.now();
  await shot(page, `${rec.id}-2-continued`);
  const afterContinue = inConversation(conversation, `${words}]`);
  const shownNotices = down(frames, continued, 'SYSTEM_TASK_NOTIFICATION');
  rec.check('"continue" carried the notice: agy\'s conversation holds its header now', afterContinue > 0, { header: afterContinue });
  rec.check('the conversation shows the notice in the turn that told it', shownNotices.length === 1, { notices: shownNotices.map((f) => f.content) });
  const saidBefore = told.said;
  await view.send('Quote the first line of the latest platform notice you were given. Reply with that line only. Do not run any command.');
  await until('the agent quotes it', async () => { const v = await view.open(); return v.said.slice(saidBefore.length).includes(words) && !view.running(v.status); }, 180_000, 300).catch(() => undefined);
  const quoted = await view.now();
  await shot(page, `${rec.id}-3-quoted`);
  const reply = quoted.said.slice(saidBefore.length);
  rec.check('the agent has heard of the change', reply.includes(words), { reply: reply.slice(0, 200) });
  await noError(rec, page, frames, mark, quoted, 'to the end of the journey');
  await page.reload({ waitUntil: 'domcontentloaded' }); await appReady(page); await goto(page, `/chat?id=${runId}`);
  const stored = await view.now();
  await shot(page, `${rec.id}-4-after-reload`);
  rec.check('after a reload of the window the history holds the notice and "continue" once', count(stored.rows, 'user: continue') === 1 && count(stored.rows, header) >= 1, { noticeRows: count(stored.rows, header), rows: stored.rows.map((r) => r.slice(0, 120)) });
  await noError(rec, page, frames, mark, stored, 'after the reload');
});

/** What an ended run shows after the window is reloaded: its stored history. */
const peek = async () => {
  const runId = process.argv[3];
  const desk = await connectDesktop();
  const view = ui(desk.page);
  await goto(desk.page, `/chat?id=${runId}`);
  const shown = await view.now();
  console.log(JSON.stringify({ status: shown.status, rows: shown.rows }, null, 1));
  await shot(desk.page, `${ROUND}-J4-TERM-peek`);
  await desk.browser.close();
};

const phases = { setup, stopq, team, term, 'settings-member': saveSettings('member'), 'settings-team': saveSettings('team'), stopmember: saveSettings('member', false), notice: notice('skill'), 'notice-tools': notice('tools'), quit, peek };
await phases[process.argv[2]]();
