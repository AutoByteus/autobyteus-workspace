// The feed's follow rule when a picture arrives late, in Chromium and WebKit: a feed at its latest edge stays there; a
// reader who moved up stays where they are; `rule: 'old'` is today's rule (any scroll event away from the edge unpins).
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/autobyteus-web/package.json');
const pw = require('playwright-core');
for (const engine of ['chromium', 'webkit']) {
  const b = engine === 'chromium' ? await pw.chromium.launch({ channel: 'chrome' }) : await pw.webkit.launch();
  for (const rule of ['old', 'new']) for (const moveUp of [0, 300]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 } });
    await p.setContent('<style>img{max-width:100%;display:block}</style><div id=f style="height:600px;overflow-y:auto"><div id=c></div></div>');
    console.log(engine, rule, moveUp ? 'reader moved up 300' : 'at the edge', JSON.stringify(await p.evaluate(async ({ rule, moveUp }) => {
      const f = document.getElementById('f'), c = document.getElementById('c');
      const canvas = document.createElement('canvas'); canvas.width = 900; canvas.height = 600; canvas.getContext('2d').fillRect(0, 0, 900, 600);
      const blob = await new Promise((r) => canvas.toBlob(r));
      c.innerHTML = '<p>text</p>'.repeat(40) + '<img alt="One"><p>between</p><img alt="Two"><p>end</p>';
      let stick = true, edge = 0; const dist = () => f.scrollHeight - f.scrollTop - f.clientHeight, near = () => dist() <= 40;
      const toEdge = () => { f.scrollTop = f.scrollHeight; edge = f.scrollTop; };
      const check = () => { if (!stick) return; if (near()) edge = f.scrollTop; else toEdge(); };
      f.addEventListener('scroll', () => { if (near()) { stick = true; edge = f.scrollTop; } else if (rule === 'old' || f.scrollTop < edge) stick = false; });
      new ResizeObserver(check).observe(c); toEdge(); const wait = (ms) => new Promise((r) => setTimeout(r, ms)); await wait(100);
      if (moveUp) { f.scrollTop -= moveUp; await wait(100); }
      const top = f.scrollTop;
      for (const img of c.querySelectorAll('img')) { img.src = URL.createObjectURL(blob); await wait(200); }
      return { fromBottom: Math.round(dist()), movedBy: Math.round(f.scrollTop - top) };
    }, { rule, moveUp })));
    await p.close();
  }
  await b.close();
}
