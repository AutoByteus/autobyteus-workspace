import { DatabaseSync } from 'node:sqlite';
const [,, path, count, timeout] = process.argv;
let ok = 0, busy = 0, maxWait = 0;
for (let i = 0; i < Number(count); i++) {
  const t0 = Date.now();
  const write = i % 2 === 1;
  const db = new DatabaseSync(path, { timeout: Number(timeout), readOnly: !write });
  try {
    if (write) { db.exec('BEGIN IMMEDIATE'); db.prepare('INSERT OR REPLACE INTO config(k,v) VALUES (?,?)').run('k', String(i)); db.exec('COMMIT'); }
    else db.prepare('SELECT * FROM config').all();
    ok++;
  } catch (e) { if (/locked|busy/i.test(e.message)) busy++; else throw e; try { db.exec('ROLLBACK') } catch {} }
  finally { db.close(); }
  maxWait = Math.max(maxWait, Date.now() - t0);
  const t = Date.now() + 20; while (Date.now() < t) {}
}
console.log(JSON.stringify({ role: 'command', timeout: Number(timeout), ops: Number(count), ok, busy, maxWaitMs: maxWait }));
