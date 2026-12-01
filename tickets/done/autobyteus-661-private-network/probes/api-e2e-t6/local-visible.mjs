// CR-T6-001 / REQ-018: in the window bound to E (listening on 0.0.0.0:<E port>), turn on "Visible on my local
// network" (allowing the local network first) and read "Visible as … at <address>". Usage: node local-visible.mjs <cdp> <E base> on|off
import { uiEntry } from "./ui.mjs";
import { evaluate, pages } from "./cdp.mjs";
const [port, base, mode] = [Number(process.argv[2]), process.argv[3], process.argv[4]];
const main = await uiEntry(port);
const snap = await main.js(`window.electronAPI.getNodeRegistrySnapshot()`);
const entry = (snap.nodes ?? snap).find((n) => (n.baseUrl ?? "").replace(/\/$/, "") === base);
const w = await uiEntry(port, entry.id);
await w.nav("#/nodes");
await w.wait("local-network-visibility", 20000);
const before = await w.text("local-network-visibility");
if (mode === "on") {
  await w.click("local-network-visible-switch");
  await new Promise((r) => setTimeout(r, 1000));
  const prompt = await w.text("local-allow-prompt") ?? await w.text("local-network-allow");
  if (await w.exists("local-network-allow-yes")) await w.click("local-network-allow-yes");
  else if (await w.exists("local-network-allow")) await w.click("local-network-allow");
  await new Promise((r) => setTimeout(r, 2500));
  if (!(await w.exists("local-network-visible-as"))) { await w.click("local-network-visible-switch"); await new Promise((r) => setTimeout(r, 2500)); }
  const visibleAs = await w.waitText("local-network-visible-as", /at /, 15000);
  await w.js(`document.querySelector('[data-testid="local-network-visibility"]')?.scrollIntoView({ block: 'center' })`);
  await w.shot("shots/e-visible-local.png");
  console.log(JSON.stringify({ before: before?.slice(0, 200), prompt: prompt?.slice(0, 300), visibleAs, after: (await w.text("local-network-visibility"))?.slice(0, 300) }, null, 1));
} else {
  if (await w.exists("local-network-visible-as")) await w.click("local-network-visible-switch");
  await new Promise((r) => setTimeout(r, 2000));
  console.log(JSON.stringify({ visibleAsGone: !(await w.exists("local-network-visible-as")), now: (await w.text("local-network-visibility"))?.slice(0, 160) }));
}
