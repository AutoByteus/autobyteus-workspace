// TEMPORARY probe: after the agent's own stop of a background command, is the end in that run_bash result?
import { pathToFileURL } from "node:url";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const [ts, variant, count] = process.argv.slice(2);
const { runBash } = await import(pathToFileURL(path.join(ts, "dist/tools/terminal/tools/run-bash.js")));
const { getBackgroundManager } = await import(pathToFileURL(path.join(ts, "dist/tools/terminal/background-process-context.js")));
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "stop-report-"));
let missing = 0; const rows = [];
for (let i = 0; i < Number(count); i++) {
  const context = { agentId: `probe-${variant}-${i}`, workspaceRootPath: cwd };
  const command = `'${process.execPath}' -e 'setInterval(() => console.log("tick"), 100)'`;
  let started, stopCommand;
  if (variant === "moved") {
    started = await runBash(context, command, null, 30, false,
      { foregroundCommands: { holdsNextCommand: false, running: (move) => { const t = setTimeout(move, 400); return () => clearTimeout(t); } } });
    stopCommand = `kill -- -${started.pid}`;
  } else {
    started = await runBash(context, command, null, 30, true);
    await new Promise((r) => setTimeout(r, 400));
    stopCommand = `kill ${started.pid}`;
  }
  const stopped = await runBash(context, stopCommand);
  const inResult = (stopped.backgroundTasksEnded ?? []).some((end) => end.pid === started.pid);
  if (!inResult) {
    missing++;
    await new Promise((r) => setTimeout(r, 1000));
    rows.push({ i, laterNotice: getBackgroundManager(context).takeUnreported().map((end) => end.outcome) });
  }
  await getBackgroundManager(context).stopAllForRunEnd();
}
console.log(JSON.stringify({ variant, runs: Number(count), endMissingFromStopResult: missing, examples: rows.slice(0, 4) }));
process.exit(0);
