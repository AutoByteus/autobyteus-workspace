// Git input of the module-cycles check (autobyteus-98): the only module that runs Git. It owns what a revision is for this
// check: ref validation, the stage-specific choice of the base, the clean-input test and immutable reads of a commit's tree and
// blobs by object ID. Git runs through argv (no shell); object IDs, NUL-framed paths and batched blob reads, never one Git
// process per file. It never fetches, checks out, stages or writes: a missing ref or object is a diagnostic with its remedy.
// It knows nothing about package layout or graphs: the caller gives it the path rule to apply. Run the tests:
//   node --test scripts/module-cycles/*.test.mjs
import { spawnSync } from 'node:child_process';

export const TARGET_REF = 'origin/personal';
const TARGET_FULL_REF = `refs/remotes/${TARGET_REF}`;
const MAX_BUFFER = 1024 * 1024 * 1024; // one tree listing of this repository is about 17 MB
const UNMERGED = new Set(['DD', 'AU', 'UD', 'UA', 'DU', 'AA', 'UU']);

const GIT_ENV = { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' };
for (const name of ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'GIT_OBJECT_DIRECTORY', 'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_NAMESPACE']) delete GIT_ENV[name];

function git(cwd, args, { input, ok = [0] } = {}) {
  const result = spawnSync('git', args, { cwd, input, env: GIT_ENV, maxBuffer: MAX_BUFFER });
  if (result.error) throw new Error(`git ${args[0]} could not run: ${result.error.message}`);
  if (result.signal) throw new Error(`git ${args[0]} ended by signal ${result.signal}`);
  if (!ok.includes(result.status)) throw new Error(`git ${args.join(' ')} failed (exit ${result.status}): ${result.stderr.toString().trim()}`);
  return result;
}

const textOf = (result) => result.stdout.toString('utf8').trim();

export function openRepository(cwd) {
  const result = spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd, env: GIT_ENV });
  if (result.error || result.status !== 0) throw new Error(`${cwd} is not inside a Git work tree; run the check from a clone of the repository`);
  return { root: textOf(result) };
}

/** The full commit ID a name points at, or a diagnostic that names the ref and the remedy. */
export function resolveCommit(repo, name, remedy) {
  const result = spawnSync('git', ['rev-parse', '--verify', '--quiet', '--end-of-options', `${name}^{commit}`], { cwd: repo.root, env: GIT_ENV });
  if (result.error) throw new Error(`git rev-parse could not run: ${result.error.message}`);
  if (result.status !== 0) throw new Error(`the revision '${name}' does not name a commit in this repository; ${remedy}`);
  return textOf(result);
}

function isAncestor(repo, ancestor, descendant) {
  return git(repo.root, ['merge-base', '--is-ancestor', ancestor, descendant], { ok: [0, 1] }).status === 0;
}

const isShallow = (repo) => textOf(git(repo.root, ['rev-parse', '--is-shallow-repository'])) === 'true';

/**
 * Chooses the comparison for the stage (DS-6): `mode` is 'strict' (integrated: the current fetched origin/personal must be
 * an ancestor of HEAD), 'ticket' (the one merge-base of origin/personal and HEAD) or 'base' (a named ancestor of HEAD,
 * diagnosis only). Returns full IDs: `{ scope, targetName, target, base, candidate }`.
 */
export function selectComparison(repo, { mode, ref }) {
  const candidate = resolveCommit(repo, 'HEAD', 'commit the work first');
  if (mode === 'base') {
    const base = resolveCommit(repo, ref, 'fix the --base argument');
    if (!isAncestor(repo, base, candidate)) throw new Error(`--base ${ref} (${base}) is not an ancestor of HEAD (${candidate}); name a commit that HEAD contains`);
    return { scope: 'explicit (diagnostic only)', targetName: ref, target: base, base, candidate };
  }
  const fetchRemedy = `the check never fetches; run: git fetch origin personal`;
  const target = resolveCommit(repo, TARGET_FULL_REF, fetchRemedy);
  if (mode === 'ticket') {
    if (isShallow(repo)) throw new Error('this clone is shallow, so the merge base of the ticket cannot be trusted; fetch the full history (git fetch --unshallow) and rerun');
    const bases = git(repo.root, ['merge-base', '--all', target, candidate], { ok: [0, 1] }).stdout.toString().split('\n').filter(Boolean);
    if (bases.length === 0) throw new Error(`HEAD (${candidate}) and ${TARGET_REF} (${target}) share no history; the ticket base cannot be chosen`);
    if (bases.length > 1) {
      throw new Error(`HEAD (${candidate}) and ${TARGET_REF} (${target}) have ${bases.length} merge bases (${bases.join(', ')}); refresh the base by integrating ${TARGET_REF} into the branch, commit, and run the strict check (no option)`);
    }
    return { scope: 'ticket (evidence before integration only)', targetName: TARGET_REF, target, base: bases[0], candidate };
  }
  if (!isAncestor(repo, target, candidate)) {
    throw new Error(`${TARGET_REF} (${target}) is not contained in HEAD (${candidate})${isShallow(repo) ? '; this clone is shallow, supply the history' : ''}; fetch, integrate ${TARGET_REF} into the branch, commit, and rerun; use --ticket only for evidence before integration`);
  }
  return { scope: 'integrated (strict)', targetName: TARGET_REF, target, base: target, candidate };
}

/** Uncommitted changes (staged, unstaged, untracked or unmerged) in a path the check reads; the check reads committed trees only. */
export function dirtyInputs(repo, isCheckInput) {
  const fields = git(repo.root, ['--no-optional-locks', 'status', '--porcelain=v1', '-z', '--untracked-files=all']).stdout.toString('utf8').split('\0');
  const dirty = new Set();
  const conflicts = new Set();
  for (let i = 0; i < fields.length; i += 1) {
    const field = fields[i];
    if (field === '') continue;
    const status = field.slice(0, 2);
    const paths = [field.slice(3)];
    if (/[RC]/.test(status)) paths.push(fields[(i += 1)]);
    if (UNMERGED.has(status)) paths.forEach((p) => conflicts.add(p));
    paths.filter(isCheckInput).forEach((p) => dirty.add(p));
  }
  return { dirty: [...dirty].sort(), conflicts: [...conflicts].sort() };
}

/** The tree entries of a commit that `isRelevantPath` keeps: `[{ path, mode, type, oid }]`; the rest is dropped as it is read. */
export function readTree(repo, commit, isRelevantPath) {
  const out = git(repo.root, ['ls-tree', '-rz', '--full-tree', commit]).stdout;
  const entries = [];
  for (let pos = 0; pos < out.length;) {
    const end = out.indexOf(0, pos);
    const tab = out.indexOf(9, pos);
    if (end < 0 || tab < 0 || tab > end) throw new Error(`git ls-tree ${commit} returned an entry that ends early`);
    const [mode, type, oid] = out.toString('latin1', pos, tab).split(' ');
    const path = out.toString('utf8', tab + 1, end);
    pos = end + 1;
    if (isRelevantPath(path)) entries.push({ path, mode, type, oid });
  }
  return entries;
}

/** Reads blobs in bounded batches and hands each to `onBlob(oid, bytes)`; checks every frame and fails on a missing object. */
export function readBlobs(repo, oids, onBlob, batchSize = 400) {
  const unique = [...new Set(oids)];
  for (let from = 0; from < unique.length; from += batchSize) {
    const batch = unique.slice(from, from + batchSize);
    const out = git(repo.root, ['cat-file', '--batch'], { input: `${batch.join('\n')}\n` }).stdout;
    let pos = 0;
    for (const oid of batch) {
      const eol = out.indexOf(10, pos);
      if (eol < 0) throw new Error(`git cat-file ended before the object ${oid}`);
      const header = out.toString('latin1', pos, eol).split(' ');
      if (header[0] !== oid) throw new Error(`git cat-file answered ${header[0]} where ${oid} was asked`);
      if (header[1] === 'missing') throw new Error(`the object ${oid} is missing from this repository (a partial or shallow clone?); fetch the objects and rerun`);
      const size = Number(header[2]);
      if (header[1] !== 'blob' || header.length !== 3 || !Number.isSafeInteger(size)) throw new Error(`git cat-file did not return a blob for ${oid}: ${header.join(' ')}`);
      const start = eol + 1;
      if (start + size >= out.length || out[start + size] !== 10) throw new Error(`git cat-file returned a short read for ${oid}`);
      onBlob(oid, out.subarray(start, start + size));
      pos = start + size + 1;
    }
    if (pos !== out.length) throw new Error('git cat-file returned output after the last requested object');
  }
}
