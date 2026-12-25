#!/usr/bin/env node
// autobyteus-925, API/E2E round 6, on the merged tree with IR-009 and IR-010: AC-017 in an isolated desktop app built from
// this worktree with a real Grok account (the calls a turn counts and the price step they choose, also when the turn is
// stopped), and a message to a working Claude agent (the file the base merge resolved by hand). Ticket automation, not a
// suite.
//
// Input is the user's own: typed, inserted and clicked through the window over CDP (trusted events). The node is asked
// over GraphQL only to set up definitions and runs and to read the usage the Token tab shows, with the window's own
// request headers, held in memory and never written.
//
// Prerequisites: an instance from `pnpm isolated-app start --build`, its JSON answer in `$BOX_DIR/iso.json`.
// Run: BOX_DIR=… node api-r6-journeys.mjs setup | price | stop | claude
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

const BOX = process.env.BOX_DIR ?? '/private/tmp/api925r6';
const OUT = path.resolve(HERE, '../evidence/api-e2e/R6');
const WORKSPACE = path.join(BOX, 'ws');
const STATE_FILE = path.join(BOX, 'state.json');

const SEND = 'Send message';
const STOP = 'Stop generation';
const STOPPING = 'Stopping…';

const RUNTIMES = {
  grok: { kind: 'grok_build', model: 'grok-4.7' },
  claude: { kind: 'claude_agent_sdk', model: 'sonnet' },
};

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
const keep = (patch) => fs.writeFileSync(STATE_FILE, JSON.stringify({ ...state(), ...patch }, null, 2), { mode: 0o600 });
const commit = () => execFileSync('git', ['-C', REPO, 'rev-parse', '--short=10', 'HEAD']).toString().trim();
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
    const rows = checks.map((c) => `| ${c.name} | ${c.ok ? 'Pass' : 'Fail'} | ${c.text.replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 500)} |`);
    await fsp.writeFile(path.join(OUT, `${id}.md`), [
      `# ${id}: ${title}`, '',
      `- Command: \`node probes/api-r6-journeys.mjs ${process.argv.slice(2).join(' ')}\``,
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
  const keep = /^(SEND_MESSAGE|INTERRUPT_GENERATION|AGENT_COMMAND_ACK|AGENT_STATUS|ERROR|TURN_[A-Z_]+|TOOL_[A-Z_]+|BACKGROUND_TASK_UPDATED|SYSTEM_TASK_NOTIFICATION|TOKEN_USAGE_UPDATED|SEGMENT_CONTENT|SEGMENT_CONTENT_BATCH)$/;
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
        message: typeof p.message === 'string' ? p.message.slice(0, 160) : null,
        usage: frame.type === 'TOKEN_USAGE_UPDATED' ? Object.fromEntries(Object.entries(p).filter(([name]) => /ingestion_kind|usage_scope|reports_model_call|model_calls_in_total|reported_(input|output|total)_tokens|accounting_input_tokens|cache_read_input_tokens|price_per_million|tier|billing/.test(name)).concat([['grok_named_modelCalls', p.raw_usage_json?.modelCalls ?? null]])) : null });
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

const launch = (rt) => ({ workspaceRootPath: WORKSPACE, llmModelIdentifier: state().models[rt], llmConfig: null, autoExecuteTools: true, runtimeKind: RUNTIMES[rt].kind });

const createRun = async (desk, rt) => {
  const created = (await desk.gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}',
    { input: { agentDefinitionId: state().ids.engineer, ...launch(rt) } })).createAgentRun;
  if (!created.success) throw new Error(created.message);
  return created.runId;
};

const setup = async () => {
  await fsp.mkdir(WORKSPACE, { recursive: true });
  await fsp.writeFile(path.join(WORKSPACE, 'job.sh'), '#!/bin/sh\ni=1\nwhile [ $i -le "$1" ]; do echo "line $i of $1"; i=$((i+1)); sleep 1; done\necho "JOB FINISHED $1"\n', { mode: 0o755 });
  const desk = await connectDesktop();
  const models = {};
  for (const [rt, { kind, model }] of Object.entries(RUNTIMES)) {
    const availability = (await desk.gql('query($k:String!){runtimeAvailability(runtimeKind:$k){enabled reason}}', { k: kind })).runtimeAvailability;
    const found = (await desk.gql('query($k:String){providerModelCatalogSnapshots(runtimeKind:$k){llmModels{modelIdentifier}}}', { k: kind }))
      .providerModelCatalogSnapshots.flatMap((s) => s.llmModels.map((m) => m.modelIdentifier));
    models[rt] = found.find((id) => id === model) ?? found.find((id) => id.includes(model)) ?? null;
    console.log(JSON.stringify({ rt, availability, model: models[rt], offered: found.slice(0, 10) }));
    if (!models[rt]) throw new Error(`no ${model} for ${kind}`);
  }
  await desk.gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: WORKSPACE } }).catch(() => undefined);
  const engineer = (await desk.gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name: 'Count Engineer', role: 'engineer', description: 'Round 6 journeys', instructions: 'You are a helpful engineer. Run shell commands exactly as asked, in the foreground unless told otherwise. Run nothing you were not asked to run.', toolNames: [] } })).createAgentDefinition.id;
  fs.writeFileSync(STATE_FILE, JSON.stringify({ ids: { engineer }, models }, null, 2), { mode: 0o600 });
  await desk.browser.close();
};

// ---------------------------------------------------------------- usage

const ROW = 'runtimeKind modelDisplayName billing modelCallCount grossInputTokens standardInputTokens cacheReadInputTokens outputTokens reasoningOutputTokens estimatedApiStandardInputCost estimatedApiCacheReadInputCost estimatedApiOutputCost estimatedApiReasoningOutputCost estimatedApiTotalCost priceStatus unitPrices{standardInput{status pricePerMillion} cacheReadInput{status pricePerMillion} output{status pricePerMillion}}';
/** What the Token tab is drawn from: the run's one row of runtime and model. */
const usageOf = async (desk, runId) => {
  const summary = (await desk.gql(`query($runId:String!){getAgentRunTokenUsageSummary(runId:$runId){grossInputTokens outputTokens billedCost unbilledApiPriceCost otherCost runtimeModels{${ROW}}}}`, { runId })).getAgentRunTokenUsageSummary;
  return { summary, row: summary?.runtimeModels?.[0] ?? null };
};
/** The row once a turn's report is in it, unchanged for 3 s. */
const usageAfter = async (desk, runId, callsBefore) => {
  await until('the turn\'s usage is recorded', async () => ((await usageOf(desk, runId)).row?.modelCallCount ?? 0) > callsBefore, 90_000, 500);
  await sleep(3_000);
  return usageOf(desk, runId);
};
const usageLine = (row) => row && JSON.stringify({ calls: row.modelCallCount, input: row.grossInputTokens, standard: row.standardInputTokens, cacheRead: row.cacheReadInputTokens, output: row.outputTokens, unit: { input: row.unitPrices.standardInput, cacheRead: row.unitPrices.cacheReadInput, output: row.unitPrices.output }, cost: row.estimatedApiTotalCost, billing: row.billing });
const delta = (after, before, name) => (after[name] ?? 0) - (before?.[name] ?? 0);
const framesUsage = (frames, since) => frames.filter((f) => f.at >= since && f.type === 'TOKEN_USAGE_UPDATED').map((f) => `${((f.at - since) / 1000).toFixed(1)} ${JSON.stringify(f.usage)}`);
/** The turn's cost is the tokens it added at one price step. `long` is the step above 200,000 input tokens a call. */
const STEP = { standard: { input: 2, cacheRead: 0.5, output: 6 }, long: { input: 4, cacheRead: 1, output: 12 } };
const costAt = (step, after, before) => (delta(after, before, 'standardInputTokens') * step.input + delta(after, before, 'cacheReadInputTokens') * step.cacheRead + delta(after, before, 'outputTokens') * step.output) / 1e6;

const turnUsageChecks = (rec, after, before, { calls, what }) => {
  const added = delta(after, before, 'modelCallCount');
  const input = delta(after, before, 'grossInputTokens');
  const spent = (after.estimatedApiTotalCost ?? 0) - (before?.estimatedApiTotalCost ?? 0);
  const perCall = input / Math.max(added, 1);
  rec.check(`${what}: the turn counts ${calls} model call(s)`, added === calls, { added, input });
  rec.check(`${what}: its input is over 200,000 together and under it per call, so the count decides the price step`, calls < 2 || (input > 200_000 && perCall < 200_000), { input, perCall: Math.round(perCall) });
  rec.check(`${what}: priced at the step for about 120,000 tokens, not the one above 200,000`, Math.abs(spent - costAt(STEP.standard, after, before)) < 0.002, { spent: spent.toFixed(4), atStandard: costAt(STEP.standard, after, before).toFixed(4), atLong: costAt(STEP.long, after, before).toFixed(4) });
  rec.check(`${what}: the row's unit prices are the standard ones ($2 input, $0.50 cache read, $6 output)`, after.unitPrices.standardInput.pricePerMillion === 2 && after.unitPrices.cacheReadInput.pricePerMillion === 0.5 && after.unitPrices.output.pricePerMillion === 6, { input: after.unitPrices.standardInput, cacheRead: after.unitPrices.cacheReadInput, output: after.unitPrices.output });
};

/** The Token tab, as the user opens it. */
const tokenTab = async (page, rec, name) => {
  const panel = page.locator('[data-testid="token-tab"]:visible').last();
  if (!(await panel.count())) await page.locator('button[aria-label="Token"]:visible').last().click({ timeout: 20_000 });
  await panel.waitFor({ timeout: 20_000 });
  await sleep(2_500);
  const open = panel.locator('[data-testid^="usage-row-"] button').first();
  if (!(await panel.locator('[data-testid="usage-parts"]:visible').count()) && await open.count()) { await open.click(); await sleep(1_000); }
  const text = (await panel.innerText()).replace(/\n{2,}/g, '\n');
  rec.block(`Token tab (${name})`, text.split('\n').slice(0, 60));
  await shot(page, `${rec.id}-${name}`);
  return text;
};

// ---------------------------------------------------------------- Grok's own record

/** The Grok sessions of the journeys' own workspace folder and of no other, newest first. */
const grokSessions = () => {
  const home = path.join(os.homedir(), '.grok/agent-host/sessions');
  const workspace = fs.realpathSync(WORKSPACE);
  return fs.readdirSync(home).map((id) => {
    try { const meta = JSON.parse(fs.readFileSync(path.join(home, id, 'meta.json'), 'utf8'));
      return (meta.workspacePaths ?? []).includes(workspace) ? { id, at: meta.createdAtMs } : null; } catch { return null; }
  }).filter(Boolean).sort((a, b) => b.at - a.at);
};
/** What Grok itself counted for each turn of a session. */
const grokTurns = (id) => JSON.parse(fs.readFileSync(path.join(os.homedir(), '.grok/agent-host/sessions', id, 'usage.json'), 'utf8'))
  .turns.map((t) => ({ turn: t.turnNumber, modelCalls: t.modelCalls, input: t.inputTokens, cacheRead: t.cachedReadTokens, output: t.outputTokens }));
/** Whether Grok saved part of a long message to a file and sent the model only an excerpt. */
const offloaded = (session) => {
  const prompts = path.join(os.homedir(), '.grok/sessions', encodeURIComponent(fs.realpathSync(WORKSPACE)), session.id, 'prompts');
  return fs.existsSync(prompts) && fs.readdirSync(prompts).length > 0;
};

// ---------------------------------------------------------------- shared steps

const PART_CHARS = 80_000;
/** Part `n` of a long, varied harbour log, under what Grok sends whole (about 20,000 tokens of plain sentences). */
const harbourLog = (n) => {
  const who = ['The harbour master', 'A young surveyor', 'The night clerk', 'An old ferryman', 'The station cook', 'A visiting botanist', 'The lamp maker', 'Our archivist', 'The pilot boat captain', 'A travelling tinker', 'The schoolteacher'];
  const did = ['recorded', 'measured', 'repaired', 'described', 'counted', 'sketched', 'sorted', 'weighed', 'inspected', 'labelled', 'compared', 'packed', 'borrowed'];
  const what = ['the tide gauge', 'a cracked lantern', 'the grain stores', 'an unfamiliar moss', 'the mooring ropes', 'a bundle of letters', 'the signal flags', 'a copper kettle', 'the herring barrels', 'a torn chart', 'the fog bell', 'two brass hinges', 'the coal ledger', 'a painted oar', 'the winter blankets', 'the rope ladder', 'a box of nails'];
  const where = ['by the north jetty', 'under the clock tower', 'in the east warehouse', 'beside the salt marsh', 'on the upper quay', 'near the chapel steps', 'behind the net loft', 'at the old toll gate', 'along the sea wall', 'inside the customs shed', 'below the lighthouse', 'across the footbridge', 'outside the bakery', 'at the foot of the slipway', 'in the sail loft', 'by the fish market', 'on the breakwater', 'under the arches', 'near the pump house'];
  const when = ['before the morning bell', 'while the rain kept on', 'as the boats came in', 'after the market closed', 'during the long fog', 'when the wind turned', 'just past midnight', 'on the first warm day', 'at slack water', 'with the lamps still lit', 'under a clear sky', 'as the tide fell', 'during the autumn fair', 'late on a feast day', 'between two storms', 'at first light', 'in the slack hour', 'while the gulls quarrelled', 'after the pay was counted', 'before the thaw', 'on an idle afternoon', 'when the ferry was late', 'as the frost lifted'];
  const lines = []; let size = 0;
  for (let i = (n - 1) * 1_000; size < PART_CHARS; i += 1) {
    const line = `Entry ${i + 1}: ${who[i % who.length]} ${did[i % did.length]} ${what[i % what.length]} ${where[i % where.length]} ${when[i % when.length]}.`;
    lines.push(line); size += line.length + 1;
  }
  return lines.join('\n');
};

const idle = (view, ms) => until('the run is idle again', async () => !view.running((await view.open()).status) && (await view.buttonState()).startsWith(SEND), ms, 500);
const turnOf = (frames, since, needle) => {
  const byTurn = new Map();
  for (const f of frames) if (f.at >= since && f.type === 'SEGMENT_CONTENT') byTurn.set(f.turn, (byTurn.get(f.turn) ?? '') + f.delta);
  return [...byTurn].find(([, text]) => text.includes(needle))?.[0] ?? null;
};
const turnAt = (frames, at) => frames.filter((f) => f.at <= at && f.type === 'TURN_STARTED').at(-1)?.turn ?? null;
const down = (frames, since, type) => frames.filter((f) => f.at >= since && f.dir === 'down' && f.type === type);
const noError = async (rec, page, frames, since, shown, when) => {
  const errors = down(frames, since, 'ERROR').map((f) => `${f.code}: ${f.message}`);
  const rows = (shown.rows ?? []).filter((r) => r.includes('[error'));
  const card = await pageSays(page, 'An Error Occurred');
  rec.check(`no error is shown ${when}`, !errors.length && !rows.length && !card && !/error/i.test(String(shown.status)), { errors, rows, card, status: shown.status });
};

const envLine = (rt) => `isolated app \`${iso().instanceId}\` built from this worktree, desktop window; ${rt} \`${state().models[rt]}\`${rt === 'grok' ? ` (${execFileSync('grok', ['--version']).toString().split('\n')[0].trim()}, the operator's signed-in account)` : ''}; macOS arm64`;

const journey = async (id, title, rt, body) => {
  const desk = await connectDesktop();
  const rec = record(id, title, envLine(rt));
  const view = ui(desk.page);
  const since = Date.now();
  let failure;
  try { await body({ desk, rec, view, page: desk.page, frames: desk.frames, since }); } catch (error) { failure = error; }
  const last = await view.now().catch(() => null);
  if (last?.rows) rec.block('Conversation shown at the end', last.rows);
  rec.block('Usage frames of the run (seconds after the case began)', framesUsage(desk.frames, since));
  rec.block('Run stream frames (seconds after the case began)', frameLines(desk.frames.filter((f) => f.type !== 'TOKEN_USAGE_UPDATED'), since).slice(-70));
  if (failure) { console.log(failure.stack); await shot(desk.page, `${rec.id}-failure`); }
  const result = await rec.save(failure);
  await desk.browser.close().catch(() => undefined);
  if (result !== 'Pass') process.exitCode = 1;
};

// ---------------------------------------------------------------- journeys

const price = () => journey('J6-GK-PRICE', 'AC-017: a Grok 2 agent in a conversation of about 120,000 tokens takes a message while it writes', 'grok', async ({ desk, rec, view, page, frames, since }) => {
  const runId = await createRun(desk, 'grok'); keep({ grokRunId: runId }); frames.only = runId;
  await goto(page, `/chat?id=${runId}`);
  rec.note(`run ${runId} opened in the chat view`);

  // The conversation: parts of the harbour log, one message each and no message while they are answered, until a call
  // carries about 120,000 tokens.
  let row = null; let parts = 0; let lastInput = 0;
  while (parts < 8 && lastInput < 105_000) {
    parts += 1;
    const calls = row?.modelCallCount ?? 0; const total = row?.grossInputTokens ?? 0;
    await view.box().click();
    await page.keyboard.insertText(`${harbourLog(parts)}\n\nThat is part ${parts} of our harbour log. Do not use any tool. Reply with exactly: OK`);
    await view.waitButton(SEND, 60_000);
    await page.keyboard.press('Enter');
    await until('the box empty', async () => (await view.box().inputValue()) === '', 60_000);
    await until('the agent is working', async () => view.running((await view.open()).status), 60_000, 300).catch(() => undefined);
    await idle(view, 300_000);
    row = (await usageAfter(desk, runId, calls)).row;
    lastInput = row.grossInputTokens - total;
    rec.note(`part ${parts} answered: that call carried ${lastInput} input tokens; run ${usageLine(row)}`);
    rec.check(`part ${parts}, without a message, counts 1 call`, row.modelCallCount === calls + 1, { calls: row.modelCallCount });
  }
  const session = grokSessions()[0]; keep({ grokSessionId: session.id });
  rec.check('Grok sent the model every message whole', !offloaded(session), { offloaded: offloaded(session) });
  rec.check('the conversation is about 120,000 tokens (between 105,000 and 180,000 a call)', lastInput >= 105_000 && lastInput < 180_000, { lastInput, parts });
  const first = { row };

  // Turn 2: a long answer, and a message while it is written.
  const before = (await view.open()).said.length;
  const asked = Date.now();
  await view.send('Without using any tool, write me a story of about 900 words about the lighthouse keeper of that harbour. Start now.');
  await until('the agent is writing the story', async () => (await view.open()).said.length - before > 400, 240_000, 100);
  const sentAt = await view.send('One more thing: what is 17 + 25? Finish the story first, then answer with the number.');
  rec.note(`the message sent with Enter while the story was written (${((sentAt - asked) / 1000).toFixed(1)} s after the request, ${(await view.open()).said.length - before} characters of it shown)`);
  await idle(view, 420_000);
  const end = await view.open();
  const answered = turnOf(frames, sentAt, '42');
  rec.check('Grok takes the message into the running turn and answers it there', turnAt(frames, sentAt) && answered === turnAt(frames, sentAt), { runningAtSend: turnAt(frames, sentAt)?.slice(-12), answeredIn: answered?.slice(-12), turnsSinceAsk: down(frames, asked, 'TURN_STARTED').length });
  rec.check('one turn ran for the request and the message', down(frames, asked, 'TURN_STARTED').length === 1 && down(frames, asked, 'TURN_COMPLETED').length === 1, { started: down(frames, asked, 'TURN_STARTED').length, completed: down(frames, asked, 'TURN_COMPLETED').length });
  rec.check('the story is shown, and the answer 42 after it', /42/.test(end.said.slice(before)) && end.said.length - before > 2_500, { characters: end.said.length - before });
  const second = await usageAfter(desk, runId, first.row.modelCallCount);
  rec.note(`after that turn: ${usageLine(second.row)}`);
  const named = grokTurns(session.id);
  rec.block("Grok's own record of the session's turns (usage.json)", named.map((t) => JSON.stringify(t)));
  rec.check('Grok itself counted 1 model call for this turn', named.length === parts + 1 && named.at(-1).modelCalls === 1, named.at(-1));
  turnUsageChecks(rec, second.row, first.row, { calls: 2, what: 'the turn with the message' });
  const tab = await tokenTab(page, rec, 'token-tab');
  rec.check(`the Token tab shows ${parts + 2} calls for the run and the standard unit price, not the long-context one`, new RegExp(`\\b${parts + 2} calls`).test(tab) && /\$2(\.00)?\b/.test(tab) && !/\$4(\.00)?\b/.test(tab), tab.replace(/\s+/g, ' ').slice(0, 450));
  keep({ grokUsage: second.row });
  await noError(rec, page, frames, since, await view.open(), 'in either turn');

  // As stored: the same figures after a reload.
  await page.reload({ waitUntil: 'domcontentloaded' }); await appReady(page);
  await goto(page, `/chat?id=${runId}`);
  const again = await usageOf(desk, runId);
  rec.check('after a reload the run still counts the same calls at the same cost', again.row.modelCallCount === second.row.modelCallCount && again.row.estimatedApiTotalCost === second.row.estimatedApiTotalCost, usageLine(again.row));
});

const stop = () => journey('J6-GK-STOP', 'AC-017: a turn that used a tool takes a message and is stopped while Grok answers it', 'grok', async ({ desk, rec, view, page, frames, since }) => {
  const runId = state().grokRunId; frames.only = runId;
  await goto(page, `/chat?id=${runId}`);
  const beforeRow = (await usageOf(desk, runId)).row;
  rec.note(`before the turn: ${usageLine(beforeRow)}`);
  const shown = (await view.open()).said.length;
  const asked = Date.now();
  await view.send('Run this command in the foreground and wait for it: `./job.sh 5` Then write a report of about 500 words about what it printed, and end the report with the line REPORT-DONE.');
  await until('the command ran', () => down(frames, asked, 'TOOL_EXECUTION_SUCCEEDED').length || down(frames, asked, 'TOOL_EXECUTION_COMPLETED').length || jobs(5).length, 180_000, 200);
  await until('the agent is writing the report', async () => { const said = (await view.open()).said.slice(shown); return /report|line|JOB/i.test(said) && said.length > 500; }, 240_000, 100);
  const sentAt = await view.send('When the report is finished, also write me a poem of about 600 words about the sea.');
  rec.note('the message sent with Enter while the report was written');
  const early = (await view.open()).said.slice(shown).includes('REPORT-DONE');
  rec.check('the message was sent while the report was still being written', !early, { reportDoneAtSend: early });
  await until('the report ends and Grok writes on, on the message', async () => { const said = (await view.open()).said.slice(shown); const at = said.lastIndexOf('REPORT-DONE'); return at >= 0 && said.length - at > 250; }, 300_000, 100);
  const stoppedAt = Date.now();
  await view.button().click();
  rec.note(`Stop pressed while the poem was written (button was ${STOP})`);
  await idle(view, 120_000);
  rec.check('the turn was stopped, not completed', down(frames, stoppedAt, 'TURN_INTERRUPTED').length === 1 && down(frames, asked, 'TURN_COMPLETED').length === 0, { interrupted: down(frames, stoppedAt, 'TURN_INTERRUPTED').length, completed: down(frames, asked, 'TURN_COMPLETED').length });
  const after = await usageAfter(desk, runId, beforeRow.modelCallCount);
  rec.note(`after the stopped turn: ${usageLine(after.row)}`);
  const named = grokTurns(state().grokSessionId);
  rec.block("Grok's own record of the session's turns (usage.json)", named.map((t) => JSON.stringify(t)));
  rec.check('Grok itself counted 1 model call for the stopped turn (its tool round)', named.at(-1).modelCalls === 1, named.at(-1));
  turnUsageChecks(rec, after.row, beforeRow, { calls: 2, what: 'the stopped turn' });
  const tab = await tokenTab(page, rec, 'token-tab');
  rec.check(`the Token tab shows ${beforeRow.modelCallCount + 2} calls and still the standard unit price`, new RegExp(`\\b${beforeRow.modelCallCount + 2} calls`).test(tab) && /\$2(\.00)?\b/.test(tab) && !/\$4(\.00)?\b/.test(tab), tab.replace(/\s+/g, ' ').slice(0, 450));
  await noError(rec, page, frames, since, await view.open(), 'for the Stop');
});

const claude = () => journey('J6-CL', 'AC-001 on the merged tree: a message to a Claude agent while its command runs, and the usage it records', 'claude', async ({ desk, rec, view, page, frames, since }) => {
  const runId = await createRun(desk, 'claude'); frames.only = runId;
  await goto(page, `/chat?id=${runId}`);
  rec.note(`run ${runId} opened in the chat view`);
  await view.send('Run this command in the foreground and wait for it: `./job.sh 90` When it ends, tell me its last line.');
  await until('the command job.sh 90 is running', () => jobs(90).length, 180_000, 300);
  const startedAt = Date.now();
  rec.note('the command ./job.sh 90 is running');
  await sleep(10_000);
  const sentAt = await view.send('What is 17 + 25? Answer now. Your command stays valid.');
  rec.note('the message sent with Enter');
  const answeredAt = await until('the agent answers 42', async () => (await view.open()).said.includes('42'), 60_000, 200).then(() => Date.now());
  rec.check('the message is answered while the command still runs', jobs(90).length > 0 && answeredAt - startedAt < 85_000, { afterSendMs: answeredAt - sentAt, commandRunning: jobs(90).length > 0 });
  rec.check('the answer comes in the turn that was running', turnOf(frames, sentAt, '42') === turnAt(frames, sentAt), { running: turnAt(frames, sentAt)?.slice(-12), answered: turnOf(frames, sentAt, '42')?.slice(-12) });
  await until('the command ends and the agent tells its last line', async () => !jobs(90).length && (await view.open()).said.includes('JOB FINISHED 90'), 240_000, 500);
  await idle(view, 120_000);
  rec.note('the command ended and the agent told its last line');
  const usage = await usageAfter(desk, runId, 0);
  rec.note(`usage: ${usageLine(usage.row)}`);
  rec.check('the run records Claude usage with its calls, a price and how it is paid', usage.row.runtimeKind === 'claude_agent_sdk' && usage.row.modelCallCount >= 2 && usage.row.estimatedApiTotalCost > 0 && usage.row.billing && usage.row.billing !== 'unknown', { calls: usage.row.modelCallCount, cost: usage.row.estimatedApiTotalCost, billing: usage.row.billing });
  const tab = await tokenTab(page, rec, 'token-tab');
  rec.check('the Token tab shows them', new RegExp(`${usage.row.modelCallCount} calls`).test(tab), tab.replace(/\s+/g, ' ').slice(0, 450));
  await noError(rec, page, frames, since, await view.open(), 'in the run');
});

const phases = { setup, price, stop, claude };
await phases[process.argv[2]]();
