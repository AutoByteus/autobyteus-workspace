import { DatabaseSync } from 'node:sqlite';
const [,, path, ms, timeout] = process.argv;
const end = Date.now() + Number(ms); let n = 0, busy = 0;
while (Date.now() < end) {
  const db = new DatabaseSync(path, { timeout: Number(timeout) });   // per call, as ApplicationPlatformStateStore
  try { db.exec('BEGIN IMMEDIATE'); db.prepare('INSERT INTO journal(v) VALUES (?)').run('x'.repeat(200)); db.exec('COMMIT'); n++; }
  catch (e) { if (/locked|busy/i.test(e.message)) busy++; else throw e; try { db.exec('ROLLBACK') } catch {} }
  finally { db.close(); }
  const t = Date.now() + 2; while (Date.now() < t) {}                // a host appending events back to back
}
console.log(JSON.stringify({ role: 'host-writer', timeout: Number(timeout), commits: n, busy }));
