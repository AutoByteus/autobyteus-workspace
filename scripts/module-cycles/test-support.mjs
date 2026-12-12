// Helpers of the module-cycles tests (autobyteus-98), not part of the check: a real Git repository in a temporary folder
// that holds every scope the check requires, and a graph builder that makes a projection from a few edges. Tests never
// touch a product worktree. Run the tests: node --test scripts/module-cycles/*.test.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { projectRevision } from './dependency-graph.mjs';
import { REQUIRED_ROOTS } from './source-index.mjs';

const STARTER = 'autobyteus-server-ts/docker/starter';

/**
 * Tree entries and manifest texts of a snapshot that holds every required scope, without Git: `{ entries, texts }`, where
 * `entries` are { path, mode, type, oid } and `texts` maps each manifest path to its text. Tests change both before use.
 */
export function scaffoldTree() {
  const entries = [];
  const texts = new Map();
  const add = (path, text, mode = '100644') => {
    entries.push({ path, mode, type: 'blob', oid: `oid-${entries.length}` });
    if (text !== undefined) texts.set(path, text);
  };
  REQUIRED_ROOTS.forEach((root, index) => {
    const packageDir = root.endsWith('/src') ? root.slice(0, -4) : root;
    if (root !== STARTER) add(`${packageDir}/package.json`, JSON.stringify({ name: `fixture-${index}` }));
    add(`${root}/index.ts`);
  });
  return { entries, texts, add };
}

/** A temporary repository with a manifest and one source file in every required scope, committed as the first commit. */
export function createFixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'module-cycles-'));
  t?.after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env, GIT_AUTHOR_NAME: 'fixture', GIT_AUTHOR_EMAIL: 'fixture@example.com', GIT_COMMITTER_NAME: 'fixture', GIT_COMMITTER_EMAIL: 'fixture@example.com', GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' };
  const git = (...args) => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8' }).trim();
  const fixture = {
    dir,
    git,
    write(path, text) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), text);
    },
    symlink(path, target) {
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      symlinkSync(target, join(dir, path));
    },
    remove(path) { rmSync(join(dir, path), { recursive: true, force: true }); },
    commit(message) {
      git('add', '-A');
      git('commit', '-q', '--allow-empty', '-m', message);
      return git('rev-parse', 'HEAD');
    },
    /** Points refs/remotes/origin/personal at a commit, as a fetch would. */
    setTarget(commit) { git('update-ref', 'refs/remotes/origin/personal', commit); },
  };
  git('init', '-q', '-b', 'main');
  REQUIRED_ROOTS.forEach((root, index) => {
    const packageDir = root.endsWith('/src') ? root.slice(0, -4) : root;
    if (root !== STARTER) fixture.write(`${packageDir}/package.json`, JSON.stringify({ name: `fixture-${index}` }));
    fixture.write(`${root}/index.ts`, 'export {};\n');
  });
  fixture.commit('scaffold: every required scope');
  return fixture;
}

/**
 * A projection from a spec: `{ rootId: { files?: [], edges?: [[from, to, kind?, line?]], packages?: [[from, packageDir, kind?, line?]],
 * cross?: [[from, otherRoot, to, kind?]], computed?: [[file, form, id, line]], assets?: [[file, target, line]], package?: dir } }`;
 * paths are relative to their scope, as the check's folder names are.
 */
export function makeProjection(spec, commit = 'commit') {
  const roots = new Map();
  const records = new Map();
  const record = (root, path) => {
    const full = `${root}/${path}`;
    if (!records.has(full)) records.set(full, { path: full, root, files: [], packages: [], assets: [], computed: [] });
    return records.get(full);
  };
  for (const [id, def] of Object.entries(spec)) {
    const files = new Set(def.files ?? []);
    for (const [from, to] of def.edges ?? []) { files.add(from); files.add(to); }
    for (const [from] of [...(def.packages ?? []), ...(def.cross ?? []), ...(def.computed ?? []), ...(def.assets ?? [])]) files.add(from);
    roots.set(id, { id, packageDir: def.package ?? id, files: [...files].map((f) => `${id}/${f}`).sort() });
  }
  for (const [id, def] of Object.entries(spec)) {
    for (const [from, to, kind = 'V', line = 1] of def.edges ?? []) record(id, from).files.push({ line, kind, target: `${id}/${to}`, targetRoot: id });
    for (const [from, pkg, kind = 'V', line = 1] of def.packages ?? []) record(id, from).packages.push({ line, kind, specifier: pkg, package: pkg });
    for (const [from, other, to, kind = 'V', line = 1] of def.cross ?? []) record(id, from).files.push({ line, kind, target: `${other}/${to}`, targetRoot: other });
    for (const [file, form, exprId, line] of def.computed ?? []) record(id, file).computed.push({ line, form, id: exprId });
    for (const [file, target, line = 1] of def.assets ?? []) record(id, file).assets.push({ line, kind: 'V', target });
  }
  return projectRevision({ commit, roots, resolved: [...records.values()] });
}
