import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire('/home/autobyteus/workspace/autobyteus-workspace/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const flags = process.argv[2];
const PORT = 47831;
const page = `<!doctype html><button id=c>copy</button><textarea id=t>x</textarea><script>
document.getElementById('c').onclick = async () => { const out = {};
 try { await navigator.clipboard.writeText('t'); out.clipboard='ok'; } catch(e){ out.clipboard='ERR '+e.name; }
 const ta=document.getElementById('t'); ta.select(); try { out.execCopy=document.execCommand('copy'); } catch(e){ out.execCopy='ERR '+e.name; }
 parent.postMessage(out,'*'); };</script>`;
const srv = http.createServer((req, res) => {
  if (req.url.startsWith('/app')) { res.writeHead(200, {'content-type':'text/html'}); return res.end(page); }
  res.writeHead(200, {'content-type':'text/html'});
  res.end(`<iframe ${flags==='none'?'':`sandbox="${flags}"`} allow="clipboard-write" src="/app"></iframe><script>addEventListener('message', e => window.__r = e.data)</script>`);
});
await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext(); const p = await ctx.newPage();
await p.goto(`http://127.0.0.1:${PORT}/`);
await p.frameLocator('iframe').locator('#c').click();
await p.waitForFunction(() => window.__r, null, { timeout: 5000 }).catch(()=>{});
console.log(flags, JSON.stringify(await p.evaluate(() => window.__r ?? null)));
await browser.close(); srv.close();
