// Runs in the phone page before its own code. Only listens and measures: what the feed and the touched text hear, when the
// picture shows, and where the reader's line stands in every frame.
(() => {
  if (!location.pathname.startsWith('/mobile') || globalThis.p1002) return;
  globalThis.p1002 = true;
  const { run, ...config } = __CONFIG__;
  const out = (value) => webkit.messageHandlers.out.postMessage(typeof value === 'string' ? value : JSON.stringify(value));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const until = async (find) => { for (let i = 0; i < 1500; i += 1) { const found = find(); if (found) return found; await sleep(100); } throw new Error('timeout'); };
  const said = [];
  const heard = { push: (what) => said.push(`${Math.round(performance.now())} ${what}`) };
  let lifts = 0;
  (async () => {
    (await until(() => document.querySelector('[data-testid="mobile-pair-button"]'))).click();
    (await until(() => document.querySelector(`[data-testid="mobile-run-row-agent:${run}"] [data-testid="mobile-run-open"]`))).click();
    const feed = await until(() => document.querySelector('[data-testid="agent-conversation-feed"]'));
    await until(() => feed.innerText.includes('END-EARLIER'));
    await sleep(600);
    const ends = ['touchend', 'touchcancel'];
    for (const name of ends) feed.addEventListener(name, () => heard.push(`feed ${name}`), { passive: true });
    feed.addEventListener('touchstart', (event) => {
      heard.push(`feed touchstart on <${event.target.tagName.toLowerCase()}> ${(event.target.textContent ?? '').slice(0, 24)}`);
      for (const name of ends) event.target.addEventListener(name, () => { lifts += 1; heard.push(`touched text ${name}, on the page: ${event.target.isConnected}`); }, { once: true });
    }, { passive: true });
    out('GO');
    await until(() => feed.innerText.includes('point 4 holds'));
    out('READY');
    const expected = config.place === 'ABOVE' && config.gesture !== 'swipe' ? 2 : 1;
    for (let i = 0; i < 100 && lifts < expected; i += 1) await sleep(100);
    if (lifts < expected) heard.push(`${expected - lifts} touch end(s) missing after 10 s`);
    const answerFinishedAtLift = feed.innerText.includes(`END-${config.place}`);
    await sleep(900);
    if (config.place === 'LATEST') { await until(() => feed.innerText.includes('END-LATEST')); await sleep(500); }

    const paragraphs = () => [...feed.querySelectorAll('.markdown-body p')];
    const top = feed.getBoundingClientRect().top;
    const line = paragraphs().find((p) => p.getBoundingClientRect().top > top + 40 && /^early line/.test(p.textContent))?.textContent ?? null;
    const picture = () => feed.querySelector('img[alt="live"]');
    const tops = []; let shownAfterMs = null; let stop = false; const from = performance.now();
    const frame = () => {
      const p = line && paragraphs().find((q) => q.textContent === line);
      if (p) tops.push(p.getBoundingClientRect().top);
      if (shownAfterMs === null && picture()?.naturalWidth) shownAfterMs = Math.round(performance.now() - from);
      if (!stop) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    out('ARRIVE');
    await until(() => feed.innerText.includes(`END-${config.place}`));
    await sleep(3000);
    stop = true;
    const image = picture(); const r = image.getBoundingClientRect(); const view = feed.getBoundingClientRect();
    out({
      ...config, heard: said, answerFinishedAtLift, readersLine: line?.slice(0, 16) ?? null,
      picture: { naturalWidth: image.naturalWidth, height: Math.round(r.height), stands: r.bottom <= view.top ? 'above the view' : r.top >= view.bottom ? 'below the view' : 'on the screen' },
      shownAfterMs, fromBottom: Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight),
      ...(config.place === 'ABOVE' && { frames: tops.length, readersLineMovedAtMost: Math.round(Math.max(...tops.map((t) => Math.abs(t - tops[0]))) * 10) / 10 }),
    });
  })().catch((error) => out({ ...config, error: error.message, heard: said }));
})();
