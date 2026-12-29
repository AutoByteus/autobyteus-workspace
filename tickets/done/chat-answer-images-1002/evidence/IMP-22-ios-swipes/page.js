// IMP-22 (AC-014, not a durable test): counts the swipes on text being written whose end iOS never sends. "free" holds
// nothing; "held" keeps the last touched element, as the feed now does. Used with run.mjs and App.swift of
// IMP-21-ios-touch-end, with `rounds` set to [['ABOVE', 'free'], ...] and the answer's points to 900.
(() => {
  if (!location.pathname.startsWith('/mobile') || globalThis.p1002) return;
  globalThis.p1002 = true;
  const { run, gesture } = __CONFIG__;
  const out = (value) => webkit.messageHandlers.out.postMessage(typeof value === 'string' ? value : JSON.stringify(value));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (find) => { for (let i = 0; i < 1500; i += 1) { const f = find(); if (f) return f; await sleep(100); } throw new Error('timeout'); };
  const touches = []; const kept = []; const now = () => Math.round(performance.now());
  (async () => {
    (await until(() => document.querySelector('[data-testid="mobile-pair-button"]'))).click();
    (await until(() => document.querySelector(`[data-testid="mobile-run-row-agent:${run}"] [data-testid="mobile-run-open"]`))).click();
    const feed = await until(() => document.querySelector('[data-testid="agent-conversation-feed"]'));
    await until(() => feed.innerText.includes('END-EARLIER')); await sleep(600);
    const note = (t, what) => { const l = t.log; if (l.length < 40) l.push(`${now() - t.at} ${what}`); };
    // The listeners name no element, so they keep none alive; "held" keeps the last touched one, as a variable of the feed would.
    let held = null;
    const listen = (target, t) => { for (const name of ['touchend', 'touchcancel']) target.addEventListener(name, () => { t.ended = name; t.ms = now() - t.at; }, { once: true }); };
    feed.addEventListener('touchstart', (event) => {
      const t = { at: now(), n: touches.length, ended: null };
      touches.push(t); listen(event.target, t);
      if (gesture === 'held') held = event.target;
    }, { passive: true });
    globalThis.held1002 = () => held;
    out('GO'); await until(() => feed.innerText.includes('point 4 holds')); out('READY');
    let last = -1; let quiet = 0;
    while (quiet < 100 && touches.length < 60) { await sleep(100); quiet = touches.length === last ? quiet + 1 : 0; last = touches.length; }
    await sleep(2500);
    out({ gesture, total: touches.length, lost: touches.filter((t) => !t.ended).length, touches });
  })().catch((e) => out({ error: e.message, touches }));
})();
