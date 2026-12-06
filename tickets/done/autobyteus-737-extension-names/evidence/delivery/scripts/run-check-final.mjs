// DEC-737-08 (autobyteus-737, AC-010): the repository's own checkCatalog on the scratch catalog (the prepared entry with
// the real SHA-256 of the locally packed 1.0.1), its fetch injected: the entry's release URL answers the packed file;
// every other URL goes to the real fetch. Usage: node run-check.mjs <scratch repo>
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const repo = path.resolve(process.argv[2]);
const { checkCatalog } = await import(pathToFileURL(path.join(repo, 'scripts', 'check-catalog.mjs')).href);
const RELEASE_URL = 'https://github.com/AutoByteus/autobyteus-extensions/releases/download/private-network-tailscale-v1.1.0/private-network-tailscale-1.1.0.tar.gz';
const packed = await fs.readFile(path.join(repo, 'dist', 'private-network-tailscale-1.1.0.tar.gz'));
const served = [];
const fetchUrl = async (url, init) => {
  if (url === RELEASE_URL) { served.push({ url, by: 'local packed file', bytes: packed.length }); return new Response(packed, { status: 200 }); }
  served.push({ url, by: 'real fetch' });
  return fetch(url, init);
};
try {
  const result = await checkCatalog(path.join(repo, 'catalog.json'), fetchUrl);
  console.log('checkCatalog: PASS', JSON.stringify(result ?? null).slice(0, 400));
} catch (error) {
  console.log('checkCatalog: FAIL', String(error?.message ?? error));
  process.exitCode = 1;
}
console.log('fetches', JSON.stringify(served));
