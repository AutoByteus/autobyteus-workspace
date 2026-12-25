// B's owner: makes this node visible on both networks with the two switches on This node.
import { gql, goNodes, listText, until } from "./lib.mjs";
export default async ({ page, shot }) => {
  await goNodes(page);
  await page.getByTestId("private-network-findable-switch").click();
  await until("private on", async () => (await gql(page, "query{ nodeVisibility{ privateNetwork } }")).nodeVisibility.privateNetwork);
  await page.getByTestId("local-network-visible-switch").click();
  await page.getByTestId("local-network-allow").waitFor();
  await page.getByTestId("local-network-allow-yes").click();
  await until("local on", async () => (await gql(page, "query{ nodeVisibility{ localNetwork } }")).nodeVisibility.localNetwork);
  console.log("b this node:", await listText(page, "this-node-card"));
  console.log("b visibility:", JSON.stringify((await gql(page, "query{ nodeVisibility{ privateNetwork localNetwork } }")).nodeVisibility));
  await shot("J-01-b-this-node.png");
};
