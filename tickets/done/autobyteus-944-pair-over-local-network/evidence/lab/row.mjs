// The controlled or paired row of another computer: its text, and one press on it. args: <name> <press|-> [shot]
import { listText, peers, rest } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  const [name, press, file] = args;
  const row = page.locator('[data-testid^="node-row-"]').filter({ hasText: name }).first();
  if (press === "pair") await row.locator('[data-testid^="node-pair-"]:not([data-testid^="node-pair-again-"])').first().click();
  if (press === "pair-again") await row.locator('[data-testid^="node-pair-again-"]').first().click();
  if (press === "fix") await row.locator('[data-testid^="node-fix-"]').first().click();
  if (press === "cancel-prompt") await page.getByTestId("local-allow-prompt").getByRole("button", { name: /^(Cancel|取消)$/ }).click();
  if (press === "allow") await page.getByTestId("local-allow-pair").click();
  await page.waitForTimeout(press === "allow" ? 12_000 : 5000);
  console.log(`${app.computer} row ${name}: ${(await row.count()) ? (await row.innerText()).replace(/\s*\n+\s*/g, " | ") : "(absent)"}`);
  console.log(`${app.computer} allow prompt: ${await listText(page, "local-allow-prompt")}`);
  console.log(`${app.computer} change dialog: ${(await page.getByTestId("node-change-overlay").count()) ? await listText(page, "node-change-overlay") : "(absent)"}`);
  console.log(`${app.computer} peers=${JSON.stringify(await peers(page))} localAllowed=${(await rest(page, "/rest/remote-access/network")).body.network.localNetwork?.allowed}`);
  if (file) await shot(file);
};
