// Runs in the phone page before its own code. Holds the picture's read until the answer has ended, listens at the feed
// only (it holds the touched element weakly, so it cannot keep it alive), and measures the picture and the reader's line.
(() => {
  if (!location.pathname.startsWith('/mobile') || globalThis.p1002) return;
  globalThis.p1002 = true;
  const config = __CONFIG__;
  const out = (value) => webkit.messageHandlers.out.postMessage(typeof value === 'string' ? value : JSON.stringify(value));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const until = async (find, ms = 150_000) => { const end = Date.now() + ms; while (Date.now() < end) { const found = find(); if (found) return found; await sleep(100); } throw new Error('timeout'); };
  let release; const held = new Promise((resolve) => { release = resolve; });
  const ownFetch = window.fetch;
  window.fetch = async (...input) => { if (String(input[0]?.url ?? input[0]).includes('/node-files/content')) await held; return ownFetch(...input); };
  const said = []; const touched = [];
  (async () => {
    (await until(() => document.querySelector('[data-testid="mobile-pair-button"]'))).click();
    (await until(() => document.querySelector(`[data-testid="mobile-run-row-agent:${config.run}"] [data-testid="mobile-run-open"]`))).click();
    const feed = await until(() => document.querySelector('[data-testid="agent-conversation-feed"]'));
    await until(() => feed.innerText.includes('END-EARLIER'));
    await sleep(600);
    const fromBottom = () => Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight);
    feed.addEventListener('touchstart', (event) => { said.push(`touchstart ${fromBottom()}`); touched.push(new WeakRef(event.target)); }, { passive: true });
    for (const name of ['touchend', 'touchcancel']) feed.addEventListener(name, () => said.push(name), { passive: true });
    out('GO');
    await until(() => feed.innerText.includes('point 5 holds'));
    out('READY');
    await until(() => feed.innerText.includes('END-LIVE'));
    await sleep(1000);
    const picture = () => { const i = feed.querySelector('img[alt="live"]'); if (!i) return null; const r = i.getBoundingClientRect(); const f = feed.getBoundingClientRect(); return { naturalWidth: i.naturalWidth, height: Math.round(r.height), stands: r.bottom <= f.top ? 'above the view' : r.top >= f.bottom ? 'below the view' : 'on the screen', fromBottom: fromBottom() }; };
    const before = picture();
    const top = feed.getBoundingClientRect().top;
    const line = [...feed.querySelectorAll('.markdown-body p')].find((p) => p.getBoundingClientRect().top > top + 40);
    const tops = []; let stop = false;
    const frame = () => { tops.push(line.getBoundingClientRect().top); if (!stop) requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
    const released = performance.now();
    release();
    let shownAfterMs = null;
    await until(() => picture().naturalWidth === 900, 8_000).then(() => { shownAfterMs = Math.round(performance.now() - released); }, () => {});
    await sleep(900);
    stop = true;
    out({ config: { ...config, run: undefined }, feedHeard: said, touchedStillOnPage: touched.map((w) => Boolean(w.deref()?.isConnected)), before, shownAfterMs, after: picture(), readerLine: line.textContent.slice(0, 18), lineMoved: Math.max(...tops.map((v) => Math.abs(v - tops[0]))), frames: tops.length });
  })().catch((error) => out({ config: { ...config, run: undefined }, error: error.message, feedHeard: said, body: document.body.innerText.slice(-300) }));
})();
