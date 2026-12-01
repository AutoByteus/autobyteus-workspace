// Probe: which client situations make CodexAppServerClientManager refuse a workspace, and does it clear?
// Uses the deployed manager (1.5.15-beta.5) with scripted clients instead of codex.
import { pathToFileURL } from "node:url";
const managerJs = process.argv[2];
const { CodexAppServerClientManager } = await import(pathToFileURL(managerJs).href);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function scripted({ closeMs = 300, closeRejects = false } = {}) {
  const listeners = new Set();
  return { start: async () => {}, request: async () => ({}), notify() {},
    onClose(l) { listeners.add(l); return () => listeners.delete(l); },
    close: async () => { await sleep(closeMs); if (closeRejects) throw new Error("Codex exact process exit could not be confirmed."); },
    crash() { for (const l of listeners) l(new Error("Codex app server process closed unexpectedly (1).")); } };
}
const tryAcquire = (m, cwd) => { try { m.beginAcquire(cwd); return "accepted"; } catch (e) { return "REFUSED: " + e.message; } };
async function scenario(name, run) { console.log(`\n## ${name}`); await run(); }

await scenario("M1 in-flight close race: last holder releases (close takes 300 ms), another run starts meanwhile", async () => {
  const m = new CodexAppServerClientManager({ createClient: () => scripted() });
  const a = m.beginAcquire("/ws/a"); await a.acquire();
  const releasing = a.release();
  console.log("during close:", tryAcquire(m, "/ws/a"));
  await releasing; console.log("after close settled:", tryAcquire(m, "/ws/a"));
});
await scenario("M2 process exits unexpectedly while a holder keeps its lease", async () => {
  let c; const m = new CodexAppServerClientManager({ createClient: () => (c = scripted()) });
  const a = m.beginAcquire("/ws/b"); await a.acquire();
  c.crash();
  for (const t of [0, 1000, 5000]) { await sleep(t ? t - (t === 5000 ? 1000 : 0) : 0); console.log(`${t} ms after exit:`, tryAcquire(m, "/ws/b")); }
  await a.release(); console.log("after the holder releases:", tryAcquire(m, "/ws/b"));
});
await scenario("M3 close cannot confirm exit (close() rejects): no other holder", async () => {
  const m = new CodexAppServerClientManager({ createClient: () => scripted({ closeMs: 50, closeRejects: true }) });
  const a = m.beginAcquire("/ws/c"); await a.acquire();
  await a.release().catch((e) => console.log("release rejected:", e.message));
  for (const t of [0, 6000]) { await sleep(t); console.log(`${t} ms later:`, tryAcquire(m, "/ws/c")); }
  await a.release().catch((e) => console.log("second release (nobody calls it in production) rejected:", e.message));
});
await scenario("M3b startup still pending 5 s after close", async () => {
  const m = new CodexAppServerClientManager({ createClient: () => ({ ...scripted({ closeMs: 10 }), start: () => new Promise(() => {}) }) });
  const a = m.beginAcquire("/ws/d"); void a.acquire().catch(() => {});
  await a.release().catch((e) => console.log("release rejected:", e.message));
  console.log("afterwards:", tryAcquire(m, "/ws/d"));
});
process.exit(0);
