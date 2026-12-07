import { describe, expect, it, vi } from "vitest";
import { VPN_SCAN_PORTS, VpnScanner, vpnScanAddresses } from "../../../src/private-network/vpn-scanner.js";

/** autobyteus-736 DS-3: looking through the VPN in use, a /24 or smaller, on the two known ports. */

describe("vpnScanAddresses", () => {
  it("every host of a /24 but this node's own; none wider than /24 or malformed; /31 and /32 as they are", () => {
    const hosts = vpnScanAddresses("10.77.0.0/24", "10.77.0.2");
    expect(hosts).toHaveLength(253);
    expect(hosts[0]).toBe("10.77.0.1");
    expect(hosts.at(-1)).toBe("10.77.0.254");
    expect(hosts).not.toContain("10.77.0.2");
    expect(vpnScanAddresses("10.77.0.9/24", null)).toHaveLength(254);
    expect(vpnScanAddresses("10.77.0.0/30", null)).toEqual(["10.77.0.1", "10.77.0.2"]);
    expect(vpnScanAddresses("10.77.0.0/31", "10.77.0.0")).toEqual(["10.77.0.1"]);
    expect(vpnScanAddresses("10.77.0.0/23", null)).toEqual([]);
    expect(vpnScanAddresses("not a range", null)).toEqual([]);
  });
});

describe("VpnScanner", () => {
  it("asks each address on both ports directly (no network machine), keeps who answered once per node, the first port first", async () => {
    const fetchNodeInfo = vi.fn(async (address: string, _on: null, _timeoutMs: number) => {
      if (address === "http://10.77.0.3:29695" || address === "http://10.77.0.3:8000") return { nodeId: "srv_b", name: "linux-box" };
      if (address === "http://10.77.0.4:8000") return { nodeId: "srv_c", name: "nas" };
      if (address === "http://10.77.0.5:29695") throw new Error("refused");
      return null;
    });
    const found = await new VpnScanner({ info: { fetchNodeInfo }, timeoutMs: 50 }).scan("10.77.0.0/29", "10.77.0.2");
    expect(found).toEqual([
      { nodeId: "srv_b", name: "linux-box", address: "http://10.77.0.3:29695" },
      { nodeId: "srv_c", name: "nas", address: "http://10.77.0.4:8000" },
    ]);
    expect(fetchNodeInfo).toHaveBeenCalledTimes(5 * VPN_SCAN_PORTS.length);
    expect(fetchNodeInfo.mock.calls.every(([, on, timeoutMs]) => on === null && timeoutMs === 50)).toBe(true);
    expect(fetchNodeInfo.mock.calls.map(([address]) => address)).not.toContain("http://10.77.0.2:29695");
  });
});
