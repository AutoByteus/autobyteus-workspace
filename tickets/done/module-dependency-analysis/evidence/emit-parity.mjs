// Emit parity of Round 1 (autobyteus-98): the JavaScript the server compiler emits for the three changed files is identical
// before and after the change, because only the module specifier of an erased `import type` differs.
// Usage (from the repository root): node tickets/in-progress/module-dependency-analysis/evidence/emit-parity.mjs [<before> [<after>]]
//   before defaults to HEAD^, after to HEAD; each is read with git show (committed text, not the working tree).
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const require = createRequire(join(root, 'autobyteus-server-ts', 'package.json'));
const ts = require('typescript');
const [before = 'HEAD^', after = 'HEAD'] = process.argv.slice(2);
const files = [
  'autobyteus-server-ts/src/agent-collaboration/execution/backends/configured-agent-execution-handle.ts',
  'autobyteus-server-ts/src/agent-tools/mcp/agent-tool-mcp-session.ts',
  'autobyteus-server-ts/src/services/published-artifacts/published-artifact-publisher.ts',
];

const configPath = join(root, 'autobyteus-server-ts', 'tsconfig.build.json');
const config = ts.readConfigFile(configPath, ts.sys.readFile);
const options = ts.parseJsonConfigFileContent(config.config, ts.sys, join(root, 'autobyteus-server-ts'), undefined, configPath).options;
console.log(`compiler ${ts.version}; options from autobyteus-server-ts/tsconfig.build.json: module ${ts.ModuleKind[options.module]}, target ${ts.ScriptTarget[options.target]}, verbatimModuleSyntax ${Boolean(options.verbatimModuleSyntax)}, importsNotUsedAsValues ${options.importsNotUsedAsValues ?? 'default'}`);
console.log(`before ${before} = ${execFileSync('git', ['rev-parse', '--short=10', before], { encoding: 'utf8' }).trim()}; after ${after} = ${execFileSync('git', ['rev-parse', '--short=10', after], { encoding: 'utf8' }).trim()}`);

const emit = (revision, path) => {
  const text = execFileSync('git', ['show', `${revision}:${path}`], { encoding: 'utf8', maxBuffer: 1 << 26 });
  return { text, js: ts.transpileModule(text, { compilerOptions: options, fileName: join(root, path), reportDiagnostics: false }).outputText };
};
let identical = 0;
for (const path of files) {
  const a = emit(before, path);
  const b = emit(after, path);
  const same = a.js === b.js;
  if (same) identical += 1;
  const digest = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
  console.log(`${same ? 'IDENTICAL' : 'DIFFERENT'}  ${path.split('/').slice(-1)[0]}: emit ${a.js.length} chars (${digest(a.js)}) before, ${b.js.length} chars (${digest(b.js)}) after; source changed: ${a.text !== b.text}`);
  if (!same) process.exitCode = 1;
}
console.log(`${identical} of ${files.length} emits identical`);
