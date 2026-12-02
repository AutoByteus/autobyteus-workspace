// API-PC-07: read the kept upgrade data roots: both migrations' ledger rows, and the peers' shape before/after
// (field names and non-secret fields only; never a key, token, grant or credential).
import fs from "node:fs"; import path from "node:path"; import { DatabaseSync } from "node:sqlite";
const base = process.argv[2];
const SAFE = new Set(["nodeId", "name", "address", "relation", "paired", "machine", "account"]);
const ledger = (root) => { const db = new DatabaseSync(path.join(root, "db/production.db"), { readOnly: true });
  const cols = db.prepare("PRAGMA table_info(app_data_migration_records)").all().map((c) => c.name);
  const rows = db.prepare("SELECT * FROM app_data_migration_records").all();
  db.close();
  return { cols, rows: rows.filter((r) => /peers_to_node_keys|message_sender_marks/.test(JSON.stringify(r))).map((r) => Object.fromEntries(Object.entries(r).filter(([k]) => !/detail|report|summary|warning/i.test(k)))) };
};
const peers = (root) => { const f = path.join(root, "remote-collaboration/peers.json"); if (!fs.existsSync(f)) return null;
  const j = JSON.parse(fs.readFileSync(f, "utf8")); const list = Array.isArray(j) ? j : (j.peers ?? Object.values(j));
  return { topLevelKeys: Array.isArray(j) ? "(array)" : Object.keys(j), peers: (Array.isArray(list) ? list : []).map((p) => ({ fields: Object.keys(p).sort(), ...Object.fromEntries(Object.entries(p).filter(([k]) => SAFE.has(k))) })) };
};
const envKeys = (root) => { const f = path.join(root, ".env"); return fs.existsSync(f) ? fs.readFileSync(f, "utf8").split("\n").map((l) => l.split("=")[0]).filter(Boolean) : null; };
const out = {};
for (const n of ["alpha-released", "beta-released", "alpha", "beta"]) { const r = path.join(base, n); out[n] = { ledger: ledger(r), peers: peers(r), envKeys: envKeys(r) }; }
console.log(JSON.stringify(out, null, 1));
