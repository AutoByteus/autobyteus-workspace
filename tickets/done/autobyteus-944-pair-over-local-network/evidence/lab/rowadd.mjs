// Remove the listed node, list B by its local address without a code, then paste B's code into its row. args: <codeFile>
import fs from "node:fs";
import { goNodes, listText } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  await goNodes(page);
  await page.waitForTimeout(4000);
  const row = page.locator('[data-testid^="node-row-"]').filter({ hasText: "10.77.0.12" }).first();
  if (await row.count()) {
    await row.locator('[data-testid^="node-remove-"]').first().click();
    await page.waitForTimeout(1500);
    if (await page.getByTestId("node-change-confirm").count()) await page.getByTestId("node-change-confirm").click();
    await page.waitForTimeout(6000);
  }
  console.log(`after remove, rows with 10.77.0.12: ${await row.count()}`);
  await page.getByTestId("add-node-address").fill("http://10.77.0.12:29695");
  await page.getByTestId("add-node-name").fill("Lab B");
  await page.getByTestId("add-node-submit").click();
  await page.waitForTimeout(8000);
  console.log(`row without a code: ${(await row.innerText()).replace(/\s*\n+\s*/g, " | ").slice(0, 200)}`);
  await row.locator('[data-testid^="node-access-code-"]').fill(fs.readFileSync(args[0], "utf8").trim());
  await page.waitForTimeout(1000);
  console.log(`row with the code pasted: join first: ${await listText(page, "node-join-first")} | Connect enabled: ${await row.locator('[data-testid^="node-access-connect-"]').isEnabled()}`);
  await row.locator('[data-testid^="node-access-connect-"]').click();
  await page.waitForTimeout(8000);
  console.log(`row after Connect: ${(await row.innerText()).replace(/\s*\n+\s*/g, " | ")}`);
  await shot("J-09-row-connected.png");
};
