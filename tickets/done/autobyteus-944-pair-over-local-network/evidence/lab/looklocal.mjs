// Reopen Nodes once and print the local list's entries.
import { goNodes, listText } from "./lib.mjs";
export default async ({ page, args, app }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(8000);
  const local = await listText(page, "local-network-found-card");
  console.log(`${app.computer} ${args[0]}: ${JSON.stringify(local.match(/computer-\w+ \| at [0-9.:]+|computer-\w+ at [0-9.:]+/g) ?? [])}`);
};
