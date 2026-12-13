// AC-004 proof (SR-010/SR-011, DEC-016): for every layer key, does the key's TESTING.md command run every file listed
// under it? API-05's comparison, repeated over every key after the change.
//
// usage: node key_command_proof.mjs <repo>   (run under env -i; prints the report; exit 1 when a file is not run)
//
// - Vitest keys: `vitest list --filesOnly` with the key's selection, against the files the catalog gives that key.
// - package:<dir> and package-script:<dir>#<script>: the script names the file, or its vitest selects it, or the
//   tsconfig its tsc compiles includes it (type tests).
// - node-test, scripts-node, web-probe: the command takes the file itself. server-starter: the script's glob.
// - scripts-python: `python3 -m unittest <file>` loads at least one test from the file (load only, no run).
// - web-linux-install: `GOOS=linux go list` lists the file as a test file of a package under `./...`.
// - android-unit / android-device: the file's source set is the one the Gradle task runs, and it declares its class.
// - ios: the file's first folder is a test target in autobyteus-ios/project.yml whose sources hold the folder.
// - devkit-template: the template's own `test` (run by verify-packed in the starter) is vitest, whose default include
//   selects the file.
// - web-phone-case / web-probe-case: the gate is read in the probe; each module's ids are its defined case ids, and the
//   declared arguments (or the phone probe's `--cases=<ids>`) select every one (see the gate table).
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';

const repo = process.argv[2];
const { listTestFiles, runnersIn, layerOf, scriptNames, PHONE_PROBE } = await import(join(repo, 'scripts/test-catalog/catalog.mjs'));
const files = listTestFiles(repo);
const runners = runnersIn(repo, files);
const byKey = new Map();
for (const f of files) { const k = layerOf(f, runners); byKey.set(k, [...(byKey.get(k) ?? []), f]); }
const out = []; const say = (s = '') => out.push(s);
let notRun = 0; const verdicts = [];
const verdict = (key, listed, missing, how) => {
  notRun += missing.length;
  verdicts.push([key, listed, listed - missing.length, missing.length, how]);
  for (const m of missing) say(`      NOT RUN: ${m}`);
};

const vitestList = (cwd, args, env = {}) => {
  const r = spawnSync('pnpm', ['-s', 'exec', 'vitest', 'list', '--filesOnly', ...args], { cwd: join(repo, cwd), env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 1 << 26 });
  const selected = new Set(r.stdout.split('\n').map((l) => l.trim()).filter((l) => /\.(test|spec)\.[cm]?[jt]sx?$|\.mts$/.test(l)).map((l) => join(cwd, l)));
  return { selected, code: r.status, err: r.stderr };
};
const VITEST = {
  'server-unit': ['autobyteus-server-ts', ['tests/unit', 'tests/app-data-migrations', 'tests/architecture', 'tests/agent-work-journal', '--exclude', '**/*.integration.test.ts']],
  'server-integration': ['autobyteus-server-ts', ['tests/integration', '.integration.test.ts']],
  'server-e2e': ['autobyteus-server-ts', ['tests/e2e']],
  'server-real-release': ['autobyteus-server-ts', ['tests/real-release/voice-input-extension.real-release.test.ts']],
  'server-release-record': ['autobyteus-server-ts', ['tests/release/record-released-migration-order.test.ts']],
  'web-nuxt': ['autobyteus-web', [], { NUXT_TEST: 'true' }],
  'web-electron': ['autobyteus-web', ['--config', './electron/vitest.config.ts']],
  'harness:conversation-order': ['autobyteus-web', ['--config', '../test-support/conversation-order/vitest.config.mts'], { NUXT_TEST: 'true' }],
  'harness:native-input-history': ['autobyteus-web', ['--config', '../test-support/native-input-history/vitest.config.mts'], { NUXT_TEST: 'true' }],
};

say('== Vitest keys: `vitest list --filesOnly` with the key\'s selection (cwd, arguments)');
for (const [key, [cwd, args, env]] of Object.entries(VITEST)) {
  const listed = byKey.get(key) ?? [];
  const { selected, code } = vitestList(cwd, args, env);
  const missing = listed.filter((f) => !selected.has(f));
  const extra = [...selected].filter((f) => !listed.includes(f));
  say(`${key.padEnd(30)} listed ${String(listed.length).padStart(4)}  selected ${String(selected.size).padStart(4)}  not run ${missing.length}  selected-but-keyed-elsewhere ${extra.length}  (vitest list exit ${code}; ${cwd}: ${args.join(' ')})`);
  for (const e of extra) say(`      selected, keyed ${layerOf(e, runners)}: ${e}`);
  verdict(key, listed.length, missing, 'vitest list');
}

say('\n== package:<dir> and package-script:<dir>#<script>');
const pkgOf = (key) => { const m = key.match(/^package(?:-script)?:([^#]+)(?:#(.+))?$/); return { dir: m[1], script: m[2] ?? 'test' }; };
for (const key of [...byKey.keys()].filter((k) => k.startsWith('package')).sort()) {
  const listed = byKey.get(key); const { dir, script } = pkgOf(key);
  const text = String(runners.scriptsOf(dir)[script] ?? '');
  const vitestSel = /\bvitest\b/.test(text) ? vitestList(dir, []).selected : new Set();
  const tsconfigs = [...text.matchAll(/tsc -p (\S+)/g)].map((m) => join(dir, m[1]));
  const included = new Set();
  for (const cfg of tsconfigs) {
    const r = spawnSync('pnpm', ['-s', 'exec', 'tsc', '-p', basename(cfg), '--listFilesOnly'], { cwd: join(repo, dirname(cfg)), encoding: 'utf8', maxBuffer: 1 << 26 });
    for (const l of r.stdout.split('\n')) if (l.trim()) included.add(relative(repo, l.trim()));
  }
  // `node --test "<glob>"` (one-segment `*`), as in the contracts packages' `node --test tests/*.test.mjs`
  const globs = [...text.matchAll(/node --test ((?:["']?[^\s"'&|;]*\*[^\s"'&|;]*["']?\s*)+)/g)].flatMap((m) => m[1].trim().split(/\s+/))
    .map((g) => new RegExp(`^${g.replace(/["']/g, '').replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`));
  const how = new Map();
  for (const f of listed) {
    const rel = dir === '.' ? f : f.slice(dir.length + 1);
    if (scriptNames(text, rel)) how.set(f, `named by ${script}`);
    else if (globs.some((g) => g.test(rel))) how.set(f, `matched by ${script}'s node --test glob`);
    else if (vitestSel.has(f)) how.set(f, `selected by ${script}'s vitest`);
    else if (included.has(f)) how.set(f, `compiled by ${script}'s tsc`);
  }
  const missing = listed.filter((f) => !how.has(f));
  const kinds = [...new Set(how.values())].join('; ');
  say(`${key.padEnd(62)} listed ${String(listed.length).padStart(3)}  run ${how.size}  (${kinds || '-'})`);
  verdict(key, listed.length, missing, `pnpm -C ${dir} ${script}`);
}

say('\n== keys whose command takes the file itself');
for (const key of ['node-test', 'scripts-node', 'web-probe']) {
  const listed = byKey.get(key) ?? [];
  const missing = listed.filter((f) => !existsSync(join(repo, f)) || (key === 'node-test' && !f.endsWith('.node-test.mjs')));
  say(`${key.padEnd(30)} listed ${listed.length}: \`${key === 'web-probe' ? 'node' : 'node --test'} <file>\``);
  verdict(key, listed.length, missing, 'the file itself');
}
{
  const listed = byKey.get('server-starter') ?? [];
  const glob = /^autobyteus-server-ts\/docker\/starter\/tests\/[^/]+\.test\.mjs$/;
  const missing = listed.filter((f) => !glob.test(f));
  say(`${'server-starter'.padEnd(30)} listed ${listed.length}: test:starter's glob docker/starter/tests/*.test.mjs`);
  verdict('server-starter', listed.length, missing, 'glob');
}
{
  const listed = byKey.get('scripts-python') ?? [];
  const missing = [];
  for (const f of listed) {
    const mod = f.replace(/\.py$/, '').replaceAll('/', '.');
    const r = spawnSync('python3', ['-c', `import unittest,sys; s=unittest.defaultTestLoader.loadTestsFromName(${JSON.stringify(mod)}); print(s.countTestCases())`], { cwd: repo, encoding: 'utf8' });
    if (r.status !== 0 || !(Number(r.stdout.trim()) > 0)) missing.push(`${f} (${r.stdout.trim() || r.stderr.trim().split('\n').pop()})`);
  }
  say(`${'scripts-python'.padEnd(30)} listed ${listed.length}: \`python3 -m unittest <file>\` loads tests from each (load only)`);
  verdict('scripts-python', listed.length, missing, 'unittest load');
}
{
  const listed = byKey.get('web-linux-install') ?? [];
  const r = spawnSync('go', ['list', '-f', '{{.Dir}}|{{join .TestGoFiles ","}}|{{join .XTestGoFiles ","}}', './...'], { cwd: join(repo, 'autobyteus-web/linux-install'), env: { ...process.env, GOOS: 'linux', GOFLAGS: '-mod=mod' }, encoding: 'utf8' });
  const tests = new Set();
  for (const line of r.stdout.split('\n').filter(Boolean)) {
    const [dir, a, b] = line.split('|');
    for (const name of [...a.split(','), ...b.split(',')].filter(Boolean)) tests.add(relative(repo, join(dir, name)));
  }
  const missing = listed.filter((f) => !tests.has(f));
  say(`${'web-linux-install'.padEnd(30)} listed ${listed.length}: GOOS=linux go list ./... test files ${tests.size} (go exit ${r.status})`);
  verdict('web-linux-install', listed.length, missing, 'go list');
}
for (const [key, set] of [['android-unit', 'test'], ['android-device', 'androidTest']]) {
  const listed = byKey.get(key) ?? [];
  const missing = listed.filter((f) => {
    const cls = basename(f).replace(/\.kt$/, '');
    return !f.startsWith(`autobyteus-android/app/src/${set}/`) || !new RegExp(`\\bclass\\s+${cls}\\b`).test(readFileSync(join(repo, f), 'utf8'));
  });
  say(`${key.padEnd(30)} listed ${listed.length}: in src/${set}/, each declares its class (${set === 'test' ? 'testDebugUnitTest --tests <class>' : 'connectedDebugAndroidTest runs every one'})`);
  verdict(key, listed.length, missing, 'gradle source set');
}
{
  const listed = byKey.get('ios') ?? [];
  const yml = readFileSync(join(repo, 'autobyteus-ios/project.yml'), 'utf8');
  const targets = new Map();
  for (const m of yml.matchAll(/^ {2}(\w+):\n((?: {4}.*\n|\n)*)/gm)) targets.set(m[1], m[2]);
  const missing = listed.filter((f) => {
    const target = f.split('/')[1]; const body = targets.get(target);
    return !body || !/type: bundle\.(unit-test|ui-testing)/.test(body) || !body.includes(target);
  });
  say(`${'ios'.padEnd(30)} listed ${listed.length}: first folder is a project.yml test target (${[...new Set(listed.map((f) => f.split('/')[1]))].join(', ')})`);
  verdict('ios', listed.length, missing, 'project.yml');
}
{
  const listed = byKey.get('devkit-template') ?? [];
  const tpl = JSON.parse(readFileSync(join(repo, 'autobyteus-application-devkit/templates/basic/package.json'), 'utf8')).scripts?.test;
  const verify = readFileSync(join(repo, 'scripts/application-sdk/verify-packed-packages.mjs'), 'utf8');
  const runsTest = /runPackageManager\(\['run', 'test'\], \{ cwd: project \}\)/.test(verify);
  const missing = listed.filter((f) => !(tpl && /^vitest\b/.test(tpl) && runsTest && /\.test\.ts$/.test(f)));
  say(`${'devkit-template'.padEnd(30)} listed ${listed.length}: template test = \`${tpl}\`; verify-packed runs it in the starter: ${runsTest}`);
  verdict('devkit-template', listed.length, missing, 'template test');
}

say('\n== browser case modules: the probe\'s gate read against the key\'s command');
const e2e = 'autobyteus-web/tests/e2e/';
const idsOf = (f) => [...new Set([...readFileSync(join(repo, f), 'utf8').matchAll(/(?:define[A-Za-z]*Case|runCase|journey)\(\s*['"`]([A-Z0-9]+-[0-9A-Za-z-]+)['"`]|^\s*'([A-Z]+-[0-9]+)': \[/gm)].map((m) => m[1] ?? m[2]))];
const phone = byKey.get('web-phone-case') ?? [];
{
  const probe = readFileSync(join(repo, PHONE_PROBE), 'utf8').split('\n');
  const missing = [];
  for (const f of phone) {
    const spec = relative(dirname(join(repo, PHONE_PROBE)), join(repo, f)).replace(/^(?!\.)/, './');
    const imp = probe.find((l) => l.includes(`from '${spec}'`));
    if (!imp) { // imported through another case module
      const parent = phone.find((p) => readFileSync(join(repo, p), 'utf8').includes(`'./${basename(f)}'`));
      say(`  ${f}: through ${parent}`); continue;
    }
    const names = imp.replace(/^import \{([^}]*)\}.*$/, '$1').split(',').map((s) => s.trim()).filter((n) => /^run/.test(n));
    for (const n of names) {
      const at = probe.findIndex((l) => new RegExp(`^\\s*await ${n}\\(`).test(l));
      if (at < 0) { missing.push(`${f} (${n} not called)`); continue; }
      let prev = at - 1; while (prev > 0 && /^\s*\/\//.test(probe[prev])) prev -= 1;
      if (/^\s*if\b/.test(probe[prev])) missing.push(`${f} (${n} behind ${probe[prev].trim()})`);
    }
  }
  say(`web-phone-case                 listed ${phone.length}: the probe calls each module's runner without a flag; its cases run when \`--cases=<ids>\` names them (runCase checks \`selected\`)`);
  say('      env-gated like the RUN_* suites (selected by the command, skipped without the live env): mobile-conversation-order-live-cases.mjs (RUN_MOBILE_SHELL_LIVE_ORDER), part of mobile-activity-details-cases.mjs (RUN_MOBILE_SHELL_LIVE_TOOL_LOGS)');
  verdict('web-phone-case', phone.length, missing, 'phone gate read');
}
const GATES = {
  'agent-runs/turn-failure-desktop-probe.mjs': 'arg(\'settings\') at :53; `if (settings)` loads switch-settings-cases.mjs at :242-246; the module runs every kind when settings === \'all\' (switch-settings-cases.mjs:287)',
  'collaboration/delegated-launch-defaults-probe.mjs': 'arg(\'cases\') takes `--cases <ids>` (:134-137, :145); SSR, RXM and WVC register only when --cases names an id of theirs (:1720, :1753, :1756), the others always; the selected cases are exactly the named ids (:1841-1843)',
  'collaboration/stopped-delegator-views-probe.mjs': 'getArg(\'cases\') (:57-61) selects from ALL_CASES, all of them without --cases (:67-68); SDV-08 is the org-lookups case (:680)',
  'projects/project-manager-ux-probe.mjs': 'getArg(\'cases\') selects from ALL_CASES (:43-44, PMU-020..025 included); the task-locator cases join the case table through the spread at :1864',
  'projects/projects-feature-probe.mjs': '`--voice-input` (:41) runs runProjectVoiceCases (:816-817); the probe takes no --cases',
};
for (const key of [...byKey.keys()].filter((k) => k.startsWith('web-probe-case:')).sort()) {
  const [f] = byKey.get(key);
  const m = key.match(/^web-probe-case:(\S+)(?: (.*))?$/);
  const probe = m[1]; const args = m[2] ?? '';
  // a module without ids of its own exports a case body that the probe's case table binds to an id
  const exportsOf = [...readFileSync(join(repo, f), 'utf8').matchAll(/^export (?:const|function|async function) (\w+)/gm)].map((x) => x[1]);
  const bound = readFileSync(join(repo, probe), 'utf8').split('\n').flatMap((l) => {
    const b = l.match(/^\s*'([A-Z]+-[0-9]+)': \[/); return b && exportsOf.some((e) => new RegExp(`\\b${e}\\(`).test(l)) ? [b[1]] : [];
  });
  const ids = idsOf(f).length ? idsOf(f) : bound;
  const named = (args.match(/--cases (\S+)/)?.[1] ?? '').split(',').filter(Boolean);
  const casesOk = !named.length || (ids.length === named.length && ids.every((id) => named.includes(id)));
  const gate = GATES[probe.slice(e2e.length)] ?? 'NO GATE READ';
  say(`  ${f}\n      key ${key}\n      ids ${ids.join(',') || '(the module has no ids of its own; the flag runs it)'}${bound.length && !idsOf(f).length ? ` (bound in the probe's case table to ${exportsOf.join(', ')})` : ''}${named.length ? `; --cases names exactly them: ${casesOk}` : ''}\n      gate: ${gate}`);
  verdict(key.length > 60 ? `web-probe-case:${basename(probe)} ${args}` : key, 1, casesOk && gate !== 'NO GATE READ' ? [] : [f], 'probe gate read');
}

say('\n== summary: per key, files listed, run by the key\'s command, not run');
for (const [k, l, r, n, how] of verdicts) say(`${k.padEnd(78)} ${String(l).padStart(4)} ${String(r).padStart(4)} ${String(n).padStart(3)}  ${how}`);
const covered = verdicts.reduce((a, v) => a + v[1], 0);
say(`keys ${byKey.size}; files ${files.length}; files checked ${covered}; not run ${notRun}`);
const unchecked = [...byKey.keys()].filter((k) => !verdicts.some((v) => v[0] === k || (k.startsWith('web-probe-case:') && v[0].startsWith('web-probe-case:'))));
say(`keys without a check: ${unchecked.length ? unchecked.join(', ') : 'none'}`);
console.log(out.join('\n'));
process.exitCode = notRun || covered !== files.length ? 1 : 0;
