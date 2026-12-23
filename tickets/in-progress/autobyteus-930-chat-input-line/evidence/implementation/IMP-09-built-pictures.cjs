// AC-005: phone-size pictures of the BUILT chat panel (the package's dist/), idle and working, at the end and scrolled up.
// Run from the repository root after `pnpm -C autobyteus-application-frontend-sdk build`:
//   node <this file> "$PWD" <out folder>
// Same made-up page and messages as the design's render script (../design/chat-page.ts), with its two imports pointed
// at dist/. Writes built-phone.png (the four pictures side by side). Exits 1 on a page error or if source was bundled.
const path = require("node:path"); const fs = require("node:fs");
const [root, out] = process.argv.slice(2).map((a) => path.resolve(a)); fs.mkdirSync(out, { recursive: true });
const esbuild = require(path.join(root, "autobyteus-application-devkit/node_modules/esbuild"));
const { webkit } = require(path.join(root, "autobyteus-web/node_modules/playwright-core"));
const dist = path.join(root, "autobyteus-application-frontend-sdk/dist/agent-chat");
const fromDist = { name: "from-dist", setup(build) {
  build.onResolve({ filter: /agent-chat\/agent-chat-(view|styles)\.ts$/ }, (args) => ({ path: path.join(dist, `${path.basename(args.path, ".ts")}.js`) }));
} };
const cases = [
  { label: "Idle" }, { label: "Idle, scrolled up", scroll: 97 },
  { label: "Working", working: true }, { label: "Working, scrolled up", working: true, scroll: 97 },
];
(async () => {
  const built = await esbuild.build({ entryPoints: [path.resolve(__dirname, "../design/chat-page.ts")], bundle: true, write: false, metafile: true,
    format: "iife", plugins: [fromDist], alias: { "@autobyteus/application-sdk-contracts": path.join(root, "autobyteus-application-sdk-contracts/src/index.ts") } });
  const panel = Object.keys(built.metafile.inputs).filter((file) => file.includes("application-frontend-sdk/") && !file.includes("tickets/"));
  console.log("panel code bundled:", panel.map((file) => file.split("application-frontend-sdk/")[1]).join(" "));
  let failed = panel.length === 0 || panel.some((file) => !file.includes("application-frontend-sdk/dist/"));
  const browser = await webkit.launch();
  const pictures = [];
  for (const c of cases) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
    page.on("pageerror", (error) => { failed = true; console.log("PAGE ERROR", c.label, error.message); });
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width"><style>*{box-sizing:border-box}</style><body style="margin:0;font:16px system-ui;background:#f8fafc"><div style="padding:20px"><b>Booking tool</b><p>7 leads</p></div>');
    await page.addScriptTag({ content: built.outputFiles[0].text });
    await page.evaluate((o) => window.start(o.working === true, false, false), c);
    await page.waitForTimeout(300);
    if (c.scroll) await page.evaluate((s) => { const log = document.querySelector(".abc-log"); log.scrollTop = log.scrollHeight - log.clientHeight - s; }, c.scroll);
    await page.waitForTimeout(300);
    console.log(c.label, JSON.stringify(await page.evaluate(() => {
      const line = (s) => { const e = document.querySelector(s); return e && !e.hidden ? getComputedStyle(e).borderTopWidth : null; };
      const fade = getComputedStyle(document.querySelector(".abc-log"), "::after");
      return { inputLine: line(".abc-composer"), workLine: line(".abc-workbar"), fade: `${fade.position} ${fade.height}` };
    })));
    pictures.push({ label: c.label, png: (await page.screenshot()).toString("base64") });
    await page.close();
  }
  const sheet = await browser.newPage({ viewport: { width: 1660, height: 900 }, deviceScaleFactor: 2 });
  await sheet.setContent(`<!doctype html><body style="margin:0;padding:12px 20px 20px;display:flex;gap:20px;background:#e5e7eb;font:600 18px system-ui">${
    pictures.map((p) => `<figure style="margin:0;width:390px"><figcaption style="padding-bottom:10px">${p.label}</figcaption><img style="display:block;width:390px" src="data:image/png;base64,${p.png}"></figure>`).join("")}`);
  await sheet.screenshot({ path: path.join(out, "built-phone.png"), fullPage: true });
  await browser.close();
  process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
