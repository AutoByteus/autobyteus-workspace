#!/usr/bin/env node
// Stands in front of the real Grok CLI (GROK_BUILD_COMMAND): runs it unchanged and keeps, for each tool-call update it
// sends, the time, the call id, the status and the kind. No content of the conversation or credential is kept.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const child = spawn(process.env.REAL_GROK, process.argv.slice(2), { stdio: ["pipe", "pipe", "inherit"] });
process.stdin.pipe(child.stdin);
let rest = "";
child.stdout.on("data", (chunk) => {
  process.stdout.write(chunk);
  rest += chunk.toString("utf8");
  const lines = rest.split("\n");
  rest = lines.pop();
  for (const line of lines) {
    let update;
    try { update = JSON.parse(line).params?.update; } catch { continue; }
    if (update?.sessionUpdate !== "tool_call" && update?.sessionUpdate !== "tool_call_update") continue;
    fs.appendFileSync(process.env.ACP_RECORD, JSON.stringify({ at: Date.now(), update: update.sessionUpdate,
      id: String(update.toolCallId).slice(-8), status: update.status ?? null, tool: update._meta?.["x.ai/tool"]?.name ?? null }) + "\n");
  }
});
child.on("exit", (code) => process.exit(code ?? 1));
for (const signal of ["SIGTERM", "SIGINT"]) process.on(signal, () => child.kill(signal));
