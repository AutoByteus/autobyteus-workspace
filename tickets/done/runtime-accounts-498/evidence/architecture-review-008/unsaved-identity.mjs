// ARCH-REV-008, AR-019: the sign-in revision while accounts.json can't be saved. Run: node unsaved-identity.mjs ../data-contract-prototype/accounts-file-walk.mjs
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
const src = fs.readFileSync(process.argv[2], 'utf8').split("check('one account")[0]; const f = path.join(os.tmpdir(), 'arch8-walk.mjs'); fs.writeFileSync(f, src + '\nexport { fresh, claude };'); const { fresh, claude } = await import(f);
const s = fresh(); s.add('claude_agent_sdk', claude('a@x.example', 'P')); fs.writeFileSync(s.file, '{'); const k = 'grok_build'; const run = { accountId: 'default', signInRevision: 0 };
console.log('mode', s.mode(k), '| agent current before a reading:', s.isCurrent(k, run));
for (let i = 1; i <= 3; i++) { let saved = true; try { s.record(k, 'default', 'Logged in as a@x.example') } catch { saved = false } console.log(`reading ${i}: saved ${saved}, revision ${s.line(k, 'default').signInRevision}, agent still current ${s.isCurrent(k, run)}`) }
fs.rmSync(s.root, { recursive: true }); fs.rmSync(f)
