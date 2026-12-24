// A "Needs connecting" row: paste the node's access code into the row and press Connect. args: <name> <codeFile> [shot]
import fs from "node:fs";
export default async ({ page, args, shot, app }) => {
  const row = page.locator('[data-testid^="node-row-"]').filter({ hasText: args[0] }).first();
  await row.locator('[data-testid^="node-access-code-"]').fill(fs.readFileSync(args[1], "utf8"));
  await row.locator('[data-testid^="node-access-connect-"]').click();
  await page.waitForTimeout(8000);
  console.log(`${app.computer} row ${args[0]}: ${(await row.innerText()).replace(/\s*\n+\s*/g, " | ")}`);
  if (args[2]) await shot(args[2]);
};
