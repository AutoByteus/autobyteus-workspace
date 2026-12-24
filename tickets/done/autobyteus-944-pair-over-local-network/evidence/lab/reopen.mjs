// The owner leaves the Nodes page and opens it again.
import { gql, goNodes, listText } from "./lib.mjs";
export default async ({ page, app, args, shot }) => {
  await page.getByRole("button", { name: /^\s*(Chat|对话|聊天)\s*$/ }).first().click();
  await page.waitForTimeout(800);
  await goNodes(page);
  await page.waitForTimeout(3000);
  const data = await gql(page, "query{ pendingPairRequests{ nodeId name address machine account } outstandingPairRequests{ address state } }");
  console.log(`${app.computer} pending:`, JSON.stringify(data.pendingPairRequests));
  console.log(`${app.computer} outstanding:`, JSON.stringify(data.outstandingPairRequests));
  console.log(`${app.computer} requests card:`, await listText(page, "private-network-requests"));
  if (args[0]) await shot(args[0]);
};
