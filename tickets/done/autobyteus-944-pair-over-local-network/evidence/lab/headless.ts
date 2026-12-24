// autobyteus-944 lab: a computer that runs only the built server (c: on the private network, on the other LAN;
// d: no private network, on the home LAN). Its owner allows the local network and turns visibility on.
import fs from "node:fs";
import { Node, extension, until } from "/home/labuser/w/repo/autobyteus-server-ts/tests/e2e/helpers/private-network-test-network.ts";

const name = process.argv[2] as "c" | "d";
const onPrivate = name === "c";
const env = fs.existsSync(`/home/lab/${name}/lab-env.json`) ? JSON.parse(fs.readFileSync(`/home/lab/${name}/lab-env.json`, "utf8")) : {};
const node = new Node(name as never, "/home/lab", env, "0.0.0.0");
await node.start();
const network = ((await (await fetch(`${node.baseUrl}/rest/remote-access/network`)).json()) as any).network;
if (network.localNetwork) {
  const answer = await fetch(`${node.baseUrl}/rest/remote-access/network/local-networks/${network.localNetwork.networkId}`,
    { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ allowed: true }) });
  console.log("allow local network", answer.status);
}
if (onPrivate) {
  await node.gql("mutation{ installExtension(id: \"pn-standin\"){ id state } }");
  await until("stand-in ready", async () => { const item = await extension(node, "pn-standin"); return item?.state === "installed" && item.ready && item; }, 60_000);
}
await node.gql(`mutation{ setNodeVisibility(localNetwork: true, privateNetwork: ${onPrivate}){ localNetwork privateNetwork } }`);
fs.writeFileSync(`/home/lab/${name}/node.json`, JSON.stringify({ nodeId: node.nodeId, port: node.port, network }));
console.log(`headless ${name} ready on ${node.port}`);
setInterval(() => undefined, 1000);
