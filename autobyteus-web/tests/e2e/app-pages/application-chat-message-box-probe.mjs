#!/usr/bin/env node
// The message box of the application SDK's ready-made agent chat (`@autobyteus/application-frontend-sdk/agent-chat`) in a
// real browser with visible scrollbars (autobyteus-59; AC-001 and AC-002, and the buttons beside the box).
// The panel is this checkout's SDK source, bundled and mounted with `mountAgentChat` in a plain page, with a stand-in
// client and a stand-in voice service so that the microphone shows. No AutoByteus node, no Nuxt server, no network.
//
// Headless Chrome hides scrollbars by default; a box that scrolls by mistake then takes no width and the fault is not
// seen, so the probe drops `--hide-scrollbars`. The phone sizes run without touch emulation for the same reason.
//
// The following sizing cases run at 1280x850, 390x720 and 320x575, both with and without `* { box-sizing: border-box }`:
//   MB-01 empty, 1, 2, 3 and 5 lines and a long wrapping line: the box holds its text and no scrollbar takes width
//   MB-02 one line is 44 px high at 1280 and 45 px on a narrow page; each text is as high on both kinds of page
//   MB-03 12 lines: 168 px, a scrollbar, and the last line can be reached
//   MB-04 one line again after deleting the text, and after sending it
//   MB-05 the microphone and Send stay 44 px, on the same bottom line as the box
//   MB-07 texts that wrap: the box is as many lines high as the text has, up to 168 px
//   MB-08 the page also styles `textarea { height: 120px }`: the box is as high as on a page that does not
// And with Chrome started at a device scale factor of 0.76, 0.83, 0.91 and 1.1, as the desktop app's zoom gives it, and 1.25,
// 1.5, 1.75, 2 and 3, as an operating system's screen scaling does (Playwright's emulated `deviceScaleFactor` does not round
// the layout the same way and misses faults), with the panel in a frame of each of the three sizes, on both kinds of page:
//   MB-06 empty, 1 to 6 lines and a long wrapping text: the box holds its text and no scrollbar takes width
//
// Language switches on a plain page at 1280 and 320 px wide (autobyteus-1029 AC-001, AC-004):
//   MB-picker-<width> the picker and its choice follow English → Chinese → English without losing the draft
//   MB-voice-<width> switching to Chinese keeps the same recording and adds its words to the draft
//
// Prerequisites: `pnpm install` (no build); Chromium 147 or newer. Uses --browser-executable, then
// PLAYWRIGHT_CHROME_EXECUTABLE_PATH, then installed Chrome/Chromium, then Playwright's browser.
// Run: `pnpm -C autobyteus-web test:e2e:application-chat-message-box [--output-dir=<new folder>]
//   [--browser-executable=<path>]`
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const arg = (name, fallback) => process.argv.find(item => item.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const root = path.resolve(arg('root', path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')));
const webDir = path.join(root, 'autobyteus-web');
const sdkSource = path.join(root, 'autobyteus-application-frontend-sdk/src');
const chromeCandidates = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'];
const executablePath = arg('browser-executable') || process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH || chromeCandidates.find(existsSync);
const { probeOutputDir, prepareOutputDir } = await import(pathToFileURL(path.join(webDir, 'tests/e2e/fixtures/probe-output-dir.mjs')).href);
const outputDir = prepareOutputDir(probeOutputDir(webDir, 'application-chat-message-box', arg('output-dir')));
const { chromium } = createRequire(path.join(webDir, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');

const SIZES = [{ width: 1280, height: 850 }, { width: 390, height: 720 }, { width: 320, height: 575 }];
const PAGES = [{ name: 'border-box', css: '*{box-sizing:border-box}' }, { name: 'content-box', css: '' }];
const TEXTS = [
  ['empty', ''],
  ['1 line', 'Hello'],
  ['2 lines', 'one\ntwo'],
  ['3 lines', 'one\ntwo\nthree'],
  ['5 lines', 'one\ntwo\nthree\nfour\nfive'],
  ['long wrapping line', 'a long line that wraps '.repeat(4)],
];
const TWELVE_LINES = Array.from({ length: 12 }, (_, index) => `line ${index + 1}`).join('\n');
const WRAPPING_TEXTS = [...Array.from({ length: 14 }, (_, index) => 'words '.repeat(6 + index * 2).trim()),
  'word and more '.repeat(9).trim(), 'x'.repeat(130)];
const MAX_HEIGHT = 168;
const SCALES = [0.76, 0.83, 0.91, 1.1, 1.25, 1.5, 1.75, 2, 3];
const SCALED_TEXTS = [...Array.from({ length: 7 }, (_, lines) => [lines ? `${lines} lines` : 'empty',
  Array.from({ length: lines }, (_, index) => `line ${index + 1}`).join('\n')]),
// Also a text that wraps: there no line break gives the number of lines away, the box has to count them.
TEXTS.find(([name]) => name === 'long wrapping line')];
/** A scrollbar is several pixels wide; at a fractional scale the rounded widths around the border differ by less. */
const SCROLLBAR_AT_LEAST = 2;
/** One line, by the panel's breakpoint: 15 px text on a wide page, 16 px on a narrow one. */
const oneLine = width => (width >= 900 ? 44 : 45);

const evidence = { startedAt: new Date().toISOString(), result: 'Fail', platform: `${process.platform}-${process.arch}`,
  node: process.version, browserExecutable: executablePath || 'playwright-default', browserVersion: null, cases: {},
  browserErrors: [], error: null };
const assert = (condition, message) => { if (!condition) throw new Error(message); };
const near = (a, b) => Math.abs(a - b) < 0.5;
const runCase = async (id, run) => {
  const measured = {};
  try {
    await run(measured);
    evidence.cases[id] = { status: 'Pass', measured };
  } catch (error) {
    evidence.cases[id] = { status: 'Fail', measured, error: error.message };
    process.stderr.write(`Fail ${id}: ${error.message}\n`);
  }
};

const pageScript = async () => {
  const bundle = await esbuild.build({
    stdin: {
      contents: `
        import { mountAgentChat } from './agent-chat/index.js';
        import { offerVoiceInput } from './application-voice-input.js';
        import { offerLanguage } from './application-language.js';
        let heard = () => {};
        const client = { agentCommunication: {
          readConversation: async () => ({ entries: [], earlier: null, working: false, ended: true }),
          connect() { throw new Error('This probe has no live connection.'); },
        } };
        const conversation = { address: { bindingId: 'probe', memberAddress: null } };
        if (window.languageCase) {
          let current = 'en-GB';
          const listeners = new Set();
          offerLanguage(client, {
            current: () => current,
            onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
          });
          window.change = tag => { current = tag; for (const fn of listeners) fn(tag); };
          window.requests = [];
          const model = { runtimeKind: 'one', runtimeName: 'River', llmModelIdentifier: 'oak', modelName: 'Oak', llmConfig: null };
          client.agentCommunication.readConversation = async () => ({
            version: 2, model, earlier: null, working: false, ended: true, entries: [{
              kind: 'TURN_FAILURE', entryId: 'f', turnId: 'turn', message: 'Limit',
              failure: { ...model, usageLimit: true, resetsAt: null, continuable: true },
            }],
          });
          const other = { ...model, llmModelIdentifier: 'pine', modelName: 'Pine' };
          client.agentCommunication.switchOptions = async () => ({
            models: [{ ...other, settings: [{ name: 'thinking_enabled', type: 'boolean' }] }], suggested: other,
          });
        } else conversation.send = async () => {};
        offerVoiceInput(client, {
          request: request => {
            if (request.kind === 'watch') return heard({ kind: 'status', available: true, busy: false });
            if (!window.languageCase) return;
            window.requests.push(request);
            const { dictationId } = request;
            if (request.kind === 'start') heard({ kind: 'phase', dictationId, phase: 'recording' });
            if (request.kind === 'stop') heard({ kind: 'ended', dictationId, text: 'water' });
          },
          subscribe: (listener) => { heard = listener; return () => {}; },
          dispose() {},
        });
        mountAgentChat({ client, agentName: 'Helper', placeholder: 'Write a message',
          conversation }).open();`,
      resolveDir: sdkSource,
      loader: 'ts',
    },
    alias: { '@autobyteus/application-sdk-contracts': path.join(root, 'autobyteus-application-sdk-contracts/src/index.ts') },
    bundle: true,
    format: 'iife',
    logLevel: 'error',
    write: false,
  });
  return bundle.outputFiles[0].text;
};

const measure = page => page.evaluate(() => {
  const rect = element => { const { x, y, width, height, bottom } = element.getBoundingClientRect(); return { x, y, width, height, bottom }; };
  const box = document.querySelector('[data-testid="agent-chat-input"]');
  const style = getComputedStyle(box);
  const border = parseFloat(style.borderLeftWidth) + parseFloat(style.borderRightWidth);
  return {
    height: box.getBoundingClientRect().height,
    clientHeight: box.clientHeight,
    scrollHeight: box.scrollHeight,
    scrollbarWidth: box.offsetWidth - box.clientWidth - border,
    value: box.value,
    box: rect(box),
    microphone: rect(document.querySelector('.abc-mic')),
    send: rect(document.querySelector('[data-testid="agent-chat-send"]')),
  };
});

/** How many lines the box's text takes, from a copy of it laid out on its own in the box's width without a scrollbar. */
const textLines = input => input.evaluate(box => {
  const style = getComputedStyle(box);
  const px = name => parseFloat(style[name]);
  const copy = document.createElement('div');
  Object.assign(copy.style, { position: 'absolute', visibility: 'hidden', whiteSpace: 'pre-wrap', overflowWrap: 'break-word',
    font: style.font, lineHeight: style.lineHeight, width: `${box.getBoundingClientRect().width
      - px('paddingLeft') - px('paddingRight') - px('borderLeftWidth') - px('borderRightWidth')}px` });
  copy.textContent = `${box.value}\u200b`;
  document.body.append(copy);
  const lines = Math.round(copy.getBoundingClientRect().height / px('lineHeight'));
  copy.remove();
  return { lines, height: lines * px('lineHeight') + px('paddingTop') + px('paddingBottom') + px('borderTopWidth') + px('borderBottomWidth') };
});

let browser;
try {
  const script = await pageScript();
  browser = await chromium.launch({ headless: true, executablePath, args: ['--disable-dev-shm-usage'],
    ignoreDefaultArgs: ['--hide-scrollbars'] });
  evidence.browserVersion = browser.version();
  assert(Number(evidence.browserVersion.split('.')[0]) >= 147,
    `This check needs Chromium 147 or newer (found ${evidence.browserVersion}): older ones draw the box one device pixel too low at 0.91; the desktop app ships 148.`);
  const heights = {}; // `${width} ${text}` -> the height on each kind of page

  for (const size of SIZES) {
    for (const kind of PAGES) {
      const where = `${kind.name} ${size.width}x${size.height}`;
      const context = await browser.newContext({ viewport: size });
      const page = await context.newPage();
      page.on('pageerror', error => evidence.browserErrors.push(`${where}: ${error.message}`));
      page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(`${where} console: ${message.text()}`); });
      await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><style>${kind.css} body{margin:0;font-family:system-ui}</style><body></body>`);
      await page.addScriptTag({ content: script });
      const input = page.locator('[data-testid="agent-chat-input"]');
      await input.waitFor();
      await page.locator('.abc-mic').waitFor();
      const shot = name => page.screenshot({ path: path.join(outputDir, `${kind.name}-${size.width}x${size.height}-${name}.png`) });
      const states = {};
      for (const [name, text] of TEXTS) {
        await input.fill(text);
        states[name] = await measure(page);
        (heights[`${size.width} ${name}`] ??= {})[kind.name] = states[name].height;
        if (name === 'empty') await shot('empty');
      }

      await runCase(`MB-01 ${where}`, async measured => {
        const wrong = [];
        for (const [name, state] of Object.entries(states)) {
          measured[name] = { height: state.height, clientHeight: state.clientHeight, scrollHeight: state.scrollHeight, scrollbarWidth: state.scrollbarWidth };
          if (state.scrollHeight > state.clientHeight) wrong.push(`${name}: ${state.scrollHeight - state.clientHeight} px higher than the box`);
          if (state.scrollbarWidth !== 0) wrong.push(`${name}: a scrollbar takes ${state.scrollbarWidth} px`);
        }
        assert(states['long wrapping line'].height > states['1 line'].height, 'the long line did not wrap');
        assert(wrong.length === 0, wrong.join('; '));
      });

      await runCase(`MB-02 ${where}`, async measured => {
        Object.assign(measured, Object.fromEntries(Object.entries(states).map(([name, state]) => [name, state.height])));
        for (const name of ['empty', '1 line']) {
          assert(near(states[name].height, oneLine(size.width)), `${name}: ${states[name].height} px, expected ${oneLine(size.width)}`);
        }
      });

      await runCase(`MB-07 ${where}`, async measured => {
        const wrong = [];
        const counts = new Set();
        for (const [index, wrapping] of WRAPPING_TEXTS.entries()) {
          await input.fill(wrapping);
          const expected = await textLines(input);
          const { height, scrollbarWidth } = await measure(page);
          counts.add(expected.lines);
          measured[`text ${index + 1}`] = { lines: expected.lines, height, scrollbarWidth };
          const limit = Math.min(MAX_HEIGHT, Math.max(oneLine(size.width), expected.height));
          if (!near(height, limit)) wrong.push(`text ${index + 1}, ${expected.lines} lines: ${height} px, expected ${limit}`);
          if (expected.height < MAX_HEIGHT && scrollbarWidth !== 0) wrong.push(`text ${index + 1}: a scrollbar takes ${scrollbarWidth} px`);
        }
        if (size.width < 900) assert(counts.has(4), `no text wraps to four lines: ${[...counts]}`);
        assert(wrong.length === 0, wrong.join('; '));
      });

      await runCase(`MB-08 ${where}`, async measured => {
        const own = await page.addStyleTag({ content: 'textarea{height:120px}' });
        const wrong = [];
        for (const [name, text] of TEXTS.filter(([name]) => ['empty', '1 line', '3 lines'].includes(name))) {
          await input.fill(text);
          measured[name] = (await measure(page)).height;
          if (!near(measured[name], states[name].height)) wrong.push(`${name}: ${measured[name]} px, ${states[name].height} without it`);
        }
        await own.evaluate(element => element.remove());
        assert(wrong.length === 0, wrong.join('; '));
      });

      await runCase(`MB-05 ${where}`, async measured => {
        const { box, microphone, send } = states.empty;
        Object.assign(measured, { box, microphone, send });
        for (const [name, button] of [['microphone', microphone], ['Send', send]]) {
          assert(near(button.width, 44) && near(button.height, 44), `${name} is ${button.width}x${button.height}`);
          assert(near(button.bottom, box.bottom), `${name} ends at ${button.bottom}, the box at ${box.bottom}`);
        }
      });

      await runCase(`MB-03 ${where}`, async measured => {
        await input.fill(TWELVE_LINES);
        const state = await measure(page);
        const reached = await input.evaluate(box => { box.scrollTop = box.scrollHeight; return box.scrollTop + box.clientHeight >= box.scrollHeight - 1; });
        Object.assign(measured, { height: state.height, clientHeight: state.clientHeight, scrollHeight: state.scrollHeight, scrollbarWidth: state.scrollbarWidth, reached });
        await shot('12-lines');
        assert(near(state.height, MAX_HEIGHT), `${state.height} px, expected ${MAX_HEIGHT}`);
        assert(state.scrollHeight > state.clientHeight, 'the box does not scroll');
        assert(reached, 'the last line cannot be reached');
        // Where scrollbars take no width (macOS overlay scrollbars), only the heights above tell; elsewhere a width
        // here shows that the measurements of MB-01 can see a scrollbar at all.
        if (process.platform !== 'darwin') assert(state.scrollbarWidth > 0, 'no scrollbar takes width: are scrollbars hidden?');
      });

      await runCase(`MB-04 ${where}`, async measured => {
        await input.fill(TWELVE_LINES);
        await input.fill('');
        measured.afterDeleting = (await measure(page)).height;
        await input.fill('one\ntwo\nthree');
        await input.press('Enter');
        const sent = await measure(page);
        Object.assign(measured, { afterSending: sent.height, valueAfterSending: sent.value });
        assert(near(measured.afterDeleting, oneLine(size.width)), `${measured.afterDeleting} px after deleting`);
        assert(sent.value === '', `the box still holds ${JSON.stringify(sent.value)}`);
        assert(near(sent.height, oneLine(size.width)), `${sent.height} px after sending`);
      });

      await context.close();
    }
  }

  // 1029 AC-001/004: at each size choose a non-default setting and keep it through
  // both switches. The voice fixture only answers the panel's own requests.
  for (const width of [1280, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 800 }, reducedMotion: 'reduce', locale: 'en-GB' });
    page.on('pageerror', error => evidence.browserErrors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') evidence.browserErrors.push(message.text()); });
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width"><body></body>');
    await page.evaluate(() => { window.languageCase = true; });
    await page.addScriptTag({ content: script });
    const input = page.getByTestId('agent-chat-input');
    const change = tag => page.evaluate(tag => window.change(tag), tag);
    await runCase('MB-picker-' + width, async measured => {
      await input.fill('My question');
      await page.getByTestId('agent-chat-switch-model').click();
      await page.locator('.abc-select-compact').click();
      await page.getByRole('option', { name: 'On', exact: true }).click();
      for (const tag of ['en', 'zh-CN', 'en-GB']) {
        await change(tag);
        const zh = tag === 'zh-CN';
        const choice = await page.locator('.abc-select-compact .abc-select-name').innerText();
        const submit = await page.getByTestId('agent-chat-picker-submit').innerText();
        const title = await page.locator('.abc-failure-title').innerText();
        const overflow = await page.locator('.abc-head, .abc-log, .abc-picker, .abc-panel button').evaluateAll(nodes =>
          nodes.filter(node => node.clientWidth && node.scrollWidth > node.clientWidth + 1).map(node => node.className));
        measured[tag] = { title, choice, submit, overflow, draft: await input.inputValue() };
        assert(choice === (zh ? '开' : 'On') && submit === (zh ? '切换并继续' : 'Switch and continue')
          && title.includes(zh ? '用量已达上限' : 'River') && measured[tag].draft === 'My question' && !overflow.length,
          JSON.stringify(measured[tag]));
        await page.screenshot({ path: path.join(outputDir, 'picker-' + width + '-' + tag + '.png') });
      }
      await page.getByTestId('agent-chat-picker-cancel').click();
    });
    await runCase('MB-voice-' + width, async measured => {
      await input.fill('Please');
      await page.getByRole('button', { name: 'Start voice input' }).click();
      await page.getByRole('button', { name: 'Stop recording' }).waitFor();
      await change('zh-CN');
      measured.recording = await page.locator('.abc-voice-text').innerText();
      assert(measured.recording === '正在录音…完成后点击停止。', measured.recording);
      await page.getByRole('button', { name: '停止录音' }).click();
      measured.draft = await input.inputValue();
      measured.requests = await page.evaluate(() => window.requests);
      const [start, stop] = measured.requests;
      assert(start.kind === 'start' && stop.kind === 'stop' && start.dictationId === stop.dictationId
        && measured.requests.length === 2 && measured.draft === 'Please water', JSON.stringify(measured));
    });
    await page.close();
  }

  for (const scale of SCALES) {
    const scaled = await chromium.launch({ headless: true, executablePath, ignoreDefaultArgs: ['--hide-scrollbars'],
      args: ['--disable-dev-shm-usage', `--force-device-scale-factor=${scale}`, '--window-size=1280,900'] });
    try {
      for (const size of SIZES) {
        for (const kind of PAGES) {
          const where = `${kind.name} ${size.width}x${size.height} at ${scale}`;
          // No emulated viewport: it would replace the browser's own scale. The frame gives the panel its size.
          const context = await scaled.newContext({ viewport: null });
          const page = await context.newPage();
          page.on('pageerror', error => evidence.browserErrors.push(`${where}: ${error.message}`));
          await page.setContent(`<!doctype html><body style="margin:0"><iframe style="display:block;border:0;width:${size.width}px;height:${size.height}px"></iframe>`);
          const frame = await (await page.$('iframe')).contentFrame();
          await frame.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><style>${kind.css} body{margin:0;font-family:system-ui}</style><body></body>`);
          await frame.addScriptTag({ content: script });
          const input = frame.locator('[data-testid="agent-chat-input"]');
          await input.waitFor();
          await runCase(`MB-06 ${where}`, async measured => {
            const [ratio, width] = await frame.evaluate(() => [window.devicePixelRatio, window.innerWidth]);
            // Below 100 % the frame's edges fall between device pixels, and its width may come out 1 px short.
            assert(Math.abs(ratio - scale) < 0.001 && Math.abs(width - size.width) <= 1, `the frame is ${width} wide at ${ratio}`);
            const wrong = [];
            for (const [name, text] of SCALED_TEXTS) {
              await input.fill(text);
              const state = await measure(frame);
              measured[name] = { height: state.height, clientHeight: state.clientHeight, scrollHeight: state.scrollHeight, scrollbarWidth: state.scrollbarWidth };
              if (state.scrollHeight > state.clientHeight) wrong.push(`${name}: ${state.scrollHeight - state.clientHeight} px higher than the box`);
              if (state.scrollbarWidth >= SCROLLBAR_AT_LEAST) wrong.push(`${name}: a scrollbar takes ${Math.round(state.scrollbarWidth)} px`);
            }
            assert(wrong.length === 0, wrong.join('; '));
          });
          await context.close();
        }
      }
    } finally {
      await scaled.close();
    }
  }

  await runCase('MB-02 both kinds of page', async measured => {
    Object.assign(measured, heights);
    const wrong = Object.entries(heights).filter(([, both]) => !near(both['border-box'], both['content-box']));
    assert(wrong.length === 0, wrong.map(([name, both]) => `${name}: ${both['border-box']} and ${both['content-box']}`).join('; '));
  });

  assert(evidence.browserErrors.length === 0, `browser errors: ${JSON.stringify(evidence.browserErrors)}`);
  const failed = Object.entries(evidence.cases).filter(([, one]) => one.status !== 'Pass').map(([id]) => id);
  assert(failed.length === 0, `${failed.length} of ${Object.keys(evidence.cases).length} cases failed`);
  evidence.result = 'Pass';
} catch (error) {
  evidence.error = error?.stack || String(error);
  process.stderr.write(`${error.message}\n`);
} finally {
  if (browser) await browser.close().catch(error => { evidence.error ??= error.message; evidence.result = 'Fail'; });
  evidence.finishedAt = new Date().toISOString();
  await fs.writeFile(path.join(outputDir, 'result.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'result.json')}\n`);
  if (evidence.result !== 'Pass') process.exitCode = 1;
}
