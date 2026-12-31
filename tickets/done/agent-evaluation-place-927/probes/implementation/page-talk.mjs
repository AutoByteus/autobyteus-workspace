// Conversations of the Agent Builder with a real model, one step at a time (what to answer depends on what the builder
// asks): state | read <row title> | reply <row title> <text> | wait <row title>
//   node page-talk.mjs <start.json> <checkout> <shots dir> <action> [args]
import { attach, sleep } from "./page-app.mjs";

const [start, checkout, shots, action, ...args] = process.argv.slice(2);
const app = await attach(start, checkout, shots);
const { page, by, shot, say } = app;

const rows = () => by("builder-work");
const dotOf = async (row) => row.locator('[data-test="team-aggregate-status-dot"], [data-status]').first().getAttribute("data-status").catch(() => null);
const rowTitled = (title) => rows().filter({ has: page.locator('[data-test="builder-work-name"]', { hasText: title }) }).first();
const open = async (title) => {
  await rowTitled(title).locator('[data-test="builder-work-row"]').click();
  await page.locator('[data-testid="agent-workspace-surface"], [data-test="team-workspace-view"], textarea').first().waitFor();
  await sleep(1200);
};
/** The end of what the center shows. */
const conversation = async (limit = 3500) => {
  const text = await page.evaluate(() => (document.querySelector('[data-testid="agent-workspace-surface"]') ?? document.querySelector("main") ?? document.body).innerText);
  return text.slice(-limit);
};

if (action === "state") {
  const n = await rows().count();
  say(`rows below Agent Builder: ${n}`);
  for (let i = 0; i < n; i += 1) {
    say("  ", await rows().nth(i).locator('[data-test="builder-work-name"]').innerText(), "|", await dotOf(rows().nth(i)));
  }
  say("run section:", (await page.locator('[data-test="app-left-panel-run-history"]').innerText()).replace(/\s+/g, " ").slice(0, 600));
} else if (action === "wait") {
  const end = Date.now() + Number(args[1] ?? 1_500_000);
  let status = null;
  while (Date.now() < end) {
    status = await dotOf(rowTitled(args[0]));
    const busy = ["initializing", "running", "background", "busy"].includes(String(status));
    if (!busy) { await sleep(20_000); status = await dotOf(rowTitled(args[0])); if (!["initializing", "running", "background", "busy"].includes(String(status))) break; }
    await sleep(5000);
  }
  say("status:", status);
} else if (action === "read") {
  await open(args[0]);
  console.log(await conversation());
} else if (action === "reply") {
  await open(args[0]);
  const field = page.locator("textarea").last();
  await field.fill(args[1]);
  await field.press("Enter");
  await sleep(2000);
  console.log(await conversation(800));
}
if (args.includes("--shot")) await shot(args[args.indexOf("--shot") + 1]);
await app.done();
