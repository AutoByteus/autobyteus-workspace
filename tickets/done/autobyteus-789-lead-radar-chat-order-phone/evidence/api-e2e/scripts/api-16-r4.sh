#!/bin/bash
# SR-013. From the AutoByteus worktree with the four packages built at IR-005.
# Use the same fresh-install and release procedure as API-REV-003. The only modified manifest is a scratch copy.
set -euo pipefail
R=/private/tmp/api789
mkdir -p "$R"/{home,tmp,sdk/packed}
run(){ env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" LANG=en_US.UTF-8 COPYFILE_DISABLE=1 "$@"; }
for p in sdk-contracts frontend-sdk backend-sdk devkit; do
  run pnpm -C "autobyteus-application-$p" pack --pack-destination "$R/sdk/packed" > "$R/pack-$p.log"
done
bash "$(dirname "$0")/api-16-r3.sh" after-pack
cd "$R/lr-fresh"
run node --input-type=module <<'JS'
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const root = resolve('node_modules/@autobyteus/application-frontend-sdk');
const subpath = '@autobyteus/application-frontend-sdk/agent-chat';
const entry = JSON.parse(fs.readFileSync(root+'/package.json','utf8')).exports['./agent-chat'];
assert.deepEqual(entry, {import:'./dist/agent-chat/index.js',types:'./dist/agent-chat/index.d.ts'});
for (const suffix of ['.js', '.d.ts']) {
  assert.ok(fs.statSync(root+'/dist/agent-chat/index'+suffix).isFile());
  assert.equal(fs.existsSync(root+'/dist/agent-chat'+suffix),false);
}
assert.equal(import.meta.resolve(subpath),pathToFileURL(resolve(root,entry.import)).href);
const { mountAgentChat } = await import(subpath);
assert.equal(typeof mountAgentChat,'function');
console.log('Packed SDK public import:',subpath,JSON.stringify(entry),typeof mountAgentChat,'flat entries absent');
for (const page of ['app.ts','search-chat.ts']) {
  const sources = fs.readFileSync('src/frontend/'+page,'utf8').split('\n').filter(l=>l.includes(subpath));
  assert.equal(sources.length,1);
  console.log(page,sources[0]);
}
const dir = 'dist/importable-package/applications/lead-radar/ui';
const files = fs.readdirSync(dir,{recursive:true}).filter(f=>f.endsWith('.js')&&fs.readFileSync(dir+'/'+f,'utf8').includes('abc-panel'));
assert.ok(files.length);
console.log('Bundled panel (abc-panel) in:',files);
JS
