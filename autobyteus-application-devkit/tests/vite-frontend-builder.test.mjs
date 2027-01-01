import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { resolveApplicationDevkitConfig } from '../dist/index.js';
import { buildViteFrontend } from '../dist/package/vite-frontend-builder.js';
import { resolveApplicationProjectWatchPaths } from '../dist/development/application-project-watch.js';
import { resolveProjectTypeChecker } from '../dist/type-check/project-type-check.js';

test('a project chooses one builder; esbuild alone has entry fields', () => {
  const resolve = (frontend) => resolveApplicationDevkitConfig({ frontend }).frontend;
  assert.deepEqual(resolve({}), { builder: 'esbuild', entryPoint: 'app.ts', entryHtml: 'index.html' });
  assert.deepEqual(resolve({ builder: 'vite' }), { builder: 'vite' });
  assert.throws(() => resolve({ builder: 'webpack' }), /frontend.builder.*esbuild.*vite.*webpack/);
  for (const key of ['entryPoint', 'entryHtml']) {
    assert.throws(() => resolve({ builder: 'vite', [key]: 'app.ts' }), /belong to the esbuild builder/);
  }
});

test('missing config, missing Vite and missing declared vue-tsc say what to install', async (t) => {
  const projectRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'vite-check-'));
  t.after(() => fs.rm(projectRoot, { recursive: true, force: true }));
  const build = () => buildViteFrontend({ paths: { projectRoot }, sourceMaps: false });
  await assert.rejects(build(), /has no vite.config.ts/);
  await fs.writeFile(path.join(projectRoot, 'vite.config.mjs'), 'export default {}');
  await assert.rejects(build(), /Vite is not installed.*pnpm add -D vite/);
  await fs.writeFile(path.join(projectRoot, 'package.json'), '{"dependencies":{"vue-tsc":"*"}}');
  await assert.rejects(resolveProjectTypeChecker(projectRoot), /vue-tsc is not installed.*pnpm add -D vue-tsc/);
});

test('only Vite projects watch config candidates; Vite emits relative assets and inline maps for dev', async (t) => {
  const projectRoot = await fs.mkdtemp(path.join(fileURLToPath(new URL('../', import.meta.url)), '.vite-test-'));
  t.after(() => fs.rm(projectRoot, { recursive: true, force: true }));
  const paths = { projectRoot, sourceFrontendRoot: path.join(projectRoot, 'src'), generatedUiRoot: path.join(projectRoot, 'ui') };
  const watched = async () => (await resolveApplicationProjectWatchPaths(projectRoot)).filter((file) => file.includes('vite.config.'));
  assert.deepEqual(await watched(), []);
  await fs.writeFile(path.join(projectRoot, 'autobyteus-app.config.mjs'), 'export default { frontend: { builder: "vite" } }');
  assert.deepEqual((await watched()).map((file) => path.basename(file)), ['js', 'mjs', 'mts', 'ts'].map((ext) => 'vite.config.' + ext));
  await fs.writeFile(path.join(projectRoot, 'vite.config.mts'), 'export default {}');
  await fs.mkdir(paths.sourceFrontendRoot);
  await fs.writeFile(path.join(paths.sourceFrontendRoot, 'index.html'), '<script type="module" src="./page.ts"></script>');
  await fs.writeFile(path.join(paths.sourceFrontendRoot, 'page.ts'), 'console.log("hello");');
  for (const sourceMaps of [true, false]) {
    await buildViteFrontend({ paths, sourceMaps });
    const html = await fs.readFile(path.join(paths.generatedUiRoot, 'index.html'), 'utf8');
    const [, js] = html.match(/src="(\.\/assets\/[^"]+\.js)"/);
    assert.equal((await fs.readFile(path.join(paths.generatedUiRoot, js), 'utf8')).includes('sourceMappingURL=data:'), sourceMaps);
  }
});
