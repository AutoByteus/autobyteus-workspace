// Print what the Nodes page shows after it is (re)opened. args: [shot]
import { goNodes, listText, peers, rest } from "./lib.mjs";
export default async ({ page, args, shot, app }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(8000);
  console.log(`${app.computer} controlled: ${await listText(page, "node-list-card")}`);
  console.log(`${app.computer} local list: ${await listText(page, "local-network-found-card")}`);
  console.log(`${app.computer} private list: ${await listText(page, "private-network-found-card")}`);
  console.log(`${app.computer} peers=${JSON.stringify(await peers(page))} localNetwork=${JSON.stringify((await rest(page, "/rest/remote-access/network")).body.network.localNetwork)}`);
  if (args[0]) await shot(args[0]);
};
