// IMP-01b | autobyteus-830 | the built SDK styles on a 390 px phone: does a hint longer than the box stay on one line?
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [web, sdk, out] = process.argv.slice(2);
const { chromium, webkit } = createRequire(path.join(web, 'package.json'))('playwright-core');
const { AGENT_CHAT_STYLES } = await import(pathToFileURL(path.join(sdk, 'dist/agent-chat/agent-chat-styles.js')).href);
const hint = 'Ask about these leads, or ask for more of them from the last month';
for (const [name, type] of [['chromium', chromium], ['webkit', webkit]]) {
  const browser = await type.launch({ headless: true });
  for (const [label, styles] of [['without-the-rule', AGENT_CHAT_STYLES.replace('white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n.abc-send', '}\n.abc-send')], ['built-styles', AGENT_CHAT_STYLES]]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.setContent(`<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;font-family:system-ui}*{box-sizing:border-box}${styles}</style><section class="abc-panel"><form class="abc-composer"><textarea class="abc-input" rows="1" placeholder="${hint}"></textarea><button type="button" class="abc-send"></button></form></section>`);
    const box = await page.locator('.abc-composer');
    await box.screenshot({ path: path.join(out, `${name}-${label}.png`) });
    console.log(name, browser.version(), label, JSON.stringify(await page.locator('.abc-input').evaluate((el) => ({ clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, width: el.clientWidth }))));
    await page.close();
  }
  await browser.close();
}
