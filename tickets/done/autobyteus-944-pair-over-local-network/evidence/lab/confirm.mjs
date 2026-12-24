import { listText, peers, rest } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  if (await page.getByTestId("node-change-confirm").count()) await page.getByTestId("node-change-confirm").click();
  await page.waitForTimeout(12_000);
  console.log(`${app.computer} change dialog: ${(await page.getByTestId("node-change-overlay").count()) ? await listText(page, "node-change-overlay") : "(closed)"}`);
  if (await page.getByTestId("node-change-close").count()) await page.getByTestId("node-change-close").click();
  const row = page.locator('[data-testid^="node-row-"]').filter({ hasText: args[0] }).first();
  console.log(`${app.computer} row ${args[0]}: ${(await row.innerText()).replace(/\s*\n+\s*/g, " | ")}`);
  console.log(`${app.computer} peers=${JSON.stringify(await peers(page))} localAllowed=${(await rest(page, "/rest/remote-access/network")).body.network.localNetwork?.allowed}`);
  if (args[1]) await shot(args[1]);
};
