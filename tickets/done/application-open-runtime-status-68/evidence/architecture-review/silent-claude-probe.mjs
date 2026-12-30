// Does Claude's model list end by itself when the CLI never answers? (AR-001) The real Agent SDK, a scripted `claude`
// that only sleeps, no account. Run from autobyteus-server-ts with Node 22 in a clean environment:
//   env -i HOME=<empty temp folder> PATH=<node 22 bin>:/usr/bin:/bin node ../tickets/in-progress/application-open-runtime-status-68/evidence/architecture-review/silent-claude-probe.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const { query } = await import(pathToFileURL(path.resolve('node_modules/@anthropic-ai/claude-agent-sdk/sdk.mjs')).href);
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'silent-claude-'));
const cli = path.join(temp, 'claude'); fs.writeFileSync(cli, '#!/bin/sh\nexec sleep 600\n', { mode: 0o755 });
const started = Date.now(); const after = () => `${((Date.now() - started) / 1000).toFixed(0)} s`;
async function* idle() { await new Promise(() => {}); }
const control = query({ prompt: idle(), options: { permissionMode: 'plan', cwd: temp, pathToClaudeCodeExecutable: cli, settingSources: [], env: { HOME: temp, PATH: '/usr/bin:/bin' } } });
control.supportedModels().then(() => console.log('answered', after()), (error) => console.log('rejected', after(), error.message));
setTimeout(() => { console.log('still waiting after', after()); control.close?.(); fs.rmSync(temp, { recursive: true, force: true }); process.exit(); }, 300_000);
