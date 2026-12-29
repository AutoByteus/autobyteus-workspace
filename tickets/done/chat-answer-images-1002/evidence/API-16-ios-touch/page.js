// Runs in the phone page before its own code. Only listens and measures: what the feed and the touched element hear,
// and whether the live answer's picture is shown.
(() => {
  if (!location.pathname.startsWith('/mobile') || globalThis.p1002) return;
  globalThis.p1002 = true;
  const config = __CONFIG__;
  const out = (value) => webkit.messageHandlers.out.postMessage(typeof value === 'string' ? value : JSON.stringify(value));
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const until = async (find) => { for (let i = 0; i < 1500; i += 1) { const found = find(); if (found) return found; await sleep(100); } throw new Error('timeout'); };
  const now = () => Math.round(performance.now());
  const heard = [];
  (async () => {
    (await until(() => document.querySelector('[data-testid="mobile-pair-button"]'))).click();
    (await until(() => document.querySelector(`[data-testid="mobile-run-row-agent:${config.run}"] [data-testid="mobile-run-open"]`))).click();
    const feed = await until(() => document.querySelector('[data-testid="agent-conversation-feed"]'));
    await until(() => feed.innerText.includes('END-EARLIER'));
    await sleep(600);
    for (const name of ['touchstart', 'touchend', 'touchcancel']) feed.addEventListener(name, (event) => {
      const target = event.target;
      heard.push({ at: now(), by: 'feed', what: name, on: (target.textContent ?? '').slice(0, 24), answerFinished: feed.innerText.includes('END-LIVE') });
      if (name !== 'touchstart') return;
      for (const end of ['touchend', 'touchcancel']) target.addEventListener(end, () => heard.push({ at: now(), by: 'touched element', what: end, stillOnPage: target.isConnected }), { once: true });
    }, { passive: true });
    out('GO');
    await until(() => feed.innerText.includes('point 5 holds'));
    out('READY');
    await until(() => feed.innerText.includes('END-LIVE'));
    await sleep(5000);
    const picture = () => { const i = feed.querySelector('.markdown-body img[alt="live"]'); if (!i) return null; const r = i.getBoundingClientRect(); const f = feed.getBoundingClientRect(); return { naturalWidth: i.naturalWidth, hasSrc: i.hasAttribute('src'), height: Math.round(r.height), onScreen: r.bottom > f.top && r.top < f.bottom, fromBottom: Math.round(feed.scrollHeight - feed.scrollTop - feed.clientHeight) }; };
    const result = { config: { ...config, run: undefined }, agent: navigator.userAgent, fiveSecondsAfterTheAnswer: picture() };
    if (config.gesture !== 'none') {
      const before = heard.length;
      out('AGAIN');
      await until(() => heard.slice(before).some((h) => h.by === 'feed' && h.what !== 'touchstart'));
      await sleep(1500);
      result.afterAnotherTouch = picture();
    }
    result.heard = heard;
    out(result);
  })().catch((error) => out({ config, error: error.message, heard, body: document.body.innerText.slice(-300) }));
})();
