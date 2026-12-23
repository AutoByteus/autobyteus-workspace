// API-12 (autobyteus-930): the built panel in Android Chrome on an emulator, touched through Android's own input.
//   node android-chrome.cjs <tools checkout> <serial> <page port> <out folder>
// The page server (serve.cjs) must be running on 127.0.0.1:<page port>. adb reverse carries it into the emulator; the
// probe reads the page over Chrome's DevTools and scrolls and taps with `adb shell input`, as a finger does.
const path = require("node:path"), fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const [tools, serial, port, out] = process.argv.slice(2);
const { chromium } = require(path.join(tools, "autobyteus-web/node_modules/playwright-core"));
const ADB = path.join(process.env.ANDROID_SDK, "platform-tools/adb");
const adb = (...args) => execFileSync(ADB, ["-s", serial, ...args], { maxBuffer: 64 * 1024 * 1024 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shot = (name) => fs.writeFileSync(path.join(out, `android-${name}.png`), adb("exec-out", "screencap", "-p"));
const failures = [];
const check = (ok, name, detail) => { console.log(`${ok ? "PASS" : "FAIL"} ${name} ${JSON.stringify(detail)}`); if (!ok) failures.push(name); };

(async () => {
  fs.mkdirSync(out, { recursive: true });
  adb("reverse", `tcp:${port}`, `tcp:${port}`);
  adb("shell", "echo 'chrome --disable-fre --no-default-browser-check --no-first-run' > /data/local/tmp/chrome-command-line");
  adb("shell", "am", "set-debug-app", "--persistent", "com.android.chrome");
  adb("shell", "am", "force-stop", "com.android.chrome");
  adb("shell", "am", "start", "-a", "android.intent.action.VIEW", "-d", `http://127.0.0.1:${port}/branch.html?state=idle`, "com.android.chrome");
  await sleep(8000);
  adb("forward", "tcp:9229", "localabstract:chrome_devtools_remote");
  const browser = await chromium.connectOverCDP("http://127.0.0.1:9229");
  console.log("Android", adb("shell", "getprop", "ro.build.version.release").toString().trim(), "Chrome", browser.version());
  const context = browser.contexts()[0];
  const page = context.pages().find((p) => p.url().includes(`:${port}/`)) ?? context.pages()[0];
  const measure = () => page.evaluate(() => window.measure());
  const load = async (file, state) => {
    await page.goto(`http://127.0.0.1:${port}/${file}.html?state=${state}`, { waitUntil: "load" });
    await sleep(2500);
  };
  const still = async () => {
    let last = -1;
    for (let i = 0; i < 40; i += 1) {
      const top = await page.evaluate(() => document.querySelector(".abc-log").scrollTop);
      if (top === last) return;
      last = top;
      await sleep(250);
    }
  };
  // Where a CSS point of the page lies on the screen: tap a known screen point and see which page point got it.
  const calibrate = async () => {
    await page.evaluate(() => { window.__touch = null; document.addEventListener("touchstart", (e) => { window.__touch = [e.touches[0].clientX, e.touches[0].clientY]; }, { once: true, capture: true, passive: true }); });
    adb("shell", "input", "tap", "300", "700");
    await sleep(700);
    const [x, y] = await page.evaluate(() => window.__touch);
    const dpr = await page.evaluate(() => devicePixelRatio);
    return { dpr, toScreen: (cx, cy) => [Math.round(300 + (cx - x) * dpr), Math.round(700 + (cy - y) * dpr)] };
  };

  await load("released", "idle");
  const before = await measure();
  console.log("released idle", JSON.stringify(before));
  shot("released-idle");

  await load("branch", "idle");
  const idle = await measure();
  check(idle.composerBorder === "0px" && before.composerBorder !== "0px", "no line above the input (released has one)", [before.composerBorder, idle.composerBorder]);
  check(Math.abs(idle.distance) < 1 && idle.lastGap >= 15 && !idle.latest, "at the end the last message stands above the fade", idle);
  shot("branch-idle");

  const screen = await calibrate();
  const box = await page.evaluate(() => { const r = document.querySelector(".abc-log").getBoundingClientRect(); return { x: r.x + r.width / 2, top: r.top, bottom: r.bottom }; });
  const [sx, sTop] = screen.toScreen(box.x, box.top + 40);
  const [, sBottom] = screen.toScreen(box.x, box.bottom - 40);
  // a finger flick downwards: older messages, with momentum
  adb("shell", "input", "swipe", String(sx), String(sTop), String(sx), String(sBottom), "120");
  await sleep(400); await still();
  const scrolled = await measure();
  check(scrolled.distance > 40 && scrolled.latest && scrolled.latestHit === true, "after a flick up, Latest shows and takes the tap", scrolled);
  shot("branch-scrolled");

  const jump = await page.evaluate(() => { const r = document.querySelector(".abc-jump").getBoundingClientRect(); return [r.x + r.width / 2, r.bottom - 3]; });
  const [jx, jy] = screen.toScreen(...jump);
  adb("shell", "input", "tap", String(jx), String(jy));
  await sleep(1200); await still();
  const latest = await measure();
  check(Math.abs(latest.distance) < 1 && !latest.latest, "a finger tap on Latest's lower edge goes to the newest message", latest);

  // 2.625 device pixels per CSS pixel: scrollHeight and clientHeight are rounded, scrollTop is not, so "at the end" reads
  // within one CSS pixel. The released panel is measured in the same states as the control.
  const working = {}, stream = {};
  for (const file of ["released", "branch"]) {
    await load(file, "working");
    working[file] = await measure();
    shot(`${file}-working`);
    await load(file, "stream");
    await sleep(8000);
    const reports = fs.readFileSync(path.join(out, "reports.jsonl"), "utf8").trim().split("\n").map(JSON.parse).filter((r) => r.page === `/${file}.html` && r.state === "stream" && r.viewport[0] < 500);
    stream[file] = reports.at(-1);
    shot(`${file}-after-stream`);
  }
  console.log("released working", JSON.stringify(working.released));
  console.log("released stream", JSON.stringify(stream.released));
  check(working.branch.composerBorder === "0px" && working.branch.workBorder === "0px" && Math.abs(working.branch.distance) <= 1 && !working.branch.latest && working.released.workBorder !== "0px", "working: no line (released has one), at the end", { released: [working.released.workBorder, working.released.distance], branch: [working.branch.workBorder, working.branch.distance] });
  check(stream.branch.worstDistance <= 1 && stream.branch.latestShownSteps === 0 && stream.branch.distinctHeights > 10, "the list follows the reply as it arrives, as the released panel does", { released: stream.released, branch: stream.branch });

  await browser.close();
  console.log(failures.length ? `RESULT FAIL: ${failures.join(" | ")}` : "RESULT PASS");
  process.exit(failures.length ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
