// Stays attached to one isolated window and runs the steps it is sent over a private unix socket.
import fs from 'node:fs';
import http from 'node:http';
import { chromium } from '<worktree>/autobyteus-web/node_modules/playwright-core/index.mjs';
const [port, socket] = process.argv.slice(2);
const browser = await chromium.connectOverCDP('http://127.0.0.1:' + port);
const page = browser.contexts()[0].pages().find((one) => !one.url().startsWith('devtools:'));
page.setDefaultTimeout(8_000);
const errors = [];
page.on('pageerror', (error) => errors.push('pageerror ' + error.message.slice(0, 200)));
const shot = (name) => page.screenshot({ path: '<scratch>/desk/shots/' + name + '.png' });
const ids = () => page.evaluate(() => [...document.querySelectorAll('[data-testid],button')].filter((el) => el.getClientRects().length)
  .map((el) => (el.getAttribute('data-testid') || '') + (el.tagName === 'BUTTON' ? ' <' + (el.getAttribute('aria-label') || el.title || el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40) + '>' : '')).filter(Boolean).join(' | '));
const text = (selector = 'body') => page.locator(selector).first().innerText();
const AsyncFunction = (async () => {}).constructor;
const kept = {};
fs.rmSync(socket, { force: true });
http.createServer(async (request, response) => {
  let code = '';
  for await (const part of request) code += part;
  const out = [];
  const log = (...values) => out.push(values.map((value) => (typeof value === 'string' ? value : JSON.stringify(value))).join(' '));
  try { await new AsyncFunction('page', 'log', 'shot', 'ids', 'text', 'kept', 'errors', code)(page, log, shot, ids, text, kept, errors); }
  catch (error) { out.push('FAILED ' + error.message.split('\n').slice(0, 8).join('\n')); }
  response.end(out.join('\n') + '\n');
}).listen(socket, () => console.log('ready'));
