import fs from 'node:fs'; import path from 'node:path'; import { randomUUID } from 'node:crypto'; import os from 'node:os';
const src = fs.readFileSync(process.argv[2], 'utf8').split("check('one account")[0]; // the prototype's own classes, its cases left out
const f = path.join(os.tmpdir(), 'arch7-walk.mjs'); fs.writeFileSync(f, src + '\nexport { fresh, claude };'); const { fresh, claude } = await import(f);
const s = fresh(), k = 'claude_agent_sdk', X = randomUUID();
s.save(k, { activeAccountId: 'default', accounts: [{ id: 'default', identityId: X }] }); // first process start, on a@: nothing reported yet; its turn fails, stamped X
s.record(k, 'default', { loggedIn: false });                    // the page: signed out
s.record(k, 'default', claude('b@x.example', 'P'));             // he signed in as b@ in his own terminal; first signed-in reading
s.add(k, claude('a@x.example', 'P'));                           // he adds a@
console.log('the card of the turn that failed on a@x.example names:', s.card(k, X)); fs.rmSync(s.root, { recursive: true }); fs.rmSync(f);
