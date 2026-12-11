// API-05 journey helper: connect to an isolated instance's control port, run one step, print JSON (never values).
// usage: node cdp.mjs <controlPort> eval '<async js body returning JSON>' | shot <file> | goto-settings <section>
import { createRequire } from 'node:module';
const require = createRequire('/private/tmp/a779/repo/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const [, , port, cmd, arg] = process.argv;
const browser = await chromium.connectOverCDP(`http://127.0.0.1:${port}`);
try {
  const page = browser.contexts().flatMap((c) => c.pages()).find((p) => p.url().includes('index.html'));
  if (!page) throw new Error('no app window');
  page.setDefaultTimeout(30_000);
  if (cmd === 'eval') {
    const result = await page.evaluate(`(async () => { ${arg} })()`);
    console.log(JSON.stringify(result, null, 1));
  } else if (cmd === 'shot') {
    await page.screenshot({ path: arg });
    console.log(JSON.stringify({ screenshot: arg }));
  } else if (cmd === 'run') {
    const step = await import(new URL(arg, `file://${process.cwd()}/`).href);
    console.log(JSON.stringify(await step.default(page, process.argv.slice(5)), null, 1));
  } else if (cmd === 'url') {
    console.log(JSON.stringify({ hash: new URL(page.url()).hash }));
  }
} catch (error) {
  console.log(JSON.stringify({ error: String(error?.message ?? error) }));
  process.exitCode = 1;
} finally {
  // Never browser.close(): over CDP it could close the instance's app. Exit instead.
  process.exit(process.exitCode ?? 0);
}
