// API/E2E temporary: print the instance window's URL and visible text head; screenshot to $3.
import path from 'node:path'; import { createRequire } from 'node:module';
const [root, endpoint, shotPath] = process.argv.slice(2);
const { chromium } = createRequire(path.join(root, 'autobyteus-web/package.json'))('playwright-core');
const b = await chromium.connectOverCDP(endpoint);
const page = b.contexts().flatMap(c => c.pages()).find(p => p.url().includes('/renderer/index.html'));
console.log(page.url().replace(/bundle-app__[^/?#]+/, '<id>'));
console.log((await page.locator('body').innerText()).slice(0, 800).replace(/\n+/g, ' | '));
if (shotPath) await page.screenshot({ path: shotPath });
await b.close();
