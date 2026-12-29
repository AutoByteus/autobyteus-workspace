// Does a picture blink while an answer streams? The renderer replaces the message's HTML on each revision and sets the
// picture's src in a microtask. Sampled after each revision, before paint (sync) and in the next frame.
import { createRequire } from 'node:module';
const require = createRequire(process.cwd() + '/autobyteus-web/package.json');
const pw = require('playwright-core');
for (const name of ['chromium', 'webkit']) {
  let b; try { b = await (name === 'chromium' ? pw.chromium.launch({ channel: 'chrome' }) : pw.webkit.launch()); } catch (e) { console.log(name, 'not run:', String(e.message).split('\n')[0]); continue; }
  const p = await b.newPage({ viewport: { width: 390, height: 844 } }); await p.setContent('<div id=m></div>');
  console.log(name, JSON.stringify(await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 600; const g = c.getContext('2d'); const d = g.createImageData(900, 600); for (let i = 0; i < d.data.length; i += 1) d.data[i] = Math.random() * 255; g.putImageData(d, 0, 0);
    const url = URL.createObjectURL(await new Promise((r) => c.toBlob(r)));
    const m = document.getElementById('m'); const out = { sync0: 0, frame0: 0, revisions: 40 };
    const first = new Image(); first.src = url; first.style.maxWidth = '100%'; m.append(first); await first.decode();
    for (let i = 0; i < 40; i += 1) {
      m.innerHTML = `<p>${'word '.repeat(i)}</p><img style="max-width:100%">`; await Promise.resolve();
      const img = m.querySelector('img'); img.src = url;
      if (img.offsetHeight === 0) out.sync0 += 1;
      await new Promise((r) => requestAnimationFrame(r)); if (img.offsetHeight === 0) out.frame0 += 1;
      await new Promise((r) => setTimeout(r, 30));
    }
    return out;
  })));
  await b.close();
}
