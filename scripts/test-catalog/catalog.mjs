// The test catalog's one reader (autobyteus-823): the format of TEST-CATALOG.md, the test-file definition, the listing of
// test files, the resolution of each test file to its folder line with every invariant problem, and the layer key of a
// file. Pure functions apart from listTestFiles and runnersIn (git and the files they read); check.mjs and files.mjs own
// output and exit codes.
// Run the tests: node --test scripts/test-catalog/*.test.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

/**
 * A test file, outside `tickets/` and any `/tickets/` folder: `*.test|spec.(js|jsx|ts|tsx|mjs|mts)`; `*.type-test.ts`
 * (compiled by its package's `test`); `*.node-test.mjs` (`node:test`); a `.mjs` under `autobyteus-web/tests/e2e/`
 * outside `fixtures/` and `helpers/` (a browser probe or phone case module); `test_*.py`; `*_test.go`; a `*Tests.swift`
 * under `autobyteus-ios/` (XCTest); a `*Test.kt` under `autobyteus-android/app/src/test/` or `.../androidTest/` (JUnit).
 */
export function isTestFile(path) {
  if (path.startsWith('tickets/') || path.includes('/tickets/')) return false;
  return /\.(test|spec)\.(js|jsx|ts|tsx|mjs|mts)$/.test(path)
    || /\.type-test\.ts$/.test(path)
    || /\.node-test\.mjs$/.test(path)
    || /^autobyteus-web\/tests\/e2e\/(?!(.*\/)?(fixtures|helpers)\/).*\.mjs$/.test(path)
    || /(^|\/)test_[^/]*\.py$/.test(path)
    || /_test\.go$/.test(path)
    || /^autobyteus-ios\/.*Tests\.swift$/.test(path)
    || /^autobyteus-android\/app\/src\/(test|androidTest)\/.*Test\.kt$/.test(path);
}

/**
 * Every test file in the working tree, tracked or untracked but not ignored, repository-relative and sorted. A tracked
 * file deleted from disk but not yet from the index is not listed: the check sees a plain `rm` before it is staged.
 */
export function listTestFiles(root) {
  const out = execFileSync('git', ['-C', root, 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], { maxBuffer: 1 << 28 });
  return [...new Set(out.toString('utf8').split('\0').filter((p) => p && isTestFile(p) && existsSync(join(root, p))))].sort();
}

/** The repository that holds `cwd` (git's top level). */
export function repositoryRoot(cwd) {
  return execFileSync('git', ['-C', cwd, 'rev-parse', '--show-toplevel'], { stdio: ['ignore', 'pipe', 'pipe'] }).toString('utf8').trim();
}

/** A `statPath` for resolve(): 'dir', 'file' or null for a repository-relative path under `root`. */
export function statIn(root) {
  return (path) => { try { const s = statSync(join(root, path)); return s.isDirectory() ? 'dir' : 'file'; } catch { return null; } };
}

export const PHONE_PROBE = 'autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs';
const E2E = 'autobyteus-web/tests/e2e/';
const isCaseModule = (path) => path.startsWith(E2E) && path.endsWith('-cases.mjs');
const CASE_IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*)(['"])(\.{1,2}\/[^'"]*-cases\.mjs)\1/g;
const RUN_LINE = /^\s*\/\/\s*test-catalog-run:(.*)$/gm;

/** The `-cases.mjs` modules a file imports (static `from` and dynamic `import()`), resolved against its folder. */
export function caseImportsOf(importer, text) {
  return [...text.matchAll(CASE_IMPORT)].map((m) => normalize(join(dirname(importer), m[2])));
}

/** The arguments each `// test-catalog-run: <arguments>` line of a case module declares (`(none)` gives ''). */
export function runLinesOf(text) {
  return [...text.matchAll(RUN_LINE)].map((m) => (m[1].trim() === '(none)' ? '' : m[1].trim()));
}

/**
 * The runners layerOf() reads where the path alone does not decide a file's command, from the files themselves:
 * - `probeOf(caseModule)`: the probe that imports the case module, directly or through other case modules (the phone
 *   probe when it is one of several, else the first by path), or null;
 * - `runArgsOf(caseModule)`: the arguments its one `// test-catalog-run:` line declares ('' for `(none)`), or null
 *   when it has no such line or more than one;
 * - `scriptsOf(dir)`: the `scripts` of `<dir>/package.json` ({} without one); `hasPackageJson(dir)`.
 * `files` are the repository's test files (listTestFiles); the probes and case modules are those under
 * `autobyteus-web/tests/e2e/`. `read(path)` reads a repository-relative file (tests pass their own).
 */
export function runnersIn(root, files, read = (path) => readFileSync(join(root, path), 'utf8')) {
  const importers = new Map(); const runLines = new Map();
  for (const file of files) {
    if (!file.startsWith(E2E) || !file.endsWith('.mjs')) continue;
    const text = read(file);
    for (const imported of caseImportsOf(file, text)) importers.set(imported, [...(importers.get(imported) ?? []), file]);
    if (isCaseModule(file)) runLines.set(file, runLinesOf(text));
  }
  const probeOf = (caseModule) => {
    const probes = new Set(); const seen = new Set([caseModule]); const queue = [caseModule];
    while (queue.length) {
      for (const importer of importers.get(queue.shift()) ?? []) {
        if (seen.has(importer)) continue;
        seen.add(importer);
        if (isCaseModule(importer)) queue.push(importer); else probes.add(importer);
      }
    }
    return probes.has(PHONE_PROBE) ? PHONE_PROBE : ([...probes].sort()[0] ?? null);
  };
  const scripts = new Map();
  const scriptsOf = (dir) => {
    if (!scripts.has(dir)) {
      let parsed = {};
      try { parsed = JSON.parse(read(join(dir, 'package.json'))).scripts ?? {}; } catch { parsed = {}; }
      scripts.set(dir, parsed);
    }
    return scripts.get(dir);
  };
  return {
    probeOf,
    runArgsOf: (caseModule) => { const lines = runLines.get(caseModule) ?? []; return lines.length === 1 ? lines[0] : null; },
    scriptsOf,
    hasPackageJson: (dir) => existsSync(join(root, dir, 'package.json')),
  };
}

const GROUP_HEADING = /^### `([^`]*)`: (.+)$/;
const FIELDS = [['proves', 'Proves'], ['neededWhen', 'Needed when'], ['code', 'Code']];

/**
 * Reads the `## Groups` section: each group is a `` ### `<id>`: <title> `` heading followed by `- Proves:`,
 * `- Needed when:`, `- Code:` and `- Folders:` with one `` - `<folder>/` `` item per folder line.
 * Returns the groups, the lines (path, group, catalog line number) and every problem that needs no file listing.
 */
export function parseCatalog(text) {
  const groups = []; const lines = []; const problems = [];
  const rows = text.split('\n');
  const start = rows.findIndex((r) => r.trim() === '## Groups');
  if (start < 0) return { groups, lines, problems: [{ line: 0, message: 'the catalog has no "## Groups" section' }] };
  let group = null; let inFolders = false;
  const seen = new Set();
  const finish = () => {
    if (!group) return;
    for (const [key, label] of [...FIELDS, ['folders', 'Folders']]) {
      if (!group[key]) problems.push({ line: group.line, message: `group \`${group.id}\` has no "- ${label}:"` });
    }
    if (group.folders && !lines.some((l) => l.group === group.id)) problems.push({ line: group.line, message: `group \`${group.id}\` has no folder line` });
  };
  for (let i = start + 1; i < rows.length; i++) {
    const row = rows[i]; const n = i + 1;
    if (/^## /.test(row)) break;
    if (/^### /.test(row)) {
      finish();
      const m = row.match(GROUP_HEADING);
      inFolders = false;
      if (!m) { group = null; problems.push({ line: n, message: `cannot read the group heading "${row}"; expected ### \`<id>\`: <title>` }); continue; }
      const [, id, title] = m;
      if (!/^[a-z0-9-]+$/.test(id)) problems.push({ line: n, message: `group id \`${id}\` may hold only a-z, 0-9 and -` });
      if (seen.has(id)) problems.push({ line: n, message: `group id \`${id}\` is defined twice` });
      seen.add(id);
      group = { id, title, line: n };
      groups.push(group);
      continue;
    }
    if (row.trim() === '') continue;
    const field = row.match(/^- (Proves|Needed when|Code|Folders):\s*(.*)$/);
    if (field) {
      inFolders = field[1] === 'Folders';
      if (!group) { problems.push({ line: n, message: `"${row}" belongs to no defined group` }); continue; }
      if (inFolders) group.folders = true;
      else group[FIELDS.find(([, label]) => label === field[1])[0]] = field[2].trim();
      continue;
    }
    const item = row.match(/^\s+- `([^`]+)`\s*$/);
    if (item && inFolders) {
      if (!group) problems.push({ line: n, message: `folder line \`${item[1]}\` belongs to no defined group` });
      else lines.push({ path: item[1], group: group.id, line: n });
      continue;
    }
    if (inFolders) problems.push({ line: n, message: `cannot read the folder line "${row}"; expected   - \`<folder>/\`` });
    else if (!group) problems.push({ line: n, message: `cannot read "${row}"` });
    // other prose inside a group (a continuation of its description) is allowed
  }
  finish();
  return { groups, lines, problems };
}

/**
 * Resolves each test file to the one folder line whose folder holds it. `statPath(path)` answers 'dir', 'file' or null.
 * Problems: a line that names a missing folder or a file, does not end in `/`, repeats another, lies inside another
 * line's folder or covers no test file; a test file that no line covers.
 */
export function resolve(lines, files, statPath) {
  const problems = [];
  const byPath = new Map();
  for (const l of lines) {
    const kind = statPath(l.path.replace(/\/$/, ''));
    if (kind === 'file') problems.push({ line: l.line, message: `\`${l.path}\` names a file, not a folder` });
    else if (kind !== 'dir') problems.push({ line: l.line, message: `\`${l.path}\` is not an existing folder` });
    else if (!l.path.endsWith('/')) problems.push({ line: l.line, message: `\`${l.path}\` must end with /` });
    if (byPath.has(l.path)) problems.push({ line: l.line, message: `\`${l.path}\` repeats line ${byPath.get(l.path).line}` });
    else byPath.set(l.path, l);
  }
  const folderOf = (p) => (p.endsWith('/') ? p : `${p}/`);
  const lineByFolder = new Map([...byPath.values()].map((l) => [folderOf(l.path), l]));
  for (const l of byPath.values()) {
    for (let d = folderOf(l.path).replace(/[^/]*\/$/, ''); d; d = d.replace(/[^/]*\/$/, '')) {
      const outer = lineByFolder.get(d);
      if (outer) { problems.push({ line: l.line, message: `\`${l.path}\` lies inside line ${outer.line} (\`${outer.path}\`); lines never nest` }); break; }
    }
  }
  const lineOf = new Map(); const used = new Set();
  for (const f of files) {
    let hit = null;
    for (let d = f.replace(/[^/]*$/, ''); d && !hit; d = d.replace(/[^/]*\/$/, '')) hit = lineByFolder.get(d) ?? null;
    if (!hit) { problems.push({ line: 0, file: f, message: `test file \`${f}\` is in no folder line's folder; put it in its group's folder or add a line` }); continue; }
    lineOf.set(f, hit); used.add(hit);
  }
  for (const l of byPath.values()) {
    if (!used.has(l) && statPath(l.path.replace(/\/$/, '')) === 'dir') problems.push({ line: l.line, message: `\`${l.path}\` covers no test file` });
  }
  return { lineOf, problems };
}

/** Whether a package script's text names `path`: the path bounded by a space, a quote, or the text's start or end. */
export function scriptNames(text, path) {
  const escaped = path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[\\s'"])${escaped}($|[\\s'"])`).test(text);
}

/**
 * The layer key of a test file: the name of the command family that runs it (TESTING.md "Test layers" gives each key's
 * command; a key's command runs every file listed under it). First match wins. The path decides most keys; `runners`
 * (runnersIn) decides a case module's key by the probe that imports it and the arguments it declares, and a package
 * file's key by the script that names it. A `*.node-test.mjs` file name decides its runner wherever it is, and the
 * native apps and the devkit template, which no package `test` runs, come before the package walk.
 */
export function layerOf(path, runners) {
  const s = 'autobyteus-server-ts/'; const w = 'autobyteus-web/';
  if (path.endsWith('.node-test.mjs')) return 'node-test';
  if (path.startsWith(`${s}tests/real-release/`)) return 'server-real-release';
  if (path.startsWith(`${s}tests/release/`)) return 'server-release-record';
  if (path.startsWith(`${s}docker/starter/tests/`)) return 'server-starter';
  if (path.startsWith(`${s}tests/e2e/`)) return 'server-e2e';
  if (path.startsWith(`${s}tests/integration/`) || (path.startsWith(`${s}tests/`) && path.endsWith('.integration.test.ts'))) return 'server-integration';
  if (path.startsWith(`${s}tests/`)) return 'server-unit';
  if (path.startsWith(`${w}electron/`)) return 'web-electron';
  if (isCaseModule(path)) return caseModuleKey(path, runners);
  if (path.startsWith(E2E) && path.endsWith('.mjs')) return 'web-probe';
  if (path.startsWith(`${w}linux-install/`)) return 'web-linux-install';
  if (path.startsWith(w)) return 'web-nuxt';
  const harness = path.match(/^test-support\/([^/]+)\//);
  if (harness) return `harness:${harness[1]}`;
  if (/^scripts\/tests\/test_[^/]*\.py$/.test(path)) return 'scripts-python';
  if (path.startsWith('scripts/')) return 'scripts-node';
  if (path.startsWith('autobyteus-android/app/src/test/')) return 'android-unit';
  if (path.startsWith('autobyteus-android/app/src/androidTest/')) return 'android-device';
  if (path.startsWith('autobyteus-ios/')) return 'ios';
  if (path.startsWith('autobyteus-application-devkit/templates/')) return 'devkit-template';
  return packageKey(path, runners);
}

/**
 * A case module runs inside the probe that imports it: `web-phone-case` for the phone probe; otherwise
 * `web-probe-case:<probe> <arguments>`, the arguments its one `// test-catalog-run:` line declares. A module that no
 * probe imports, or that declares no arguments or two, gets a key saying so (check:test-catalog refuses both).
 */
function caseModuleKey(path, runners) {
  const probe = runners.probeOf(path);
  if (!probe) return 'web-probe-case:(imported by no probe)';
  if (probe === PHONE_PROBE) return 'web-phone-case';
  const args = runners.runArgsOf(path);
  if (args === null) return `web-probe-case:${probe} (no single test-catalog-run line)`;
  return args ? `web-probe-case:${probe} ${args}` : `web-probe-case:${probe}`;
}

/**
 * The nearest folder with a package.json (or `.`): `package:<dir>` when its `test` script names the file or no script
 * does; `package-script:<dir>#<script>` when another script names it and `test` does not (the first such by name).
 */
function packageKey(path, runners) {
  let dir = path.replace(/\/[^/]*$/, '');
  while (dir.includes('/') && !runners.hasPackageJson(dir)) dir = dir.replace(/\/[^/]*$/, '');
  if (!runners.hasPackageJson(dir)) dir = '.';
  const relative = dir === '.' ? path : path.slice(dir.length + 1);
  const scripts = runners.scriptsOf(dir);
  const naming = Object.keys(scripts).sort().filter((name) => scriptNames(String(scripts[name]), relative));
  if (!naming.length || naming.includes('test')) return `package:${dir}`;
  return `package-script:${dir}#${naming[0]}`;
}
