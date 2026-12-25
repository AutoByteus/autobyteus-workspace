// Ticket autobyteus-925. Native run_bash: may a running foreground command outlive its call, and how is it stopped?
// Uses the built terminal code of the main checkout (same source as the base).
const base = "/Users/normy/autobyteus_org/autobyteus-workspace-superrepo/autobyteus-ts/dist/tools/terminal/command-execution/";
const { NativeCommandProcessScope } = await import(base + "native-command-process-scope.js"); const { wrapCommand } = await import(base + "command-wrapper.js"); const { NonInteractiveShellResolver } = await import(base + "non-interactive-shell-resolver.js");
import { randomBytes } from "node:crypto"; import { execSync } from "node:child_process";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); const t0 = Date.now(); const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5), ...a);
const scope = new NativeCommandProcessScope(); const resolver = new NonInteractiveShellResolver();
const start = async (command) => { const nonce = randomBytes(16).toString("hex"); const h = await scope.start({ ...resolver.resolve(wrapCommand(command, "foreground", nonce), "/tmp/ab925-probe/ws"), wrapperNonce: nonce });
  let out = ""; h.stdout.on("data", (b) => (out += b)); h.stderr.on("data", (b) => (out += b)); h.laterOutput.on("data", (b) => (out += "[later]" + b)); h.foregroundDone.then((d) => log("  foregroundDone", JSON.stringify(d))); h.completion.then((c) => log("  completion", JSON.stringify(c))); return { h, out: () => out }; };
const cmd = "for i in 1 2 3 4 5 6; do echo t$i; sleep 1; done; exit 3";
log("A: natural end"); let a = await start(cmd); await sleep(7500); log("  output", JSON.stringify(a.out()));
for (const [name, target] of [["wrapper shell pid", (h) => h.commandPid], ["whole group", (h) => -h.group.anchor.pid]]) {
  log(`B: kill ${name}`); const b = await start("sleep 20 & sleep 15; echo after"); await sleep(1500); log("  members", (await scope.members(b.h)).map((m) => m.pid).length); process.kill(target(b.h), "SIGTERM"); await sleep(2500);
  log("  still in group:", b.h.anchorExited ? 0 : (await scope.members(b.h).catch(() => [])).length); await scope.stop(b.h, "explicit-stop"); }
await scope.close(); process.exit(0);
