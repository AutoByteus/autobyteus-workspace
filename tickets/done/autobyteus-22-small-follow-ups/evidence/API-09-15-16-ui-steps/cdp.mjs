// Drive an isolated AutoByteus instance over its CDP control port (attach only): node cdp.mjs <controlPort> <step.mjs> [args…]
// <step.mjs> exports default async ({ browser, pages, main, shot, args }) => result; the result is printed as JSON.
import { createRequire } from "node:module";
import path from "node:path";
const require = createRequire("/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups/autobyteus-web/package.json");
const { chromium } = require("playwright-core");
const [port, step, ...args] = process.argv.slice(2);
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
try {
  const pages = browser.contexts().flatMap((c) => c.pages());
  const main = pages.find((p) => p.url().includes("/renderer/index.html")) ?? pages[0];
  const evidence = process.env.AB22_EVIDENCE;
  const shot = async (page, name) => { if (!evidence) return null; const file = path.join(evidence, `${name}.png`); await page.screenshot({ path: file }); return file; };
  const run = (await import(path.resolve(step))).default;
  const result = await run({ browser, pages, main, shot, args });
  console.log(JSON.stringify({ ok: true, urls: pages.map((p) => p.url()), result }, null, 2));
} catch (error) {
  console.log(JSON.stringify({ ok: false, error: String(error?.stack ?? error).slice(0, 3000) }, null, 2));
  process.exitCode = 1;
} finally {
  // Detach only: closing a CDP-connected browser would close the app.
  // (no browser.close(): process exit drops the CDP socket without closing the app)
  process.exit(process.exitCode ?? 0);
}
