import { build } from '/tmp/ab810/proto/node_modules/esbuild/lib/main.js';
const out = await build({ entryPoints: [process.argv[2]], bundle: true, platform: 'node', format: 'esm', write: false, packages: 'external', logLevel: 'silent' });
const mod = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].text).toString('base64')}`);
console.log(JSON.stringify(mod.default));
