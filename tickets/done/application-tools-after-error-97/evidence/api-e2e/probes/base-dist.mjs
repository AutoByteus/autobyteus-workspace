// Turns the built `dist` of this worktree into the ticket's base for a control run, and back (autobyteus-97 API-11, API-22).
// Only the runtime source files the ticket changed are transpiled from the base commit; everything else is the same build.
//   node base-dist.mjs verify            transpiles the HEAD sources and compares them with `dist` (proves the method)
//   node base-dist.mjs apply <backup>    saves the built files to <backup> and writes the base versions
//   node base-dist.mjs restore <backup>  puts the built files back and compares checksums
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../../..');
const BASE = 'a7fef927d4';
const ts = createRequire(path.join(REPO, 'autobyteus-server-ts/package.json'))('typescript');
const FILES = [
  ['autobyteus-server-ts', 'src/agent-execution/domain/turn-failure-payload.ts'],
  ['autobyteus-server-ts', 'src/agent-execution/events/processors/lifecycle-status/agent-turn-failures.ts'],
  ['autobyteus-server-ts', 'src/agent-execution/services/agent-run-lifecycle-observer.ts'],
  ['autobyteus-server-ts', 'src/agent-team-execution/services/team-run-service.ts'],
  ['autobyteus-server-ts', 'src/application-orchestration/services/application-run-ownership-service.ts'],
  ['autobyteus-ts', 'src/agent/loop/agent-turn-runner.ts'],
];
const distOf = ([pkg, file]) => path.join(REPO, pkg, file.replace(/^src\//, 'dist/').replace(/\.ts$/, '.js'));
const sha = (file) => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const git = (...args) => execFileSync('git', ['-C', REPO, ...args]).toString();

const transpile = ([pkg, file], commit) => {
  const source = git('show', `${commit}:${pkg}/${file}`);
  const configPath = ['tsconfig.build.json', 'tsconfig.json'].map((name) => path.join(REPO, pkg, name)).find((candidate) => fs.existsSync(candidate));
  const parsed = ts.getParsedCommandLineOfConfigFile(configPath, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
  return ts.transpileModule(source, { fileName: path.join(REPO, pkg, file), compilerOptions: { ...parsed.options, module: ts.ModuleKind.ESNext, sourceMap: false, declaration: false, inlineSources: false } }).outputText;
};
const code = (text) => text.replace(/^\/\/# sourceMappingURL=.*$/m, '').trim();
// The build emits ES modules (the packages are `type: module`), which `transpileModule` cannot infer on its own.

const [mode, backup] = process.argv.slice(2);
if (mode === 'verify') {
  for (const entry of FILES) {
    const same = code(transpile(entry, 'HEAD')) === code(fs.readFileSync(distOf(entry), 'utf8'));
    console.log(`${same ? 'same' : 'DIFFERENT'} ${entry[0]}/${entry[1]} (HEAD transpiled vs built dist)`);
    if (!same) process.exitCode = 1;
  }
} else if (mode === 'apply') {
  fs.mkdirSync(backup, { recursive: true });
  if (fs.existsSync(path.join(backup, 'sums.json'))) throw new Error('a backup is already there: restore first');
  const sums = {};
  FILES.forEach((entry, index) => {
    fs.copyFileSync(distOf(entry), path.join(backup, `${index}.js`));
    sums[index] = sha(distOf(entry));
  });
  fs.writeFileSync(path.join(backup, 'sums.json'), JSON.stringify(sums));
  for (const entry of FILES) fs.writeFileSync(distOf(entry), transpile(entry, BASE));
  console.log(`dist now holds the ${BASE} versions of ${FILES.length} files`);
} else if (mode === 'restore') {
  const sums = JSON.parse(fs.readFileSync(path.join(backup, 'sums.json'), 'utf8'));
  FILES.forEach((entry, index) => {
    fs.copyFileSync(path.join(backup, `${index}.js`), distOf(entry));
    if (sha(distOf(entry)) !== sums[index]) throw new Error(`restore mismatch: ${entry[1]}`);
  });
  fs.rmSync(path.join(backup, 'sums.json'));
  console.log(`dist restored: ${FILES.length} files, checksums equal`);
} else {
  throw new Error('usage: verify | apply <backup> | restore <backup>');
}
