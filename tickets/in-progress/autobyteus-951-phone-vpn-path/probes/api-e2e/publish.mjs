// publish.mjs <folder holding catalog/ and keys> <extensions worktree> <old package|-> [new]: writes the signed test
// catalog. "old" lists the released 1.0.0 package exactly as the public catalog does; "new" packs this ticket's 1.1.0.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createPrivateKey, generateKeyPairSync, sign } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const [root, extensions, which, base] = process.argv.slice(2);
const dir = path.join(root, 'catalog');
await fs.mkdir(dir, { recursive: true });
const keyFile = path.join(root, 'catalog-private.pem');
try { await fs.access(keyFile); } catch {
  const keys = generateKeyPairSync('ed25519');
  await fs.writeFile(keyFile, keys.privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
  await fs.writeFile(path.join(root, 'catalog-public.pem'), keys.publicKey.export({ type: 'spki', format: 'pem' }));
}
let entry;
if (which === 'old') {
  const listed = JSON.parse(await fs.readFile(path.join(extensions, 'catalog.json'), 'utf8'))
    .extensions.find((item) => item.id === 'private-network-autobyteus' && item.version === '1.0.0');
  const file = 'private-network-autobyteus-1.0.0.tar.gz';
  await fs.copyFile(path.join(root, 'dl-ext100', file), path.join(dir, file));
  entry = { ...listed, packageUrl: `${base}/${file}` };
} else {
  const { packExtension } = await import(pathToFileURL(path.join(extensions, 'scripts', 'pack.mjs')).href);
  const { file, sha256, description } = await packExtension('private-network-autobyteus', { outDir: dir });
  entry = { ...description, packageUrl: `${base}/${path.basename(file)}`, sha256 };
}
const catalog = Buffer.from(JSON.stringify({ extensions: [entry] }));
await fs.writeFile(path.join(dir, 'extensions-catalog.json'), catalog);
await fs.writeFile(path.join(dir, 'extensions-catalog.json.sig'), Buffer.from(sign(null, catalog, createPrivateKey(await fs.readFile(keyFile))).toString('base64')));
console.log('published', entry.version, 'contract', entry.contractVersion, entry.sha256.slice(0, 16));
