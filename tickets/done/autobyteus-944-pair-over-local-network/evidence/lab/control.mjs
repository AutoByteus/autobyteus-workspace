// The owner presses Control on the local-network row and pastes the access code. args: <codeFile> [shot]
import fs from "node:fs";
import { listText, peers, rest } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  await page.getByTestId("local-network-control-computer-b").click();
  await page.getByTestId("local-network-control-code-computer-b").fill(fs.readFileSync(args[0], "utf8"));
  await page.getByTestId("local-network-control-form-computer-b").locator('button[type="submit"]').click();
  await page.waitForTimeout(8000);
  console.log(`${app.computer} control error: ${await listText(page, "local-network-control-error-computer-b")}`);
  console.log(`${app.computer} controlled nodes: ${await listText(page, "node-list-card")}`);
  console.log(`${app.computer} local list: ${await listText(page, "local-network-found-card")}`);
  console.log(`${app.computer} private list: ${await listText(page, "private-network-found-card")}`);
  console.log(`${app.computer} peers=${JSON.stringify(await peers(page))} localAllowed=${(await rest(page, "/rest/remote-access/network")).body.network.localNetwork?.allowed}`);
  // The forms that hold a code are cleared before any screenshot.
  if (await page.getByTestId("local-network-control-code-computer-b").count()) await page.getByTestId("local-network-control-code-computer-b").fill("");
  if (args[1]) await shot(args[1]);
};
