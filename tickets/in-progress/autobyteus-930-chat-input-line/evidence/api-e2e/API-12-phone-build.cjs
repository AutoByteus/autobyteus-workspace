// phone-build.cjs <tools checkout> <released dist/agent-chat> <branch dist/agent-chat> <out folder>
// Writes released.html and branch.html: the real panel with a scripted client, each able to put itself into a state from
// the address (#state=idle|scrolled|working|stream) and to report what it measured to POST /report.
const path = require("node:path"), fs = require("node:fs");
const [tools, released, branch, out] = process.argv.slice(2);
const esbuild = require(path.join(tools, "autobyteus-application-devkit/node_modules/esbuild"));
const runner = `
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
window.measure = () => {
  const q = (s) => document.querySelector(s), log = q(".abc-log"), jump = q(".abc-jump"), work = q(".abc-workbar");
  const wrap = q(".abc-log-wrap").getBoundingClientRect(), last = log.lastElementChild.getBoundingClientRect(), j = jump.hidden ? null : jump.getBoundingClientRect();
  return { composerBorder: getComputedStyle(q(".abc-composer")).borderTopWidth, workBorder: work.hidden ? null : getComputedStyle(work).borderTopWidth,
    client: log.clientHeight, scroll: log.scrollHeight, distance: +(log.scrollHeight - log.scrollTop - log.clientHeight).toFixed(1),
    lastGap: +(log.getBoundingClientRect().bottom - last.bottom).toFixed(1), latest: !jump.hidden,
    latestHit: j ? jump.contains(document.elementFromPoint(j.left + j.width / 2, j.bottom - 2)) : null, viewport: [innerWidth, innerHeight], wrapBottom: Math.round(wrap.bottom) };
};
const report = (name, extra) => fetch("/report", { method: "POST", body: JSON.stringify({ page: location.pathname, state: name, ...measure(), ...extra }) }).catch(() => {});
const run = async () => {
  window.panel.mount();
  await sleep(600);
  const state = new URLSearchParams(location.search).get("state") || "idle";
  const log = document.querySelector(".abc-log");
  if (state === "scrolled" || state === "working-scrolled") {
    if (state === "working-scrolled") window.panel.working();
    await sleep(200); log.scrollTop = log.scrollHeight - log.clientHeight - 97; await sleep(500);
  }
  if (state === "working") { window.panel.working(); await sleep(400); }
  if (state === "stream") {
    let worst = 0, latest = 0; const heights = new Set();
    for (let n = 1; n <= 30; n += 1) { window.panel.stream(n); await sleep(120); const m = measure(); worst = Math.max(worst, Math.abs(m.distance)); latest += m.latest ? 1 : 0; heights.add(m.scroll); }
    await report(state, { worstDistance: worst, latestShownSteps: latest, distinctHeights: heights.size }); return;
  }
  await report(state);
};
run().catch((error) => report("error", { error: String(error) }));
`;
const PAGE = (script) => '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}</style><body style="margin:0;font:16px system-ui;background:#f8fafc"><div style="padding:20px"><b>Booking tool</b><p>7 leads</p></div><script>' + script.replace(/<\/script/g, "<\\/script") + "</script>";
(async () => {
  fs.mkdirSync(out, { recursive: true });
  for (const [name, dist] of [["released", released], ["branch", branch]]) {
    const bundle = (await esbuild.build({ entryPoints: [path.join(__dirname, "panel-page.js")], bundle: true, write: false, format: "iife", logLevel: "error",
      plugins: [{ name: "panel", setup: (b) => b.onResolve({ filter: /^PANEL\// }, (a) => ({ path: path.join(path.resolve(dist), a.path.slice(6)) })) }] })).outputFiles[0].text;
    fs.writeFileSync(path.join(out, `${name}.html`), PAGE(bundle + "\n" + runner));
  }
})();
