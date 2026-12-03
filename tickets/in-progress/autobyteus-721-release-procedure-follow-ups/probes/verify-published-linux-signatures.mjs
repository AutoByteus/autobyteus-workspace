#!/usr/bin/env node
// autobyteus-721 probe (read-only, public data only): for each given release tag, verify both
// published Linux AppImage release records against the repository's public key
// (DESKTOP_RELEASE_PUBLIC_KEY), and compare each signed record's size and sha256 with the AppImage
// asset GitHub lists. Downloads only the small .release.json/.sig assets into memory. No key, secret or
// environment value is read; nothing is written.
// Usage: node verify-published-linux-signatures.mjs <worktree> v1.5.14-beta.6 v1.5.14-beta.7 ...
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';

const [worktree, ...tags] = process.argv.slice(2);
const { verifyRecord } = await import(pathToFileURL(join(worktree, 'scripts/desktop-package/release-record.mjs')).href);
const base = 'repos/AutoByteus/autobyteus-workspace';
function gh(args, binary = false) {
  const r = spawnSync('gh', args, { encoding: binary ? 'buffer' : 'utf8', maxBuffer: 2 ** 24 });
  if (r.status !== 0) throw Error('gh failed: ' + args.join(' '));
  return r.stdout;
}
const pem = JSON.parse(gh(['api', base + '/actions/variables/DESKTOP_RELEASE_PUBLIC_KEY'])).value;
let failures = 0;
for (const tag of tags) {
  const version = tag.slice(1);
  const release = JSON.parse(gh(['api', base + '/releases/tags/' + tag]));
  for (const arch of ['x64', 'arm64']) {
    const image = 'AutoByteus_personal_linux-' + arch + '-' + version + '.AppImage';
    const find = (name) => release.assets.find((a) => a.name === name);
    const [img, rec, sig] = [find(image), find(image + '.release.json'), find(image + '.release.json.sig')];
    let line;
    try {
      if (!img || !rec || !sig) throw Error('missing asset');
      const bytes = gh(['api', '-H', 'Accept: application/octet-stream', base + '/releases/assets/' + rec.id], true);
      const signature = gh(['api', '-H', 'Accept: application/octet-stream', base + '/releases/assets/' + sig.id], true);
      const r = verifyRecord(bytes, signature.toString('latin1'), pem);
      const okVersion = r.version === version && r.arch === arch;
      const okImage = r.size === img.size && 'sha256:' + r.sha256 === img.digest;
      line = (okVersion && okImage ? 'OK  ' : 'FAIL') + ' signature verified; version/arch ' + (okVersion ? 'match' : 'MISMATCH') +
        '; record size+sha256 vs AppImage asset ' + (okImage ? 'match' : 'MISMATCH (' + img.digest + ')');
      if (!(okVersion && okImage)) failures++;
    } catch (e) { failures++; line = 'FAIL ' + e.message; }
    console.log(tag + ' linux-' + arch + ': ' + line);
  }
}
console.log(failures === 0 ? 'ALL VERIFIED' : failures + ' FAILURE(S)');
process.exitCode = failures === 0 ? 0 : 1;
