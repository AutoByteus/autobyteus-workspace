// AC-008: after a restart of the app every conversation of the Agent Builder is there, can be continued, and none is
// under Workspaces. Run with `before` (records what is there), restart the app, then run with `after`.
//   node page-restart.mjs <start.json> <checkout> <shots dir> before|after <state.json> [row title to continue]
import fs from "node:fs";
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, phase, stateFile, continued] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { page, check, by, shot, say, until } = app;

const rows = async () => {
  await until(async () => by("builder-work").count(), 30_000);
  const found = [];
  for (let i = 0; i < await by("builder-work").count(); i += 1) {
    const row = by("builder-work").nth(i);
    found.push({ runId: await row.getAttribute("data-run-id"), title: await row.locator('[data-test="builder-work-name"]').innerText() });
  }
  return found.sort((a, b) => a.runId.localeCompare(b.runId));
};
const workspaces = async () => (await page.locator('[data-test="app-left-panel-run-history"]').innerText()).replace(/\s+/g, " ");
const BUSY = ["initializing", "running", "background", "busy"];
const statusOf = async (row) => row.locator('[data-test="team-aggregate-status-dot"], [data-status]').first().getAttribute("data-status").catch(() => null);

await by("app-left-panel-primary-nav").waitFor();
const now = await rows();
const section = await workspaces();
say("rows:", now.map((r) => r.title));
say("Workspaces section:", section.slice(0, 300));
check("no conversation of the Agent Builder is under Workspaces", now.every((r) => !section.includes(r.title.slice(0, 30))) && !section.includes("Agent Package Creator"), section.slice(0, 200));

if (phase === "before") {
  fs.writeFileSync(stateFile, JSON.stringify(now, null, 2));
  await shot("ac-008-before-restart");
} else {
  const before = JSON.parse(fs.readFileSync(stateFile, "utf8"));
  check("AC-008: every conversation is there after the restart", JSON.stringify(before) === JSON.stringify(now), { before, now });
  await shot("115-after-restart");
  const row = by("builder-work").filter({ hasText: continued }).first();
  await row.locator('[data-test="builder-work-row"]').click();
  const field = page.locator("textarea").last();
  await field.waitFor();
  await sleep(2000);
  const center = () => page.evaluate(() => (document.querySelector('[data-testid="agent-workspace-surface"]') ?? document.querySelector("main") ?? document.body).innerText);
  const earlier = await center();
  check("its earlier messages are shown", earlier.length > 200, { characters: earlier.length });
  const marker = "AFTER-RESTART";
  await field.fill(`Without doing anything else, answer with the word ${marker} and one sentence naming what you made here.`);
  await field.press("Enter");
  const worked = await until(async () => BUSY.includes(String(await statusOf(row))), 60_000, 500);
  check("AC-008: it goes on working when he writes", Boolean(worked), await statusOf(row));
  const answered = await until(async () => !BUSY.includes(String(await statusOf(row))) && (await center()).split(marker).length > 2, 300_000, 2000);
  check("AC-008: and answers", Boolean(answered), { status: await statusOf(row) });
  say((await center()).slice(-600));
  await shot("ac-008-continued");
}
await app.done();
