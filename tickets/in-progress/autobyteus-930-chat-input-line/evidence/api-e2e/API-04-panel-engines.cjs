// API-04 (autobyteus-930): the released chat panel against this branch's panel, same states, same engine.
//   node panel-engines.cjs --tools=<AutoByteus checkout with packages> --base=<released dist> --head=<branch dist> --out=<folder>
// --base/--head are `@autobyteus/application-frontend-sdk/dist` folders whose imports resolve. Scripted client, made-up
// text, no node, no network. Prints one JSON line per engine/build/state and one PASS/FAIL line per check; exit 1 on FAIL.
const path = require("node:path");
const fs = require("node:fs");
const arg = (name, fallback) => process.argv.find((item) => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const tools = arg("tools");
const out = path.resolve(arg("out"));
fs.mkdirSync(out, { recursive: true });
const esbuild = require(path.join(tools, "autobyteus-application-devkit/node_modules/esbuild"));
const playwright = require(path.join(tools, "autobyteus-web/node_modules/playwright-core"));

const bundle = async (dist) => (await esbuild.build({
  entryPoints: [path.join(__dirname, "panel-page.js")], bundle: true, write: false, format: "iife", logLevel: "silent",
  plugins: [{ name: "panel", setup: (build) => build.onResolve({ filter: /^PANEL\// }, (a) => ({ path: path.join(path.resolve(dist), a.path.slice(6)) })) }],
})).outputFiles[0].text;

const PAGE = '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}</style><body style="margin:0;font:16px system-ui;background:#f8fafc"><div style="padding:20px"><b>Booking tool</b><p>7 leads</p></div>';
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 720 };
const INK = ".abc-agent .abc-text, .abc-user .abc-bubble { background: #000 !important; color: #000 !important }";
const SCROLLBARS = {
  chromium: { executablePath: path.join(__dirname, "chrome-always-scrollbars.sh"), ignoreDefaultArgs: ["--hide-scrollbars"] },
  webkit: {},
  firefox: { firefoxUserPrefs: { "ui.useOverlayScrollbars": 0 } },
};

fs.writeFileSync(path.join(__dirname, "chrome-always-scrollbars.sh"),
  `#!/bin/bash\nexec "${playwright.chromium.executablePath()}" "$@" -AppleShowScrollBars Always\n`, { mode: 0o755 });

const failures = [];
const check = (ok, name, detail) => {
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${detail === undefined ? "" : " " + JSON.stringify(detail)}`);
  if (!ok) failures.push(name);
};

const measure = () => {
  const q = (s) => document.querySelector(s);
  const rect = (s) => q(s)?.getBoundingClientRect();
  const log = q(".abc-log"), wrap = rect(".abc-log-wrap"), jump = q(".abc-jump"), workbar = q(".abc-workbar");
  const under = (s) => { const r = rect(s); return r && r.height ? +(wrap.bottom - r.bottom).toFixed(1) : null; };
  const last = log.lastElementChild;
  const j = jump.hidden ? null : jump.getBoundingClientRect();
  return {
    composerBorder: getComputedStyle(q(".abc-composer")).borderTopWidth,
    workBorder: workbar.hidden ? null : getComputedStyle(workbar).borderTopWidth,
    client: log.clientHeight, scroll: log.scrollHeight, top: Math.round(log.scrollTop),
    distance: +(log.scrollHeight - log.scrollTop - log.clientHeight).toFixed(1),
    lastGap: last ? +(log.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom).toFixed(1) : null,
    centre: last ? +(last.getBoundingClientRect().top + last.getBoundingClientRect().height / 2 - log.getBoundingClientRect().top - log.clientHeight / 2).toFixed(1) : null,
    latest: !jump.hidden, latestHit: j ? jump.contains(document.elementFromPoint(j.left + j.width / 2, j.bottom - 2)) : null,
    underList: under(".abc-options"), underCard: under(".abc-failure"),
  };
};

/** The darkest luminance of each pixel row in the lowest 24 px of the list, over the columns that hold text. */
const inkRows = async (page, reader, columns = null) => {
  const log = await page.locator(".abc-log").boundingBox();
  const clip = columns ?? { x: log.x + 24, y: log.y + log.height - 24, width: log.width - 80, height: 24 };
  const png = (await page.screenshot({ clip, scale: "css" })).toString("base64");
  return reader.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width; canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;
    const rows = [];
    for (let y = 0; y < image.height; y += 1) {
      let darkest = 255;
      for (let x = 0; x < image.width; x += 1) {
        const i = (y * image.width + x) * 4;
        darkest = Math.min(darkest, Math.round(0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]));
      }
      rows.push(darkest);
    }
    return rows;
  }, png);
};

const open = async (browser, code, viewport, extra = {}) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, reducedMotion: "reduce", ...extra });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent(PAGE);
  await page.addScriptTag({ content: code });
  await page.evaluate(() => window.panel.mount());
  await page.waitForTimeout(250);
  page.pageErrors = errors;
  return page;
};
const act = async (page, name, ...args) => {
  await page.evaluate(([n, a]) => window.panel[n](...a), [name, args]);
  await page.waitForTimeout(120);
};
const scrollUp = async (page, pixels) => {
  await page.evaluate((p) => { const log = document.querySelector(".abc-log"); log.scrollTop = log.scrollHeight - log.clientHeight - p; }, pixels);
  await page.waitForTimeout(150);
};

(async () => {
  const code = { base: await bundle(arg("base")), head: await bundle(arg("head")) };
  check(!code.base.includes("abc-log::after") && code.head.includes("abc-log::after"), "builds: released has no fade, branch has it");
  for (const engine of ["chromium", "firefox", "webkit"]) {
    const browser = await playwright[engine].launch();
    console.log(`ENGINE ${engine} ${browser.version()}`);
    const reader = await browser.newPage();
    const seen = { base: {}, head: {} };
    for (const build of ["base", "head"]) {
      for (const [size, viewport] of [["phone", PHONE], ["desktop", DESKTOP]]) {
        const page = await open(browser, code[build], viewport);
        const record = async (state) => {
          const m = await page.evaluate(measure);
          seen[build][`${size}-${state}`] = m;
          console.log(JSON.stringify({ engine, build, state: `${size}-${state}`, ...m }));
          if (build === "head") await page.screenshot({ path: path.join(out, `${engine}-${size}-${state}.png`) });
        };
        await record("idle-end");
        await scrollUp(page, 97); await record("idle-scrolled");
        await page.click(".abc-jump");
        await page.waitForFunction(() => { const l = document.querySelector(".abc-log"); return l.scrollHeight - l.scrollTop - l.clientHeight < 1; }, null, { timeout: 4000 }).catch(() => undefined);
        await page.waitForTimeout(150); await record("after-latest");
        await act(page, "working"); await record("working-end");
        await scrollUp(page, 97); await record("working-scrolled");
        await act(page, "idle");
        for (const state of ["empty", "loading", "loadError"]) { await act(page, state); await record(state); }
        // earlier messages arrive above what the user reads
        await act(page, "idle");
        await scrollUp(page, await page.evaluate(() => { const l = document.querySelector(".abc-log"); return l.scrollHeight - l.clientHeight - 20; }));
        await act(page, "loadingEarlier");
        const anchor = () => page.evaluate(() => [...document.querySelectorAll(".abc-bubble")].find((e) => e.textContent.startsWith("Only keep")).getBoundingClientRect().top);
        const before = await anchor();
        await act(page, "prependEarlier");
        seen[build][`${size}-prepend`] = { shift: +((await anchor()) - before).toFixed(1) };
        console.log(JSON.stringify({ engine, build, state: `${size}-prepend`, ...seen[build][`${size}-prepend`] }));
        // the reply arrives piece by piece
        await act(page, "idle");
        await page.evaluate(() => { const l = document.querySelector(".abc-log"); l.scrollTop = l.scrollHeight; });
        const steps = [];
        for (let n = 1; n <= 30; n += 1) {
          await page.evaluate((k) => window.panel.stream(k), n);
          await page.waitForTimeout(40);
          steps.push(await page.evaluate(measure));
          if (n === 15 && build === "head") await page.screenshot({ path: path.join(out, `${engine}-${size}-streaming.png`) });
        }
        await act(page, "streamEnd"); await record("stream-done");
        seen[build][`${size}-stream`] = {
          worstDistance: Math.max(...steps.map((s) => Math.abs(s.distance))), latestShown: steps.filter((s) => s.latest).length,
          scrollHeights: new Set(steps.map((s) => s.scroll)).size, finalScroll: steps.at(-1).scroll,
        };
        console.log(JSON.stringify({ engine, build, state: `${size}-stream`, ...seen[build][`${size}-stream`] }));
        check(page.pageErrors.length === 0, `${engine} ${build} ${size}: no page error`, page.pageErrors);
        await page.close();
        const second = await open(browser, code[build], viewport);
        const recordFailed = async (state) => {
          const m = await second.evaluate(measure);
          seen[build][`${size}-${state}`] = m;
          console.log(JSON.stringify({ engine, build, state: `${size}-${state}`, ...m }));
          if (build === "head") await second.screenshot({ path: path.join(out, `${engine}-${size}-${state}.png`) });
        };
        await act(second, "failed");
        await second.click("[data-testid=agent-chat-switch-model]"); await second.waitForTimeout(500); await recordFailed("failed-picker");
        await second.click("[data-testid=agent-chat-picker-model]"); await second.waitForTimeout(400); await recordFailed("failed-list");
        check(second.pageErrors.length === 0, `${engine} ${build} ${size}: no page error on the failed turn`, second.pageErrors);
        await second.close();
      }
    }

    const b = seen.base, h = seen.head;
    for (const key of Object.keys(h)) {
      const m = h[key];
      if (m.composerBorder !== undefined) {
        check(m.composerBorder === "0px" && (m.workBorder === null || m.workBorder === "0px"), `${engine} ${key}: no line`, [m.composerBorder, m.workBorder]);
      }
    }
    check(b["phone-idle-end"].composerBorder === "1px" && b["phone-working-end"].workBorder === "1px", `${engine} control: the released panel has the line idle and working`);
    for (const size of ["phone", "desktop"]) {
      for (const state of ["idle-end", "idle-scrolled", "after-latest", "working-end", "working-scrolled", "stream-done"]) {
        const x = b[`${size}-${state}`], y = h[`${size}-${state}`];
        if (x.scroll > x.client + 1) {
          check(y.scroll === x.scroll && y.client === x.client + (state.startsWith("working") ? 0 : 1), `${engine} ${size}-${state}: the fade adds no height`, { released: [x.scroll, x.client], branch: [y.scroll, y.client] });
        }
      }
      for (const state of ["idle-end", "working-end", "after-latest", "stream-done"]) {
        const y = h[`${size}-${state}`];
        check(Math.abs(y.distance) < 1 && !y.latest, `${engine} ${size}-${state}: at the end, no Latest`, [y.distance, y.latest]);
        if (y.scroll > y.client + 1) check(y.lastGap >= 15, `${engine} ${size}-${state}: the last message ends at or above the fade`, y.lastGap);
      }
      for (const state of ["idle-scrolled", "working-scrolled"]) {
        const y = h[`${size}-${state}`];
        if (y.scroll > y.client + 1) check(y.latest && y.latestHit === true, `${engine} ${size}-${state}: Latest shows and takes the tap at its lower edge`, [y.latest, y.latestHit]);
      }
      const picker = h[`${size}-failed-picker`], list = h[`${size}-failed-list`];
      check(picker.underCard >= 15, `${engine} ${size}: the failed card stands above the fade`, { underCard: picker.underCard, released: b[`${size}-failed-picker`].underCard });
      check(list.underList >= 15, `${engine} ${size}: the model list stands above the fade`, { underList: list.underList, released: b[`${size}-failed-list`].underList });
      for (const state of ["empty", "loading", "loadError"]) {
        check(Math.abs(h[`${size}-${state}`].centre - b[`${size}-${state}`].centre) <= 1, `${engine} ${size}-${state}: centred as before`, [b[`${size}-${state}`].centre, h[`${size}-${state}`].centre]);
      }
      check(Math.abs(h[`${size}-prepend`].shift - b[`${size}-prepend`].shift) <= 1, `${engine} ${size}: earlier messages keep the reading place as before`, [b[`${size}-prepend`].shift, h[`${size}-prepend`].shift]);
      const s = h[`${size}-stream`];
      check(s.worstDistance < 1 && s.latestShown === 0 && s.scrollHeights > 10, `${engine} ${size}: the list follows the reply as it arrives (30 steps)`, { branch: s, released: b[`${size}-stream`] });
    }

    // Painting: black messages, so every row of the list's last 24 px shows how much the fade lightens it.
    for (const build of ["base", "head"]) {
      const page = await open(browser, code[build], PHONE);
      await page.addStyleTag({ content: INK });
      await page.evaluate(() => { const l = document.querySelector(".abc-log"); l.scrollTop = l.scrollHeight; });
      // scroll so that the last (black) message runs past the list's lower edge
      await scrollUp(page, 40);
      const scrolled = await inkRows(page, reader);
      await page.evaluate(() => { const l = document.querySelector(".abc-log"); l.scrollTop = l.scrollHeight; });
      await page.waitForTimeout(150);
      const atEnd = await inkRows(page, reader);
      console.log(JSON.stringify({ engine, build, ink: "scrolled", rows: scrolled }));
      console.log(JSON.stringify({ engine, build, ink: "at-end", rows: atEnd }));
      if (build === "head") {
        const tail = scrolled.slice(-16);
        check(scrolled.slice(0, 7).every((v) => v < 20) && tail.every((v, i) => i === 0 || v >= tail[i - 1] - 2) && tail.at(-1) > 225 && tail[7] > 60 && tail[7] < 200,
          `${engine}: text behind the input fades out over 16 px`, tail);
        check(atEnd.slice(0, 8).every((v) => v < 20) && atEnd.slice(-15).every((v) => v > 240), `${engine}: at the end the last message is fully sharp and the 16 px under it are empty`, atEnd);
      } else {
        check(scrolled.every((v) => v < 20), `${engine} control: the released panel cuts the same text with no fade`, scrolled.slice(-6));
      }
      await page.close();
    }

    // Forced colours (a Windows contrast theme): the fade must not paint a band of its own colour.
    if (engine !== "webkit") {
      const page = await open(browser, code.head, PHONE, { forcedColors: "active", colorScheme: "dark" });
      await scrollUp(page, 40);
      const withFade = await inkRows(page, reader);
      await page.screenshot({ path: path.join(out, `${engine}-phone-forced-colors.png`) });
      await page.addStyleTag({ content: ".abc-log::after { visibility: hidden !important }" });
      await page.waitForTimeout(150);
      const without = await inkRows(page, reader);
      check(JSON.stringify(withFade) === JSON.stringify(without), `${engine}: with forced colours the fade paints nothing`, { withFade: withFade.slice(-6), without: without.slice(-6) });
      await page.close();
    }
    await browser.close();

    // The list's own scrollbar, one that takes space: its pixels with and without the fade, and with the first design's fade.
    const barred = await playwright[engine].launch(SCROLLBARS[engine]);
    const page = await open(barred, code.head, DESKTOP);
    await scrollUp(page, 60);
    const width = await page.evaluate(() => { const l = document.querySelector(".abc-log"); return l.offsetWidth - l.clientWidth; });
    if (width > 0) {
      const logBox = await page.locator(".abc-log").boundingBox();
      const column = { x: logBox.x + logBox.width - width, y: logBox.y + logBox.height - 24, width, height: 24 };
      const second = await barred.newPage();
      const withFade = await inkRows(page, second, column);
      await page.screenshot({ path: path.join(out, `${engine}-desktop-scrollbar.png`) });
      await page.addStyleTag({ content: ".abc-log::after { visibility: hidden !important }" });
      await page.waitForTimeout(200);
      const without = await inkRows(page, second, column);
      await page.addStyleTag({ content: '.abc-log-wrap::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 16px; background: linear-gradient(to top, #fff, transparent); pointer-events: none }' });
      await page.waitForTimeout(200);
      const first = await inkRows(page, second, column);
      check(JSON.stringify(withFade) === JSON.stringify(without), `${engine}: the ${width} px scrollbar is not faded`, { withFade: withFade.slice(-6), without: without.slice(-6) });
      check(JSON.stringify(first) !== JSON.stringify(without), `${engine} control: the first design's fade does wash that scrollbar`, { first: first.slice(-6), without: without.slice(-6) });
    } else {
      console.log(`NOTE ${engine}: no scrollbar that takes space in this launch; scrollbar not checked here`);
    }
    await barred.close();
  }
  console.log(failures.length ? `RESULT FAIL (${failures.length}): ${failures.join(" | ")}` : "RESULT PASS");
  process.exit(failures.length ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
