import { describe, expect, it } from "vitest";
import {
  formatIpv4Network,
  ipv4NetworkContains,
  ipv4ToNumber,
  minimalIpv4Networks,
  parseIpv4Network,
  subtractIpv4Networks,
} from "../../../src/remote-access/services/ipv4-networks.js";
import type { InterfaceAddress } from "../../../src/remote-access/services/network-interface-classifier.js";
import { describeVpns } from "../../../src/remote-access/services/vpn-facts.js";
import {
  parseLinuxIpRoutes,
  parseLinuxProcRoutes,
  parseMacosNetstatRoutes,
  parseWindowsNetRoutes,
} from "../../../src/remote-access/services/vpn-routes.js";

/** autobyteus-736 evidence 09 (a GitHub macOS 15 runner, wg-quick with a /32 and a /24 client), verbatim, plus a LAN. */
const MACOS_NETSTAT = `Routing tables

Internet:
Destination        Gateway            Flags               Netif Expire
default            192.168.2.1        UGScg                 en0
10.77/24           utun4              USc                 utun4
10.77.0.2          10.77.0.2          UH                  utun4
10.78/24           utun5              USc                 utun5
10.78.0.2          10.78.0.2          UH                  utun5
127                127.0.0.1          UCS                   lo0
127.0.0.1          127.0.0.1          UH                    lo0
169.254            link#14            UCS                   en0      !
192.168.2          link#14            UCS                   en0      !
192.168.2.1/32     link#14            UCS                   en0      !
192.168.2.32       2:0:0:a:b:c        UHLWIir               en0   1197
`;

/** `os.networkInterfaces()` on that runner (evidence 09), plus the LAN of a Mac at home and macOS's own utun0. */
const MAC_INTERFACES: InterfaceAddress[] = [
  { interfaceName: "lo0", address: "127.0.0.1", family: "IPv4", internal: true, mac: "00:00:00:00:00:00", cidr: "127.0.0.1/8" },
  { interfaceName: "en0", address: "192.168.2.20", family: "IPv4", internal: false, mac: "02:00:00:0a:0b:0d", cidr: "192.168.2.20/24" },
  { interfaceName: "utun0", address: "fe80::9686:e456:66b0:812c", family: "IPv6", internal: false, mac: "00:00:00:00:00:00", cidr: "fe80::9686:e456:66b0:812c/64" },
  { interfaceName: "utun4", address: "10.77.0.2", family: "IPv4", internal: false, mac: "00:00:00:00:00:00", cidr: "10.77.0.2/32" },
  { interfaceName: "utun5", address: "10.78.0.2", family: "IPv4", internal: false, mac: "00:00:00:00:00:00", cidr: "10.78.0.2/24" },
];

const LINUX_IP_ROUTES = `default via 172.18.0.1 dev eth0
default dev wg0 table 51820 scope link
10.77.0.0/24 dev wg0 proto kernel scope link src 10.77.0.2
172.18.0.0/16 dev eth0 proto kernel scope link src 172.18.0.3
broadcast 10.77.0.255 dev wg0 table local proto kernel scope link src 10.77.0.2
local 10.77.0.2 dev wg0 table local proto kernel scope host src 10.77.0.2
local 127.0.0.0/8 dev lo table local proto kernel scope host src 127.0.0.1
unreachable 10.99.0.0/16
`;

const LINUX_PROC_ROUTE = `Iface\tDestination\tGateway \tFlags\tRefCnt\tUse\tMetric\tMask\t\tMTU\tWindow\tIRTT
eth0\t00000000\t010012AC\t0003\t0\t0\t0\t00000000\t0\t0\t0
tun0\t0000580A\t00000000\t0001\t0\t0\t0\t00FFFFFF\t0\t0\t0
eth0\t000012AC\t00000000\t0001\t0\t0\t0\t0000FFFF\t0\t0\t0
`;

const WINDOWS_NET_ROUTES = JSON.stringify([
  { DestinationPrefix: "0.0.0.0/0", InterfaceAlias: "Ethernet" },
  { DestinationPrefix: "10.77.0.0/24", InterfaceAlias: "wg-home" },
  { DestinationPrefix: "10.77.0.2/32", InterfaceAlias: "wg-home" },
  { DestinationPrefix: "192.168.2.0/24", InterfaceAlias: "Ethernet" },
]);

/**
 * autobyteus-736 API/E2E API-04 (DEC-736-06 branch a): verbatim `Get-NetRoute … | ConvertTo-Json -Compress` on a GitHub
 * Windows runner with WireGuard for Windows 0.5.3 and the tunnel `wgA` up (Address 10.77.0.2/32, AllowedIPs 10.77.0.0/24).
 * WireGuard for Windows also routes the subnet's broadcast address (10.77.0.255/32) through the tunnel.
 */
const WINDOWS_RUNNER_NET_ROUTES = '[{"DestinationPrefix":"255.255.255.255/32","InterfaceAlias":"Ethernet 3"},'
  + '{"DestinationPrefix":"255.255.255.255/32","InterfaceAlias":"Loopback Pseudo-Interface 1"},'
  + '{"DestinationPrefix":"224.0.0.0/4","InterfaceAlias":"Ethernet 3"},'
  + '{"DestinationPrefix":"224.0.0.0/4","InterfaceAlias":"Loopback Pseudo-Interface 1"},'
  + '{"DestinationPrefix":"169.254.169.254/32","InterfaceAlias":"Ethernet 3"},'
  + '{"DestinationPrefix":"168.63.129.16/32","InterfaceAlias":"Ethernet 3"},'
  + '{"DestinationPrefix":"127.255.255.255/32","InterfaceAlias":"Loopback Pseudo-Interface 1"},'
  + '{"DestinationPrefix":"127.0.0.1/32","InterfaceAlias":"Loopback Pseudo-Interface 1"},'
  + '{"DestinationPrefix":"127.0.0.0/8","InterfaceAlias":"Loopback Pseudo-Interface 1"},'
  + '{"DestinationPrefix":"10.77.0.255/32","InterfaceAlias":"wgA"},'
  + '{"DestinationPrefix":"10.77.0.2/32","InterfaceAlias":"wgA"},'
  + '{"DestinationPrefix":"10.77.0.0/24","InterfaceAlias":"wgA"},'
  + '{"DestinationPrefix":"10.1.15.255/32","InterfaceAlias":"Ethernet 3"},'
  + '{"DestinationPrefix":"10.1.0.26/32","InterfaceAlias":"Ethernet 3"},'
  + '{"DestinationPrefix":"10.1.0.0/20","InterfaceAlias":"Ethernet 3"},'
  + '{"DestinationPrefix":"0.0.0.0/0","InterfaceAlias":"Ethernet 3"}]';

const linuxVpn =(name: string, cidr: string): InterfaceAddress => (
  { interfaceName: name, address: cidr.split("/")[0]!, family: "IPv4", internal: false, mac: "00:00:00:00:00:00", cidr });
const linuxLan = (cidr: string): InterfaceAddress => (
  { interfaceName: "eth0", address: cidr.split("/")[0]!, family: "IPv4", internal: false, mac: "02:42:ac:12:00:03", cidr });

describe("VPN routes (autobyteus-736 C-1, per OS)", () => {
  it("reads macOS netstat: short and natural destinations, hosts as /32, the default", () => {
    expect(parseMacosNetstatRoutes(MACOS_NETSTAT)).toEqual([
      { destination: "0.0.0.0/0", interfaceName: "en0" },
      { destination: "10.77.0.0/24", interfaceName: "utun4" },
      { destination: "10.77.0.2/32", interfaceName: "utun4" },
      { destination: "10.78.0.0/24", interfaceName: "utun5" },
      { destination: "10.78.0.2/32", interfaceName: "utun5" },
      { destination: "127.0.0.0/8", interfaceName: "lo0" },
      { destination: "127.0.0.1/32", interfaceName: "lo0" },
      { destination: "169.254.0.0/16", interfaceName: "en0" },
      { destination: "192.168.2.0/24", interfaceName: "en0" },
      { destination: "192.168.2.1/32", interfaceName: "en0" },
      { destination: "192.168.2.32/32", interfaceName: "en0" },
    ]);
  });

  it("reads Linux `ip route show table all` (a wg-quick full tunnel in its own table) and skips local and broadcast", () => {
    expect(parseLinuxIpRoutes(LINUX_IP_ROUTES)).toEqual([
      { destination: "0.0.0.0/0", interfaceName: "eth0" },
      { destination: "0.0.0.0/0", interfaceName: "wg0" },
      { destination: "10.77.0.0/24", interfaceName: "wg0" },
      { destination: "172.18.0.0/16", interfaceName: "eth0" },
    ]);
  });

  it("reads Linux /proc/net/route and Windows Get-NetRoute JSON (one row or many)", () => {
    expect(parseLinuxProcRoutes(LINUX_PROC_ROUTE)).toEqual([
      { destination: "0.0.0.0/0", interfaceName: "eth0" },
      { destination: "10.88.0.0/24", interfaceName: "tun0" },
      { destination: "172.18.0.0/16", interfaceName: "eth0" },
    ]);
    expect(parseWindowsNetRoutes(WINDOWS_NET_ROUTES)).toHaveLength(4);
    expect(parseWindowsNetRoutes(JSON.stringify({ DestinationPrefix: "10.77.0.0/24", InterfaceAlias: "wg-home" })))
      .toEqual([{ destination: "10.77.0.0/24", interfaceName: "wg-home" }]);
    expect(parseWindowsNetRoutes("not json")).toEqual([]);
  });
});

describe("VPN facts (autobyteus-736 C-1, DEC-736-03)", () => {
  it("macOS: a /32 client takes its range from the route through its interface; a /24 from its prefix; the LAN is never a VPN", () => {
    expect(describeVpns(MAC_INTERFACES, parseMacosNetstatRoutes(MACOS_NETSTAT))).toEqual([
      { interface: "utun4", address: "10.77.0.2", range: "10.77.0.0/24", acceptedRanges: ["10.77.0.0/24"] },
      { interface: "utun5", address: "10.78.0.2", range: "10.78.0.0/24", acceptedRanges: ["10.78.0.0/24"] },
    ]);
  });

  it("a /32 with no route through it: the range is not known and nothing is accepted", () => {
    expect(describeVpns([linuxVpn("utun4", "10.77.0.2/32")], [{ destination: "10.77.0.2/32", interfaceName: "utun4" }]))
      .toEqual([{ interface: "utun4", address: "10.77.0.2", range: null, acceptedRanges: [] }]);
  });

  it("NAS-66 a full tunnel accepts the private ranges minus every subnet routed through another interface, never 0.0.0.0/0", () => {
    const [vpn] = describeVpns([linuxLan("172.18.0.3/16"), linuxVpn("wg0", "10.77.0.2/32")], parseLinuxIpRoutes(LINUX_IP_ROUTES));
    expect(vpn).toMatchObject({ interface: "wg0", range: "10.77.0.0/24" });
    expect(vpn!.acceptedRanges).toContain("10.0.0.0/8");
    expect(vpn!.acceptedRanges).toContain("192.168.0.0/16");
    expect(vpn!.acceptedRanges).not.toContain("0.0.0.0/0");
    expect(vpn!.acceptedRanges.some((range) => range.startsWith("172.18."))).toBe(false);
    expect(vpn!.acceptedRanges).toEqual(["10.0.0.0/8", "172.16.0.0/15", "172.19.0.0/16", "172.20.0.0/14", "172.24.0.0/13", "192.168.0.0/16"]);
  });

  it("CR-001 NAS-66 a LAN inside the VPN's own network is never accepted, also when the routes cannot be read", () => {
    const wifi: InterfaceAddress = { interfaceName: "en0", address: "10.0.1.5", family: "IPv4", internal: false, mac: "a4:83:e7:00:00:01", cidr: "10.0.1.5/24" };
    const vpn = linuxVpn("utun4", "10.0.200.2/16");
    const expected = ["10.0.0.0/24", "10.0.2.0/23", "10.0.4.0/22", "10.0.8.0/21", "10.0.16.0/20", "10.0.32.0/19", "10.0.64.0/18", "10.0.128.0/17"];
    // Routes unreadable (`readIpv4Routes` answers [] on a failure or a timeout): the Wi-Fi's own network still decides.
    const [unread] = describeVpns([wifi, vpn], []);
    expect(unread).toMatchObject({ interface: "utun4", range: "10.0.0.0/16" });
    expect(unread!.acceptedRanges).toEqual(expected);
    // With the routes read, the same answer.
    const [read] = describeVpns([wifi, vpn], [{ destination: "10.0.1.0/24", interfaceName: "en0" }, { destination: "10.0.0.0/16", interfaceName: "utun4" }]);
    expect(read!.acceptedRanges).toEqual(expected);
    // A full tunnel without readable routes: the Wi-Fi's network is left out of the private ranges too.
    const [tunnel] = describeVpns([wifi, linuxVpn("wg0", "10.77.0.2/32")], [{ destination: "0.0.0.0/0", interfaceName: "wg0" }]);
    const covers = (ranges: readonly string[], address: string): boolean => ranges.some((range) => {
      const network = parseIpv4Network(range)!;
      return ipv4NetworkContains(network, ipv4ToNumber(address)!);
    });
    expect(covers(tunnel!.acceptedRanges, "10.0.1.20")).toBe(false);
    expect(covers(tunnel!.acceptedRanges, "10.0.0.20")).toBe(true);
    expect(covers(unread!.acceptedRanges, "10.0.1.20")).toBe(false);
  });

  it("the two halves of the default route through the VPN (macOS and Windows full tunnels) are a full tunnel too", () => {
    const [vpn] = describeVpns([linuxVpn("utun4", "10.77.0.2/32")], [
      { destination: "0.0.0.0/1", interfaceName: "utun4" }, { destination: "128.0.0.0/1", interfaceName: "utun4" },
      { destination: "192.168.2.0/24", interfaceName: "en0" }]);
    expect(vpn!.range).toBeNull();
    expect(vpn!.acceptedRanges).not.toContain("192.168.0.0/16");
    expect(vpn!.acceptedRanges).toContain("192.168.3.0/24");
    expect(vpn!.acceptedRanges).toContain("10.0.0.0/8");
  });

  it("a public route through the VPN is never accepted; a home LAN inside a routed range is taken out", () => {
    const [vpn] = describeVpns([linuxVpn("tun0", "10.8.0.6/32")], [
      { destination: "10.0.0.0/8", interfaceName: "tun0" }, { destination: "203.0.113.0/24", interfaceName: "tun0" },
      { destination: "10.1.2.0/24", interfaceName: "eth0" }]);
    expect(vpn!.range).toBe("10.0.0.0/8");
    expect(vpn!.acceptedRanges).not.toContain("203.0.113.0/24");
    expect(vpn!.acceptedRanges.every((range) => range.startsWith("10."))).toBe(true);
    expect(vpn!.acceptedRanges).not.toContain("10.0.0.0/8");
    expect(vpn!.acceptedRanges.some((range) => range === "10.1.2.0/24")).toBe(false);
  });

  it("Windows: the tunnel's alias names it, as os.networkInterfaces() does", () => {
    expect(describeVpns([linuxVpn("wg-home", "10.77.0.2/32")], parseWindowsNetRoutes(WINDOWS_NET_ROUTES)))
      .toEqual([{ interface: "wg-home", address: "10.77.0.2", range: "10.77.0.0/24", acceptedRanges: ["10.77.0.0/24"] }]);
  });

  it("Windows runner (WireGuard for Windows): the subnet's broadcast route does not change the range; the LAN stays out", () => {
    const routes = parseWindowsNetRoutes(WINDOWS_RUNNER_NET_ROUTES);
    expect(routes).toHaveLength(16);
    const ethernet: InterfaceAddress = { interfaceName: "Ethernet 3", address: "10.1.0.26", family: "IPv4", internal: false, mac: "00:0d:3a:12:34:56", cidr: "10.1.0.26/20" };
    expect(describeVpns([ethernet, linuxVpn("wgA", "10.77.0.2/32")], routes))
      .toEqual([{ interface: "wgA", address: "10.77.0.2", range: "10.77.0.0/24", acceptedRanges: ["10.77.0.0/24"] }]);
  });

  it("Tailscale's addresses and the LAN are not VPNs", () => {
    expect(describeVpns([linuxLan("192.168.2.20/24"),
      { interfaceName: "utun3", address: "100.88.10.10", family: "IPv4", internal: false, mac: "00:00:00:00:00:00", cidr: "100.88.10.10/32" }], [])).toEqual([]);
  });
});

describe("IPv4 networks", () => {
  it("subtracts holes into the smallest list and keeps one of each covering network", () => {
    const net = (value: string) => parseIpv4Network(value)!;
    expect(subtractIpv4Networks(net("10.0.0.0/8"), [net("10.1.2.0/24")]).map(formatIpv4Network)).toHaveLength(16);
    expect(subtractIpv4Networks(net("10.0.0.0/8"), [net("10.0.0.0/7")])).toEqual([]);
    expect(minimalIpv4Networks([net("10.77.0.0/24"), net("10.0.0.0/8"), net("10.77.0.0/24")]).map(formatIpv4Network)).toEqual(["10.0.0.0/8"]);
  });
});
