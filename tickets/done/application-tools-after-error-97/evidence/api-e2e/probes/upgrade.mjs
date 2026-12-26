// autobyteus-97 API-11 (UC-008, AC-008, REQ-006): the fault happens on the base build, the node is stopped, this build is
// started on the same data, and the person writes to the run again. One data root, port and Codex home for both starts;
// real Codex CLI, scripted model provider. `dist` must hold this build when it starts; it is restored on every exit.
// Command (clean environment): node .../probes/upgrade.mjs <backup folder for the dist files>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checks, note, removeOwnedTestRuntime, reserveLoopbackPort, sleep, startNode, testRuntimeRoot, until, writeApplication } from './lib.mjs';
import { prepareCodex, startCodexStandin } from './codex-standin.mjs';

const [backup] = process.argv.slice(2);
if (!backup) throw new Error('usage: upgrade.mjs <backup folder>');
const here = path.dirname(fileURLToPath(import.meta.url));
const baseDist = (mode) => note(execFileSync(process.execPath, [path.join(here, 'base-dist.mjs'), mode, backup]).toString().trim());
const realCodex = fs.realpathSync(execFileSync('/bin/sh', ['-c', 'command -v codex']).toString().trim());
note(`real CLI: ${execFileSync(realCodex, ['--version']).toString().trim()}`);

const folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ab97-upgrade-')));
const [home, workspace, packageRoot] = ['home', 'workspace', 'package'].map((name) => path.join(folder, name));
for (const dir of [home, workspace]) fs.mkdirSync(dir, { recursive: true });
writeApplication(packageRoot);
const runtimeRoot = path.join(testRuntimeRoot, 'ab97-tmpfs', `upgrade-${Date.now()}`);

/** Every platform table's definition, and each binding's stored status, so both builds' stored shape can be compared. */
const stored = () => {
  const files = fs.readdirSync(runtimeRoot, { recursive: true }).filter((file) => path.basename(String(file)) === 'platform.sqlite');
  if (files.length !== 1) throw new Error(`expected one platform.sqlite, found ${files.length}`);
  const db = new DatabaseSync(path.join(runtimeRoot, String(files[0])), { readOnly: true });
  try {
    db.exec('PRAGMA busy_timeout = 5000');
    const schema = db.prepare("select name, sql from sqlite_master where sql is not null order by name").all().map((row) => `${row.name}: ${row.sql.replace(/\s+/g, ' ')}`);
    const tables = db.prepare("select name from sqlite_master where type = 'table'").all().map((row) => row.name);
    const bindings = tables.filter((name) => /binding/i.test(name)).flatMap((name) => db.prepare(`select * from "${name}"`).all()
      .filter((row) => 'status' in row).map((row) => ({ table: name, bindingId: row.binding_id, status: row.status, lastErrorMessage: row.last_error_message ?? null })));
    return { schema, bindings };
  } finally {
    db.close();
  }
};
const count = (families, family) => families.filter((each) => each === family).length;

const t = checks('API-11');
let standin;
let node;
let swapped = false;
const cleanUp = async () => {
  if (node) await node.stop();
  if (standin) await standin.close();
  if (swapped) { baseDist('restore'); swapped = false; }
  await removeOwnedTestRuntime(runtimeRoot);
  fs.rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
};
let ending = false;
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, async () => { if (ending) return; ending = true; await cleanUp(); process.exit(1); });

try {
  standin = await startCodexStandin({});
  const codex = prepareCodex({ folder, providerUrl: standin.url, realCodex });
  const environment = { CODEX_HOME: codex.home, CODEX_APP_SERVER_COMMAND: codex.recorder };
  const port = await reserveLoopbackPort();
  const outputsAfter = (id) => until(`the provider got the tool answer for ${id}`, () => standin.outputsOf(id), (outputs) => outputs.length > 0, 90_000);
  const answered = (outputs, id) => outputs.some((output) => output.includes(`APP result ${id} stored`));

  // ---- the base build: the reported fault
  baseDist('apply');
  swapped = true;
  note('build under test: BASE a7fef927d4 (6 changed runtime files)');
  node = await startNode({ runtimeRoot, port, home, packageRoot, environment });
  const launch = (name, id) => node.q(name, { launchRequestId: id, runtimeKind: 'codex_app_server', model: 'gpt-6.1-terra', workspace });
  const solo = (await launch('startSolo', 'ab97-solo')).bindingId;
  const pair = (await launch('startPair', 'ab97-pair')).bindingId;
  const subjects = [{ name: 'single', bindingId: solo }, { name: 'team', bindingId: pair }];
  for (const { name, bindingId } of subjects) {
    await node.say(bindingId, `AFT:record#${name}-hello`);
    t.check(`base, ${name}: tool works on the fresh run`, answered(await outputsAfter(`${name}-hello`), `${name}-hello`));
    // The team meets the reported error, a connection lost in the middle of a turn. On the base build that does not fail
    // a single agent's run, so its error is a turn the provider refuses; the tool is then called in the next turn.
    const id = name === 'team' ? `${name}-loss` : `${name}-next`;
    if (name === 'team') {
      await node.say(bindingId, `AFT:mend#${id}`);
    } else {
      await node.say(bindingId, `AFT:refuse#${name}-bad`);
      await node.bindingReads(bindingId, 'FAILED');
      await sleep(2_000);
      await node.say(bindingId, `AFT:record#${id}`);
    }
    const outputs = await outputsAfter(id);
    await sleep(2_000);
    const binding = await node.binding(bindingId);
    if (name === 'team') t.check(`base, ${name}: the connection was lost once`, standin.dropped.has(id));
    t.check(`base, ${name}: the reported fault (the tool is refused after the error)`, !answered(outputs, id), outputs.map((each) => each.slice(0, 220)));
    t.check(`base, ${name}: stored as FAILED`, binding.status === 'FAILED', binding);
  }
  await sleep(1_000);
  const before = { ...stored(), families: Object.fromEntries(subjects.map((each) => [each.name, node.journal(each.bindingId)])) };
  note(`base: stored bindings ${JSON.stringify(before.bindings)}`);
  note(`base: journal ${JSON.stringify(before.families)}`);
  t.check('base: two bindings read from the stored table, both FAILED', before.bindings.length === 2 && before.bindings.every((each) => each.status === 'FAILED'), before.bindings);
  await node.stop();
  node = null;
  note('base node stopped');

  // ---- this build on the same data
  baseDist('restore');
  swapped = false;
  note('build under test: HEAD');
  node = await startNode({ runtimeRoot, port, home, packageRoot, environment, importPackage: false });
  await sleep(2_000);
  for (const { name, bindingId } of subjects) note(`after the update, ${name}: before any message the binding reads ${JSON.stringify(await node.binding(bindingId))}`);
  note(`after the update: stored bindings ${JSON.stringify(stored().bindings)}`);
  for (const { name, bindingId } of subjects) {
    const id = `${name}-updated`;
    const said = await node.say(bindingId, `AFT:record#${id}`);
    t.check(`updated, ${name}: the message is accepted`, said.error === null, said);
    const outputs = await outputsAfter(id);
    t.check(`updated, ${name}: the first tool call works`, answered(outputs, id), outputs.map((each) => each.slice(0, 220)));
    const binding = await until('ATTACHED', () => node.binding(bindingId), (value) => value.status === 'ATTACHED', 30_000).catch(() => node.binding(bindingId));
    t.check(`updated, ${name}: ATTACHED, no last error`, binding.status === 'ATTACHED' && binding.lastErrorMessage === null, binding);
    const families = node.journal(bindingId);
    t.check(`updated, ${name}: same run, no new RUN_STARTED or RUN_FAILED`, count(families, 'RUN_STARTED') === 1 && count(families, 'RUN_FAILED') === count(before.families[name], 'RUN_FAILED'),
      { before: before.families[name], after: families });
  }
  const after = stored();
  t.check('updated: the stored table definitions are unchanged', before.schema.length > 0 && JSON.stringify(after.schema) === JSON.stringify(before.schema),
    { tables: after.schema.length });
} catch (error) {
  console.log(`ERROR ${error.stack ?? error}`);
  console.log(`--- node log tail:\n${node?.server.output().slice(-6000)}`);
  t.failed.push('script error');
} finally {
  ending = true;
  await cleanUp();
  note('nodes stopped, dist restored, scratch removed');
}
console.log(t.failed.length ? `RESULT FAIL (${t.failed.length}): ${t.failed.join(' | ')}` : 'RESULT PASS');
process.exit(t.failed.length ? 1 : 0);
