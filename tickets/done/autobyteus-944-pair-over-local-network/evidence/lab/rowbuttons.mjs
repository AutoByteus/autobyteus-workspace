import { goNodes, peers } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(8000);
  const row = page.locator('[data-testid^="node-row-"]').filter({ hasText: args[0] }).first();
  console.log(`${app.computer} row ${args[0]}: ${(await row.count()) ? (await row.innerText()).replace(/\s*\n+\s*/g, " | ") : "(absent)"}`);
  console.log(`${app.computer} row buttons: ${JSON.stringify(await row.locator("button").evaluateAll((els) => els.map((e) => `${e.textContent.trim()} [${e.getAttribute("data-testid") ?? ""}]`)))}`);
  console.log(`${app.computer} peers=${JSON.stringify(await peers(page))}`);
  if (args[1]) await shot(args[1]);
};
