import { build } from '/tmp/ab810/proto/node_modules/esbuild/lib/main.js';
import fs from 'node:fs/promises'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const entry = process.argv[2];
const out = await build({ entryPoints: [entry], bundle: true, platform: 'node', format: 'esm', write: false, packages: 'external', logLevel: 'silent' });
const code = out.outputFiles[0].text;
try { const m = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`); console.log('data-url OK', JSON.stringify(m.default)); } catch (e) { console.log('data-url FAIL', e.code, e.message.split('\n')[0]); }
const tmp = path.join(path.dirname(entry), `.autobyteus-app.config.${process.pid}.mjs`);
await fs.writeFile(tmp, code);
try { const m = await import(pathToFileURL(tmp).href); console.log('temp-file OK', JSON.stringify(m.default)); } finally { await fs.rm(tmp); }
