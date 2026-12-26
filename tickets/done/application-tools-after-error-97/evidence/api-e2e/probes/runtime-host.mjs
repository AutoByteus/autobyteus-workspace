// autobyteus-97 API-10, API-12, API-13, API-14, API-21: one long-lived test node per REAL runtime CLI (Codex or Claude
// Code) with a local stand-in provider; each case runs as a part against it (`parts/<name>.mjs`), queued by job files, so
// the node starts once. Build the server first. Command (clean environment, from the repository root):
//   node .../probes/runtime-host.mjs codex|claude <queue folder>
// then, per part: write `<queue>/<n>.job` holding `<part> <output file>`; `stop` as the part ends the node and cleans up.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import util from 'node:util';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checks, note, removeOwnedTestRuntime, sleep, startNode, testRuntimeRoot, until, writeApplication } from './lib.mjs';
import { prepareCodex, startCodexStandin } from './codex-standin.mjs';
import { startClaudeStandin } from './claude-standin.mjs';

const [which, queue] = process.argv.slice(2);
if (!['codex', 'claude', 'agy'].includes(which) || !queue) throw new Error('usage: runtime-host.mjs codex|claude|agy <queue folder>');
const here = path.dirname(fileURLToPath(import.meta.url));
// Antigravity is the repository's scripted CLI (`tests/fixtures/agy-failure-cli.mjs`); Codex and Claude Code are the real ones.
const realCli = fs.realpathSync(which === 'agy' ? path.resolve(here, '../../../../../../autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs')
  : execFileSync('/bin/sh', ['-c', `command -v ${which}`]).toString().trim());
const version = execFileSync(realCli, ['--version']).toString().trim();
note(`real CLI: ${version}`);

const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `ab97-${which}-`)));
const [home, workspace, packageRoot] = ['home', 'workspace', 'package'].map((name) => path.join(folder, name));
for (const dir of [home, workspace, queue]) fs.mkdirSync(dir, { recursive: true });
writeApplication(packageRoot);
// The helpers require the root under tests/.tmp; `ab97-tmpfs` may be a link to a faster filesystem.
const runtimeRoot = path.join(testRuntimeRoot, 'ab97-tmpfs', `${which}-${Date.now()}`);
let standin;
let node;

const cliPids = (root) => {
  const parents = new Map();
  for (const entry of fs.readdirSync('/proc').filter((name) => /^\d+$/.test(name))) {
    try {
      const stat = fs.readFileSync(`/proc/${entry}/stat`, 'utf8');
      parents.set(Number(entry), Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]));
    } catch { /* gone */ }
  }
  const under = (pid) => { for (let at = parents.get(pid); at; at = parents.get(at)) if (at === root) return true; return false; };
  return [...parents.keys()].filter(under).filter((pid) => {
    try {
      const argv = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').split('\0');
      return argv[0] === realCli && !argv.includes('--version');
    } catch { return false; }
  });
};

/**
 * The CLI with one child of its own that outlives it, as a `git fetch` or a running command does: started in the CLI's
 * process group, its streams closed, gone by itself after 90 s. It makes the timing of API-25 deterministic.
 */
const lingeringChildCli = (dir, cli) => {
  const script = path.join(dir, 'codex-with-child.sh');
  fs.writeFileSync(script, `#!/bin/sh\nsleep 90 </dev/null >/dev/null 2>&1 &\nexec "${cli}" "$@"\n`, { mode: 0o755 });
  return script;
};

/** What differs between the CLIs: the provider stand-in, how it is pointed at, and which notices prove a retry. */
const adapters = {
  codex: async () => {
    const provider = await startCodexStandin({ dumpFile: path.join(folder, 'tools.json') });
    const codex = prepareCodex({ folder, providerUrl: provider.url, realCodex: realCli });
    return { provider, runtimeKind: 'codex_app_server', model: 'gpt-6.1-terra',
      // `ab97-no-recorder` in the temp folder runs the CLI as the server does for a person, without the notice recorder.
      environment: { CODEX_HOME: codex.home, CODEX_APP_SERVER_COMMAND: fs.existsSync(path.join(os.tmpdir(), 'ab97-lingering-child')) ? lingeringChildCli(folder, realCli)
        : fs.existsSync(path.join(os.tmpdir(), 'ab97-no-recorder')) ? realCli : codex.recorder },
      interrupted: (id) => provider.dropped.has(id),
      notices: (since) => codex.notices(since),
      retryReported: (notices) => notices.some((each) => each.method === 'error' && each.willRetry === true),
      // A usage limit is one more way a turn fails; Codex reports it with several notices.
      rounds: ['refuse', 'refuse', 'limit'] };
  },
  agy: async () => {
    const [processLog, toolLog, signedOut] = ['agy-process.jsonl', 'agy-tools.jsonl', 'agy-signed-out'].map((name) => path.join(folder, name));
    return { provider: { requests: [], outputsOf: () => [], close: async () => {} }, runtimeKind: 'antigravity_cli', model: 'gemini-3.8-flash-low',
      processLog, toolLog, signedOut,
      environment: { ANTIGRAVITY_CLI_COMMAND: realCli, AGY_FAKE_CASE: 'linked_skills', AGY_FAKE_PROCESS_LOG: processLog,
        AGY_FAKE_TOOL_LOG: toolLog, AGY_FAKE_SIGNED_OUT_FILE: signedOut } };
  },
  claude: async () => {
    const provider = await startClaudeStandin();
    const config = path.join(folder, 'claude-config');
    fs.mkdirSync(config, { recursive: true, mode: 0o700 });
    return { provider, runtimeKind: 'claude_agent_sdk', model: null,
      environment: { CLAUDE_CONFIG_DIR: config, ANTHROPIC_BASE_URL: provider.origin, ANTHROPIC_AUTH_TOKEN: 'ab97-placeholder-pass',
        CLAUDE_CODE_EXECUTABLE_PATH: realCli, CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', DISABLE_TELEMETRY: '1',
        DISABLE_AUTOUPDATER: '1', DISABLE_ERROR_REPORTING: '1' },
      interrupted: (id) => provider.retried.has(id),
      notices: () => [],
      retryReported: null,
      rounds: ['refuse', 'refuse'] };
  },
};

const cleanUp = async () => {
  if (node) await node.stop();
  if (standin) await standin.close();
  await removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
};
let ending = false;
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { if (ending) return; ending = true; await cleanUp(); process.exit(1); });

try {
  const cli = await adapters[which]();
  standin = cli.provider;
  node = await startNode({ runtimeRoot, home, packageRoot, environment: cli.environment });
  note('node ready');
  let model = cli.model;
  if (!model) {
    const models = (await node.gql('query($r: String) { providerModelCatalogSnapshots(runtimeKind: $r) { llmModels { modelIdentifier } } }', { r: cli.runtimeKind }))
      .providerModelCatalogSnapshots.flatMap((snapshot) => snapshot.llmModels.map((each) => each.modelIdentifier));
    note(`models: ${JSON.stringify(models)}`);
    model = models.find((each) => /haiku/i.test(each)) ?? models[0];
  }
  const launch = (name, id) => node.q(name, { launchRequestId: id, runtimeKind: cli.runtimeKind, model, workspace });
  const solo = (await launch('startSolo', 'ab97-solo')).bindingId;
  const pair = (await launch('startPair', 'ab97-pair')).bindingId;
  note(`bindings solo=${solo} pair=${pair}`);

  const context = {
    which, version, cli, standin, node, solo, pair, model, folder, checks, note, sleep, until,
    subjects: [{ name: 'single', bindingId: solo, member: null }, { name: 'team', bindingId: pair, member: '/lead' }],
    cliPids: () => cliPids(node.server.child.pid),
    stored: (id) => until(`the application's answer for ${id} at the provider`, () => standin.outputsOf(id), (outputs) => outputs.length > 0, 90_000),
    answered: (outputs, id) => outputs.some((output) => output.includes(`APP result ${id} stored`)),
    failureEntries: (page) => (page.entries ?? []).filter((entry) => entry.kind === 'TURN_FAILURE'),
    families: (bindingId) => node.journal(bindingId),
    attachedClean: (binding) => binding.status === 'ATTACHED' && binding.lastErrorMessage === null,
  };

  const plain = console.log;
  let done = 0;
  while (!ending) {
    const job = fs.readdirSync(queue).filter((name) => name.endsWith('.job')).sort((a, b) => parseInt(a, 10) - parseInt(b, 10))[0];
    if (!job) { await sleep(300); continue; }
    const [part, output] = fs.readFileSync(path.join(queue, job), 'utf8').trim().split(' ');
    fs.rmSync(path.join(queue, job));
    if (part === 'stop') break;
    console.log = (...args) => { const line = util.format(...args); plain(line); fs.appendFileSync(output, `${line}\n`); };
    let failed;
    try {
      const module = await import(`${pathToFileURL(path.join(here, 'parts', `${part}.mjs`)).href}?run=${++done}`);
      failed = await module.default(context);
    } catch (error) {
      console.log(`ERROR ${error.stack ?? error}`);
      console.log(`--- provider requests: ${JSON.stringify(standin.requests.slice(-6)).slice(0, 1500)}`);
      console.log(`--- node log tail:\n${node.server.output().slice(-4000)}`);
      failed = ['part error'];
    }
    console.log(failed.length ? `RESULT FAIL (${failed.length}): ${failed.join(' | ')}` : 'RESULT PASS');
    console.log = plain;
    fs.writeFileSync(path.join(queue, job.replace(/\.job$/, '.done')), String(failed.length));
  }
} catch (error) {
  console.log(`ERROR ${error.stack ?? error}`);
  console.log(`--- node log tail:\n${node?.server.output().slice(-6000)}`);
  process.exitCode = 1;
} finally {
  ending = true;
  await cleanUp();
  note('node stopped, scratch removed');
}
process.exit(process.exitCode ?? 0);
