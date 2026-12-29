// MB-06: where scrollHeight is more than clientHeight, can the box really scroll, and does a scrollbar take width?
// The probe's own setup (frame of each size, real --force-device-scale-factor, visible scrollbars) at every scale it uses.
// Control: the same box made 1, 2 and 3 px too low must be found scrollable. Run from the worktree root.
import path from 'node:path';
import { createRequire } from 'node:module';
const root = process.cwd(), web = path.join(root, 'autobyteus-web'), sdk = path.join(root, 'autobyteus-application-frontend-sdk/src');
const { chromium } = createRequire(path.join(web, 'package.json'))('playwright-core');
const esbuild = createRequire(path.join(root, 'autobyteus-application-devkit/package.json'))('esbuild');
const script = (await esbuild.build({ stdin: { contents: `import { mountAgentChat } from './agent-chat/index.js';
  const client = { agentCommunication: { readConversation: async () => ({ entries: [], earlier: null, working: false, ended: true }), connect() { throw new Error('none'); } } };
  mountAgentChat({ client, agentName: 'Helper', placeholder: 'Write a message', conversation: { address: { bindingId: 'p', memberAddress: null }, send: async () => {} } }).open();`,
  resolveDir: sdk, loader: 'ts' }, alias: { '@autobyteus/application-sdk-contracts': path.join(root, 'autobyteus-application-sdk-contracts/src/index.ts') },
  bundle: true, format: 'iife', write: false })).outputFiles[0].text;
const texts = [...Array.from({ length: 7 }, (_, n) => [n ? `${n} lines` : 'empty', Array.from({ length: n }, (_, i) => `line ${i + 1}`).join('\n')]), ['long wrapping line', 'a long line that wraps '.repeat(4)]];
const read = (box, lower) => {
  const s = getComputedStyle(box), b = parseFloat(s.borderLeftWidth) + parseFloat(s.borderRightWidth);
  const before = box.getBoundingClientRect().height;
  if (lower) { box.style.height = `${before - lower}px`; box.style.minHeight = '0'; }
  box.scrollTop = 0; box.scrollTop = 1000; const moved = box.scrollTop; box.scrollTop = 0;
  const out = { height: box.getBoundingClientRect().height, client: box.clientHeight, scroll: box.scrollHeight, moved, bar: box.offsetWidth - box.clientWidth - b,
    padding: s.paddingTop + '/' + s.paddingBottom, border: s.borderTopWidth, line: s.lineHeight };
  if (lower) { box.style.height = ''; box.style.minHeight = ''; }
  return out;
};
let suspects = 0, really = 0, controls = 0, controlFound = 0;
for (const scale of [0.76, 0.83, 0.91, 1.1, 1.25, 1.5, 1.75, 2, 3]) {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROME, ignoreDefaultArgs: ['--hide-scrollbars'], args: [`--force-device-scale-factor=${scale}`, '--window-size=1280,900'] });
  if (scale === 0.76) console.log('browser', browser.version());
  for (const [w, h] of [[1280, 850], [390, 720], [320, 575]]) for (const css of ['*{box-sizing:border-box}', '']) {
    const page = await (await browser.newContext({ viewport: null })).newPage();
    await page.setContent(`<!doctype html><body style="margin:0"><iframe style="display:block;border:0;width:${w}px;height:${h}px"></iframe>`);
    const frame = await (await page.$('iframe')).contentFrame();
    await frame.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><style>${css} body{margin:0;font-family:system-ui}</style><body></body>`);
    await frame.addScriptTag({ content: script });
    const box = frame.locator('[data-testid="agent-chat-input"]'); await box.waitFor();
    for (const [name, text] of texts) {
      await box.fill(text);
      const m = await box.evaluate(read, 0);
      if (m.scroll > m.client || m.moved > 0 || m.bar >= 2) { suspects += 1; if (m.moved > 0 || m.bar >= 2) really += 1; console.log(scale, `${w}x${h}`, css ? 'border-box' : 'content-box', name, JSON.stringify(m)); }
      for (const lower of [1, 2, 3]) { const c = await box.evaluate(read, lower); controls += 1; if (c.moved > 0) controlFound += 1; else console.log('  control not found', lower, 'px', scale, w, name, JSON.stringify(c)); }
    }
    await page.context().close();
  }
  await browser.close();
}
console.log({ suspects, really, controls, controlFound });
