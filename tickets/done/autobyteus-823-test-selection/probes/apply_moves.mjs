#!/usr/bin/env node
// The one-time move tool of autobyteus-823 (design-spec.md "Off-Spine Concerns", sequence step 5; DEC-012).
//
// usage: node probes/apply_moves.mjs <repo> --run <id> --area <prefix>[,<prefix>...] --out <dir> [--dry-run]
//          [--moves <move-list.tsv>] [--helpers <helper-moves.tsv>]
//
// For the moves whose `from` starts with one of the area prefixes:
//  1. reads every moved file and every file that may refer to one (its stem occurs in the text), parses it with the
//     TypeScript compiler and finds each file-relative path use:
//       - module specifiers: import/export from, import(), import types, require(), require.resolve(), a require made by
//         createRequire(), vi.mock/doMock/unmock/doUnmock/importActual/importMock, import.meta.resolve();
//       - new URL('<rel>', import.meta.url), a template's static head included;
//       - path.resolve/join(<this file's folder>, '<rel>', ...), where the folder is __dirname, import.meta.dirname,
//         dirname(fileURLToPath(import.meta.url)), dirname(__filename) or a const bound to one of them;
//     and resolves each to its absolute target on the tree before the move;
//  2. `git mv`s each moved file, and each test's __snapshots__/<file>.snap to <new folder>/__snapshots__/;
//  3. rewrites each use so it resolves to the same target from the file's new place (or the target's new place when
//     the target moved too), writing one log line per edit;
//  4. re-parses every touched file after the move and checks each use resolves to the expected target, and that the
//     target exists when it existed before (resolution check);
//  5. replaces every live text reference to a moved path (package scripts, configs, baselines, docs, headers) found by
//     git grep outside historical records, logging edits the same way; ambiguous hits are listed, not edited;
//  6. lists every use it cannot read (another use of this file's folder or path, a dynamic tail, a template, a .vue
//     file that names a moved stem) in <out>/<run>-review.tsv for review by hand.
// Outputs in <out>: <run>-log.tsv (the edits: run, file before, file after, line, column, kind, old, new, target),
// <run>-review.tsv, <run>-report.txt (counts and every failed check). Exit 1 when a check fails.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const args = process.argv.slice(2);
const repo = path.resolve(args[0]);
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i < 0 ? fallback : args[i + 1]; };
const here = path.dirname(new URL(import.meta.url).pathname);
const run = opt('run');
const areas = opt('area', '').split(',').filter(Boolean);
const out = path.resolve(opt('out'));
const dryRun = args.includes('--dry-run');
const movesPath = opt('moves', path.join(here, '../catalog/move-list.tsv'));
const helpersPath = opt('helpers', path.join(here, '../catalog/helper-moves.tsv'));
if (!run || !areas.length || !opt('out')) { console.error('usage: apply_moves.mjs <repo> --run <id> --area <prefixes> --out <dir>'); process.exit(2); }
const ts = createRequire(path.join(repo, 'autobyteus-server-ts/package.json'))('typescript');

const rel = (abs) => path.relative(repo, abs).split(path.sep).join('/');
const abs = (r) => path.join(repo, r);
const readTsv = (p) => fs.readFileSync(p, 'utf8').split('\n').slice(1).filter(Boolean).map((l) => l.split('\t'));
const inArea = (from) => areas.some((a) => from.startsWith(a));
const moves = [...readTsv(movesPath).map(([f, t]) => ({ from: f, to: t, test: true })),
  ...readTsv(helpersPath).map(([f, t]) => ({ from: f, to: t, test: false }))].filter((m) => inArea(m.from));
const moveMap = new Map(moves.map((m) => [abs(m.from), abs(m.to)]));
for (const m of moves) {
  if (!fs.existsSync(abs(m.from))) throw new Error(`missing ${m.from}`);
  if (fs.existsSync(abs(m.to))) throw new Error(`target exists ${m.to}`);
  if (path.basename(m.from) !== path.basename(m.to)) throw new Error(`rename not supported ${m.from}`);
}
const snapshots = moves.filter((m) => m.test).map((m) => ({
  from: path.join(path.dirname(abs(m.from)), '__snapshots__', `${path.basename(m.from)}.snap`),
  to: path.join(path.dirname(abs(m.to)), '__snapshots__', `${path.basename(m.to)}.snap`),
})).filter((s) => fs.existsSync(s.from));
const mapTarget = (p) => moveMap.get(p) ?? p;
const isFile = (p) => { try { return fs.statSync(p).isFile(); } catch { return false; } };
const isDir = (p) => { try { return fs.statSync(p).isDirectory(); } catch { return false; } };

// ---------- resolution ----------
const EXTS = ['.ts', '.tsx', '.mts', '.cts', '.js', '.mjs', '.cjs', '.vue', '.json', '.d.ts'];
function resolveModule(fromDir, spec) {
  const raw = path.resolve(fromDir, spec.replace(/\?.*$/, ''));
  const cands = [raw];
  if (/\.js$/.test(raw)) cands.push(raw.replace(/\.js$/, '.ts'), raw.replace(/\.js$/, '.tsx'));
  if (/\.mjs$/.test(raw)) cands.push(raw.replace(/\.mjs$/, '.mts'));
  if (/\.cjs$/.test(raw)) cands.push(raw.replace(/\.cjs$/, '.cts'));
  for (const e of EXTS) cands.push(raw + e);
  for (const e of EXTS) cands.push(path.join(raw, `index${e}`));
  for (const c of cands) if (isFile(c)) return c;
  if (isDir(raw)) return raw;
  return null;
}
const toPosix = (p) => p.split(path.sep).join('/');
function relSpec(fromDir, target, { dotSlash, trailingSlash }) {
  let r = toPosix(path.relative(fromDir, target));
  if (r === '') r = dotSlash ? './' : '.';
  else if (!r.startsWith('../') && r !== '..' && dotSlash) r = `./${r}`;
  if (trailingSlash && !r.endsWith('/')) r += '/';
  return r;
}

// ---------- scanning ----------
const kindOf = (f) => (f.endsWith('.tsx') ? ts.ScriptKind.TSX : /\.(m|c)?ts$/.test(f) ? ts.ScriptKind.TS : ts.ScriptKind.JS);
const isImportMeta = (n, prop) => n && ts.isPropertyAccessExpression(n) && ts.isMetaProperty(n.expression)
  && n.expression.keywordToken === ts.SyntaxKind.ImportKeyword && n.name.text === prop;
const calleeName = (c) => (ts.isIdentifier(c) ? c.text : ts.isPropertyAccessExpression(c) ? c.name.text : null);
const isStr = (n) => n && (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n));
const MOCKERS = new Set(['mock', 'doMock', 'unmock', 'doUnmock', 'importActual', 'importMock']);

function scan(file, text) {
  const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, kindOf(file));
  const refs = []; const unread = []; const consumed = new Set();
  const dirAnchors = new Set(); const fileAnchors = new Set(); const requires = new Set(['require']);
  const isFileAnchor = (n) => n && ((ts.isIdentifier(n) && (n.text === '__filename' || fileAnchors.has(n.text)))
    || isImportMeta(n, 'filename')
    || (ts.isCallExpression(n) && calleeName(n.expression) === 'fileURLToPath' && isImportMeta(n.arguments[0], 'url')));
  const isDirAnchor = (n) => n && ((ts.isIdentifier(n) && (n.text === '__dirname' || dirAnchors.has(n.text)))
    || isImportMeta(n, 'dirname')
    || (ts.isCallExpression(n) && calleeName(n.expression) === 'dirname' && n.arguments.length === 1 && isFileAnchor(n.arguments[0])));
  const markTree = (n) => { consumed.add(n); n.forEachChild(markTree); };
  // pass 1: consts bound to this file's folder, path, or a createRequire()
  const bind = (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer) {
      if (isDirAnchor(n.initializer)) { dirAnchors.add(n.name.text); markTree(n.initializer); }
      else if (isFileAnchor(n.initializer)) { fileAnchors.add(n.name.text); markTree(n.initializer); }
      else if (ts.isCallExpression(n.initializer) && calleeName(n.initializer.expression) === 'createRequire') requires.add(n.name.text);
    }
    n.forEachChild(bind);
  };
  bind(sf); bind(sf); // twice: a const may be bound from a const declared after it in the text
  const add = (kind, node, value, extra = {}) => refs.push({ kind, node, value, ...extra });
  const visit = (n) => {
    let spec = null;
    if ((ts.isImportDeclaration(n) || ts.isExportDeclaration(n)) && n.moduleSpecifier && isStr(n.moduleSpecifier)) spec = n.moduleSpecifier;
    else if (ts.isImportTypeNode(n) && ts.isLiteralTypeNode(n.argument) && isStr(n.argument.literal)) spec = n.argument.literal;
    else if (ts.isExternalModuleReference(n) && isStr(n.expression)) spec = n.expression;
    else if (ts.isCallExpression(n)) {
      const c = n.expression; const a0 = n.arguments[0];
      const isModuleCall = c.kind === ts.SyntaxKind.ImportKeyword
        || (ts.isIdentifier(c) && requires.has(c.text))
        || (ts.isPropertyAccessExpression(c) && ts.isIdentifier(c.expression) && requires.has(c.expression.text) && c.name.text === 'resolve')
        || (ts.isPropertyAccessExpression(c) && ts.isIdentifier(c.expression) && c.expression.text === 'vi' && MOCKERS.has(c.name.text))
        || (ts.isPropertyAccessExpression(c) && ts.isMetaProperty(c.expression) && c.name.text === 'resolve')
        || (ts.isCallExpression(c) && calleeName(c.expression) === 'createRequire');
      if (isModuleCall && isStr(a0)) spec = a0;
      else if (isModuleCall && a0 && ts.isTemplateExpression(a0) && a0.head.text.startsWith('.')) unread.push({ node: n, why: 'module specifier template' });
      if (calleeName(c) === 'createRequire') { markTree(n); }
      // path.resolve/join(<folder of this file>, '<rel>', ...)
      const cn = calleeName(c);
      if ((cn === 'resolve' || cn === 'join') && a0 && isDirAnchor(a0) && !(ts.isPropertyAccessExpression(c) && ts.isMetaProperty(c.expression))) {
        markTree(a0);
        const lits = [];
        for (const a of n.arguments.slice(1)) { if (isStr(a)) lits.push(a); else break; }
        const dynamicTail = n.arguments.length - 1 > lits.length;
        const nextArg = n.arguments[1 + lits.length];
        if (lits.some((l) => l.text.startsWith('/'))) unread.push({ node: n, why: 'absolute segment after the folder of this file' });
        else if (lits.length) add('anchor', n, null, { lits, dynamicTail });
        else if (nextArg && ts.isTemplateExpression(nextArg)) { add('anchor-template', nextArg, nextArg.head.text, { dynamicTail: true }); unread.push({ node: n, why: 'template after the folder of this file: static head rewritten, dynamic tail not read' }); }
        else if (n.arguments.length === 1) unread.push({ node: n, why: 'folder of this file alone' });
        else unread.push({ node: n, why: 'folder of this file joined with a dynamic name' });
        if (dynamicTail && lits.length) unread.push({ node: n, why: 'dynamic tail after a rewritten folder' });
      }
    } else if (ts.isNewExpression(n) && n.expression.getText() === 'URL' && n.arguments?.length === 2 && isImportMeta(n.arguments[1], 'url')) {
      markTree(n.arguments[1]);
      const a0 = n.arguments[0];
      if (isStr(a0) && (/^[a-z][a-z0-9+.-]*:/i.test(a0.text) || a0.text.startsWith('/'))) { /* absolute: not file-relative */ }
      else if (isStr(a0)) add('url', a0, a0.text);
      else if (ts.isTemplateExpression(a0)) { add('url-template', a0, a0.head.text); unread.push({ node: n, why: 'URL template: static head rewritten, dynamic tail not read' }); }
      else unread.push({ node: n, why: 'URL with a dynamic path' });
    }
    if (spec && spec.text.startsWith('.')) add('module', spec, spec.text);
    n.forEachChild(visit);
  };
  visit(sf);
  // every other use of this file's folder or path
  const look = (n) => {
    if (consumed.has(n)) return;
    const isDecl = n.parent && ts.isVariableDeclaration(n.parent) && n.parent.name === n;
    if (!isDecl && ((ts.isIdentifier(n) && (n.text === '__dirname' || n.text === '__filename' || dirAnchors.has(n.text) || fileAnchors.has(n.text))
      && !(n.parent && ts.isPropertyAccessExpression(n.parent) && n.parent.name === n))
      || isImportMeta(n, 'url') || isImportMeta(n, 'dirname') || isImportMeta(n, 'filename'))) {
      unread.push({ node: n, why: 'other use of this file\'s folder or path' });
      return;
    }
    n.forEachChild(look);
  };
  look(sf);
  return { sf, refs, unread };
}

// old target of one use, from the file's old folder
function oldTarget(r, dir) {
  if (r.kind === 'module') return { raw: path.resolve(dir, r.value.replace(/\?.*$/, '')), target: resolveModule(dir, r.value) };
  if (r.kind === 'anchor') { const t = path.resolve(dir, ...r.lits.map((l) => l.text)); return { raw: t, target: fs.existsSync(t) ? t : null }; }
  const t = path.resolve(dir, r.value); // url, url-template, anchor-template (head)
  return { raw: t, target: fs.existsSync(t) ? t : null };
}
// the new raw path a use must name
function newRaw(r, raw, target) {
  if (target && moveMap.has(target)) {
    const moved = moveMap.get(target);
    return r.kind === 'module' ? path.join(path.dirname(moved), path.basename(raw)) : moved;
  }
  return raw;
}
function newText(r, fromDir, rawNew) {
  const v = r.kind === 'anchor' ? null : r.value;
  if (r.kind === 'module') return relSpec(fromDir, rawNew, { dotSlash: true, trailingSlash: v.endsWith('/') }) + (v.match(/\?.*$/)?.[0] ?? '');
  if (r.kind === 'url' || r.kind === 'url-template' || r.kind === 'anchor-template') {
    const s = relSpec(fromDir, rawNew, { dotSlash: v.startsWith('./') || v === '.', trailingSlash: v.endsWith('/') });
    if (r.kind !== 'url' && v === '') return relSpec(fromDir, rawNew, { dotSlash: false, trailingSlash: true }).replace(/^\.\/$/, '');
    return s;
  }
  return null;
}

// ---------- plan ----------
const lineCol = (text, pos) => { const before = text.slice(0, pos); const line = before.split('\n').length; return [line, pos - before.lastIndexOf('\n') - 1]; };
const report = []; const review = []; const plans = new Map(); // file -> {text, edits:[{start,end,old,new,kind,target}], expect:[]}
const tracked = execFileSync('git', ['-C', repo, 'ls-files', '-z'], { maxBuffer: 1 << 28 }).toString().split('\0').filter(Boolean);
const historical = (p) => /^(tickets|test-results|frontend-execution-evidence)\//.test(p) || p.includes('/tickets/');
const stems = [...new Set(moves.map((m) => path.basename(m.from).replace(/\.[^.]+$/, '')))];
const codeFiles = tracked.filter((p) => /\.(m|c)?[jt]sx?$|\.vue$/.test(p) && !historical(p) && !p.includes('node_modules/'));
const candidates = new Set(moves.map((m) => abs(m.from)));
for (const p of codeFiles) {
  const t = fs.readFileSync(abs(p), 'utf8');
  if (stems.some((s) => t.includes(s))) candidates.add(abs(p));
}
let refCount = 0;
for (const file of candidates) {
  const text = fs.readFileSync(file, 'utf8');
  const relFile = rel(file);
  if (file.endsWith('.vue')) { review.push([run, relFile, '', 'vue file names a moved stem', '']); continue; }
  const { sf, refs, unread } = scan(file, text);
  const oldDir = path.dirname(file); const newDir = path.dirname(mapTarget(file));
  const plan = { text, edits: [], expect: [], newFile: mapTarget(file) };
  const moved = moveMap.has(file);
  for (const r of refs) {
    const { raw, target } = oldTarget(r, oldDir);
    if (!moved && !(target && moveMap.has(target))) continue; // a non-moved file's use of a non-moved target: untouched
    refCount++;
    const rawN = newRaw(r, raw, target);
    const expectTarget = target ? mapTarget(target) : rawN;
    plan.expect.push({ kind: r.kind, index: plan.expect.length, expectTarget, existed: Boolean(target), value: r.value });
    if (!target) report.push(`UNRESOLVED-BEFORE\t${relFile}\t${r.kind}\t${r.value ?? r.lits.map((l) => l.text).join(',')}`);
    if (r.kind === 'anchor') {
      const old = r.lits.map((l) => l.text);
      let nw;
      const relNew = toPosix(path.relative(newDir, rawN)) || '.';
      if (old.length > 1 && rawN === raw && path.dirname(newDir) === oldDir) nw = ['..', ...old]; // one level down: one more '..'
      else if (old.length === 1) nw = [old[0].startsWith('./') && !relNew.startsWith('..') ? `./${relNew}` : relNew];
      else { nw = [relNew]; review.push([run, relFile, lineCol(text, r.node.getStart())[0], 'several path segments replaced by one', `${old.join(',')} -> ${relNew}`]); }
      if (path.resolve(newDir, ...nw) !== rawN) report.push(`ANCHOR-NOT-EQUAL\t${relFile}\t${old.join(',')}\t${nw.join(',')}`);
      if (nw.join('\0') === old.join('\0')) continue;
      // replace the span from the first literal to the last, keeping the first literal's quote
      const q = r.lits[0].getText()[0];
      const first = r.lits[0]; const last = r.lits[r.lits.length - 1];
      if (nw.length === old.length + 1 && nw[0] === '..') { // insert one segment; the others keep their text and layout
        plan.edits.push({ start: first.getStart(), end: first.getStart(), old: '', new: `${q}..${q}, `, kind: 'anchor', target: rel(rawN) });
        continue;
      }
      const newSpan = nw.map((s) => `${q}${s}${q}`).join(', ');
      const start = first.getStart(); const end = last.end;
      plan.edits.push({ start, end, old: text.slice(start, end), new: newSpan, kind: 'anchor', target: rel(rawN) });
      continue;
    }
    const nt = newText(r, newDir, rawN);
    if (nt === r.value) continue;
    let start, end;
    if (r.kind === 'url-template' || r.kind === 'anchor-template') { start = r.node.head.getStart() + 1; end = start + r.node.head.rawText.length; }
    else { start = r.node.getStart() + 1; end = r.node.end - 1; }
    plan.edits.push({ start, end, old: text.slice(start, end), new: nt, kind: r.kind, target: rel(rawN) });
  }
  for (const u of unread) {
    if (!moved) continue;
    const [line] = lineCol(text, u.node.getStart());
    review.push([run, relFile, line, u.why, text.split('\n')[line - 1].trim().slice(0, 200)]);
  }
  if (moved || plan.edits.length) plans.set(file, plan);
}

// ---------- apply ----------
fs.mkdirSync(out, { recursive: true });
const logRows = [];
const git = (...a) => execFileSync('git', ['-C', repo, ...a], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
if (!dryRun) {
  for (const m of moves) { fs.mkdirSync(path.dirname(abs(m.to)), { recursive: true }); git('mv', m.from, m.to); }
  for (const s of snapshots) { fs.mkdirSync(path.dirname(s.to), { recursive: true }); git('mv', rel(s.from), rel(s.to)); }
}
for (const [file, plan] of plans) {
  const edits = [...plan.edits].sort((a, b) => b.start - a.start);
  let t = plan.text;
  for (const e of edits) {
    if (t.slice(e.start, e.end) !== e.old) throw new Error(`edit mismatch in ${rel(file)}`);
    t = t.slice(0, e.start) + e.new + t.slice(e.end);
  }
  for (const e of plan.edits) {
    const [line, col] = lineCol(plan.text, e.start);
    logRows.push([run, rel(file), rel(plan.newFile), line, col, e.kind, e.old, e.new, e.target]);
  }
  if (!dryRun && edits.length) fs.writeFileSync(plan.newFile, t);
  plan.finalText = t;
}

// ---------- verify ----------
let checked = 0;
if (!dryRun) {
  for (const [file, plan] of plans) {
    const newFile = plan.newFile; const newDir = path.dirname(newFile);
    const text = fs.readFileSync(newFile, 'utf8');
    const { refs } = scan(newFile, text);
    const moved = moveMap.has(file);
    // the uses checked are the same uses, in the same order, as planned
    const newTargets = new Set(moveMap.values());
    const mine = refs.filter((r) => { if (moved) return true; const { target } = oldTarget(r, newDir); return target && newTargets.has(target); });
    const want = plan.expect;
    if (mine.length !== want.length) report.push(`USE-COUNT\t${rel(newFile)}\tbefore ${want.length} after ${mine.length}`);
    for (let i = 0; i < Math.min(mine.length, want.length); i++) {
      const r = mine[i]; const w = want[i];
      const { raw, target } = oldTarget(r, newDir);
      const got = w.existed ? target : raw;
      checked++;
      if (got !== w.expectTarget) report.push(`NOT-EQUAL\t${rel(newFile)}\t${r.kind}\t${r.value ?? r.lits.map((l) => l.text).join(',')}\tgot ${got && rel(got)} want ${rel(w.expectTarget)}`);
      if (w.existed && !fs.existsSync(w.expectTarget)) report.push(`TARGET-MISSING\t${rel(newFile)}\t${rel(w.expectTarget)}`);
    }
  }
}

// ---------- live text references ----------
const pkgOf = (p) => { let d = path.dirname(abs(p)); while (d.startsWith(repo) && d !== repo) { if (fs.existsSync(path.join(d, 'package.json'))) return d; d = path.dirname(d); } return repo; };
const pkgRel = moves.map((m) => { const pkg = pkgOf(m.from); return { m, pkg, old: toPosix(path.relative(pkg, abs(m.from))), nu: toPosix(path.relative(pkg, abs(m.to))) }; });
const refEdits = new Map(); // file -> [{start,end,old,new}]
if (!dryRun) {
  const patFile = path.join(out, `${run}-patterns.txt`);
  fs.writeFileSync(patFile, [...new Set(pkgRel.map((x) => x.old))].join('\n') + '\n');
  let hits = '';
  try {
    hits = execFileSync('git', ['-C', repo, 'grep', '-n', '--column', '-o', '-I', '-F', '-f', patFile, '--', '.',
      ':(exclude)tickets/**', ':(exclude)**/tickets/**', ':(exclude)test-results/**', ':(exclude)frontend-execution-evidence/**'],
    { maxBuffer: 1 << 28 }).toString();
  } catch (e) { if (e.status !== 1) throw e; }
  fs.rmSync(patFile);
  const texts = new Map();
  for (const h of hits.split('\n').filter(Boolean)) {
    const m = h.match(/^(.*?):(\d+):(\d+):(.*)$/);
    const [, file, line, col, match] = m;
    if (!texts.has(file)) texts.set(file, fs.readFileSync(abs(file), 'utf8'));
    const text = texts.get(file);
    const lineStart = text.split('\n').slice(0, Number(line) - 1).reduce((s, l) => s + l.length + 1, 0);
    const start = lineStart + Buffer.from(text.slice(lineStart).split('\n')[0]).subarray(0, Number(col) - 1).toString().length;
    const before = text.slice(Math.max(0, start - 80), start);
    const after = text[start + match.length] ?? '';
    if (/[\w-]/.test(after)) { review.push([run, file, line, 'match continues as a longer name', match]); continue; }
    const filePkg = pkgOf(file);
    const owners = pkgRel.filter((x) => x.old === match).filter((x) => {
      const pkgName = toPosix(path.relative(repo, x.pkg));
      if (pkgName && before.endsWith(`${pkgName}/`)) return true;            // <package>/<path>
      if (/[\w-]$/.test(before)) return false;                               // part of a longer path segment
      if (before.endsWith('/') && !/(^|[^\w.-])(\.\.?\/)+$/.test(before)) return false; // under another folder
      return x.pkg === filePkg;
    });
    if (owners.length !== 1) { review.push([run, file, line, `text reference not edited (${owners.length} owners)`, text.split('\n')[Number(line) - 1].trim().slice(0, 200)]); continue; }
    if (!refEdits.has(file)) refEdits.set(file, []);
    refEdits.get(file).push({ start, end: start + match.length, old: match, new: owners[0].nu, line: Number(line), col: start - lineStart });
  }
  for (const [file, edits] of refEdits) {
    let t = texts.get(file);
    for (const e of [...edits].sort((a, b) => b.start - a.start)) t = t.slice(0, e.start) + e.new + t.slice(e.end);
    if (/(^|\/)typecheck-baseline\.json$/.test(file)) {
      const parsed = JSON.parse(t);
      const sorted = Object.fromEntries(Object.entries(parsed).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));
      t = `${JSON.stringify(sorted, null, 2)}\n`;
    }
    fs.writeFileSync(abs(file), t);
    for (const e of edits) logRows.push([run, file, file, e.line, e.col, 'reference', e.old, e.new, e.new]);
  }
}

// ---------- outputs ----------
const tsv = (rows) => rows.map((r) => r.map((c) => String(c).replace(/[\t\n]/g, ' ')).join('\t')).join('\n') + (rows.length ? '\n' : '');
fs.writeFileSync(path.join(out, `${run}-log.tsv`), 'run\tfile_before\tfile_after\tline\tcol\tkind\told\tnew\ttarget\n' + tsv(logRows));
fs.writeFileSync(path.join(out, `${run}-review.tsv`), 'run\tfile\tline\twhy\ttext\n' + tsv(review));
const summary = [
  `# apply_moves.mjs run ${run}; areas ${areas.join(',')}; ${dryRun ? 'DRY RUN; ' : ''}${new Date().toISOString()}`,
  `moves ${moves.length} (helpers ${moves.filter((m) => !m.test).length}); snapshots moved ${snapshots.length}`,
  `files parsed ${candidates.size}; path uses that move ${refCount}; edits ${logRows.filter((r) => r[5] !== 'reference').length}; reference edits ${logRows.filter((r) => r[5] === 'reference').length}`,
  `uses checked after the move ${checked}; review items ${review.length}`,
  `failed checks ${report.filter((l) => !l.startsWith('UNRESOLVED-BEFORE')).length}; unresolved before the move ${report.filter((l) => l.startsWith('UNRESOLVED-BEFORE')).length}`,
  ...report,
];
fs.writeFileSync(path.join(out, `${run}-report.txt`), summary.join('\n') + '\n');
console.log(summary.slice(0, 6).join('\n'));
process.exit(report.some((l) => !l.startsWith('UNRESOLVED-BEFORE')) ? 1 : 0);
