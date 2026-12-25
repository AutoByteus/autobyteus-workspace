// Check: IMP-14. Commit: 3351f1485b. Date: 2026-12-25.
// autobyteus-72: the sample on a standalone host (`autobyteus-app start`): the route's answer and what Send says.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
const repo = process.argv[2], out = process.argv[3];
const { chromium } = createRequire(path.join(repo, 'autobyteus-web/package.json'))('playwright-core');
const app = path.join(repo, 'applications/computer-desk');
const host = spawn(path.join(app, 'node_modules/.bin/autobyteus-app'), ['start', '--autobyteus', '../../autobyteus-server-ts', '--host', '127.0.0.1', '--port', '0', '--data-dir', '/tmp/ar72/sa'], { cwd: app, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
host.stdout.on('data', chunk => { log += chunk; });
host.stderr.on('data', chunk => { log += chunk; });
let browser;
try {
  const url = await new Promise((resolve, reject) => {
    const timer = setInterval(() => { const found = log.match(/Standalone application ready:\s*(\S+)/); if (found) { clearInterval(timer); resolve(found[1]); } else if (host.exitCode !== null) reject(new Error(log.slice(-2000))); }, 300);
  });
  const origin = new URL(url).origin;
  const answer = await fetch(`${origin}/_autobyteus/required-extensions`);
  console.log('route', answer.status, await answer.text());
  browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/google-chrome' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const asked = [];
  page.on('request', request => { if (request.method() === 'POST') asked.push(new URL(request.url()).pathname); });
  await page.goto(url);
  await page.locator('textarea[name="text"]').fill('Open example.com on a computer.');
  await page.getByRole('button', { name: 'Send' }).click();
  await page.waitForFunction(() => { const text = document.querySelector('[data-ask-status]')?.textContent; return text && text !== 'Sending…'; });
  console.log('send says', JSON.stringify(await page.locator('[data-ask-status]').innerText()));
  console.log('posts after Send', JSON.stringify(asked));
  await page.screenshot({ path: out });
} catch (error) {
  console.log("FAILED", String(error.stack ?? error).slice(0, 3000));
  console.log("HOSTLOG", log.slice(-2000));
  process.exitCode = 1;
} finally {
  await browser?.close();
  try { process.kill(-host.pid, 'SIGINT'); } catch {}
  await new Promise(resolve => setTimeout(resolve, 4000));
  try { process.kill(-host.pid, 'SIGKILL'); } catch {}
  process.exit(process.exitCode ?? 0);
}
