// Runs in the phone page before its own code. Holds the bytes of the pictures until a finger is on the feed, then lets
// them come one by one; records, per frame, where the line someone reads stands on the screen.
(() => {
  if (!location.pathname.startsWith('/mobile') || globalThis.p1002) return;
  globalThis.p1002 = true;
  const config = __CONFIG__;
  const out = (value) => webkit.messageHandlers.out.postMessage(typeof value === 'string' ? value : JSON.stringify(value));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const until = async (find) => { for (let i = 0; i < 1000; i += 1) { const found = find(); if (found) return found; await sleep(100); } throw new Error('timeout'); };
  const now = () => Math.round(performance.now());

  let credits = 0; const held = [];
  const release = () => { const next = held.shift(); if (next) next(); else credits += 1; };
  const ownFetch = window.fetch;
  window.fetch = async (...input) => {
    if (String(input[0]?.url ?? input[0]).includes('/node-files/content')) { if (credits > 0) credits -= 1; else await new Promise((resolve) => held.push(resolve)); }
    return ownFetch(...input);
  };

  let line = null, finger = false; const puts = [], frames = [], touches = [];
  const own = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src');
  Object.defineProperty(HTMLImageElement.prototype, 'src', { ...own, set(value) {
    if (!line || !this.isConnected || !this.closest('.markdown-body')) return own.set.call(this, value);
    const before = line.getBoundingClientRect().top;
    const put = { at: now(), alt: this.alt, finger, lineBefore: before };
    own.set.call(this, value);
    put.height = Math.round(this.getBoundingClientRect().height);
    queueMicrotask(() => { put.lineAfter = line.getBoundingClientRect().top; puts.push(put); });
  } });

  (async () => {
    (await until(() => document.querySelector('[data-testid="mobile-pair-button"]'))).click();
    (await until(() => document.querySelector(`[data-testid="mobile-run-row-agent:${config.run}"] [data-testid="mobile-run-open"]`))).click();
    const feed = await until(() => document.querySelector('[data-testid="agent-conversation-feed"]'));
    await until(() => feed.innerText.includes(config.end));
    await sleep(600);
    const images = () => [...feed.querySelectorAll('.markdown-body img')];
    if (config.gesture !== 'atlatest') { feed.scrollTop -= 700; await sleep(400); }
    const top = feed.getBoundingClientRect().top;
    const lines = [...feed.querySelectorAll('.markdown-body p')].filter((p) => p.textContent.includes(' line '));
    line = config.gesture === 'atlatest' ? lines.at(-1) : lines.find((p) => p.getBoundingClientRect().top > top + feed.clientHeight / 2);
    const begin = { line: line.textContent.slice(0, 18), pictures: images().map((i) => ({ height: Math.round(i.getBoundingClientRect().height), above: i.getBoundingClientRect().bottom < top })), fromBottom: Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight), agent: navigator.userAgent };

    const arrive = () => {
      if (config.mode === 'app') { release(); return; }
      if (config.mode !== 'spacer') return;
      // The control: something of a picture's height comes in above and is corrected at once, without waiting for rest.
      const spacer = document.createElement('div'); spacer.style.height = '244px';
      feed.firstElementChild.prepend(spacer); feed.scrollTop += 244; touches.push({ at: now(), what: 'spacer', finger });
    };
    let gestured = false;
    feed.addEventListener('touchstart', async () => {
      finger = true; touches.push({ at: now(), what: 'down' });
      if (gestured) return; gestured = true;
      for (const ms of config.gesture === 'fling' ? [450, 250, 250] : [500, 450, 450]) { await sleep(ms); arrive(); }
    }, { passive: true });
    for (const name of ['touchend', 'touchcancel']) feed.addEventListener(name, () => { finger = false; touches.push({ at: now(), what: name }); }, { passive: true });

    let still = 0; const from = now();
    const frame = () => {
      const y = line.getBoundingClientRect().top;
      frames.push([now(), Math.round(y * 10) / 10, Math.round(feed.scrollTop * 10) / 10, finger ? 1 : 0, Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight)]);
      still = gestured && !finger && frames.length > 1 && Math.abs(frames.at(-2)[1] - y) < 0.2 ? still + 1 : 0;
      const arrived = config.mode !== 'app' || images().every((i) => i.getBoundingClientRect().height > 100);
      if ((still > 60 && arrived) || now() - from > 45_000) { out({ config: { ...config, run: undefined }, begin, touches, puts, frames, arrived }); return; }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    out('READY');
  })().catch((error) => out({ config, error: error.message, body: document.body.innerText.slice(0, 300) }));
})();
