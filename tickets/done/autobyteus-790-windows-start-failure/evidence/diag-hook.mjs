// autobyteus-790 temporary diagnostic (never committed to product code): prepended as the first import of the
// installed server's dist/app.js on a throwaway GitHub runner. Records how the embedded server process ends:
// process.exit calls with their stack, uncaught errors (also unhandled rejections), and failed or written stderr
// lines through fs.writeSync. Writes to %TEMP%\autobyteus-790-diag.txt with appendFileSync (synchronous, a file).
// It does not touch process.stdout/process.stderr and adds no unhandledRejection listener, so start-up behaves as
// without it.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const out = path.join(os.tmpdir(), "autobyteus-790-diag.txt");
const record = (line) => {
  try { fs.appendFileSync(out, `[${new Date().toISOString()}] ${line}\n`); } catch { /* diagnostic only */ }
};
record(`hook loaded pid=${process.pid} node=${process.version} electron=${process.versions.electron ?? "-"}`);

const realWriteSync = fs.writeSync;
fs.writeSync = function writeSyncDiag(fd, data, ...rest) {
  if (fd === 1 || fd === 2) record(`writeSync(fd=${fd}) data=${String(data).slice(0, 3000)}`);
  try {
    return realWriteSync.call(fs, fd, data, ...rest);
  } catch (error) {
    if (fd === 1 || fd === 2) record(`writeSync(fd=${fd}) THREW ${error?.code} ${error?.message}`);
    throw error;
  }
};

const realExit = process.exit.bind(process);
process.exit = (code) => {
  record(`process.exit(${code}) called from ${new Error("stack").stack}`);
  return realExit(code);
};
if (typeof process.send === "function") {
  const realSend = process.send.bind(process);
  process.send = (message, ...rest) => {
    const started = Date.now();
    record(`send(${JSON.stringify(message).slice(0, 200)}) called`);
    const callbackIndex = rest.findIndex((value) => typeof value === "function");
    if (callbackIndex >= 0) {
      const callback = rest[callbackIndex];
      rest[callbackIndex] = (error) => {
        record(`send callback after ${Date.now() - started} ms error=${error?.message ?? "none"}`);
        callback(error);
      };
    }
    return realSend(message, ...rest);
  };
}
const realSetTimeout = globalThis.setTimeout;
globalThis.setTimeout = function setTimeoutDiag(callback, ms, ...args) {
  if (ms === 250 && typeof callback === "function") {
    const armed = Date.now();
    return realSetTimeout(() => { record(`a 250 ms timer fired after ${Date.now() - armed} ms`); callback(); }, ms, ...args);
  }
  return realSetTimeout(callback, ms, ...args);
};
process.on("uncaughtExceptionMonitor", (error, origin) => record(`uncaught (${origin}): ${error?.stack ?? error}`));
process.on("exit", (code) => record(`exit event code=${code}`));
