// The owner presses Control on the private-network row and pastes the access code. args: <codeFile> [shot]
import fs from "node:fs";
import { listText, peers } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  await page.getByTestId("private-network-control-computer-b").click();
  await page.getByTestId("private-network-control-code-computer-b").fill(fs.readFileSync(args[0], "utf8"));
  await page.getByTestId("private-network-control-form-computer-b").locator('button[type="submit"]').click();
  await page.waitForTimeout(8000);
  console.log(`${app.computer} control error: ${await listText(page, "private-network-control-error-computer-b")}`);
  console.log(`${app.computer} controlled nodes: ${(await listText(page, "node-list-card")).slice(-200)}`);
  console.log(`${app.computer} peers=${JSON.stringify(await peers(page))}`);
  if (await page.getByTestId("private-network-control-code-computer-b").count()) await page.getByTestId("private-network-control-code-computer-b").fill("");
  if (args[1]) await shot(args[1]);
};
