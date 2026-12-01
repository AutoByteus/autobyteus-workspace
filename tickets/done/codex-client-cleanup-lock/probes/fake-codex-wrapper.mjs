#!/usr/bin/env node
// Stand-in for @openai/codex bin/codex.js when process.execve is unavailable (codex.js:246-272):
// spawn the native binary with inherited stdio and forward SIGINT/SIGTERM/SIGHUP only.
import { spawn } from "node:child_process";
const native = "/usr/lib/node_modules/@openai/codex/node_modules/@openai/codex-linux-arm64/vendor/aarch64-unknown-linux-musl/bin/codex";
const child = spawn(native, process.argv.slice(2), { stdio: "inherit" });
for (const sig of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(sig, () => { try { child.kill(sig); } catch {} });
child.on("exit", (code, signal) => { process.exitCode = code ?? 1; process.exit(); });
