// Tests of the path policy, the package inventory and the import resolver (autobyteus-98). The inventory is built from
// tree entries and manifest texts only, so no repository is needed here.
// Run: node --test scripts/module-cycles/*.test.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { REQUIRED_ROOTS, buildInventory, createResolver, isCheckInput, isManifestPath, isSourceCandidate } from './source-index.mjs';
import { scaffoldTree } from './test-support.mjs';

function inventoryOf(tree) {
  return buildInventory(tree.entries, (manifests) => new Map(manifests.map((m) => [m.path, tree.texts.get(m.path)])));
}
const without = (tree, predicate) => {
  tree.entries = tree.entries.filter((e) => !predicate(e.path));
  return tree;
};

test('path policy: sources are sources, and tests, declarations, configuration, tooling and tickets are not', () => {
  for (const path of ['autobyteus-ts/src/a.ts', 'autobyteus-web/pages/a.vue', 'applications/computer-desk/src/ui/a.tsx', 'autobyteus-server-ts/src/x/y.mjs']) assert.equal(isSourceCandidate(path), true, path);
  for (const path of [
    'autobyteus-ts/src/a.d.ts', 'autobyteus-ts/src/a.test.ts', 'autobyteus-ts/src/a.spec.ts', 'autobyteus-ts/tests/a.ts', 'autobyteus-web/nuxt.config.ts',
    'autobyteus-web/codegen.ts', 'autobyteus-web/scripts/a.ts', 'autobyteus-ts/src/__mocks__/a.ts', 'docs/a.ts', 'tickets/a/b.ts', 'autobyteus-ts/dist/a.js',
    'autobyteus-ts/src/a.md', 'scripts/module-cycles/check.mjs',
  ]) assert.equal(isSourceCandidate(path), false, path);
});

test('path policy: manifests, and the check inputs that include them, tracked assets and sources', () => {
  assert.equal(isManifestPath('package.json'), true);
  assert.equal(isManifestPath('autobyteus-ts/package.json'), true);
  for (const path of ['tickets/x/package.json', 'autobyteus-web/node_modules/p/package.json', 'autobyteus-ts/fixtures/p/package.json', 'autobyteus-ts/dist/package.json', 'autobyteus-ts/package.jsonc']) assert.equal(isManifestPath(path), false, path);
  assert.equal(isCheckInput('autobyteus-ts/src/a.ts'), true);
  assert.equal(isCheckInput('autobyteus-ts/src/a.css'), true);
  assert.equal(isCheckInput('autobyteus-ts/package.json'), true);
  assert.equal(isCheckInput('autobyteus-ts/src/a.test.ts'), false);
  assert.equal(isCheckInput('docs/design.md'), false);
  assert.equal(isCheckInput('pnpm-lock.yaml'), false);
  for (const path of ['autobyteus-web/dist/app.json', 'applications/brief-studio/dist/index.html', 'autobyteus-web/.nuxt/types.json', 'autobyteus-ts/node_modules/x/a.css', 'autobyteus-ts/dist/a.js']) assert.equal(isCheckInput(path), false, path);
  assert.equal(isCheckInput('autobyteus-web/build/icons/app.png'), true);
});

test('the inventory of the required scopes: 16 scopes, each with its file, and package names by manifest', () => {
  const tree = scaffoldTree();
  const inventory = inventoryOf(tree);
  assert.deepEqual([...inventory.roots.keys()].sort(), [...REQUIRED_ROOTS].sort());
  assert.equal(inventory.sources.length, 16);
  assert.equal(inventory.packages.size, 15); // the starter has no manifest
  assert.equal(inventory.roots.get('autobyteus-web').packageDir, 'autobyteus-web');
  assert.equal(inventory.roots.get('autobyteus-ts/src').packageDir, 'autobyteus-ts');
});

test('the deepest scope owns a file: a nested template package, the web internal marker and a file outside every scope', () => {
  const tree = scaffoldTree();
  for (const name of ['basic', 'react', 'vue']) {
    tree.add(`autobyteus-application-devkit/templates/${name}/package.json`, JSON.stringify({ name: '__PACKAGE_NAME__' }));
    tree.add(`autobyteus-application-devkit/templates/${name}/src/backend/a.ts`);
  }
  tree.add('autobyteus-application-devkit/src/templates/a.ts');
  tree.add('autobyteus-web/modules/electron/package.json', JSON.stringify({ name: 'electron-marker' }));
  tree.add('autobyteus-web/modules/electron/main.ts');
  tree.add('autobyteus-ts/other/outside.ts');
  const inventory = inventoryOf(tree);
  assert.equal(inventory.packages.has('__PACKAGE_NAME__'), false);
  for (const name of ['basic', 'react', 'vue']) {
    const root = `autobyteus-application-devkit/templates/${name}/src`;
    assert.equal(inventory.fileRoot.get(`${root}/backend/a.ts`), root);
  }
  assert.equal(inventory.fileRoot.get('autobyteus-application-devkit/src/templates/a.ts'), 'autobyteus-application-devkit/src');
  assert.equal(inventory.fileRoot.get('autobyteus-web/modules/electron/main.ts'), 'autobyteus-web');
  assert.equal(inventory.fileRoot.has('autobyteus-ts/other/outside.ts'), false);
  assert.equal(inventory.packages.has('electron-marker'), false);
});

test('the root package.json is the runner and owns no scope; ignored manifests and tests do not count', () => {
  const tree = scaffoldTree();
  tree.add('package.json', JSON.stringify({ name: 'runner' }));
  tree.add('tickets/in-progress/x/package.json', '{ not json');
  tree.add('autobyteus-ts/fixtures/pkg/package.json', '');
  tree.add('autobyteus-ts/src/a.test.ts');
  const inventory = inventoryOf(tree);
  assert.equal(inventory.roots.size, 16);
  assert.equal(inventory.packages.has('runner'), false);
  assert.equal(inventory.fileRoot.has('autobyteus-ts/src/a.test.ts'), false);
});

test('a manifest no reviewed rule classifies stops the check instead of being skipped', () => {
  const tree = scaffoldTree();
  tree.add('autobyteus-web/packages/extra/package.json', JSON.stringify({ name: 'extra' }));
  assert.throws(() => inventoryOf(tree), /autobyteus-web\/packages\/extra\/package\.json: no reviewed rule classifies/);
  const starter = scaffoldTree();
  starter.add('autobyteus-server-ts/docker/starter/package.json', JSON.stringify({ name: 'starter' }));
  assert.throws(() => inventoryOf(starter), /no reviewed rule classifies/);
});

test('bad manifests: empty, invalid JSON, not an object, non-string name, duplicate name, not a regular file', () => {
  const edit = (path, text) => { const tree = scaffoldTree(); tree.texts.set(path, text); return tree; };
  const path = 'autobyteus-ts/package.json';
  assert.throws(() => inventoryOf(edit(path, '  ')), /autobyteus-ts\/package\.json: the package manifest is empty/);
  assert.throws(() => inventoryOf(edit(path, '{ nope')), /is not valid JSON/);
  assert.throws(() => inventoryOf(edit(path, '[1]')), /is not an object/);
  assert.throws(() => inventoryOf(edit(path, '{"name": 4}')), /name is not a string/);
  const duplicate = scaffoldTree();
  duplicate.texts.set(path, JSON.stringify({ name: 'fixture-0' }));
  assert.throws(() => inventoryOf(duplicate), /already used by/);
  const link = scaffoldTree();
  link.entries.find((e) => e.path === path).mode = '120000';
  assert.throws(() => inventoryOf(link), /must be a regular file \(mode 120000\)/);
});

test('a source symlink or submodule in a scope stops the check', () => {
  const symlink = scaffoldTree();
  symlink.add('autobyteus-ts/src/link.ts', undefined, '120000');
  assert.throws(() => inventoryOf(symlink), /autobyteus-ts\/src\/link\.ts: a source file must be a regular file/);
  const module = scaffoldTree();
  module.add('autobyteus-ts/src/sub.ts', undefined, '160000');
  assert.throws(() => inventoryOf(module), /must be a regular file/);
});

test('a missing required scope is a coverage error; a scope without sources is another; there is no silent switch of owner', () => {
  const manifestGone = without(scaffoldTree(), (p) => p === 'autobyteus-ts/package.json');
  assert.throws(() => inventoryOf(manifestGone), /the required scope autobyteus-ts\/src is missing/);
  const sourcesGone = without(scaffoldTree(), (p) => p.startsWith('autobyteus-ts/src/'));
  assert.throws(() => inventoryOf(sourcesGone), /the scope autobyteus-ts\/src \(from autobyteus-ts\/package\.json\) has no source files/);
  const starterGone = without(scaffoldTree(), (p) => p.startsWith('autobyteus-server-ts/docker/starter'));
  assert.throws(() => inventoryOf(starterGone), /autobyteus-server-ts\/docker\/starter \(from a reviewed rule\) has no source files/);
});

test('a new package with a reviewed layout becomes a scope without a rule change', () => {
  const tree = scaffoldTree();
  tree.add('autobyteus-new-thing/package.json', JSON.stringify({ name: '@autobyteus/new-thing' }));
  tree.add('autobyteus-new-thing/src/index.ts');
  const inventory = inventoryOf(tree);
  assert.equal(inventory.roots.size, 17);
  assert.equal(inventory.packages.get('@autobyteus/new-thing'), 'autobyteus-new-thing');
  const empty = scaffoldTree();
  empty.add('autobyteus-new-thing/package.json', JSON.stringify({ name: '@autobyteus/new-thing' }));
  assert.throws(() => inventoryOf(empty), /autobyteus-new-thing\/src \(from autobyteus-new-thing\/package\.json\) has no source files/);
});

function resolverOf(extra = () => {}) {
  const tree = scaffoldTree();
  tree.add('autobyteus-ts/src/a/one.ts');
  tree.add('autobyteus-ts/src/a/two.ts');
  tree.add('autobyteus-ts/src/a/sub/index.ts');
  tree.add('autobyteus-ts/src/a/view.vue');
  tree.add('autobyteus-ts/src/a/ext.mts');
  tree.add('autobyteus-ts/src/a/data.json');
  tree.add('autobyteus-ts/src/a/style.css');
  tree.add('autobyteus-web/components/Foo.vue');
  tree.add('autobyteus-web/utils/index.ts');
  tree.add('autobyteus-web/stores/store.ts');
  tree.add('autobyteus-web/assets/app.css');
  tree.add('autobyteus-server-ts/src/b.ts');
  tree.texts.set('autobyteus-ts/package.json', JSON.stringify({ name: '@autobyteus/core' }));
  tree.texts.set('autobyteus-server-ts/package.json', JSON.stringify({ name: '@autobyteus/core-server' }));
  extra(tree);
  return createResolver(inventoryOf(tree));
}

test('resolver: relative paths, the .js counterpart of a .ts file, directory indexes, extensions, queries and hashes', () => {
  const { resolve } = resolverOf();
  const importer = 'autobyteus-ts/src/a/one.ts';
  assert.deepEqual(resolve(importer, './two'), { type: 'file', file: 'autobyteus-ts/src/a/two.ts', root: 'autobyteus-ts/src' });
  assert.equal(resolve(importer, './two.js').file, 'autobyteus-ts/src/a/two.ts');
  assert.equal(resolve(importer, './ext.mjs').file, 'autobyteus-ts/src/a/ext.mts');
  assert.equal(resolve(importer, './sub').file, 'autobyteus-ts/src/a/sub/index.ts');
  assert.equal(resolve(importer, './sub/').file, 'autobyteus-ts/src/a/sub/index.ts');
  assert.equal(resolve(importer, './view.vue?vue&type=script').file, 'autobyteus-ts/src/a/view.vue');
  assert.equal(resolve(importer, './two#hash').file, 'autobyteus-ts/src/a/two.ts');
  assert.equal(resolve(importer, '../a/one').file, 'autobyteus-ts/src/a/one.ts');
  assert.equal(resolve(importer, '..').file, 'autobyteus-ts/src/index.ts');
});

test('resolver: a relative import into another scope resolves to that scope, and a missing local file is a coverage error', () => {
  const { resolve } = resolverOf();
  assert.deepEqual(resolve('autobyteus-ts/src/a/one.ts', '../../../autobyteus-server-ts/src/b'), { type: 'file', file: 'autobyteus-server-ts/src/b.ts', root: 'autobyteus-server-ts/src' });
  assert.throws(() => resolve('autobyteus-ts/src/a/one.ts', './missing'), /unresolved local import '\.\/missing': no tracked source or asset at autobyteus-ts\/src\/a\/missing/);
  assert.throws(() => resolve('autobyteus-ts/src/a/one.ts', './two.test'), /unresolved local import/);
});

test('resolver: a tracked asset resolves as an asset, never as code, and an unresolved asset is an error', () => {
  const { resolve } = resolverOf();
  assert.deepEqual(resolve('autobyteus-ts/src/a/one.ts', './data.json'), { type: 'asset', path: 'autobyteus-ts/src/a/data.json' });
  assert.deepEqual(resolve('autobyteus-ts/src/a/one.ts', './style.css?inline'), { type: 'asset', path: 'autobyteus-ts/src/a/style.css' });
  assert.throws(() => resolve('autobyteus-ts/src/a/one.ts', './absent.json'), /unresolved local import/);
});

test('resolver: the web aliases apply to the web scope only; elsewhere an alias stops the check instead of leaving the graph', () => {
  const { resolve } = resolverOf();
  const web = 'autobyteus-web/stores/store.ts';
  assert.equal(resolve(web, '~/components/Foo.vue').file, 'autobyteus-web/components/Foo.vue');
  assert.equal(resolve(web, '@/utils').file, 'autobyteus-web/utils/index.ts');
  assert.equal(resolve(web, '~~/utils').file, 'autobyteus-web/utils/index.ts');
  assert.equal(resolve(web, '@@/utils/index').file, 'autobyteus-web/utils/index.ts');
  assert.deepEqual(resolve(web, '~/assets/app.css'), { type: 'asset', path: 'autobyteus-web/assets/app.css' });
  for (const alias of ['~/utils', '~~/utils', '@/utils', '@@/utils']) {
    assert.throws(() => resolve('autobyteus-ts/src/a/one.ts', alias), new RegExp(`unsupported alias '${alias}' outside autobyteus-web: a new alias convention needs a reviewed update of scripts/module-cycles/source-index\\.mjs`), alias);
  }
  assert.deepEqual(resolve('autobyteus-ts/src/a/one.ts', '@scope/pkg'), { type: 'external' }); // a scoped npm name is not an alias
  assert.throws(() => resolve(web, '~/nowhere'), /unresolved local import/);
});

test('resolver: a bare package name or subpath is a package direction (the longest name wins); anything else is external', () => {
  const { resolve } = resolverOf();
  const importer = 'autobyteus-web/stores/store.ts';
  assert.deepEqual(resolve(importer, '@autobyteus/core'), { type: 'package', package: 'autobyteus-ts' });
  assert.deepEqual(resolve(importer, '@autobyteus/core/utils/deep'), { type: 'package', package: 'autobyteus-ts' });
  assert.deepEqual(resolve(importer, '@autobyteus/core-server'), { type: 'package', package: 'autobyteus-server-ts' });
  assert.deepEqual(resolve(importer, '@autobyteus/core-servers'), { type: 'external' });
  assert.deepEqual(resolve(importer, 'vue'), { type: 'external' });
  assert.deepEqual(resolve(importer, 'node:fs'), { type: 'external' });
  assert.deepEqual(resolve(importer, '#internal/thing'), { type: 'external' });
});
