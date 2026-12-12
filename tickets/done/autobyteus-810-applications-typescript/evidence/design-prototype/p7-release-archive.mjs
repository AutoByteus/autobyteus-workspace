// Prototype of `autobyteus-app release`: archive the pack output in the C-2 layout, then unpack it with the server's rule.
import { create, extract } from 'tar';
import fs from 'node:fs/promises'; import path from 'node:path'; import crypto from 'node:crypto';
const [packageRoot, outFile, unpackDir] = process.argv.slice(2);
const entries = (await fs.readdir(packageRoot)).sort();
await create({ gzip: true, file: outFile, cwd: packageRoot, portable: true, noMtime: false, follow: false }, entries);
const bytes = await fs.readFile(outFile);
console.log('file', path.basename(outFile), bytes.length, 'bytes; sha256', crypto.createHash('sha256').update(bytes).digest('hex'));
// The server's unpack (src/distribution/package-archive.ts), copied: refuse links, devices, absolute and .. paths.
const isSafe = (p) => { const n = p.replace(/\\/g, '/'); return Boolean(n) && !n.startsWith('/') && !/^[a-zA-Z]:/.test(n) && !n.split('/').some((x) => x === '..'); };
let refused = null; const seen = [];
await fs.rm(unpackDir, { recursive: true, force: true }); await fs.mkdir(unpackDir, { recursive: true });
await extract({ file: outFile, cwd: unpackDir, strict: true, filter: (p, e) => { seen.push(`${e.type} ${p}`); if (!isSafe(p) || (e.type !== 'File' && e.type !== 'Directory')) { refused ??= p; return false; } return true; } });
console.log('refused', refused); console.log(seen.slice(0, 8).join('\n'));
const apps = await fs.readdir(path.join(unpackDir, 'applications'));
console.log('applications/', apps);
