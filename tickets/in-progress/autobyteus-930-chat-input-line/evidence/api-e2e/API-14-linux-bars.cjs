// API-14 (autobyteus-930): on Linux, with the browser's own scrollbar, the fade leaves the scrollbar alone.
//   xvfb-run -a node linux-bars.cjs <folder with branch.html> <out folder>     (playwright installed beside this script)
// Chromium: classic scrollbar that takes space. Firefox (this build): an overlay scrollbar, kept visible for the measurement.
const path = require("node:path"), fs = require("node:fs"), os = require("node:os");
const playwright = require("playwright");
const [pages, out] = process.argv.slice(2);
const failures = [];
const check = (ok, name, detail) => { console.log(`${ok ? "PASS" : "FAIL"} ${name} ${JSON.stringify(detail)}`); if (!ok) failures.push(name); };
// One value per pixel row of the strip: its darkest and its mean luminance.
const column = async (page, reader, clip) => {
  const png = (await page.screenshot({ clip, scale: "css" })).toString("base64");
  return reader.evaluate(async (data) => {
    const image = new Image(); image.src = `data:image/png;base64,${data}`; await image.decode();
    const c = document.createElement("canvas"); c.width = image.width; c.height = image.height;
    const x = c.getContext("2d"); x.drawImage(image, 0, 0);
    const p = x.getImageData(0, 0, c.width, c.height).data;
    const dark = [], mean = [];
    for (let y = 0; y < c.height; y += 1) { let sum = 0, min = 255; for (let i = 0; i < c.width; i += 1) { const o = (y * c.width + i) * 4; const l = 0.299 * p[o] + 0.587 * p[o + 1] + 0.114 * p[o + 2]; sum += l; min = Math.min(min, l); } dark.push(Math.round(min)); mean.push(Math.round(sum / c.width)); }
    return { dark, mean };
  }, png);
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  console.log("platform", os.type(), os.release(), os.arch());
  const launches = {
    chromium: { ignoreDefaultArgs: ["--hide-scrollbars"] },
    firefox: { headless: false, firefoxUserPrefs: { "layout.testing.overlay-scrollbars.always-visible": true } },
  };
  for (const [engine, options] of Object.entries(launches)) {
    const browser = await playwright[engine].launch(options);
    console.log("ENGINE", engine, browser.version());
    const reader = await browser.newPage();
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
    await page.goto(`file://${path.resolve(pages)}/branch.html?state=scrolled`);
    await page.waitForTimeout(2000);
    const seen = await page.evaluate(() => { const l = document.querySelector(".abc-log"); return { width: l.offsetWidth - l.clientWidth, ...window.measure() }; });
    console.log("scrollbar takes space (px)", engine, seen.width);
    check(seen.composerBorder === "0px" && seen.latest === true && seen.latestHit === true, `${engine}: no line; Latest shows and takes the tap`, seen);
    // At the end of the list the scrollbar thumb sits under the fade, so a wash would show on the thumb itself.
    await page.goto(`file://${path.resolve(pages)}/branch.html?state=idle`);
    await page.waitForTimeout(2000);
    const box = await page.locator(".abc-log").boundingBox();
    const strip = seen.width || 14;
    const clip = { x: box.x + box.width - strip, y: box.y + box.height - 24, width: strip, height: 24 };
    await page.mouse.move(box.x + box.width / 2, box.y + 40);
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, `linux-${engine}-end.png`) });
    const withFade = await column(page, reader, clip);
    check(Math.min(...withFade.dark) < 200, `${engine}: the scrollbar is drawn in the strip under the fade`, { darkest: Math.min(...withFade.dark) });
    await page.addStyleTag({ content: ".abc-log::after { visibility: hidden !important }" });
    await page.waitForTimeout(500);
    const without = await column(page, reader, clip);
    check(JSON.stringify(withFade) === JSON.stringify(without), `${engine}: the strip's pixels are the same with and without the fade (24 rows)`, { withFade, without });
    await page.addStyleTag({ content: '.abc-log-wrap::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 16px; z-index: 2147483647; background: linear-gradient(to top, #fff, transparent); pointer-events: none }' });
    await page.waitForTimeout(500);
    const first = await column(page, reader, clip);
    check(JSON.stringify(first) !== JSON.stringify(without), `${engine} control: a fade over the whole list area does wash it`, { first });
    await browser.close();
  }
  console.log(failures.length ? `RESULT FAIL: ${failures.join(" | ")}` : "RESULT PASS");
  process.exit(failures.length ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
