// Prototype for autobyteus-779 (design premise P-1, P-2): can one process write the test vault's
// secret_entries through node:sqlite while other processes hold read-only (readOnly + query_only)
// connections, as every worktree's test server does? Synthetic data only, in a temp folder.
// Usage: node editable-test-vault-write.mjs <migration.sql path>
import { DatabaseSync } from 'node:sqlite';
import { fork } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const role = process.argv[2];
if (role === 'reader') {
  // A separate process, like another worktree's test server: read-only, keeps its connection open.
  const db = new DatabaseSync(process.argv[3], { readOnly: true });
  db.exec('PRAGMA query_only=ON; PRAGMA busy_timeout=1000;');
  const read = () => db.prepare('SELECT secret_id, hex(ciphertext) AS c FROM secret_entries ORDER BY secret_id').all();
  process.send({ phase: 'before', rows: read() });
  process.on('message', (m) => {
    if (m === 'read-again') { process.send({ phase: 'after', rows: read() }); }
    if (m === 'try-write') {
      try { db.prepare("INSERT INTO secret_entries VALUES ('x', zeroblob(12), x'00', zeroblob(16))").run(); process.send({ phase: 'reader-write', ok: true }); }
      catch (e) { process.send({ phase: 'reader-write', ok: false, error: String(e.message) }); }
      db.close(); process.exit(0);
    }
  });
} else {
  const migration = fs.readFileSync(process.argv[2], 'utf8');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ab779-proto-'));
  const file = path.join(dir, 'test-vault.db');
  const setup = new DatabaseSync(file);
  setup.exec(migration);
  setup.prepare("INSERT INTO secret_entries VALUES ('provider.openai.api-key', zeroblob(12), x'01', zeroblob(16))").run();
  setup.close();

  const reader = fork(new URL(import.meta.url).pathname, ['reader', file]);
  const results = [];
  reader.on('message', (m) => {
    results.push(m);
    if (m.phase === 'before') {
      // The editable instance's writer: its own read-write connection, upsert as the Prisma repository does.
      const writer = new DatabaseSync(file);
      writer.exec('PRAGMA busy_timeout=5000;');
      const upsert = writer.prepare(`INSERT INTO secret_entries (secret_id, nonce, ciphertext, authentication_tag)
        VALUES (?, ?, ?, ?) ON CONFLICT(secret_id) DO UPDATE SET nonce = excluded.nonce,
        ciphertext = excluded.ciphertext, authentication_tag = excluded.authentication_tag`);
      upsert.run('provider.openai.api-key', Buffer.alloc(12, 7), Buffer.from([2, 2]), Buffer.alloc(16, 7)); // replace
      upsert.run('provider.mistral.api-key', Buffer.alloc(12, 8), Buffer.from([3]), Buffer.alloc(16, 8));   // add
      writer.close();
      const journal = fs.readdirSync(dir);
      results.push({ phase: 'files-after-write', files: journal });
      reader.send('read-again');
    } else if (m.phase === 'after') {
      reader.send('try-write');
    } else if (m.phase === 'reader-write') {
      console.log(JSON.stringify(results, null, 1));
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
}
