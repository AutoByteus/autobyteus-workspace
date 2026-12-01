// Probe (autobyteus-43 implementation): the M1-M3b cases of manager-lock-probe.mjs against the new manager.
// Adapted as the design's Guidance says: the scripted client also reports `isGone` / `processId` like the real client
// (gone once its close resolves or its process exits with nothing left), M2's stale holder never releases, M3's first
// close cannot confirm the exit and the forced retry can, and a start is checked by awaiting `acquire()` (beginAcquire
// no longer refuses). Usage: node manager-lock-probe-sr003.mjs <dist>/runtime-management/codex/client/codex-app-server-client-manager.js
import { pathToFileURL } from "node:url";
const { CodexAppServerClientManager } = await import(pathToFileURL(process.argv[2]).href);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let nextPid = 7000;
function scripted({ closeMs = 300, failedCloses = 0, startHangs = false } = {}) {
  const listeners = new Set(); let gone = false; let closes = 0; const pid = nextPid++;
  return { start: () => (startHangs ? new Promise(() => {}) : Promise.resolve()), request: async () => ({}), notify() {},
    onClose(l) { listeners.add(l); return () => listeners.delete(l); },
    get isGone() { return gone; }, get processId() { return pid; }, exitStatus: null,
    close: async () => { if (gone) return; await sleep(closeMs); if (closes++ < failedCloses) throw new Error(`Codex exact process exit could not be confirmed (pid ${pid}).`); gone = true; },
    crash() { gone = true; for (const l of listeners) l(new Error("Codex app server process closed unexpectedly (1).")); } };
}
const t0 = Date.now();
const tryStart = async (m, cwd) => {
  const started = Date.now();
  try { await m.beginAcquire(cwd).acquire(); return `accepted (after ${Date.now() - started} ms)`; }
  catch (e) { return "REFUSED: " + e.message; }
};
async function scenario(name, run) { console.log(`\n## ${name}`); await run(); }

await scenario("M1 in-flight close race: last holder releases (close takes 300 ms), another run starts meanwhile", async () => {
  const m = new CodexAppServerClientManager({ createClient: () => scripted() });
  const a = m.beginAcquire("/ws/a"); await a.acquire();
  const releasing = a.release();
  console.log("during close:", await tryStart(m, "/ws/a"));
  await releasing;
});
await scenario("M2 process exits unexpectedly while a stale holder keeps its lease (never releases)", async () => {
  let c; const m = new CodexAppServerClientManager({ createClient: () => (c = scripted()) });
  const a = m.beginAcquire("/ws/b"); await a.acquire();
  c.crash();
  console.log("0 ms after exit:", await tryStart(m, "/ws/b"));
});
await scenario("M3 close cannot confirm exit (first close() rejects; the forced retry confirms it): no other holder", async () => {
  const m = new CodexAppServerClientManager({ createClient: () => scripted({ closeMs: 50, failedCloses: 1 }) });
  const a = m.beginAcquire("/ws/c"); await a.acquire();
  await a.release().catch((e) => console.log("release rejected:", e.message));
  console.log("next start:", await tryStart(m, "/ws/c"));
});
await scenario("M3b startup still pending when the generation is released", async () => {
  let first = true;
  const m = new CodexAppServerClientManager({ createClient: () => { const c = scripted({ closeMs: 10, startHangs: first }); first = false; return c; } });
  const a = m.beginAcquire("/ws/d"); void a.acquire().catch(() => {});
  await sleep(10);
  await a.release().catch((e) => console.log("release rejected:", e.message));
  console.log("afterwards:", await tryStart(m, "/ws/d"));
});
console.log(`\ntotal ${Date.now() - t0} ms`);
process.exit(0);
