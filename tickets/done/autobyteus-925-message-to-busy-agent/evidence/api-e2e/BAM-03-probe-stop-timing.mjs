// TEMPORARY probe: state of the moved command's shell when the stop call collects ends, and when the end is recorded.
import { pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const [ts, count] = process.argv.slice(2);
const { runBash } = await import(pathToFileURL(path.join(ts, "dist/tools/terminal/tools/run-bash.js")));
const { getBackgroundManager } = await import(pathToFileURL(path.join(ts, "dist/tools/terminal/background-process-context.js")));
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "stop-why-"));
const ps = (pid) => { try { return execFileSync("ps", ["-ww", "-o", "stat=,command=", "-p", String(pid)], { encoding: "utf8" }).trim().replace(/\s+/g, " ").slice(0, 90); } catch { return "gone"; } };
const rows = [];
for (let i = 0; i < Number(count); i++) {
  const context = { agentId: `probe-why-${i}`, workspaceRootPath: cwd };
  const command = `'${process.execPath}' -e 'setInterval(() => console.log("tick"), 100)'`;
  const moved = await runBash(context, command, null, 30, false,
    { foregroundCommands: { holdsNextCommand: false, running: (move) => { const t = setTimeout(move, 400); return () => clearTimeout(t); } } });
  const manager = getBackgroundManager(context);
  const record = manager.tasks.get(moved.pid);
  const collect = manager.takeEndsSince.bind(manager);
  let atCollect;
  manager.takeEndsSince = async (mark) => { let alive = true; try { process.kill(record.watchedPid, 0); } catch { alive = false; } atCollect = { recorded: !!record.end, shellPidExists: alive }; return collect(mark); };
  const stopped = await runBash(context, `kill -- -${moved.pid}`);
  const returnedAt = Date.now();
  while (!record.end && Date.now() - returnedAt < 3000) await new Promise((r) => setTimeout(r, 2));
  rows.push({ i, inResult: !!stopped.backgroundTasksEnded?.length, atCollect, recordedAfterReturnMs: Date.now() - returnedAt });
  await manager.stopAllForRunEnd();
}
const missing = rows.filter((r) => !r.inResult);
const late = missing.map((r) => r.recordedAfterReturnMs).sort((a, b) => a - b);
console.log(JSON.stringify({ runs: rows.length, missing: missing.length,
  missingWithShellPidStillExisting: missing.filter((r) => r.atCollect.shellPidExists).length,
  reportedWithShellPidGoneAtCollect: rows.filter((r) => r.inResult && !r.atCollect.shellPidExists).length,
  recordedAfterReturnMs: { min: late[0], median: late[Math.floor(late.length / 2)], max: late.at(-1) },
  examples: missing.slice(0, 3).map((r) => r.atCollect), reported: rows.filter((r) => r.inResult).slice(0, 2).map((r) => r.atCollect) }, null, 1));
process.exit(0);
