import { copyPlainProject } from './helpers/plain-project.mjs';
// The type check of an application project through the real CLI (autobyteus-810): `typecheck`, the check in `pack`,
// the generated application declarations, and the refusals (no tsconfig.json, no TypeScript).
// AC-001 (errors in page, backend and shared code, `document` in backend code), UC-007 (no tsconfig: pack as before).
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { linkStarterToolchain } from './helpers/starter-toolchain.mjs';

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliPath = path.join(packageRoot, 'dist', 'cli.js');
// Inside the package, so the starter's SDK, TypeScript and Node type imports resolve through the workspace node_modules.
const tempRoot = path.join(packageRoot, '.tmp-tests', `typecheck-${process.pid}`);
const declarationsPath = (project) => path.join(project, '.autobyteus', 'types', 'application-declarations.d.ts');

before(async () => {
  await fs.mkdir(tempRoot, { recursive: true });
});
after(async () => {
  await fs.rm(tempRoot, { recursive: true, force: true });
});

const createStarter = async (name, root = tempRoot) => {
  const target = path.join(root, `${name}-${Date.now()}`, 'sample-app');
  await copyPlainProject({ targetDirectory: target, applicationId: 'sample-app', applicationName: 'Sample App' });
  await linkStarterToolchain(target);
  return target;
};

const runCli = (args, cwd) => spawnSync(process.execPath, [cliPath, ...args], { cwd, encoding: 'utf8', timeout: 120_000 });

test('a fresh starter passes typecheck, and pack type-checks it and writes the package', async () => {
  const project = await createStarter('clean');

  const checked = runCli(['typecheck'], project);
  assert.equal(checked.status, 0, checked.stdout + checked.stderr);
  assert.match(checked.stdout, /Type check passed\./);

  const packed = runCli(['pack'], project);
  assert.equal(packed.status, 0, packed.stdout + packed.stderr);
  await fs.access(path.join(project, 'dist/importable-package/applications/sample-app/application.json'));
});

test('typecheck and pack fail on type errors in page, backend and shared code, naming each file and line, and pack writes nothing', async () => {
  const project = await createStarter('errors');
  await fs.mkdir(path.join(project, 'src/shared'), { recursive: true });
  await fs.writeFile(path.join(project, 'src/shared/units.ts'), 'export const unitPrice: number = "three";\n');
  await fs.appendFile(path.join(project, 'src/frontend/app.ts'), '\nimport { unitPrice } from "../shared/units.js";\nconst label: number = `price ${unitPrice}`;\nexport { label };\n');
  // The backend program has Node's types and no DOM: `document` is an error there.
  await fs.appendFile(path.join(project, 'src/backend/index.ts'), '\nexport const pageTitle = document.title;\n');

  for (const command of ['typecheck', 'pack']) {
    const result = runCli([command], project);
    const output = result.stdout + result.stderr;
    assert.equal(result.status, 1, `${command}: ${output}`);
    assert.match(output, /src\/frontend\/app\.ts\(\d+,\d+\): error TS2322/, command);
    assert.match(output, /src\/shared\/units\.ts\(1,14\): error TS2322/, command);
    assert.match(output, /src\/backend\/index\.ts\(\d+,\d+\): error TS2584: Cannot find name 'document'/, command);
    assert.match(output, /Type check failed\./, command);
  }
  await assert.rejects(fs.access(path.join(project, 'dist')), 'a failed type check leaves no package');
});

test('without a tsconfig.json, typecheck refuses and pack builds as before (UC-007)', async () => {
  const project = await createStarter('no-tsconfig');
  for (const file of ['tsconfig.json', 'tsconfig.base.json', 'tsconfig.backend.json', 'tsconfig.frontend.json']) {
    await fs.rm(path.join(project, file));
  }
  // A type error that no command checks without a tsconfig.json.
  await fs.appendFile(path.join(project, 'src/frontend/app.ts'), '\nconst unchecked: number = "x";\nexport { unchecked };\n');

  const checked = runCli(['typecheck'], project);
  assert.equal(checked.status, 1);
  assert.equal(checked.stderr.trim(), `No tsconfig.json in ${project}: nothing to type-check.`);

  const packed = runCli(['pack'], project);
  assert.equal(packed.status, 0, packed.stdout + packed.stderr);
});

test('without TypeScript installed, typecheck and pack say so and stop', async () => {
  // Outside the devkit: nothing up the tree has TypeScript.
  const outside = await fs.mkdtemp(path.join(os.tmpdir(), 'abx-no-typescript-'));
  try {
    const project = path.join(outside, 'sample-app');
    await copyPlainProject({ targetDirectory: project, applicationId: 'sample-app', applicationName: 'Sample App' });
    for (const command of ['typecheck', 'pack']) {
      const result = runCli([command], project);
      assert.equal(result.status, 1, command);
      assert.match(result.stderr, /^TypeScript is not installed in .*sample-app: add it with "npm install --save-dev typescript"/, command);
    }
  } finally {
    await fs.rm(outside, { recursive: true, force: true });
  }
});

test('typecheck writes the declarations, follows application.json and rewrites only a changed file', async () => {
  const project = path.join(tempRoot, `declarations-${Date.now()}`, 'sample-app');
  await copyPlainProject({ targetDirectory: project, applicationId: 'sample-app', applicationName: 'Sample App' });
  await linkStarterToolchain(project);
  const created = runCli(['typecheck'], project);
  assert.equal(created.status, 0, created.stderr);
  const initial = await fs.readFile(declarationsPath(project), 'utf8');
  assert.equal(initial, [
    '// Generated by autobyteus-app from application.json. Do not edit.',
    'import "@autobyteus/application-backend-sdk";',
    'declare module "@autobyteus/application-backend-sdk" {',
    '  interface ApplicationDeclarations {',
    '    manifest: {"agentTools":[]};',
    '  }',
    '}',
    '',
  ].join('\n'));

  const unchangedAt = (await fs.stat(declarationsPath(project))).mtimeMs;
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(runCli(['typecheck'], project).status, 0);
  assert.equal((await fs.stat(declarationsPath(project))).mtimeMs, unchangedAt, 'the same content is not written again');

  const manifestPath = path.join(project, 'application.json');
  const manifest = JSON.parse(await fs.readFile(manifestPath, 'utf8'));
  manifest.agentTools = [{
    name: 'save_note',
    description: 'Saves a note.',
    inputSchema: { type: 'object', properties: { title: { type: 'string' } }, required: ['title'] },
  }];
  manifest.configurationFields = [{ key: 'region', label: 'Region', kind: 'choice', options: [{ value: 'eu', label: 'EU' }] }];
  await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));

  const rechecked = runCli(['typecheck'], project);
  assert.equal(rechecked.status, 0, rechecked.stdout + rechecked.stderr);
  const written = await fs.readFile(declarationsPath(project), 'utf8');
  assert.ok(written.includes(`    manifest: ${JSON.stringify({ agentTools: manifest.agentTools, configurationFields: manifest.configurationFields })};`), written);
});
