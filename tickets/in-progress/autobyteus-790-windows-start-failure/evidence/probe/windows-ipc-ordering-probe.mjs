// autobyteus-790 probe: reproduces on any OS the Windows ordering that kills the embedded server.
// The fake IPC confirms the 'ready' send as an I/O completion (as a Windows named pipe does), and start-up
// blocks synchronously for longer than 250 ms (as the Prisma migrations do) before its first await.
// Usage: node windows-ipc-ordering-probe.mjs <path to built server-process-shutdown.js> <block ms>
import fs from "node:fs";
import { EventEmitter } from "node:events";
import { pathToFileURL } from "node:url";

const [modulePath, blockArg] = process.argv.slice(2);
const blockMs = Number(blockArg ?? 400);
const { ServerProcessShutdown } = await import(pathToFileURL(modulePath).href);
const runtime = Object.assign(new EventEmitter(), {
  send: (message, callback) => { fs.stat(modulePath, () => callback(null)); return true; },
  exit: (code) => { console.log(`exit(${code})`); },
});
const owner = new ServerProcessShutdown(runtime, { sweep: async () => ({ outcome: "confirmed", targets: 0 }) });
const until = Date.now() + blockMs;
while (Date.now() < until) { /* synchronous start-up work, like execFileSync(prisma migrate deploy) */ }
await new Promise((resolve) => setTimeout(resolve, 50)); // the next awaited start-up stage
console.log(`after a ${blockMs} ms synchronous block: shutdown requested=${owner.requested}`);
owner.settleStartup();
if (!owner.requested) { owner.dispose(); console.log("start-up continues (expected after the fix)"); }
