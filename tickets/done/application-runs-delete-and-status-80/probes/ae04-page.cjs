// AE-04 probe: the standalone host's page creates a brief through its backend and lists it.
const { createRequire } = require("node:module");
const fs = require("node:fs");
const requireFromWeb = createRequire("/home/autobyteus/workspace/autobyteus-80/autobyteus-web/package.json");
const { chromium } = requireFromWeb("playwright-core");
const exe = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((f) => fs.existsSync(f));
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: exe, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  await page.goto(process.argv[2], { waitUntil: "domcontentloaded" });
  await page.locator("#brief-title-input").waitFor({ timeout: 60000 });
  await page.fill("#brief-title-input", "AE-04 standalone brief");
  await page.click("#create-brief-button");
  await page.locator("[data-brief-id]").first().waitFor({ timeout: 60000 });
  const listed = await page.locator("#brief-list").innerText();
  await page.screenshot({ path: process.argv[3], fullPage: true });
  console.log(JSON.stringify({ listed: listed.replace(/\s+/g, " ").slice(0, 300), errors }));
  await browser.close();
})().catch((e) => { console.error("AE04_PROBE_FAILED", e.message); process.exit(1); });
