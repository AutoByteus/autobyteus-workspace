// The owner switches "accept connections from this local network" off, through the same route the app's switch uses.
import { rest } from "./lib.mjs";
export default async ({ page }) => {
  const network = (await rest(page, "/rest/remote-access/network")).body.network.localNetwork;
  const status = await page.evaluate(async (id) => (await fetch(`http://127.0.0.1:29695/rest/remote-access/network/local-networks/${id}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ allowed: false }) })).status, network.networkId);
  console.log("a local network switched off:", status, JSON.stringify((await rest(page, "/rest/remote-access/network")).body.network.localNetwork));
};
