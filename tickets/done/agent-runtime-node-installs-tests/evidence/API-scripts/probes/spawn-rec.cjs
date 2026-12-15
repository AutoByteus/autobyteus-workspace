// API-08b preload: records every child process the vitest WORKER starts (function, file, first arguments); changes nothing else.
const cp = require("node:child_process");
const fs = require("node:fs");
const log = process.env.NODE_SPAWN_LOG;
const note = (fn, file, args) => {
  if (!log || !process.env.VITEST_POOL_ID) return;
  try { fs.appendFileSync(log, JSON.stringify({ fn, file: String(file), args: Array.isArray(args) ? args.slice(0, 3).map(String) : [], pid: process.pid }) + "\n"); } catch {}
};
for (const fn of ["spawn", "spawnSync", "execFile", "execFileSync", "fork"]) {
  const orig = cp[fn];
  cp[fn] = function (file, ...rest) { note(fn, file, Array.isArray(rest[0]) ? rest[0] : []); return orig.call(this, file, ...rest); };
}
for (const fn of ["exec", "execSync"]) {
  const orig = cp[fn];
  cp[fn] = function (command, ...rest) { note(fn, command, []); return orig.call(this, command, ...rest); };
}
