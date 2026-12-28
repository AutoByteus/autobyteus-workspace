// The owner switches "accept connections from this local network" on or off (args[0]), through the route the app's switch uses.
import { rest } from "./lib.mjs";
export default async ({ page, args }) => {
  const network = (await rest(page, "/rest/remote-access/network")).body.network.localNetwork;
  const status = await page.evaluate(async ([id, on]) => (await fetch(`http://127.0.0.1:29695/rest/remote-access/network/local-networks/${id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ allowed: on }) })).status, [network.networkId, args[0] === "on"]);
  console.log(`a local network switched ${args[0]}:`, status, JSON.stringify((await rest(page, "/rest/remote-access/network")).body.network.localNetwork));
};
