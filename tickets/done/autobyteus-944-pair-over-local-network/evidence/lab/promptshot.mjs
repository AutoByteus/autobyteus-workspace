// Press Pair on the local row while this node does not accept its network, capture the prompt, then Cancel. args: <name>
import { goNodes, listText, gql, rest } from "./lib.mjs";
export default async ({ page, args, app }) => {
  await page.setViewportSize({ width: 1200, height: 3000 });
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(500);
  await goNodes(page);
  await page.waitForTimeout(9000);
  await page.getByTestId("local-network-pair-computer-b").click();
  await page.getByTestId("local-allow-prompt").waitFor({ timeout: 15_000 });
  await page.waitForTimeout(500);
  await page.getByTestId("local-network-found-card").screenshot({ path: `/home/labuser/lab/evidence/${args[0]}` });
  console.log(`${app.computer} prompt: ${await listText(page, "local-allow-prompt")}`);
  await page.getByTestId("local-allow-prompt").getByRole("button").last().click();
  await page.waitForTimeout(2000);
  const waiting = (await gql(page, "query{ outstandingPairRequests{ address state } }")).outstandingPairRequests;
  console.log(`${app.computer} after Cancel: prompt ${await page.getByTestId("local-allow-prompt").count()} | outstanding=${JSON.stringify(waiting)} | localAllowed=${(await rest(page, "/rest/remote-access/network")).body.network.localNetwork.allowed}`);
};
