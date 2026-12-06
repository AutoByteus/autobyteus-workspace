// API/E2E temporary: window size and strip activation of the instance window.
import path from 'node:path'; import { createRequire } from 'node:module';
const [root, endpoint] = process.argv.slice(2);
const { chromium } = createRequire(path.join(root, 'autobyteus-web/package.json'))('playwright-core');
const b = await chromium.connectOverCDP(endpoint);
const page = b.contexts().flatMap(c => c.pages()).find(p => p.url().includes('/renderer/index.html'));
console.log(JSON.stringify(await page.evaluate(() => ({ w: innerWidth, h: innerHeight, hash: location.hash.replace(/bundle-app__[^/?#]+/, '<id>'),
  strip: document.querySelector('[data-test="workspace-left-navigation-strip"]')?.dataset.stripActivation ?? null,
  panel: Boolean(document.querySelector('[data-test="app-left-panel-shell"]')) }))));
await b.close();
