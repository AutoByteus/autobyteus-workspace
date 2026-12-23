import { expect, it } from "vitest";
import { NetworkAdmission } from "../../../src/node-access/services/network-admission.js";
import { parseIpNetwork, ipNetworksOverlap } from "../../../src/node-access/domain/ip-network.js";
import { describeVpns } from "../../../src/remote-access/services/vpn-facts.js";
import { NodeNetworkService } from "../../../src/remote-access/services/node-network-service.js";
import { mcpGatewayAddresses } from "../../../src/mcp-gateway/mcp-gateway-addresses.js";
const adm = (subnets: string[], allowed: boolean, configured: string[], fail = false, vpn: string[] | null = null) => {
  let reads = 0;
  const a = new NetworkAdmission({ readAdmissionFacts: async () => { reads++; if (fail) throw new Error("x");
    return { runsInContainer: false, tailscaleAddresses: [], localNetwork: subnets.length ? { subnets, allowed } : null, vpnNetwork: vpn ? { acceptedRanges: vpn } : null }; },
    onAdmissionFactsChanged: () => () => {} }, configured.map((n) => parseIpNetwork(n)!));
  return { a, reads: () => reads };
};
it("agrees with admits for every client of the subnet", async () => {
  const me = "192.168.2.158", sub = "192.168.2.158/24";
  for (const [allowed, conf] of [[true, []], [false, []], [false, ["192.168.2.0/24"]], [false, ["192.168.2.77/32"]], [false, ["192.168.0.0/16"]], [false, ["0.0.0.0/0"]],
    [false, ["192.168.3.0/24"]], [false, ["172.17.0.0/16"]], [false, ["fd00::/8"]], [false, ["192.168.2.200/29"]]] as [boolean, string[]][]) {
    const { a } = adm([sub], allowed, conf);
    let any = 0; for (let i = 1; i < 255; i++) if (`192.168.2.${i}` !== me && await a.admits({ clientAddress: `192.168.2.${i}`, localAddress: me })) any++;
    const said = await a.acceptsNetworkOf(me);
    console.log("P1", allowed, conf.join(), "admitted", any, "said", said);
    expect(said).toBe(any > 0);
  }
});
it("two networks, failure, one read for several addresses", async () => {
  const two = adm(["192.168.2.158/24", "10.0.0.5/24"], false, ["10.0.0.0/24"]);
  console.log("P2", await Promise.all(["192.168.2.158", "10.0.0.5", "172.20.1.1"].map((x) => two.a.acceptsNetworkOf(x))), "reads", two.reads());
  const bad = adm(["192.168.2.158/24"], true, ["192.168.2.0/24"], true); console.log("P2 failed read", await bad.a.acceptsNetworkOf("192.168.2.158"));
});
it("vpn holes", () => {
  const e = (interfaceName: string, address: string, cidr: string, mac: string) => ({ interfaceName, address, family: "IPv4", internal: false, mac, cidr });
  const lan = "192.168.2.158/24", entries = [e("en0", "192.168.2.158", lan, "aa:bb:cc:dd:ee:ff"), e("utun7", "10.8.0.2", "10.8.0.2/32", "00:00:00:00:00:00")];
  for (const routes of [[], [{ destination: "0.0.0.0/0", interfaceName: "utun7" }], [{ destination: "192.168.0.0/16", interfaceName: "utun7" }], [{ destination: "192.168.2.0/24", interfaceName: "utun7" }]]) {
    const [v] = describeVpns(entries as never, routes as never);
    const o = v!.acceptedRanges.filter((r) => ipNetworksOverlap(parseIpNetwork(r)!, parseIpNetwork(lan)!));
    console.log("P3", JSON.stringify(routes), v!.acceptedRanges.length, "overlap", o); expect(o).toEqual([]);
  }
});
it("real facts, whole list", async () => {
  const s = new NodeNetworkService(undefined, { isAllowed: async () => false } as never);
  const f = await s.readAdmissionFacts(); const net = f.localNetwork!.subnets;
  const a = new NetworkAdmission(s, [parseIpNetwork(net[0]!)!]);
  const t = Date.now();
  const facts = { computerName: "t", runsInContainer: false, wslNetworking: null, configuredBaseUrl: null, tailscale: null, vpnAddresses: [], localNetwork: { networkId: "x", addresses: net.map((n) => n.split("/")[0]!), allowed: false } };
  const list = await mcpGatewayAddresses({ certificate: { ensure: () => "f".repeat(43) }, network: async () => facts as never, acceptsNetworkOf: (x) => a.acceptsNetworkOf(x), listen: { host: "0.0.0.0", port: 29695 }, dockerArrivesAsThisComputer: false }, "http://127.0.0.1:29695");
  console.log("P4 subnets", net.length, "rows", list.addresses.length, "refused", list.localNetworkRefused, "ms", Date.now() - t); a.stop();
});
