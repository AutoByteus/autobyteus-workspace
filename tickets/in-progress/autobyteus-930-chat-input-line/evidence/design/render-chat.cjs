// Renders the SDK's real chat panel (createAgentChatView + its stylesheet) at phone and desktop size with made-up
// messages. No node, no network, no user data. Run from the repository root, after `pnpm install`:
//   node <this file> --out=<folder> [--proposal]
// Without --proposal it shows the stylesheet as it is in this checkout; with it, design-spec.md's rules on top.
// It prints the measurements and exits 1 when a page error occurs.
const path = require("node:path"); const fs = require("node:fs");
const root = path.resolve(__dirname, "../../../../..");
const arg = (name) => process.argv.find((item) => item.startsWith(`--${name}=`))?.split("=")[1];
const out = path.resolve(arg("out") ?? "/tmp/chat-930"); fs.mkdirSync(out, { recursive: true });
const tools = arg("tools-root") ?? root; // another checkout with installed packages, when this one has none
const esbuild = require(path.join(tools, "autobyteus-application-devkit/node_modules/esbuild"));
const { chromium, webkit } = require(path.join(tools, "autobyteus-web/node_modules/playwright-core"));
const PROPOSAL = `.abc-composer, .abc-workbar { border-top: 0 !important }
.abc-log { scroll-padding-bottom: 16px }
.abc-log-wrap::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 16px; background: linear-gradient(to top, var(--agent-chat-surface, #fff), transparent); pointer-events: none }
.abc-jump { z-index: 1 }`;
const extra = process.argv.includes("--proposal") ? PROPOSAL : "/* as in this checkout */";
const phone = { width: 390, height: 844 }, desktop = { width: 1280, height: 720 };
const cases = [
  { name: "phone-end" }, { name: "phone-scrolled", scroll: 97 }, { name: "phone-working", working: true },
  { name: "phone-working-scrolled", working: true, scroll: 97 }, { name: "phone-tall", tall: true, scroll: 60 }, { name: "phone-empty", empty: true },
  { name: "phone-failed-picker", failed: true, picker: true }, { name: "phone-failed-list", failed: true, picker: true, list: true },
  { name: "phone-own-surface", scroll: 97, css: "body{--agent-chat-surface:#0f172a;--agent-chat-text:#e2e8f0;--agent-chat-border:#334155}" },
  { name: "desktop-scrolled", size: desktop, scroll: 60 }, { name: "desktop-working", size: desktop, working: true },
];
(async () => {
  const built = await esbuild.build({ entryPoints: [path.join(__dirname, "chat-page.ts")], bundle: true, write: false, format: "iife",
    alias: { "@autobyteus/application-sdk-contracts": path.join(root, "autobyteus-application-sdk-contracts/src/index.ts") } });
  let errors = 0;
  for (const [engine, type] of [["chromium", chromium], ["webkit", webkit]]) {
    let browser; try { browser = await type.launch(); } catch { console.log(`${engine}: not installed, not run`); continue; }
    for (const c of cases) {
      const page = await browser.newPage({ viewport: c.size ?? phone, deviceScaleFactor: 2, reducedMotion: "reduce" });
      page.on("pageerror", (error) => { errors += 1; console.log("PAGE ERROR", c.name, error.message); });
      await page.setContent('<!doctype html><meta name="viewport" content="width=device-width"><style>*{box-sizing:border-box}</style><body style="margin:0;font:16px system-ui;background:#f8fafc"><div style="padding:20px"><b>Booking tool</b><p>7 leads</p></div>');
      await page.addScriptTag({ content: built.outputFiles[0].text });
      await page.addStyleTag({ content: extra + (c.css ?? "") });
      await page.evaluate((o) => window.start(o.working === true, o.empty === true, o.failed === true), c);
      await page.waitForTimeout(300);
      if (c.tall) await page.click(".abc-size");
      if (c.scroll) await page.evaluate((s) => { const log = document.querySelector(".abc-log"); log.scrollTop = log.scrollHeight - log.clientHeight - s; }, c.scroll);
      if (c.picker) { await page.click("[data-testid=agent-chat-switch-model]"); await page.waitForTimeout(500); }
      if (c.list) await page.click("[data-testid=agent-chat-picker-model]");
      await page.waitForTimeout(300);
      const seen = await page.evaluate(() => {
        const box = (s) => { const e = document.querySelector(s); const r = e?.getBoundingClientRect(); return r && r.height ? r : null; };
        const line = (s) => { const e = document.querySelector(s); return e && !e.hidden ? getComputedStyle(e).borderTopWidth : null; };
        const wrap = box(".abc-log-wrap"), log = document.querySelector(".abc-log"), jump = document.querySelector(".abc-jump");
        const under = (s) => { const r = box(s); return r ? Math.round(wrap.bottom - r.bottom) : undefined; };
        const j = box(".abc-jump");
        return { inputLine: line(".abc-composer"), workLine: line(".abc-workbar"), atEnd: log.scrollHeight - log.scrollTop - log.clientHeight < 2,
          roomUnderLastItem: Math.round(wrap.bottom - log.lastElementChild.getBoundingClientRect().bottom), roomUnderList: under(".abc-options"),
          latestClickable: j ? jump.contains(document.elementFromPoint(j.left + j.width / 2, j.bottom - 2)) : undefined };
      });
      console.log(engine, c.name, JSON.stringify(seen));
      await page.screenshot({ path: path.join(out, `${engine}-${c.name}.png`) });
      await page.close();
    }
    await browser.close();
  }
  process.exit(errors ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
