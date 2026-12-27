// Turns the built server `dist` of this worktree into the ticket's base for an upgrade run, and back (the method of
// autobyteus-97). Only the server source files the ticket MODIFIED are compiled from the base commit; files it added are
// not imported by base code, and it deleted, moved and migrated nothing.
//   node base-dist.mjs verify            compiles the HEAD sources and compares them with `dist` (proves the method)
//   node base-dist.mjs apply <backup>    saves the built files to <backup> and writes the base versions
//   node base-dist.mjs restore <backup>  puts the built files back and compares checksums
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const BASE = '802029f87b';
const SERVER = path.join(REPO, 'autobyteus-server-ts');
const ts = createRequire(path.join(SERVER, 'package.json'))('typescript');
const git = (...args) => execFileSync('git', ['-C', REPO, ...args]).toString();
const FILES = git('diff', '--name-only', '--diff-filter=M', BASE, 'HEAD', '--', 'autobyteus-server-ts/src').split('\n').filter(Boolean);
if (git('diff', '--name-only', '--diff-filter=DR', BASE, 'HEAD', '--', 'autobyteus-server-ts/src').trim()) throw new Error('the ticket deleted or moved a source file: this method does not apply');
const distOf = file => path.join(REPO, file.replace('/src/', '/dist/').replace(/\.ts$/, '.js'));
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const configPath = ['tsconfig.build.json', 'tsconfig.json'].map(name => path.join(SERVER, name)).find(candidate => fs.existsSync(candidate));
const parsed = ts.getParsedCommandLineOfConfigFile(configPath, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
const transpile = (file, commit) => ts.transpileModule(git('show', `${commit}:${file}`), {
  fileName: path.join(REPO, file), compilerOptions: { ...parsed.options, module: ts.ModuleKind.ESNext, sourceMap: false, declaration: false, inlineSources: false },
}).outputText;
const code = text => text.replace(/^\/\/# sourceMappingURL=.*$/m, '').trim();

const [mode, backup] = process.argv.slice(2);
if (mode === 'verify') {
  let different = 0;
  for (const file of FILES) {
    if (code(transpile(file, 'HEAD')) !== code(fs.readFileSync(distOf(file), 'utf8'))) { different += 1; console.log(`DIFFERENT ${file}`); }
  }
  console.log(`${FILES.length - different} of ${FILES.length} modified files: HEAD compiled here equals the built dist`);
  if (different || !FILES.length) process.exitCode = 1;
} else if (mode === 'apply') {
  fs.mkdirSync(backup, { recursive: true });
  if (fs.existsSync(path.join(backup, 'sums.json'))) throw new Error('a backup is already there: restore first');
  const sums = {};
  FILES.forEach((file, index) => { fs.copyFileSync(distOf(file), path.join(backup, `${index}.js`)); sums[index] = sha(distOf(file)); });
  fs.writeFileSync(path.join(backup, 'sums.json'), JSON.stringify(sums));
  for (const file of FILES) fs.writeFileSync(distOf(file), transpile(file, BASE));
  console.log(`dist now holds the ${BASE} versions of ${FILES.length} files`);
} else if (mode === 'restore') {
  const sums = JSON.parse(fs.readFileSync(path.join(backup, 'sums.json'), 'utf8'));
  FILES.forEach((file, index) => {
    fs.copyFileSync(path.join(backup, `${index}.js`), distOf(file));
    if (sha(distOf(file)) !== sums[index]) throw new Error(`restore mismatch: ${file}`);
  });
  fs.rmSync(path.join(backup, 'sums.json'));
  console.log(`dist restored: ${FILES.length} files, checksums equal`);
} else {
  throw new Error('usage: verify | apply <backup> | restore <backup>');
}
