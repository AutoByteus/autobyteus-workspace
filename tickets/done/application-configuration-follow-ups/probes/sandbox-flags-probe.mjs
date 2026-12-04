import http from 'node:http';
import { createRequire } from 'node:module';
const require = createRequire('/home/autobyteus/workspace/autobyteus-workspace/autobyteus-web/package.json');
const { chromium } = require('playwright-core');
const flags = process.argv[2] ?? 'allow-scripts';
const PORT = 47821;
const page = `<!doctype html><form id=f><input name=a value=1><button id=b type=submit>go</button></form><script>
const out = {};
document.getElementById('f').addEventListener('submit', e => { e.preventDefault(); out.submitEvent = 'fired'; });
document.getElementById('b').click();
try { const r = prompt('x', 'dflt'); out.prompt = r === null ? 'null(blocked or dismissed)' : 'returned:'+r; } catch(e){ out.prompt='ERR '+e.name; }
try { out.execCopy = document.execCommand('copy'); } catch(e){ out.execCopy='ERR '+e.name; }
(navigator.clipboard ? navigator.clipboard.writeText('t').then(()=>'ok', e=>'ERR '+e.name) : Promise.resolve('no api')).then(c => { out.clipboard = c; setTimeout(()=>parent.postMessage(out,'*'), 200); });
</script>`;
const srv = http.createServer((req, res) => {
  if (req.url.startsWith('/app')) { res.writeHead(200, {'content-type':'text/html', 'content-security-policy': `sandbox ${flags}`}); return res.end(page); }
  res.writeHead(200, {'content-type':'text/html'});
  res.end(`<iframe sandbox="${flags}" allow="clipboard-write" src="/app"></iframe><script>addEventListener('message', e => window.__r = e.data)</script>`);
});
await new Promise(r => srv.listen(PORT, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
const ctx = await browser.newContext(); const p = await ctx.newPage();
p.on('dialog', d => { console.log('dialog shown:', d.type()); d.accept('typed'); });
await p.goto(`http://127.0.0.1:${PORT}/`);
await p.waitForFunction(() => window.__r, null, { timeout: 8000 }).catch(()=>{});
console.log(flags, JSON.stringify(await p.evaluate(() => window.__r ?? null)));
await browser.close(); srv.close();
