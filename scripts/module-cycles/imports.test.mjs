// Tests of the syntax owner (autobyteus-98): what counts as an import, how it is tagged T/V/D, how computed targets are kept,
// and how a literal resolves. They use the parsers autobyteus-web/package.json declares, so they need `pnpm install`.
// Run: node --test scripts/module-cycles/*.test.mjs
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { createImportReader, loadParsers, parseSource, resolveImports } from './imports.mjs';

const toolRoot = fileURLToPath(new URL('../../', import.meta.url));
const parsers = loadParsers(toolRoot);
const kindsOf = (text, path = 'x.ts') => parseSource(parsers, path, text).occurrences.map((o) => `${o.kind}:${o.specifier}`);

test('the parsers are the ones autobyteus-web declares', () => {
  assert.match(parsers.identity, /^typescript \d+\.\d+\.\d+, vue compiler-sfc \d+\.\d+\.\d+$/);
});

test('a missing parser package is a diagnostic that names the remedy, not a crash', (t) => {
  const bare = mkdtempSync(join(tmpdir(), 'module-cycles-bare-'));
  t.after(() => rmSync(bare, { recursive: true, force: true }));
  assert.throws(() => loadParsers(bare), /cannot load the TypeScript and Vue parsers .*pnpm install --frozen-lockfile/);
});

test('static imports: a type-only declaration or only inline type bindings are T; everything else is V', () => {
  assert.deepEqual(kindsOf(`
    import a from 'a';
    import { b } from 'b';
    import * as c from 'c';
    import 'side-effect';
    import type { d } from 'd';
    import type e from 'e';
    import { type f, type g } from 'f';
    import { type h, i } from 'h';
    import j, { type k } from 'j';
    import {} from 'empty';
  `), ['V:a', 'V:b', 'V:c', 'V:side-effect', 'T:d', 'T:e', 'T:f', 'V:h', 'V:j', 'V:empty']);
});

test('re-exports follow the same rule; a plain export has no module', () => {
  assert.deepEqual(kindsOf(`
    export { a } from 'a';
    export * from 'b';
    export * as ns from 'c';
    export type { d } from 'd';
    export type * from 'e';
    export { type f } from 'f';
    export { g };
    export const h = 1;
  `), ['V:a', 'V:b', 'V:c', 'T:d', 'T:e', 'T:f']);
});

test('import-equals, import types, require and literal dynamic imports', () => {
  assert.deepEqual(kindsOf(`
    import fs = require('fs-like');
    import type ft = require('type-like');
    type A = import('type-node').B;
    const typed: typeof import('typeof-node') = null as never;
    const a = require('req');
    const b = await import('dyn');
    const c = await import(\`tpl\`);
    const d = x.require('not-a-require');
  `), ['V:fs-like', 'T:type-like', 'T:type-node', 'T:typeof-node', 'V:req', 'D:dyn', 'D:tpl']);
});

test('computed targets are review sites with a stable identity, and the expression text is never kept', () => {
  const secret = 'processSecretHandle';
  const first = parseSource(parsers, 'x.ts', `
    import(${secret});
    require(${secret});
    import(\`./a/\${name}\`);
    import(${secret});
  `);
  assert.deepEqual(first.occurrences, []);
  assert.deepEqual(first.computed.map((c) => [c.form, c.line]), [['import()', 2], ['require()', 3], ['import()', 4], ['import()', 5]]);
  assert.equal(first.computed[0].id, first.computed[3].id);
  assert.notEqual(first.computed[0].id, first.computed[2].id);
  assert.match(first.computed[0].id, /^[0-9a-f]{12}$/);
  assert.equal(JSON.stringify(first).includes(secret), false);
  assert.equal(parseSource(parsers, 'x.ts', 'import();').computed.length, 1);
});

test('comments and strings that look like imports are not imports', () => {
  assert.deepEqual(kindsOf(`
    // import a from 'a';
    /* import('b'); require('c'); */
    const s = "import d from 'd'";
    const t = \`require('e')\`;
    const re = /import\\s+f from 'f'/;
  `), []);
});

test('line numbers are those of the statement start, and tsx files parse', () => {
  const tsx = parseSource(parsers, 'x.tsx', `\nconst e = <div>{x}</div>;\n\nimport a from 'a';\n`);
  assert.deepEqual(tsx.occurrences, [{ line: 4, kind: 'V', specifier: 'a' }]);
  const multi = parseSource(parsers, 'x.ts', `import {\n  a,\n  b,\n} from 'a';\nrequire('b');`);
  assert.deepEqual(multi.occurrences.map((o) => o.line), [1, 5]);
});

test('a .vue file contributes its script and script-setup blocks, with their own line offsets, and nothing from the template', () => {
  const text = [
    '<template><div @click="import(\'tpl\')"/></template>',
    '<script lang="ts">',
    "import a from './a'",
    '</script>',
    '<script setup lang="ts">',
    "import type { B } from './b'",
    "const c = import('./c')",
    '</script>',
  ].join('\n');
  const result = parseSource(parsers, 'View.vue', text);
  assert.deepEqual(result.occurrences, [
    { line: 3, kind: 'V', specifier: './a' },
    { line: 6, kind: 'T', specifier: './b' },
    { line: 7, kind: 'D', specifier: './c' },
  ]);
});

test('a .vue file with only a template has no import, and unsupported or broken sources stop the check with their path', () => {
  assert.deepEqual(parseSource(parsers, 'T.vue', '<template><p/></template>'), { occurrences: [], computed: [] });
  assert.throws(() => parseSource(parsers, 'S.vue', '<script src="./x.ts"></script>'), /S\.vue: an external <script src> block is not supported/);
  assert.throws(() => parseSource(parsers, 'B.vue', '<template><div></template><script>1</script>'), /B\.vue: Vue syntax error/);
  assert.throws(() => parseSource(parsers, 'bad.ts', 'import { from ;'), /bad\.ts: syntax error/);
  assert.throws(() => parseSource(parsers, 'bad.vue', '<script lang="ts">const = ;</script>'), /bad\.vue: syntax error/);
});

test('the reader parses a blob once per script family and hands the same result to every revision', () => {
  const reader = createImportReader(parsers);
  assert.equal(reader.has('a/x.ts', 'oid1'), false);
  const first = reader.read('a/x.ts', 'oid1', "import a from './a';");
  assert.equal(reader.has('b/y.ts', 'oid1'), true); // the same blob under another name, same family
  assert.equal(reader.read('b/y.ts', 'oid1', 'this text is not parsed again'), first);
  assert.equal(reader.get('a/x.ts', 'oid1'), first);
  assert.equal(reader.has('a/x.vue', 'oid1'), false); // a different family reads the same bytes differently
});

test('resolution splits a file into files, packages and assets; externals vanish; a miss names the file and line', () => {
  const resolver = {
    resolve(importer, specifier) {
      if (specifier === './file') return { type: 'file', file: 'r/file.ts', root: 'r' };
      if (specifier === 'pkg') return { type: 'package', package: 'pkg-dir' };
      if (specifier === './a.css') return { type: 'asset', path: 'r/a.css' };
      if (specifier === './missing') throw new Error("unresolved local import './missing': no tracked source or asset at r/missing");
      return { type: 'external' };
    },
  };
  const syntax = { occurrences: [{ line: 1, kind: 'V', specifier: './file' }, { line: 2, kind: 'T', specifier: 'pkg' }, { line: 3, kind: 'V', specifier: './a.css' }, { line: 4, kind: 'V', specifier: 'vue' }], computed: [{ line: 9, form: 'import()', id: 'abc' }] };
  const resolved = resolveImports({ path: 'r/x.ts', root: 'r', syntax, resolver });
  assert.deepEqual(resolved.files, [{ line: 1, kind: 'V', target: 'r/file.ts', targetRoot: 'r' }]);
  assert.deepEqual(resolved.packages, [{ line: 2, kind: 'T', specifier: 'pkg', package: 'pkg-dir' }]);
  assert.deepEqual(resolved.assets, [{ line: 3, kind: 'V', target: 'r/a.css' }]);
  assert.deepEqual(resolved.computed, syntax.computed);
  assert.throws(() => resolveImports({ path: 'r/x.ts', root: 'r', syntax: { occurrences: [{ line: 7, kind: 'V', specifier: './missing' }], computed: [] }, resolver }), /^Error: r\/x\.ts:7: unresolved local import '\.\/missing'/);
});
