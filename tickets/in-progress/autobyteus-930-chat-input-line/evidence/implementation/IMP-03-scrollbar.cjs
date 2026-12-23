// IMP-03: the built panel on a desktop with scrollbars that take space.
const path = require("node:path"), fs = require("node:fs");
// Run from the repository root: node <this file> "$PWD" <out dir> [IMP-03-alternative.css]
const [root, out, extraFile] = process.argv.slice(2);
const esbuild = require(path.join(root, "autobyteus-application-devkit/node_modules/esbuild"));
const { chromium, firefox } = require(path.join(root, "autobyteus-web/node_modules/playwright-core"));
const page0 = path.join(root, "tickets/in-progress/autobyteus-930-chat-input-line/evidence/design/chat-page.ts");
const extra = extraFile ? fs.readFileSync(extraFile, "utf8") : "";
fs.mkdirSync(out, { recursive: true });
(async () => {
  const built = await esbuild.build({ entryPoints: [page0], bundle: true, write: false, format: "iife",
    alias: { "@autobyteus/application-sdk-contracts": path.join(root, "autobyteus-application-sdk-contracts/src/index.ts") } });
  for (const [engine, type, options] of [["chromium", chromium, { ignoreDefaultArgs: ["--hide-scrollbars"] }], ["firefox", firefox, {}]]) {
    let browser; try { browser = await type.launch(options); } catch (e) { console.log(`${engine}: not run: ${e.message.split("\n")[0]}`); continue; }
    for (const scroll of [0, 60]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 2, reducedMotion: "reduce" });
      page.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
      await page.setContent('<!doctype html><style>*{box-sizing:border-box}</style><body style="margin:0;font:16px system-ui;background:#f8fafc">');
      await page.addScriptTag({ content: built.outputFiles[0].text });
      // A scrollbar that takes space, as on Windows or a Mac with a mouse (colours only so it can be seen in the picture).
      await page.addStyleTag({ content: (engine === "chromium" ? ".abc-log::-webkit-scrollbar{width:15px}.abc-log::-webkit-scrollbar-track{background:#e2e8f0}.abc-log::-webkit-scrollbar-thumb{background:#64748b}" : ".abc-log{scrollbar-color:#64748b #e2e8f0}") + extra });
      await page.evaluate(() => window.start(false, false, false));
      await page.waitForTimeout(300);
      if (scroll) await page.evaluate((s) => { const l = document.querySelector(".abc-log"); l.scrollTop = l.scrollHeight - l.clientHeight - s; }, scroll);
      await page.waitForTimeout(200);
      const seen = await page.evaluate(() => {
        const log = document.querySelector(".abc-log"), r = log.getBoundingClientRect();
        return { scrollbarWidth: log.offsetWidth - log.clientWidth, scrollHeight: log.scrollHeight,
          atEnd: log.scrollHeight - log.scrollTop - log.clientHeight < 2,
          roomUnderLastItem: Math.round(r.bottom - log.lastElementChild.getBoundingClientRect().bottom), bottom: r.bottom, right: r.right };
      });
      console.log(engine, scroll ? "scrolled" : "end", JSON.stringify(seen));
      const png = await page.screenshot({ path: path.join(out, `${engine}-${scroll ? "scrolled" : "end"}.png`), clip: { x: seen.right - 120, y: seen.bottom - 80, width: 120, height: 100 } });
      // AC-002: the colour in the middle of the scrollbar, 2 px above the list's lower edge. Unfaded, it is exactly the
      // thumb's at the end of the list and the track's when scrolled up.
      if (seen.scrollbarWidth) {
        const colour = await page.evaluate(async ([data, x, y]) => {
          const image = new Image(); image.src = "data:image/png;base64," + data; await image.decode();
          const canvas = document.createElement("canvas"); canvas.width = image.width; canvas.height = image.height;
          const context = canvas.getContext("2d"); context.drawImage(image, 0, 0);
          return Array.from(context.getImageData(x, y, 1, 1).data.slice(0, 3)).join(",");
        }, [png.toString("base64"), Math.round((120 - seen.scrollbarWidth / 2) * 2), 78 * 2]);
        const expected = scroll ? "226,232,240" : "100,116,139";
        console.log(engine, scroll ? "scrolled" : "end", `scrollbar colour ${colour}, expected ${expected}: ${colour === expected ? "unfaded" : "FADED"}`);
      }
      await page.close();
    }
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exit(1); });
