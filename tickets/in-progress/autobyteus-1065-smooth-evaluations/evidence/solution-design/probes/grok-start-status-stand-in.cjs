#!/usr/bin/env node
// Stand-in for the fix: an announced call without a status is given `in_progress`; everything else passes unchanged.
const { spawn } = require("node:child_process"); const fs = require("node:fs");
const child = spawn(process.env.REAL_GROK, process.argv.slice(2), { stdio: ["pipe", "pipe", "inherit"] });
process.stdin.pipe(child.stdin); let rest = Buffer.alloc(0);
child.stdout.on("data", (c) => { rest = Buffer.concat([rest, c]); let i; while ((i = rest.indexOf(10)) >= 0) { let line = rest.subarray(0, i).toString("utf8"); rest = rest.subarray(i + 1);
  try { const m = JSON.parse(line); const u = m.params?.update; if (/^tool_call/.test(u?.sessionUpdate ?? "")) {
    fs.appendFileSync(process.env.ACP_RECORD, JSON.stringify({ at: Date.now(), update: u.sessionUpdate, id: String(u.toolCallId).slice(-8), status: u.status ?? null, tool: u._meta?.["x.ai/tool"]?.name ?? null }) + "\n");
    if (u.sessionUpdate === "tool_call" && !u.status) { u.status = "in_progress"; line = JSON.stringify(m); } } } catch {}
  process.stdout.write(line + "\n"); } });
child.on("exit", (code) => process.exit(code ?? 1)); for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => child.kill(s));
