// Press Pair on a controlled row and say how long it took until the node holds the pair. args: <name> [shot]
import { listText, peers, rest } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  const row = page.locator('[data-testid^="node-row-"]').filter({ hasText: args[0] }).first();
  const t0 = Date.now();
  await row.locator('[data-testid^="node-pair-"]:not([data-testid^="node-pair-again-"])').first().click();
  let held = [];
  while (Date.now() - t0 < 60_000) {
    held = await peers(page);
    if (held.length || (await page.getByTestId("local-allow-prompt").count())) break;
    await page.waitForTimeout(200);
  }
  console.log(`${app.computer} pair pressed -> ${held.length ? "paired" : "not paired"} after ${Date.now() - t0} ms; allow prompt: ${await listText(page, "local-allow-prompt")}`);
  await page.waitForTimeout(3000);
  console.log(`${app.computer} row ${args[0]}: ${(await row.innerText()).replace(/\s*\n+\s*/g, " | ")}`);
  console.log(`${app.computer} peers=${JSON.stringify(held)} localAllowed=${(await rest(page, "/rest/remote-access/network")).body.network.localNetwork?.allowed}`);
  if (args[1]) await shot(args[1]);
};
