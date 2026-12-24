// autobyteus-944 lab: drive one computer's desktop window over Chromium remote debugging.
// drive.mjs <a|b> <script.mjs> [args...]   the script's default export gets { page, app, args, shot, text }.
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire("/home/labuser/w/repo/autobyteus-web/package.json");
const { chromium } = require("playwright-core");
const [computer, script, ...args] = process.argv.slice(2);
const port = 9300 + computer.charCodeAt(0) - 96;
let browser;
for (let i = 0; i < 120; i++) { try { browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`); break; } catch { await new Promise((r) => setTimeout(r, 1000)); } }
if (!browser) throw new Error(`no window on ${computer}`);
const context = browser.contexts()[0];
let page;
for (let i = 0; i < 120 && !page; i++) { page = context.pages().find((p) => !p.url().startsWith("devtools:")); if (!page) await new Promise((r) => setTimeout(r, 500)); }
const shot = async (name) => { const file = path.resolve("/home/labuser/lab/evidence", name); await page.screenshot({ path: file, fullPage: true }); console.log(`shot ${name}`); };
const text = async (testid) => (await page.getByTestId(testid).count()) ? (await page.getByTestId(testid).first().innerText()).replace(/\n+/g, " | ") : null;
try {
  const run = (await import(path.resolve(script))).default;
  await run({ page, app: { computer }, args, shot, text });
  process.exit(0);
} catch (error) { console.error(String(error?.stack ?? error).split("\n").slice(0, 12).join("\n")); try { await shot(`debug-${computer}.png`); } catch {} process.exit(1); }
