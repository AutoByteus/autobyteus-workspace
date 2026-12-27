#!/usr/bin/env node
// TICKET PROBE (autobyteus-98, API/E2E: API-30 to API-38): Configure switching an application's conversations on the REAL
// runtime programs, on one test-owned built node.
//   Codex: the real CLI with the real provider (throwaway CODEX_HOME holding only a link to the user's login file).
//   Claude Code: the real CLI with a local stand-in for its model provider (no account on this host's test vault).
//   Antigravity: the real CLI; only the CLI itself gets the real HOME (its login), so its history gains these turns.
// Round 2: API-43 (a message while a switch waits for a command), API-44 (a team: one member's command ends while the other
// still works), API-49 (an unspoken conversation moved to another runtime), and no chat line in API-30 and API-33.
// Invented content only. No launch or override settings are printed to logs beyond runtime and model names.
//   Grok Build (--grok; API-52 to API-55): the real CLI with the real provider. A throwaway GROK_HOME holds a link to the
//   user's sign-in file and `auto_update = false`; a pass-through recorder in front of the CLI shows which model and effort
//   the server set for each turn.
// Run (server built first): env -i PATH=… HOME=<temp> TMPDIR=<dir> node <this> --output-dir=<folder> --real-home=<home>
//   [--cases=API-30,…] [--codex-standin] [--grok] [--keep-data]
import { startCodexStandin } from './codex-standin.mjs';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const serverDir = path.join(root, 'autobyteus-server-ts');
const { removeOwnedTestRuntime, reserveLoopbackPort, startBuiltTestServer, testRuntimeRoot } =
  await import(pathToFileURL(path.join(root, 'test-support/live-e2e/test-runtime-bootstrap.mjs')).href);
const { buildConfigurationProbePackage, CONFIGURATION_PROBE_APPLICATION_ID } =
  await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const outputDir = path.resolve(arg('output-dir'));
const wanted = arg('cases', '');
const realHome = arg('real-home', '');
fs.mkdirSync(outputDir, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = () => new Date().toISOString().slice(11, 19);
const evidence = { startedAt: new Date().toISOString(), commit: arg('commit', ''), versions: {}, steps: {}, checks: [], error: null };
let folder = '';
const save = () => {
  let text = JSON.stringify(evidence, null, 1);
  if (folder) text = text.split(folder).join('<test-data>');
  fs.writeFileSync(path.join(outputDir, 'result.json'), text.split(serverDir).join('<server>').split(os.homedir()).join('~').split(realHome || os.homedir()).join('~'));
};
const check = (caseId, name, ok, found) => {
  evidence.checks.push({ case: caseId, name, result: ok ? 'Pass' : 'Fail', found });
  console.log(`[${now()}] ${ok ? 'PASS' : 'FAIL'} ${caseId} ${name}${ok ? '' : ` :: ${JSON.stringify(found)?.slice(0, 900)}`}`);
  save();
};
const note = (caseId, key, value) => { (evidence.steps[caseId] ??= {})[key] = value; console.log(`[${now()}] ${caseId} ${key}: ${JSON.stringify(value)?.slice(0, 500)}`); save(); };
const until = async (label, read, accept = Boolean, ms = 120_000, every = 300) => {
  const deadline = Date.now() + ms;
  let last;
  for (;;) {
    try { last = await read(); if (accept(last)) return last; } catch (error) { last = String(error.message ?? error); }
    if (Date.now() > deadline) throw new Error(`Timed out: ${label}; last ${JSON.stringify(last)?.slice(0, 1200)}`);
    await sleep(every);
  }
};
const HAND_OVER = /\[System: runtime hand-over\]/;
const LOST = /no longer available|could not be resumed|lost session/i;

// --- the stand-in for Claude Code's model provider (Messages API). `BG<n>#id` runs a real background command of n s. ---
const claude = { requests: [] };
const blocksOf = content => typeof content === 'string' ? [{ type: 'text', text: content }] : content ?? [];
const claudeServer = createServer(async (req, res) => {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const url = req.url.split('?')[0];
  const json = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  if (req.method === 'POST' && url.endsWith('/v1/messages/count_tokens')) return json(200, { input_tokens: 10 });
  if (req.method !== 'POST' || !url.endsWith('/v1/messages')) return json(404, { type: 'error', error: { type: 'not_found_error', message: 'no' } });
  const body = JSON.parse(raw);
  const bash = (body.tools ?? []).some(tool => tool.name === 'Bash');
  const texts = body.messages.filter(m => m.role === 'user').map(m => blocksOf(m.content).filter(b => b.type === 'text').map(b => b.text).join('\n'));
  const all = body.messages.map(m => blocksOf(m.content).map(b => b.text ?? (typeof b.content === 'string' ? b.content : JSON.stringify(b.content ?? b.input ?? ''))).join('\n')).join('\n');
  let at = -1;
  let marker = null;
  body.messages.forEach((message, index) => {
    if (message.role !== 'user') return;
    const found = [...blocksOf(message.content).filter(b => b.type === 'text').map(b => b.text).join('\n').matchAll(/\bQ\d+[a-z]?\b/g)].at(-1);
    if (found) { at = index; marker = found[0]; }
  });
  const toolResults = at < 0 ? [] : body.messages.slice(at).flatMap(m => blocksOf(m.content)).filter(b => b.type === 'tool_result');
  const lastText = texts.at(-1) ?? '';
  const background = /BG(\d+)#(Q\d+)/.exec(lastText);
  if (bash) claude.requests.push({ at: Date.now(), model: body.model, marker, handOver: HAND_OVER.test(all), taskNotice: /task-notification|background (command|task).*(completed|finished|exited)/i.test(lastText), lastText: lastText.slice(-400) });
  const call = bash && background && toolResults.length === 0;
  const block = call ? { type: 'tool_use', id: `toolu_${claude.requests.length}_${Date.now()}`, name: 'Bash', input: {} } : { type: 'text', text: '' };
  const input = call ? { command: `sleep ${background[1]} && echo BG-DONE-${background[2]}`, description: 'Invented long task', run_in_background: true } : null;
  const answer = bash ? `Claude stand-in answer to ${marker ?? '?'}.` : 'ok';
  const delta = call ? { type: 'input_json_delta', partial_json: JSON.stringify(input) } : { type: 'text_delta', text: answer };
  const message = { id: `msg_${Date.now()}`, type: 'message', role: 'assistant', model: body.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } };
  const stopReason = call ? 'tool_use' : 'end_turn';
  if (!body.stream) return json(200, { ...message, stop_reason: stopReason, content: [call ? { ...block, input } : { type: 'text', text: answer }] });
  res.writeHead(200, { 'content-type': 'text/event-stream' });
  const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  send('message_start', { message });
  send('content_block_start', { index: 0, content_block: block });
  send('content_block_delta', { index: 0, delta });
  send('content_block_stop', { index: 0 });
  send('message_delta', { delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 5 } });
  send('message_stop', {});
  return res.end();
});

const WRAPPER = `import base from "./probe-entry-98.mjs";
const told = [];
const tell = (family) => async (envelope) => { told.push({ family, bindingId: envelope.event.binding?.bindingId ?? null }); };
export default { ...base,
  eventHandlers: { runStarted: tell("RUN_STARTED"), runFailed: tell("RUN_FAILED"), runTerminated: tell("RUN_TERMINATED"), runOrphaned: tell("RUN_ORPHANED") },
  queries: { ...base.queries,
    told: async () => ({ told }),
    getProbe: async (input, context) => ({ status: (await context.agentExecution.get(input.bindingId))?.status ?? null }),
    sayProbe: async (input, context) => { try { await context.agentExecution.sendInput({ address: { bindingId: input.bindingId, memberAddress: input.memberAddress ?? null }, input: { text: input.text } }); return { error: null }; }
      catch (error) { return { error: String(error?.message ?? error) }; } },
  } };`;

let server;
let standin = null;
let ownRuntimeRoot = null;
let application = null;
const nodeOutput = []; // each node's output, written to the run folder (not evidence) for the log check
const main = async () => {
  folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ab98l-')));
  const [home, codexHome, claudeConfig, workspace, packageRoot] = ['home', 'codex-home', 'claude-config', 'workspace', 'package'].map(name => path.join(folder, name));
  for (const dir of [home, codexHome, claudeConfig, workspace]) fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  // `--codex-standin`: the real Codex program with a scripted model on this machine; signing in writes a made-up key, and
  // the user's sign-in file is not linked.
  standin = process.argv.includes('--codex-standin') ? await startCodexStandin() : null;
  fs.writeFileSync(path.join(codexHome, 'config.toml'), ['model = "gpt-6.1-terra"', ...(standin ? ['model_provider = "standin"'] : []), 'check_for_update_on_startup = false',
    ...(standin ? ['', '[model_providers.standin]', 'name = "standin"', `base_url = "${standin.url}"`, 'wire_api = "responses"', 'requires_openai_auth = true', 'request_max_retries = 0', '', '[analytics]', 'enabled = false'] : []), ''].join('\n'));
  if (standin) evidence.codexProvider = 'a local stand-in (scripted model); the Codex program is the real one';
  const authLink = path.join(codexHome, 'auth.json');
  const signIn = () => standin ? fs.writeFileSync(authLink, JSON.stringify({ OPENAI_API_KEY: 'sk-ab98-made-up-key-for-the-stand-in' }), { mode: 0o600 })
    : fs.symlinkSync(path.join(realHome, '.codex', 'auth.json'), authLink);
  signIn();
  const which = name => fs.realpathSync(execFileSync('/bin/sh', ['-c', `command -v ${name}`]).toString().trim());
  const [codexCli, claudeCli, agyCli] = [which('codex'), which('claude'), which('agy')];
  for (const [name, cli] of [['codex', codexCli], ['claude', claudeCli], ['agy', agyCli]]) evidence.versions[name] = execFileSync(cli, ['--version']).toString().trim();
  const agyLog = path.join(folder, 'agy-argv.log');
  const agyWrapper = path.join(folder, 'agy-host-login.sh');
  fs.writeFileSync(agyWrapper, `#!/bin/sh\nprintf '%s\\n' "$*" >> "${agyLog}"\nHOME="${realHome}" exec "${agyCli}" "$@"\n`, { mode: 0o755 });
  await new Promise(resolve => claudeServer.listen(0, '127.0.0.1', resolve));
  const claudeOrigin = `http://127.0.0.1:${claudeServer.address().port}`;

  const built = buildConfigurationProbePackage({ destination: packageRoot, applicationId: CONFIGURATION_PROBE_APPLICATION_ID, agent: true, runtimeKind: 'codex_app_server', model: 'gpt-6.1-terra' });
  const teamRoot = path.join(built.applicationRoot, 'agent-teams', 'probe-team');
  const teamConfig = JSON.parse(fs.readFileSync(path.join(teamRoot, 'team-config.json'), 'utf8'));
  teamConfig.members.push({ memberName: 'helper', ref: 'helper', refScope: 'team_local' });
  fs.writeFileSync(path.join(teamRoot, 'team-config.json'), JSON.stringify(teamConfig));
  fs.cpSync(path.join(teamRoot, 'agents', 'probe'), path.join(teamRoot, 'agents', 'helper'), { recursive: true });
  // Plain instructions: the probe's own ask the agent to call its search tool.
  const plain = name => `---\nname: ${name}\ndescription: Answers briefly.\ncategory: Testing\nrole: Assistant\n---\nYou answer briefly and follow the request exactly. Do not use any tool unless the message asks you to run a command.\n`;
  for (const file of [path.join(teamRoot, 'agents', 'probe', 'agent.md'), path.join(teamRoot, 'agents', 'helper', 'agent.md'), path.join(built.applicationRoot, 'agents', 'probe-solo', 'agent.md')]) {
    fs.writeFileSync(file, plain(file.includes('helper') ? 'Helper Agent' : 'Probe Agent'));
  }
  const bundlePath = path.join(built.applicationRoot, 'backend', 'bundle.json');
  const bundle = JSON.parse(fs.readFileSync(bundlePath, 'utf8'));
  bundle.supportedExposures.eventHandlers = true;
  fs.writeFileSync(bundlePath, JSON.stringify(bundle));
  const dist = path.join(built.applicationRoot, 'backend', 'dist');
  fs.renameSync(path.join(dist, 'entry.mjs'), path.join(dist, 'probe-entry-98.mjs'));
  fs.writeFileSync(path.join(dist, 'entry.mjs'), WRAPPER);

  const grok = process.argv.includes('--grok');
  const grokHome = path.join(folder, 'grok-home');
  const grokLog = path.join(folder, 'grok-wire.jsonl');
  const grokRecorder = path.join(folder, 'grok-recorder.cjs');
  if (grok) {
    fs.mkdirSync(grokHome, { mode: 0o700 });
    fs.symlinkSync(path.join(realHome, '.grok', 'auth.json'), path.join(grokHome, 'auth.json'));
    fs.writeFileSync(path.join(grokHome, 'config.toml'), '[cli]\nauto_update = false\n');
    const grokCli = which('grok');
    evidence.versions.grok = execFileSync(grokCli, ['--version'], { env: { ...process.env, GROK_HOME: grokHome } }).toString().trim();
    // Passes both directions through unchanged and keeps what the server sends and what Grok answers to it.
    fs.writeFileSync(grokRecorder, [`#!${process.execPath}`,
      "const { spawn } = require('node:child_process');",
      "const fs = require('node:fs');",
      `const child = spawn(${JSON.stringify(grokCli)}, process.argv.slice(2), { stdio: ['pipe', 'pipe', 'inherit'] });`,
      "const tap = (source, sink, dir, keep) => { let rest = ''; source.setEncoding('utf8');",
      `  source.on('data', chunk => { sink.write(chunk); rest += chunk; const lines = rest.split('\\n'); rest = lines.pop(); for (const line of lines) if (keep(line)) fs.appendFileSync(${JSON.stringify(grokLog)}, JSON.stringify({ at: Date.now(), pid: process.pid, dir, line }) + '\\n'); });`,
      "  source.on('end', () => sink.end()); };",
      "child.stdin.on('error', () => {});",
      "tap(process.stdin, child.stdin, 'in', () => true);",
      "tap(child.stdout, process.stdout, 'out', line => line.includes('\"result\"') || line.includes('\"error\"'));",
      "for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(signal, () => child.kill(signal));",
      "child.on('close', code => process.stdout.write('', () => process.exit(code ?? 1)));",
      ''].join('\n'), { mode: 0o755 });
  }

  const runtimeRoot = path.join(testRuntimeRoot, `ab98l-${Date.now()}`);
  ownRuntimeRoot = runtimeRoot; // only this one is removed at the end: another run of this script may be going
  const environment = { ...(grok ? { GROK_HOME: grokHome, GROK_BUILD_COMMAND: grokRecorder } : {}),
    HOME: home, OLLAMA_HOSTS: 'http://127.0.0.1:9', AUTOBYTEUS_SHOW_APPLICATION_RUNS: 'true',
    CODEX_HOME: codexHome, CODEX_APP_SERVER_COMMAND: codexCli,
    CLAUDE_CONFIG_DIR: claudeConfig, ANTHROPIC_BASE_URL: claudeOrigin, ANTHROPIC_AUTH_TOKEN: 'ab98-placeholder-pass', CLAUDE_CODE_EXECUTABLE_PATH: claudeCli,
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', DISABLE_TELEMETRY: '1', DISABLE_AUTOUPDATER: '1', DISABLE_ERROR_REPORTING: '1',
    ANTIGRAVITY_CLI_COMMAND: agyWrapper };
  const startNode = async () => { server = await startBuiltTestServer({ runtimeRoot, port: await reserveLoopbackPort(), timeoutMs: 420_000, environment }); };
  await startNode();
  console.log(`[${now()}] node ready`);
  const gql = async (query, variables = {}) => {
    const reply = await fetch(`${server.serverUrl}/graphql`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
    const body = await reply.json();
    if (body.errors?.length) throw new Error(JSON.stringify(body.errors));
    return body.data;
  };
  const rest = async (method, route, body) => {
    const reply = await fetch(`${server.serverUrl}/rest${route}`, { method, headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    const text = await reply.text();
    return { status: reply.status, body: text ? JSON.parse(text) : null };
  };
  await gql('mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }', { input: { sourceKind: 'LOCAL_PATH', source: built.packageRoot } });
  application = (await gql('{ listApplications { id localApplicationId } }')).listApplications.find(a => a.localApplicationId === CONFIGURATION_PROBE_APPLICATION_ID).id;
  const base = `/applications/${encodeURIComponent(application)}`;
  const ready = async () => { const r = await rest('POST', `${base}/backend/ensure-ready`); if (r.status !== 200) throw new Error(`ensure-ready ${r.status}`); };
  await ready();
  const restart = async () => { nodeOutput.push(server.output()); await server.stop().catch(() => server.child.kill('SIGKILL')); await startNode(); await ready(); console.log(`[${now()}] node restarted`); };
  const pagePath = async () => (await rest('GET', `${base}/page`)).body.pagePath;
  const q = async (name, input) => { const r = await rest('POST', `${await pagePath()}/backend/queries/${name}`, { input }); if (r.status !== 200) throw new Error(`${name}: ${r.status} ${JSON.stringify(r.body)}`); return r.body.result; };
  const models = async runtimeKind => (await gql('query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }', { r: runtimeKind })).providerModelCatalogSnapshots.flatMap(s => s.llmModels.map(m => m.modelIdentifier));
  const list = {};
  for (const [key, kind] of [['codex', 'codex_app_server'], ['claude', 'claude_agent_sdk'], ['agy', 'antigravity_cli']]) {
    list[key] = await models(kind).catch(error => [`ERROR ${error.message.slice(0, 200)}`]);
    note('setup', `${key}Models`, list[key].slice(0, 14));
  }
  const pick = (names, ...wantedNames) => wantedNames.map(w => names.find(n => n === w) ?? names.find(n => n.includes(w))).find(Boolean) ?? names[0];
  const codex1 = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-6.1-terra', llmConfig: { reasoning_effort: 'medium' } };
  const codex1low = { ...codex1, llmConfig: { reasoning_effort: 'low' } };
  const codexOther = list.codex.find(m => m !== 'gpt-6.1-terra' && /mini|luna|nano|spark/i.test(m)) ?? list.codex.find(m => m !== 'gpt-6.1-terra');
  const codex2 = { runtimeKind: 'codex_app_server', llmModelIdentifier: codexOther, llmConfig: { reasoning_effort: 'low' } };
  const claude1 = { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: pick(list.claude, 'haiku'), llmConfig: null };
  const claude2 = { runtimeKind: 'claude_agent_sdk', llmModelIdentifier: pick(list.claude, 'sonnet', 'opus'), llmConfig: null };
  note('setup', 'models', { codex1: codex1.llmModelIdentifier, codex2: codex2.llmModelIdentifier, claude1: claude1.llmModelIdentifier, claude2: claude2.llmModelIdentifier });

  const configure = async (slot, launchOverride) => {
    const r = await rest(launchOverride ? 'PUT' : 'DELETE', `${base}/execution-resource-configurations/${slot}`, launchOverride ? { launchOverride } : undefined);
    return { status: r.status, switches: r.body?.conversationSwitches ?? null, error: r.status === 200 ? null : JSON.stringify(r.body).slice(0, 600) };
  };
  const agentSave = model => configure('probeAgent', { kind: 'AGENT', ...model });
  const teamSave = model => configure('probeTeam', { kind: 'AGENT_TEAM', defaults: model, memberProfiles: [] });
  const read = async (bindingId, member = null) => {
    const r = await rest('GET', `${await pagePath()}/agent-conversations/${encodeURIComponent(bindingId)}?version=2${member ? `&member=${encodeURIComponent(member)}` : ''}`);
    return r.body;
  };
  const modelOf = async (bindingId, member) => { const page = await read(bindingId, member); return { runtimeKind: page.model?.runtimeKind, model: page.model?.llmModelIdentifier, config: page.model?.llmConfig ?? null }; };
  const after = (page, marker) => { const i = page.entries.findIndex(e => e.kind === 'USER_MESSAGE' && e.text.includes(marker)); return i < 0 ? [] : page.entries.slice(i + 1); };
  /** Sends as the application's backend does and waits for the turn to end; returns what followed the message. */
  const tell = async (bindingId, marker, text, member = null, ms = 240_000) => {
    const sent = await q('sayProbe', { bindingId, memberAddress: member, text: `${marker} ${text}` });
    if (sent.error) return { error: sent.error, entries: [] };
    const page = await until(`the answer to ${marker}`, () => read(bindingId, member),
      p => !p.working && after(p, marker).some(e => e.kind === 'AGENT_TEXT' || e.kind === 'TURN_FAILURE'), ms, 700);
    return { error: null, entries: after(page, marker).map(e => ({ kind: e.kind, text: String(e.text ?? e.message ?? e.toolName ?? '').slice(0, 300) })) };
  };
  const notices = async (bindingId, member = null) => (await read(bindingId, member)).entries.filter(e => e.kind === 'NOTICE').map(e => `${e.notice}: ${e.text}`);
  const lostLines = async (bindingId, member = null) => (await read(bindingId, member)).entries.filter(e => e.kind !== 'USER_MESSAGE' && LOST.test(JSON.stringify(e))).map(e => JSON.stringify(e).slice(0, 300));
  const launchAgent = async (label, marker, text) => q('launchProbeAgentRun', { launchRequestId: `${label}-${Date.now()}`, ...(text ? { text: `${marker} ${text}` } : { deferInput: true }) });
  const atRest = (bindingId, member = null) => until('the conversation to be at rest', async () => (await read(bindingId, member)).working, w => w === false, 240_000);
  /** Codex's own session records of this test (my throwaway CODEX_HOME): which model and effort ran a turn holding `marker`. */
  const codexTurn = marker => {
    const files = fs.readdirSync(path.join(codexHome, 'sessions'), { recursive: true }).map(String).filter(f => f.endsWith('.jsonl'));
    for (const file of files) {
      const lines = fs.readFileSync(path.join(codexHome, 'sessions', file), 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
      const textOf = l => (l.payload?.content ?? []).map(c => c.text ?? '').join('\n');
      const at = lines.findIndex(l => l.type === 'response_item' && l.payload?.role === 'user' && new RegExp(`(^|\\n)${marker}\\b`).test(textOf(l)));
      if (at < 0) continue;
      const context = lines.slice(0, at + 1).reverse().find(l => l.type === 'turn_context') ?? lines.slice(at).find(l => l.type === 'turn_context');
      return { session: file.slice(-41, -6), model: context?.payload?.model, effort: context?.payload?.effort ?? null, handOverInTurn: HAND_OVER.test(textOf(lines[at])), lines: lines.length };
    }
    return null;
  };
  const claudeAsked = marker => claude.requests.filter(r => r.marker === marker);
  const step = async (caseId, fn) => {
    if (wanted && !wanted.split(',').includes(caseId)) return;
    console.log(`[${now()}] --- ${caseId}`);
    try { await fn(); }
    catch (error) {
      note(caseId, 'error', String(error.stack ?? error).slice(0, 1500));
      note(caseId, 'nodeLog', server.output().split('\n').filter(l => /WARN|ERROR|RUNTIME_SWITCH|could not/i.test(l)).slice(-12).map(l => l.slice(0, 400)));
      check(caseId, 'the case ran to its end', false, String(error.message ?? error).slice(0, 600));
    }
  };

  await step('API-30', async () => {
    note('API-30', 'savedFirst', await agentSave(codex1));
    const run = await launchAgent('api30', 'Q0');
    await sleep(3000);
    note('API-30', 'unspoken', { model: await modelOf(run.bindingId), status: (await q('getProbe', { bindingId: run.bindingId })).status });
    const saved = await agentSave(codex2);
    note('API-30', 'save', saved);
    const answered = await tell(run.bindingId, 'Q1', 'Reply with exactly: READY');
    const record = codexTurn('Q1');
    note('API-30', 'answer', { answered, record, notices: await notices(run.bindingId) });
    check('API-30', 'a conversation nobody has spoken in: the first message is answered on the new model (AC-008, AC-016)', saved.status === 200 && saved.switches.notSwitched.length === 0 && answered.entries.some(e => e.kind === 'AGENT_TEXT' && /READY/.test(e.text)) && record?.model === codex2.llmModelIdentifier, { saved, answered, record });
    check('API-30', 'no changed-model line in the chat (AC-016 b)', (await notices(run.bindingId)).length === 0, { notices: await notices(run.bindingId) });
    check('API-30', 'no lost-session line and no hand-over (AC-016)', (await lostLines(run.bindingId)).length === 0 && record?.handOverInTurn === false && !LOST.test(JSON.stringify(answered)), { lost: await lostLines(run.bindingId), record });
    evidence.steps['API-30'].bindingId = run.bindingId;
  });

  await step('API-31', async () => {
    note('API-31', 'savedFirst', await agentSave(codex1));
    const run = await launchAgent('api31', 'Q2', 'The secret word is MARIGOLD. Reply with exactly: NOTED');
    await until('the first answer', () => read(run.bindingId), p => !p.working && after(p, 'Q2').some(e => e.kind === 'AGENT_TEXT'), 240_000, 700);
    const before = codexTurn('Q2');
    const same = await agentSave(codex1low);
    note('API-31', 'saveEffort', same);
    const effort = await tell(run.bindingId, 'Q3', 'What is the secret word? Reply with only the word.');
    const effortRecord = codexTurn('Q3');
    note('API-31', 'afterEffort', { effort, effortRecord });
    check('API-31', 'another model setting switches at Save; the same conversation answers', same.switches?.switched >= 1 && same.switches.notSwitched.length === 0 && /MARIGOLD/i.test(JSON.stringify(effort)) && effortRecord?.effort === 'low' && effortRecord.session === before.session, { same, effort, before, effortRecord });
    const other = await agentSave(codex2);
    const model = await tell(run.bindingId, 'Q4', 'Say the secret word again, only the word.');
    const modelRecord = codexTurn('Q4');
    note('API-31', 'afterModel', { other, model, modelRecord, notices: await notices(run.bindingId) });
    check('API-31', 'another model switches at Save; answered on it in the same session', other.switches?.switched >= 1 && /MARIGOLD/i.test(JSON.stringify(model)) && modelRecord?.model === codex2.llmModelIdentifier && modelRecord.session === before.session, { other, model, modelRecord });
    evidence.steps['API-31'].bindingId = run.bindingId;
  });

  /** A real background command on Codex, watched by its process; `saveAfterTurn` saves another model 10 s after the turn that started it. */
  const codexBackground = async (label, markers, saveAfterTurn, { length = 90, during = null } = {}) => {
    await agentSave(codex1);
    const run = await launchAgent(label, markers[0], 'Reply with exactly: HELLO');
    await until('the first answer', () => read(run.bindingId), p => !p.working && after(p, markers[0]).some(e => e.kind === 'AGENT_TEXT'), 240_000, 700);
    const marker = `ab98bg${Date.now() % 100000}`;
    const running = () => { try { return execFileSync('pgrep', ['-f', `echo ${marker}`]).toString().trim().length > 0; } catch { return false; } };
    await q('sayProbe', { bindingId: run.bindingId, text: `${markers[1]} Run this shell command in the background and do not wait for it to finish: sh -c 'sleep ${length}; echo ${marker}'. Start it with a short yield so that it keeps running, then reply with exactly STARTED and end your turn.` });
    await until('the command to be running', async () => running(), Boolean, 240_000, 500);
    const startedAt = Date.now();
    const seconds = at => Math.round((at - startedAt) / 1000);
    let goneAt = null;
    const watch = setInterval(() => { if (goneAt === null && !running()) goneAt = Date.now(); }, 500);
    const seen = { turnOverAt: null, save: null, runningBeforeSave: null, runningAfterSave: null, saveAt: null };
    try {
      await until('the turn that started it to be over', () => read(run.bindingId), p => !p.working && after(p, markers[1]).some(e => e.kind === 'AGENT_TEXT'), 120_000, 500);
      seen.turnOverAt = seconds(Date.now());
      await sleep(10_000);
      if (saveAfterTurn) {
        seen.runningBeforeSave = running();
        seen.saveAt = seconds(Date.now());
        seen.save = await agentSave(saveAfterTurn);
        await sleep(3000);
        seen.runningAfterSave = running();
        seen.modelAfterSave = await modelOf(run.bindingId);
        if (during) seen.during = await during(run, running);
      }
      await until('the command to end', async () => goneAt !== null, Boolean, (length + 90) * 1000, 500);
      if (saveAfterTurn) {
        // Nothing is sent: the switch has to follow by itself.
        await until('the switch', () => modelOf(run.bindingId), m => m.model === saveAfterTurn.llmModelIdentifier, 300_000, 700);
        seen.switchedSecondsAfterEnd = seconds(Date.now()) - seconds(goneAt);
      }
    } finally { clearInterval(watch); }
    return { run, seen, ranSeconds: seconds(goneAt) };
  };

  await step('API-32b', async () => {
    const { seen, ranSeconds } = await codexBackground('api32b', ['Q31', 'Q32'], null);
    note('API-32b', 'control', { ...seen, ranSeconds });
    check('API-32b', 'with no Save the command outlives its turn and runs its 90 s (control)', seen.turnOverAt < 60 && ranSeconds >= 85, { ...seen, ranSeconds });
  });

  await step('API-32', async () => {
    const { run, seen, ranSeconds } = await codexBackground('api32', ['Q5', 'Q6'], codex2);
    note('API-32', 'whileRunning', { ...seen, ranSeconds });
    const next = await tell(run.bindingId, 'Q7', 'Reply with exactly: DONE');
    const record = codexTurn('Q7');
    note('API-32', 'next', { next, record });
    check('API-32', 'a Save while a background command runs waits and does not cut it off (REQ-003)', seen.runningBeforeSave === true && seen.save.switches?.waiting >= 1 && seen.runningAfterSave === true && ranSeconds >= 85, { ...seen, ranSeconds });
    check('API-32', 'the next message is answered on the saved model', record?.model === codex2.llmModelIdentifier && next.entries.some(e => e.kind === 'AGENT_TEXT'), { record, next });
    check('API-32', 'the switch follows by itself once the command has ended (AC-003)', seen.switchedSecondsAfterEnd <= 30, { switchedSecondsAfterEnd: seen.switchedSecondsAfterEnd, ranSeconds });
  });

  await step('API-43', async () => {
    const { run, seen, ranSeconds } = await codexBackground('api43', ['Q40', 'Q41'], codex2, { length: 120, during: async (open, running) => {
      const turn = await tell(open.bindingId, 'Q42', 'While that runs, reply with exactly: MEANWHILE');
      return { turn, record: codexTurn('Q42'), commandStillRunning: running(), model: await modelOf(open.bindingId) };
    } });
    note('API-43', 'whileRunning', { ...seen, ranSeconds });
    const next = await tell(run.bindingId, 'Q43', 'Reply with exactly: DONE');
    const record = codexTurn('Q43');
    note('API-43', 'next', { next, record });
    check('API-43', 'a message sent while the switch waits is answered on the old model and does not cut the command off',
      seen.save.switches?.waiting >= 1 && seen.during.turn.entries.some(e => e.kind === 'AGENT_TEXT' && /MEANWHILE/.test(e.text))
        && seen.during.record?.model === codex1.llmModelIdentifier && seen.during.commandStillRunning === true && ranSeconds >= 115, { ...seen, ranSeconds });
    check('API-43', 'then the command ends, the switch follows by itself and the next message is on the saved model',
      seen.switchedSecondsAfterEnd <= 30 && record?.model === codex2.llmModelIdentifier, { switchedSecondsAfterEnd: seen.switchedSecondsAfterEnd, record });
  });

  await step('API-44', async () => {
    note('API-44', 'savedFirst', await teamSave(codex1));
    const team = await q('launchProbeRun', { launchRequestId: `api44-${Date.now()}`, text: 'Q50 Reply with exactly: LEAD' });
    const id = team.bindingId;
    await until('the lead answers', () => read(id, '/probe'), p => !p.working && after(p, 'Q50').some(e => e.kind === 'AGENT_TEXT'), 240_000, 700);
    await tell(id, 'Q51', 'Reply with exactly: HELPER', '/helper');
    const markerA = `ab98ta${Date.now() % 100000}`, markerB = `ab98tb${Date.now() % 100000}`;
    const running = marker => { try { return execFileSync('pgrep', ['-f', `echo ${marker}`]).toString().trim().length > 0; } catch { return false; } };
    const seen = {};
    await q('sayProbe', { bindingId: id, memberAddress: '/probe', text: `Q52 Run this shell command in the background and do not wait for it to finish: sh -c 'sleep 90; echo ${markerA}'. Start it with a short yield so that it keeps running, then reply with exactly STARTED and end your turn.` });
    await until("A's command to be running", async () => running(markerA), Boolean, 240_000, 500);
    const startedAt = Date.now();
    const seconds = () => Math.round((Date.now() - startedAt) / 1000);
    let goneA = null;
    const watch = setInterval(() => { if (goneA === null && !running(markerA)) goneA = seconds(); }, 500);
    try {
      await until("A's turn to be over", () => read(id, '/probe'), p => !p.working && after(p, 'Q52').some(e => e.kind === 'AGENT_TEXT'), 120_000, 500);
      await q('sayProbe', { bindingId: id, memberAddress: '/helper', text: `Q53 Run this shell command in the foreground and wait for it to finish before you answer, however long it takes: sh -c 'sleep 150; echo ${markerB}'. Then reply with exactly FINISHED.` });
      await until("B's command to be running", async () => running(markerB), Boolean, 180_000, 500);
      seen.saveAt = seconds();
      seen.save = await teamSave(codex2);
      await sleep(3000);
      seen.atSave = { aRunning: running(markerA), bRunning: running(markerB), a: await modelOf(id, '/probe'), b: await modelOf(id, '/helper') };
      await until("A's command to end", async () => goneA !== null, Boolean, 180_000, 500);
      await until('A to be switched', () => modelOf(id, '/probe'), m => m.model === codex2.llmModelIdentifier, 120_000, 700);
      seen.aSwitched = { aRanSeconds: goneA, secondsAfterEnd: seconds() - goneA, bStillRunning: running(markerB), bWorking: (await read(id, '/helper')).working, b: await modelOf(id, '/helper') };
      const aNext = await tell(id, 'Q54', 'Reply with exactly: A-NEXT', '/probe');
      seen.aNext = { turn: aNext, record: codexTurn('Q54'), bStillRunning: running(markerB) };
    } finally { clearInterval(watch); }
    const bDone = await until("B's answer", () => read(id, '/helper'), p => !p.working && after(p, 'Q53').some(e => e.kind === 'AGENT_TEXT' && /FINISHED/.test(e.text)), 300_000, 700);
    seen.bAnswer = after(bDone, 'Q53').filter(e => e.kind === 'AGENT_TEXT' || e.kind === 'TURN_FAILURE').map(e => String(e.text ?? e.message).slice(0, 200));
    await until('B to be switched', () => modelOf(id, '/helper'), m => m.model === codex2.llmModelIdentifier, 120_000, 700);
    const bNext = await tell(id, 'Q55', 'Reply with exactly: B-NEXT', '/helper');
    seen.bNext = { turn: bNext, record: codexTurn('Q55') };
    note('API-44', 'team', seen);
    check('API-44', "a Save for a team whose members are busy waits; neither member's command is cut off (AC-003)",
      seen.save.switches?.waiting >= 1 && seen.save.switches.notSwitched.length === 0 && seen.atSave.aRunning && seen.atSave.bRunning
        && seen.atSave.a.model === codex1.llmModelIdentifier && seen.atSave.b.model === codex1.llmModelIdentifier, { save: seen.save, atSave: seen.atSave });
    check('API-44', "one member's command ends and that member switches by itself while the other still works",
      seen.aSwitched.aRanSeconds >= 85 && seen.aSwitched.secondsAfterEnd <= 30 && seen.aSwitched.bStillRunning && seen.aSwitched.b.model === codex1.llmModelIdentifier
        && seen.aNext.record?.model === codex2.llmModelIdentifier, { aSwitched: seen.aSwitched, aNext: seen.aNext.record });
    check('API-44', 'the other member finishes on the old model, then switches, and answers on the saved one',
      seen.bAnswer.some(text => /FINISHED/.test(text)) && codexTurn('Q53')?.model === codex1.llmModelIdentifier && seen.bNext.record?.model === codex2.llmModelIdentifier,
      { bAnswer: seen.bAnswer, q53: codexTurn('Q53'), q55: seen.bNext.record });
  });

  await step('API-49', async () => {
    const move = async (from, to, label, marker) => {
      await agentSave(from);
      const run = await launchAgent(label);
      await sleep(3000);
      const saved = await agentSave(to);
      const turn = await tell(run.bindingId, marker, 'Reply with exactly: READY');
      const record = to.runtimeKind === 'codex_app_server' ? codexTurn(marker) : null;
      const asked = to.runtimeKind === 'claude_agent_sdk' ? claudeAsked(marker)[0] : null;
      return { saved, turn, model: await modelOf(run.bindingId), handOver: record ? record.handOverInTurn : asked?.handOver ?? null,
        ranOn: record?.model ?? asked?.model ?? null, notices: await notices(run.bindingId), lost: await lostLines(run.bindingId) };
    };
    for (const [name, from, to, label, marker] of [['Codex to Claude', codex1, claude1, 'api49a', 'Q60'], ['Claude to Codex', claude1, codex1, 'api49b', 'Q61']]) {
      const seen = await move(from, to, label, marker);
      note('API-49', name, seen);
      check('API-49', `${name}, nobody has spoken: the first message is answered on the saved runtime (AC-016 b)`,
        seen.saved.switches?.notSwitched.length === 0 && seen.model.runtimeKind === to.runtimeKind && seen.turn.entries.some(e => e.kind === 'AGENT_TEXT'), seen);
      check('API-49', `${name}: no hand-over, no changed-model line, no lost-session line (AC-016 b, REQ-011)`,
        seen.handOver === false && seen.notices.length === 0 && seen.lost.length === 0, seen);
    }
  });

  await step('API-33', async () => {
    note('API-33', 'savedFirst', await agentSave(claude1));
    const run = await launchAgent('api33', 'Q8');
    await sleep(3000);
    const saved = await agentSave(claude2);
    const answered = await tell(run.bindingId, 'Q9', 'first message');
    const asked = claudeAsked('Q9')[0];
    note('API-33', 'answer', { saved, answered, asked: asked && { model: asked.model, handOver: asked.handOver }, notices: await notices(run.bindingId) });
    check('API-33', 'unspoken Claude conversation: the first message is answered on the new model (AC-016)', saved.status === 200 && saved.switches.notSwitched.length === 0 && answered.entries.some(e => e.kind === 'AGENT_TEXT' && /answer to Q9/.test(e.text)) && asked?.model?.includes(claude2.llmModelIdentifier.replace(/^claude-/, '').split('-')[0]), { saved, answered, asked });
    check('API-33', 'no changed-model line in the chat (AC-016 b)', (await notices(run.bindingId)).length === 0, { notices: await notices(run.bindingId) });
    check('API-33', 'no lost-session line and no hand-over (AC-016)', asked?.handOver === false && (await lostLines(run.bindingId)).length === 0, { lost: await lostLines(run.bindingId), handOver: asked?.handOver });
    // Reopened by the application without a word, after a restart too (AC-016 a).
    const plain = await launchAgent('api33a', 'Q10');
    await sleep(3000);
    await restart();
    const reopened = await tell(plain.bindingId, 'Q11', 'first message after a restart');
    note('API-33', 'afterRestart', { reopened, lost: await lostLines(plain.bindingId), handOver: claudeAsked('Q11')[0]?.handOver });
    check('API-33', 'unspoken conversation after a restart is answered with no lost-session line (AC-016 a)', reopened.entries.some(e => e.kind === 'AGENT_TEXT') && (await lostLines(plain.bindingId)).length === 0 && claudeAsked('Q11')[0]?.handOver === false, { reopened });
  });

  await step('API-34', async () => {
    await agentSave(claude1);
    const run = await launchAgent('api34', 'Q12', 'hello');
    await until('the first answer', () => read(run.bindingId), p => !p.working && after(p, 'Q12').some(e => e.kind === 'AGENT_TEXT'), 120_000, 700);
    const marker = 'BG-DONE-Q13';
    const running = () => { try { return execFileSync('pgrep', ['-f', `echo ${marker}`]).toString().trim().length > 0; } catch { return false; } };
    const turn = await tell(run.bindingId, 'Q13', 'please BG60#Q13');
    const startedAt = Date.now();
    const saved = await agentSave(claude2);
    await sleep(8_000);
    const during = { model: await modelOf(run.bindingId), commandRunning: running(), turn };
    note('API-34', 'whileRunning', { saved, during });
    await until('the switch', () => modelOf(run.bindingId), m => m.model === claude2.llmModelIdentifier, 240_000, 700);
    const switched = { seconds: Math.round((Date.now() - startedAt) / 1000), commandRunning: running() };
    const next = await tell(run.bindingId, 'Q14', 'next');
    note('API-34', 'switched', { switched, next, askedModel: claudeAsked('Q14')[0]?.model });
    check('API-34', 'a Save while a Claude background command runs waits (REQ-003)', saved.switches?.waiting >= 1 && during.commandRunning && during.model.model === claude1.llmModelIdentifier, { saved, during });
    check('API-34', 'then it switches by itself, after the command has ended', !switched.commandRunning && switched.seconds >= 45 && next.entries.some(e => e.kind === 'AGENT_TEXT'), { switched, next });
    // At rest: switches at once, with no input; the next message is on it.
    const rest1 = await agentSave(claude1);
    await until('the switch at rest', () => modelOf(run.bindingId), m => m.model === claude1.llmModelIdentifier, 30_000);
    const again = await tell(run.bindingId, 'Q15', 'and again');
    note('API-34', 'atRest', { rest1, again, askedModel: claudeAsked('Q15')[0]?.model });
    check('API-34', 'a Save at rest switches with no message; the next is answered on it', rest1.switches?.switched >= 1 && rest1.switches.waiting === 0 && again.entries.some(e => e.kind === 'AGENT_TEXT'), { rest1, again });
  });

  await step('API-35', async () => {
    note('API-35', 'savedFirst', { agent: await agentSave(codex1), team: await teamSave(codex1) });
    const solo = await launchAgent('api35', 'Q16', 'The colour of the day is TEAL. Reply with exactly: NOTED');
    await until('codex answers', () => read(solo.bindingId), p => !p.working && after(p, 'Q16').some(e => e.kind === 'AGENT_TEXT'), 240_000, 700);
    const team = await q('launchProbeRun', { launchRequestId: `api35-team-${Date.now()}`, text: 'Q17 Reply with exactly: LEAD' });
    await until('the lead answers', () => read(team.bindingId, '/probe'), p => !p.working && after(p, 'Q17').some(e => e.kind === 'AGENT_TEXT'), 240_000, 700);
    const helper1 = await tell(team.bindingId, 'Q18', 'Reply with exactly: HELPER', '/helper');
    note('API-35', 'era1', { helper1 });
    // Codex → Claude.
    const toClaude = { agent: await agentSave(claude1), team: await teamSave(claude1) };
    const solo2 = await tell(solo.bindingId, 'Q19', 'second era');
    const lead2 = await tell(team.bindingId, 'Q20', 'second era', '/probe');
    const helper2 = await tell(team.bindingId, 'Q21', 'second era', '/helper');
    const handOvers = ['Q19', 'Q20', 'Q21'].map(m => claudeAsked(m)[0]?.handOver);
    note('API-35', 'era2', { toClaude, solo2, lead2, helper2, handOvers });
    check('API-35', 'Codex to Claude: agent and both members answer on Claude with the hand-over', [solo2, lead2, helper2].every(t => t.entries.some(e => e.kind === 'AGENT_TEXT' && /stand-in answer/.test(e.text))) && handOvers.every(Boolean), { toClaude, handOvers, solo2, lead2, helper2 });
    // Claude → Codex, with a restart between the Save and the message of the return.
    const back = { agent: await agentSave(codex1), team: await teamSave(codex1) };
    await restart();
    const solo3 = await tell(solo.bindingId, 'Q22', 'What is the colour of the day? Read the journals named in your hand-over if you need to. Reply with only the colour.');
    const lead3 = await tell(team.bindingId, 'Q23', 'Reply with exactly: LEAD AGAIN', '/probe');
    const helper3 = await tell(team.bindingId, 'Q24', 'Reply with exactly: HELPER AGAIN', '/helper');
    const records = ['Q22', 'Q23', 'Q24'].map(codexTurn);
    note('API-35', 'era3', { back, solo3, lead3, helper3, records, lost: [await lostLines(solo.bindingId), await lostLines(team.bindingId, '/probe'), await lostLines(team.bindingId, '/helper')] });
    check('API-35', 'back to Codex after a restart: agent and both members answer on Codex with the hand-over (Rule 10)', [solo3, lead3, helper3].every(t => t.entries.some(e => e.kind === 'AGENT_TEXT')) && records.every(r => r?.model === codex1.llmModelIdentifier && r.handOverInTurn), { back, solo3, lead3, helper3, records });
    note('API-35', 'recall', { colour: solo3.entries.filter(e => e.kind === 'AGENT_TEXT').map(e => e.text) });
  });

  await step('API-35b', async () => {
    await agentSave(claude1);
    const run = await launchAgent('api35b', 'Q41', 'The animal of the day is OTTER. Reply with exactly: NOTED');
    await until('claude answers', () => read(run.bindingId), p => !p.working && after(p, 'Q41').some(e => e.kind === 'AGENT_TEXT'), 120_000, 700);
    const answeredText = turn => turn.entries.some(e => e.kind === 'AGENT_TEXT');
    const lostNow = async () => (await notices(run.bindingId)).filter(text => LOST.test(text));
    const era = async (save, restarted, marker, text) => {
      const saved = await agentSave(save);
      if (restarted) await restart();
      const turn = await tell(run.bindingId, marker, text);
      return { switched: saved.switches?.switched, restarted, answered: answeredText(turn), lostSessionLines: await lostNow(), record: save.runtimeKind === 'codex_app_server' ? codexTurn(marker) : null, claudeHandOver: claudeAsked(marker)[0]?.handOver ?? null };
    };
    const control = await era(codex1, false, 'Q42', 'Reply with exactly: ONE');
    note('API-35b', 'toCodexNoRestart', control);
    const toClaude = await era(claude1, true, 'Q43', 'second');
    note('API-35b', 'toClaudeRestart', toClaude);
    const toCodex = await era(codex1, true, 'Q44', 'Reply with exactly: THREE');
    note('API-35b', 'toCodexRestart', toCodex);
    check('API-35b', 'switched and written without a restart: answered, no lost-session line (control)', control.answered && control.lostSessionLines.length === 0, control);
    check('API-35b', 'with a restart between the Save and the message, each direction is answered', toClaude.answered && toCodex.answered, { toClaude, toCodex });
  });

  await step('API-36', async () => {
    await agentSave(claude1);
    const run = await launchAgent('api36', 'Q25', 'hello');
    await until('the first answer', () => read(run.bindingId), p => !p.working && after(p, 'Q25').some(e => e.kind === 'AGENT_TEXT'), 120_000, 700);
    fs.unlinkSync(authLink); // the test's own link: this Codex is now signed out
    await restart(); // as after a sign-out: nothing Codex told the node before is kept
    const saved = await agentSave(codex1);
    await sleep(8_000);
    const model = await modelOf(run.bindingId);
    const next = saved.status === 200 ? await tell(run.bindingId, 'Q26', 'still there?', null, 90_000).catch(error => ({ error: error.message.slice(0, 400), entries: [] })) : null;
    const status = (await q('getProbe', { bindingId: run.bindingId })).status;
    note('API-36', 'signedOut', { saved, model, next, status });
    // REQ-006: either Save says it could not switch it, with the reason, and it goes on answering on its old runtime; or the
    // runtime accepted the start and the failed turn says why. Never a silent success and never a dead conversation.
    const refused = saved.switches?.notSwitched?.length >= 1;
    check('API-36', 'signed-out Codex: Configure or the chat says why, and the conversation stays usable (AC-006)', saved.status === 200 && (refused
      ? saved.switches.notSwitched.every(entry => entry.reason.length > 0) && model.runtimeKind === 'claude_agent_sdk' && next.entries.some(e => e.kind === 'AGENT_TEXT' && /answer to Q26/.test(e.text))
      : next.entries.some(e => e.kind === 'TURN_FAILURE' && /sign|log ?in|auth|401|unauthori/i.test(e.text))), { refused, saved, model, next, status });
    signIn();
    await restart();
    const again = await agentSave(codex1); // the stored value: not a change, so only the next message can retry it
    await sleep(5_000);
    const afterSignIn = await tell(run.bindingId, 'Q27', 'Reply with exactly: BACK');
    const settled = await modelOf(run.bindingId);
    note('API-36', 'signedIn', { again, afterSignIn, model: settled });
    check('API-36', 'signed in again, the next message is answered on the saved runtime and model (REQ-006: tried again)', settled.runtimeKind === 'codex_app_server' && settled.model === codex1.llmModelIdentifier && afterSignIn.entries.some(e => e.kind === 'AGENT_TEXT' && /BACK/.test(e.text)), { again, afterSignIn, settled });
  });

  await step('API-37', async () => {
    const agyModel = pick(list.agy, 'gemini-4-neon-low', 'low');
    const agyModel2 = pick(list.agy, 'gemini-4-carbon-low', 'gemini-helium-low', 'medium');
    const agy1 = { runtimeKind: 'antigravity_cli', llmModelIdentifier: agyModel, llmConfig: null };
    const agy2 = { runtimeKind: 'antigravity_cli', llmModelIdentifier: agyModel2, llmConfig: null };
    note('API-37', 'savedFirst', await agentSave(agy1));
    const run = await launchAgent('api37', 'Q28');
    await sleep(3000);
    const saved = await agentSave(agy2);
    const first = await tell(run.bindingId, 'Q29', 'Reply with exactly: READY', null, 300_000);
    note('API-37', 'unspoken', { saved, first, notices: await notices(run.bindingId), lost: await lostLines(run.bindingId) });
    const argv = () => (fs.existsSync(agyLog) ? fs.readFileSync(agyLog, 'utf8') : '').split('\n').filter(l => /--model/.test(l));
    check('API-37', 'unspoken AGY conversation: answered on the new model, no lost session (AC-016)', saved.status === 200 && first.entries.some(e => e.kind === 'AGENT_TEXT' && /READY/.test(e.text)) && (await lostLines(run.bindingId)).length === 0 && argv().at(-1)?.includes(agyModel2), { saved, first, lastLaunchModel: argv().at(-1)?.match(/--model \S+/)?.[0] });
    const atRestSave = await agentSave(agy1);
    await until('the switch', () => modelOf(run.bindingId), m => m.model === agyModel, 60_000);
    const second = await tell(run.bindingId, 'Q30', 'Reply with exactly: AGAIN', null, 300_000);
    note('API-37', 'atRest', { atRestSave, second });
    check('API-37', 'a Save at rest switches the spoken conversation; answered on it', atRestSave.switches?.switched >= 1 && atRestSave.switches.notSwitched.length === 0 && second.entries.some(e => e.kind === 'AGENT_TEXT' && /AGAIN/.test(e.text)) && argv().at(-1)?.includes(agyModel), { atRestSave, second });
  });

  // --- Grok Build with a real model (--grok). ---
  if (grok) {
    const found = await models('grok_build');
    note('setup', 'grokModels', found);
    const catalog = (await gql('{ providerModelCatalogSnapshots(runtimeKind: "grok_build") { llmModels { modelIdentifier configSchema } } }')).providerModelCatalogSnapshots.flatMap(s => s.llmModels);
    const grokA = pick(found, 'grok-4.7', 'grok-4');
    const grokB = pick(found.filter(m => m !== grokA), 'grok-4.6', 'grok-4.5');
    const offersLow = JSON.stringify(catalog.find(m => m.modelIdentifier === grokB)?.configSchema ?? null).includes('"low"');
    const g1 = { runtimeKind: 'grok_build', llmModelIdentifier: grokA, llmConfig: null };
    const g2 = { runtimeKind: 'grok_build', llmModelIdentifier: grokB, llmConfig: offersLow ? { reasoning_effort: 'low' } : null };
    note('setup', 'grokChosen', { a: grokA, b: grokB, effortOfB: g2.llmConfig?.reasoning_effort ?? 'default' });
    const wire = () => (fs.existsSync(grokLog) ? fs.readFileSync(grokLog, 'utf8') : '').split('\n').filter(Boolean).map(l => JSON.parse(l))
      .map(entry => { try { return { ...entry, message: JSON.parse(entry.line) }; } catch { return { ...entry, message: null }; } });
    /** What the server told Grok before the prompt that holds `marker`: the model and effort set on that session in that process. */
    const grokTurn = marker => {
      const set = new Map();
      for (const entry of wire()) {
        const { message, pid, dir } = entry;
        if (dir !== 'in' || !message?.method) continue;
        const session = message.params?.sessionId;
        if (message.method === 'session/set_config_option') set.set(`${pid}:${session}`, { ...set.get(`${pid}:${session}`), [message.params.configId]: message.params.value });
        if (message.method !== 'session/prompt') continue;
        const text = (message.params.prompt ?? []).map(part => part.text ?? '').join('\n');
        if (!new RegExp(`(^|\\n)${marker}\\b`).test(text)) continue;
        const chosen = set.get(`${pid}:${session}`) ?? {};
        return { session: String(session).slice(-12), model: chosen.model ?? null, effort: chosen.reasoning_effort ?? null, handOver: HAND_OVER.test(text) };
      }
      return null;
    };
    const words = turn => turn.entries.filter(e => e.kind === 'AGENT_TEXT').map(e => e.text).join(' ');
    const answered = (bindingId, marker, member = null) => until(`the answer to ${marker}`, () => read(bindingId, member),
      p => !p.working && after(p, marker).some(e => e.kind === 'AGENT_TEXT' || e.kind === 'TURN_FAILURE'), 300_000, 700);
    const processRunning = marker => { try { return execFileSync('pgrep', ['-f', `echo ${marker}`]).toString().trim().length > 0; } catch { return false; } };

    await step('API-52', async () => {
      note('API-52', 'savedFirst', await agentSave(g1));
      const quiet = await launchAgent('api52u');
      await sleep(3000);
      const quietSave = await agentSave(g2);
      const first = await tell(quiet.bindingId, 'Q70', 'Reply with exactly: READY', null, 300_000);
      const ran = grokTurn('Q70');
      note('API-52', 'unspoken', { quietSave, first, ran, notices: await notices(quiet.bindingId), lost: await lostLines(quiet.bindingId) });
      check('API-52', 'unspoken: the first message is answered by Grok on the saved model, no hand-over, no line (AC-008, AC-016)',
        quietSave.status === 200 && quietSave.switches.notSwitched.length === 0 && /READY/.test(words(first)) && ran?.model === grokB && ran.handOver === false
          && (await notices(quiet.bindingId)).length === 0 && (await lostLines(quiet.bindingId)).length === 0, { quietSave, first, ran });

      await agentSave(g1);
      const run = await launchAgent('api52s', 'Q71', 'The secret word is JUNIPER. Reply with exactly: NOTED');
      await answered(run.bindingId, 'Q71');
      const before = grokTurn('Q71');
      const saved = await agentSave(g2);
      const second = await tell(run.bindingId, 'Q72', 'What is the secret word? Reply with only the word.', null, 300_000);
      const ran2 = grokTurn('Q72');
      note('API-52', 'spoken', { before, saved, second, ran: ran2, notices: await notices(run.bindingId) });
      check('API-52', 'spoken: a Save at rest switches; the same Grok session answers on the saved model and setting and still knows the word (AC-001)',
        before?.model === grokA && saved.switches?.switched >= 1 && saved.switches.waiting === 0 && saved.switches.notSwitched.length === 0
          && /JUNIPER/i.test(words(second)) && ran2?.model === grokB && (!offersLow || ran2.effort === 'low') && ran2.session === before.session, { before, saved, second, ran2 });
      const back = await agentSave(g1);
      await restart();
      const third = await tell(run.bindingId, 'Q73', 'Say the secret word again, only the word.', null, 300_000);
      const ran3 = grokTurn('Q73');
      note('API-52', 'afterRestart', { back, third, ran: ran3, lost: await lostLines(run.bindingId) });
      check('API-52', 'saved, restarted, then written: answered on the saved model in the same session with the word, no lost-session line',
        back.status === 200 && /JUNIPER/i.test(words(third)) && ran3?.model === grokA && ran3.session === before.session && (await lostLines(run.bindingId)).length === 0, { back, third, ran3 });
    });

    await step('API-53', async () => {
      note('API-53', 'savedFirst', await teamSave(g1));
      const team = await q('launchProbeRun', { launchRequestId: `api53-${Date.now()}`, text: 'Q74 Reply with exactly: LEAD' });
      const id = team.bindingId;
      await answered(id, 'Q74', '/probe');
      await tell(id, 'Q75', 'The colour of the day is AMBER. Reply with exactly: NOTED', '/helper', 300_000);
      const marker = `ab98gk${Date.now() % 100000}`;
      await q('sayProbe', { bindingId: id, memberAddress: '/probe', text: `Q76 Run this shell command in the foreground and wait for it to finish before you answer: sh -c 'sleep 75; echo ${marker}'. Then reply with exactly FINISHED.` });
      await until('the command to be running', async () => processRunning(marker), Boolean, 240_000, 500);
      const saved = await teamSave(g2);
      await sleep(3000);
      const atSave = { commandRunning: processRunning(marker), lead: await modelOf(id, '/probe'), helper: await modelOf(id, '/helper') };
      const helper = await tell(id, 'Q77', 'What is the colour of the day? Reply with only the colour.', '/helper', 300_000);
      const meanwhile = { helper, ran: grokTurn('Q77'), leadStillWorking: (await read(id, '/probe')).working };
      const lead = await answered(id, 'Q76', '/probe');
      const leadAnswer = after(lead, 'Q76').filter(e => e.kind === 'AGENT_TEXT' || e.kind === 'TURN_FAILURE').map(e => String(e.text ?? e.message).slice(0, 200));
      await until('the lead to be switched, with nothing sent', () => modelOf(id, '/probe'), m => m.model === grokB, 120_000, 700);
      const next = await tell(id, 'Q78', 'Reply with exactly: DONE', '/probe', 300_000);
      note('API-53', 'team', { saved, atSave, meanwhile, leadAnswer, q76: grokTurn('Q76'), next, q78: grokTurn('Q78') });
      check('API-53', 'a Save while one member works: the resting member switches at Save and answers on the new model; the working one is left (AC-003)',
        saved.switches?.waiting >= 1 && saved.switches.switched >= 1 && saved.switches.notSwitched.length === 0 && atSave.commandRunning && atSave.lead.model === grokA
          && atSave.helper.model === grokB && /AMBER/i.test(words(helper)) && meanwhile.ran?.model === grokB, { saved, atSave, meanwhile });
      check('API-53', 'the working member finishes on the old model, switches by itself and answers the next message on the saved one (REQ-003)',
        leadAnswer.some(t => /FINISHED/.test(t)) && grokTurn('Q76')?.model === grokA && grokTurn('Q78')?.model === grokB && /DONE/.test(words(next)), { leadAnswer, q76: grokTurn('Q76'), q78: grokTurn('Q78'), next });
    });

    await step('API-54', async () => {
      note('API-54', 'savedFirst', await agentSave(codex1));
      const run = await launchAgent('api54', 'Q79', 'The secret word is BASALT. Reply with exactly: NOTED');
      await answered(run.bindingId, 'Q79');
      const toGrok = await agentSave(g1);
      const inGrok = await tell(run.bindingId, 'Q80', 'What is the secret word? Read the journals named in your hand-over if you need to. Reply with only the word.', null, 300_000);
      const ran = grokTurn('Q80');
      note('API-54', 'codexToGrok', { toGrok, inGrok, ran });
      check('API-54', 'Codex to Grok: the real model answers on the saved model from the hand-over (AC-005)',
        toGrok.switches?.notSwitched.length === 0 && ran?.model === grokA && ran.handOver === true && /BASALT/i.test(words(inGrok)), { toGrok, inGrok, ran });
      const toClaude = await agentSave(claude1);
      const inClaude = await tell(run.bindingId, 'Q81', 'next', null, 120_000);
      note('API-54', 'grokToClaude', { toClaude, inClaude, handOver: claudeAsked('Q81')[0]?.handOver });
      check('API-54', 'Grok to Claude: answered there with the hand-over',
        toClaude.switches?.notSwitched.length === 0 && claudeAsked('Q81')[0]?.handOver === true && /answer to Q81/.test(words(inClaude)), { toClaude, inClaude });
      const again = await agentSave(g2);
      const inGrok2 = await tell(run.bindingId, 'Q82', 'What was the secret word? Read the journals named in your hand-over if you need to. Reply with only the word.', null, 300_000);
      const ran2 = grokTurn('Q82');
      note('API-54', 'backToGrok', { again, inGrok2, ran: ran2 });
      check('API-54', 'back to Grok: answered on the saved model with the hand-over and the word',
        again.switches?.notSwitched.length === 0 && ran2?.model === grokB && ran2.handOver === true && /BASALT/i.test(words(inGrok2)), { again, inGrok2, ran2 });
    });

    await step('API-55', async () => {
      note('API-55', 'savedFirst', await agentSave(g1));
      const run = await launchAgent('api55', 'Q83', 'Reply with exactly: HELLO');
      await answered(run.bindingId, 'Q83');
      const marker = `ab98gb${Date.now() % 100000}`;
      await q('sayProbe', { bindingId: run.bindingId, text: `Q84 Run this shell command in the background and do not wait for it to finish: sh -c 'sleep 90; echo ${marker}'. Then reply with exactly STARTED and end your turn.` });
      await until('the command to be running', async () => processRunning(marker), Boolean, 240_000, 500);
      const startedAt = Date.now();
      const seconds = () => Math.round((Date.now() - startedAt) / 1000);
      let goneAt = null;
      const watch = setInterval(() => { if (goneAt === null && !processRunning(marker)) goneAt = seconds(); }, 500);
      const seen = {};
      try {
        await until('the turn to be over', () => read(run.bindingId), p => !p.working && after(p, 'Q84').some(e => e.kind === 'AGENT_TEXT'), 75_000, 500);
        seen.turnOverAt = seconds();
        await sleep(5000);
        seen.runningBeforeSave = processRunning(marker);
        seen.saveAt = seconds();
        seen.save = await agentSave(g2);
        await sleep(5000);
        seen.runningAfterSave = processRunning(marker);
        seen.modelAfterSave = (await modelOf(run.bindingId)).model;
        await until('the switch, with nothing sent', () => modelOf(run.bindingId), m => m.model === grokB, 240_000, 700);
        seen.switchedAt = seconds();
      } finally { clearInterval(watch); }
      seen.commandEndedAt = goneAt;
      const next = await tell(run.bindingId, 'Q85', 'Reply with exactly: DONE', null, 300_000);
      note('API-55', 'background', { ...seen, next, ran: grokTurn('Q85') });
      // REQ-003 asks to wait "as far as its runtime can say so"; DEC-016 names Grok Build as one that cannot. Either outcome
      // for the command is recorded; what must hold is that the switch follows and the conversation answers on the saved model.
      check('API-55', 'the switch follows without anything sent and the next message is answered on the saved model (REQ-003, DEC-016)',
        seen.runningBeforeSave === true && seen.save.switches?.notSwitched.length === 0 && grokTurn('Q85')?.model === grokB && /DONE/.test(words(next)), { seen, next });
    });
  }

  const told = (await q('told', {})).told;
  const families = told.reduce((m, e) => ({ ...m, [e.family]: (m[e.family] ?? 0) + 1 }), {});
  note('API-38', 'toldSinceLastStart', families);
};

try { await main(); }
catch (error) { evidence.error = String(error.stack ?? error).slice(0, 2500); console.error(error); if (server) console.log(server.output().slice(-3000)); }
finally {
  if (server && server.child.exitCode === null) await server.stop().catch(() => server.child.kill('SIGKILL'));
  claudeServer.closeAllConnections(); claudeServer.close();
  if (standin) { evidence.standinRequests = standin.requests.map(({ at, ...request }) => request); await standin.close(); }
  if (server) nodeOutput.push(server.output());
  fs.writeFileSync(path.join(outputDir, 'node.log'), nodeOutput.join('\n--- next node ---\n'));
  save();
  if (ownRuntimeRoot && /\/ab98l-\d+$/.test(ownRuntimeRoot)) await removeOwnedTestRuntime(ownRuntimeRoot).catch(() => undefined);
  if (folder && /\/ab98l-[A-Za-z0-9]{6}$/.test(folder) && !process.argv.includes('--keep-data')) fs.rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  const failed = evidence.checks.filter(entry => entry.result === 'Fail');
  console.log(`checks: ${evidence.checks.length - failed.length} passed, ${failed.length} failed${failed.length ? `: ${failed.map(e => `${e.case} ${e.name}`).join('; ')}` : ''}${evidence.error ? '; SCRIPT ERROR' : ''}`);
  process.exit(failed.length || evidence.error ? 1 : 0);
}
