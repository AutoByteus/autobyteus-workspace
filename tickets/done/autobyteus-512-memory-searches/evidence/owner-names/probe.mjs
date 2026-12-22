// Read-only, prints counts only: the owner's name each non-empty semantic memory folder of this node gets from its definition's files.
// node probe.mjs <memory dir> <definition root (holds agents/, agent-teams/)>...
import fs from "node:fs"; import path from "node:path";
const [memory, ...roots] = process.argv.slice(2);
const dirs = (d) => { try { return fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory() || e.isSymbolicLink()).map((e) => e.name); } catch { return []; } };
const nameIn = (f) => { try { return fs.readFileSync(f, "utf8").match(/^name:\s*["']?(.*?)["']?\s*$/m)?.[1] ?? null; } catch { return null; } };
const owners = new Map(); const add = (id, owner) => owner && !owners.has(id) && owners.set(id, owner);
for (const r of roots) { for (const a of dirs(path.join(r, "agents"))) add(a, nameIn(path.join(r, "agents", a, "agent.md")));
  for (const t of dirs(path.join(r, "agent-teams"))) { const T = path.join(r, "agent-teams", t), team = nameIn(path.join(T, "team.md")); for (const a of dirs(path.join(T, "agents"))) { const n = nameIn(path.join(T, "agents", a, "agent.md")); add(`team-local-agent:${t}:${a}`, n && `${n} (${team ?? t})`); } } }
const md = (d) => fs.readdirSync(d, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? md(path.join(d, e.name)) : e.isFile() && e.name.endsWith(".md") ? 1 : 0), 0);
const form = { "Name (Team)": 0, Name: 0, "no definition in these roots": 0 }; let named = 0, all = 0; for (const f of fs.readdirSync(path.join(memory, "semantic"))) { const n = md(path.join(memory, "semantic", f)); if (!n) continue; all++; const id = decodeURIComponent(f), o = owners.get(id); if (o) named++; form[!o ? "no definition in these roots" : id.startsWith("team-local-agent:") ? "Name (Team)" : "Name"]++; }
console.log(JSON.stringify(form)); const v = [...owners.values()]; console.log(`${named} of ${all} folders named; ${v.length} definitions read, ${v.length - new Set(v).size} share the whole owner text with another`);
