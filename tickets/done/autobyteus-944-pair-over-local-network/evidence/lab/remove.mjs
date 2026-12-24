// The owner removes the listed node that matches args[0] (its access from this AutoByteus is removed).
import { goNodes, listText } from "./lib.mjs";
export default async ({ page, args, app }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(3000);
  const row = page.locator('[data-testid^="node-row-"]').filter({ hasText: args[0] }).first();
  if (await row.count()) {
    await row.locator('[data-testid^="node-remove-"]').first().click();
    await page.waitForTimeout(1500);
    if (await page.getByTestId("node-change-confirm").count()) await page.getByTestId("node-change-confirm").click();
    await page.waitForTimeout(5000);
  }
  console.log(`${app.computer} rows matching ${args[0]} after remove: ${await row.count()}; controlled: ${(await listText(page, "node-list-card")).slice(-120)}`);
};
