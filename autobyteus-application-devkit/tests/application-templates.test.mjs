import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { APPLICATION_TEMPLATES } from '../dist/index.js';
import { linkStarterToolchain } from './helpers/starter-toolchain.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const templates = path.join(root, 'templates');
const cli = (cwd, ...args) => spawnSync(process.execPath, [path.join(root, 'dist/cli.js'), ...args], { cwd, encoding: 'utf8' });
const files = async (directory) => (await fs.readdir(directory, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile()).map((entry) => path.relative(directory, path.join(entry.parentPath, entry.name))).sort();

test('the template list matches the folders and both projects teach the same application', async () => {
  const names = APPLICATION_TEMPLATES.map(({ value }) => value);
  assert.deepEqual((await fs.readdir(templates)).sort(), names);
  assert.deepEqual(names, ['react', 'vue']);
  const pageFiles = ['README.md', 'package.json', 'tsconfig.frontend.json', 'vite.config.ts',
    'src/frontend/index.html', 'src/frontend/main.ts', 'src/frontend/main.tsx', 'src/frontend/App.vue', 'src/frontend/App.tsx'];
  const shared = async (name) => (await files(path.join(templates, name))).filter((file) => !pageFiles.includes(file));
  const common = await shared('react');
  assert.deepEqual(await shared('vue'), common);
  for (const file of common) {
    const read = (name) => fs.readFile(path.join(templates, name, file), 'utf8');
    assert.equal(await read('react'), await read('vue'), file);
  }
});

for (const { value: template } of APPLICATION_TEMPLATES) {
  test(`${template}: create, reject wrong typed calls, then build and validate`, async (t) => {
    const cwd = await fs.mkdtemp(path.join(root, '.template-'));
    t.after(() => fs.rm(cwd, { recursive: true, force: true }));
    const project = path.join(cwd, 'my-app');
    const created = cli(cwd, 'create', 'my-app', '--template', template);
    assert.equal(created.status, 0, created.stderr);
    assert.match(created.stdout, /install:app.*\n.*dev:studio.*\n.*run dev /);
    const manifest = JSON.parse(await fs.readFile(path.join(project, 'application.json')));
    assert.equal(manifest.id, 'my-app');
    assert.equal(manifest.name, 'My App');
    const { scripts } = JSON.parse(await fs.readFile(path.join(project, 'package.json')));
    assert.equal(scripts.install, undefined);
    assert.equal(scripts['install:app'], 'autobyteus-app install');
    await assert.rejects(fs.access(path.join(project, 'node_modules')));
    for (const file of await files(project)) {
      assert.doesNotMatch(await fs.readFile(path.join(project, file), 'utf8'), /__(APPLICATION_NAME|APPLICATION_ID|PACKAGE_NAME)__/, file);
    }
    await fs.access(path.join(project, '.autobyteus/types/application-declarations.d.ts'));
    await fs.access(path.join(project, '.gitignore'));
    await fs.access(path.join(project, 'pnpm-workspace.yaml'));
    await linkStarterToolchain(project);

    const file = path.join(project, 'src/frontend', template === 'vue' ? 'App.vue' : 'App.tsx');
    const source = await fs.readFile(file, 'utf8');
    const broken = [source.replace("'startBrief', { topic", template === 'vue' ? "'startBrief', { wrong" : "'startBrief', { wrong: topic")];
    if (template === 'vue') broken.push(source.replace('brief.title', 'brief.id.toUpperCase()'));
    for (const mistake of broken) {
      await fs.writeFile(file, mistake);
      for (const command of ['typecheck', 'pack']) {
        const result = cli(project, command);
        assert.equal(result.status, 1, result.stdout + result.stderr);
        assert.match(result.stdout + result.stderr, /App\.(tsx|vue)\(\d+,\d+\): error TS/);
      }
      await assert.rejects(fs.access(path.join(project, 'dist/importable-package')));
    }
    await fs.writeFile(file, source);
    for (const args of [['typecheck'], ['pack'], ['validate', '--target', 'package']]) {
      const result = cli(project, ...args);
      assert.equal(result.status, 0, result.stdout + result.stderr);
    }
  });
}
