// Returns as soon as a conversation of the Agent Builder needs the user: one asks (the hand's mark), or one has been
// quiet for 30 s. Rows named in `ignore` are only reported.
//   node page-watch.mjs <start.json> <checkout> <shots dir> <minutes> [ignore row title ...]
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, minutes, ...ignore] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { by, say, shot } = app;
const BUSY = ["initializing", "running", "background", "busy"];
const quietSince = new Map();
const end = Date.now() + Number(minutes) * 60_000;
let why = null;
let seen = [];
while (!why && Date.now() < end) {
  seen = [];
  const rows = by("builder-work");
  for (let i = 0; i < await rows.count(); i += 1) {
    const row = rows.nth(i);
    const title = await row.locator('[data-test="builder-work-name"]').innerText().catch(() => "?");
    const status = await row.locator('[data-test="team-aggregate-status-dot"], [data-status]').first().getAttribute("data-status").catch(() => null);
    const asks = (await row.locator('[data-test="waiting-mark"]').count()) > 0;
    seen.push({ title, status, asks });
    if (ignore.some((i2) => title.startsWith(i2))) continue;
    if (BUSY.includes(String(status)) && !asks) { quietSince.delete(title); continue; }
    if (!quietSince.has(title)) quietSince.set(title, Date.now());
    if (asks) why = `asks: ${title}`;
    else if (Date.now() - quietSince.get(title) >= 30_000) why = `quiet: ${title} (${status})`;
  }
  if (!why) await sleep(5000);
}
say("returned because", why ?? "the time is up");
for (const row of seen) say("  ", row.title, "|", row.status, row.asks ? "| Needs you" : "");
await shot("watch");
await app.done();
