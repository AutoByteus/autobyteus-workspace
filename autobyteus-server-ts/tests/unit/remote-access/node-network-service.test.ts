import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { InterfaceAddress } from "../../../src/remote-access/services/network-interface-classifier.js";
import { NodeNetworkService, parseWslNetworking, type NodeNetworkFactsSource } from "../../../src/remote-access/services/node-network-service.js";
import { AllowedLocalNetworkStore } from "../../../src/remote-access/stores/allowed-local-network-store.js";

let tempDir = "";

const NO_MAC = "00:00:00:00:00:00";
const v4 = (interfaceName: string, address: string, mac = NO_MAC, cidr: string | null = null): InterfaceAddress =>
  ({ interfaceName, address, family: "IPv4", internal: false, mac, cidr });
const v6 = (interfaceName: string, address: string): InterfaceAddress =>
  ({ interfaceName, address, family: "IPv6", internal: false, mac: NO_MAC, cidr: null });

const facts = (overrides: Partial<NodeNetworkFactsSource> = {}): NodeNetworkFactsSource => ({
  runsInContainer: () => false,
  wslNetworking: () => null,
  configuredBaseUrl: () => "http://localhost:29695",
  networkInterfaces: () => [
    v4("en0", "192.168.1.20", "02:00:00:00:00:01", "192.168.1.20/24"),
    v4("utun5", "100.101.102.103"),
    v6("utun5", "fd7a:115c:a1e0::66"),
    v4("utun7", "10.8.0.2"),
  ],
  reverseLookup: async (address) => (address === "100.101.102.103" ? "laptop.example-tailnet.ts.net" : null),
  defaultRoute: async () => ({ interfaceName: "en0", gatewayHardwareAddress: "02:00:00:0a:0b:0c" }),
  computerName: async () => "Test Computer",
  tailscaleServeStatus: async () => ({ status: "read", servedPorts: [] }),
  ...overrides,
});

const build = (source: NodeNetworkFactsSource) => {
  const store = new AllowedLocalNetworkStore({ getAppDataDir: () => tempDir });
  return { service: new NodeNetworkService(source, store), store };
};

beforeEach(async () => {
  tempDir = await mkdtemp(path.join(os.tmpdir(), "autobyteus-node-network-"));
});

afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(tempDir, { recursive: true, force: true });
});

describe("NodeNetworkService", () => {
  it("reports WSL NAT without exposing private interface addresses", async () => {
    const { service } = build(facts({ wslNetworking: () => "nat", networkInterfaces: () => { throw new Error("not reachable"); } }));
    expect(await service.getNodeNetwork()).toEqual({
      computerName: "Test Computer", runsInContainer: false, configuredBaseUrl: null,
      localNetwork: null, tailscale: null, vpnAddresses: [], wslNetworking: "nat",
    });
  });

  it("uses the same gateway in mirrored mode for the network report, Allow and admission", async () => {
    const { service } = build(facts({ wslNetworking: () => "mirrored" }));
    const report = await service.getNodeNetwork();
    expect(report.wslNetworking).toBe("mirrored");
    expect(report.localNetwork?.networkId).toMatch(/^gw_/);
    expect((await service.readAdmissionFacts()).localNetwork?.allowed).toBe(false);
    await service.setLocalNetworkAllowed(report.localNetwork!.networkId, true);
    expect((await service.getNodeNetwork()).localNetwork?.allowed).toBe(true);
    expect((await service.readAdmissionFacts()).localNetwork?.allowed).toBe(true);
    expect((await build(facts({ runsInContainer: () => true })).service.getNodeNetwork()).wslNetworking).toBeNull();
  });

  it("reports this computer's Tailscale, VPN and local network, and drops a loopback configured address", async () => {
    const { service } = build(facts());
    const network = await service.getNodeNetwork();
    expect(network).toEqual({
      computerName: "Test Computer",
      runsInContainer: false,
      configuredBaseUrl: null,
      wslNetworking: null,
      tailscale: { address: "100.101.102.103", dnsName: "laptop.example-tailnet.ts.net" },
      vpnAddresses: ["10.8.0.2"],
      localNetwork: { networkId: expect.stringMatching(/^gw_[0-9a-f]{16}$/), addresses: ["192.168.1.20"], allowed: false },
    });
  });

  const MAC = "02:00:00:00:00:02";
  const mirroredShape = (overrides: Partial<NodeNetworkFactsSource> = {}, lease: string | null = "100.94.167.5/32") => facts({
    networkInterfaces: () => [
      v4("eth0", "192.168.1.9", "02:00:00:00:50:01", "192.168.1.9/24"),
      v4("eth2", "100.94.167.5", MAC, lease),
      { ...v6("eth2", "fd7a:115c:a1e0::8829:a706%eth2"), mac: MAC },
      { ...v6("eth2", "fe80::50:2"), mac: MAC },
    ],
    reverseLookup: async (address) => (address === "100.94.167.5" ? "pc.example-tailnet.ts.net." : null),
    defaultRoute: async () => ({ interfaceName: "eth0", gatewayHardwareAddress: "02:00:00:0a:0b:0c" }),
    ...overrides,
  });

  it("looks up reverse names only for 100.64/10 tunnels, and for a /32 address with a hardware address only in mirrored WSL", async () => {
    const interfaces = () => [
      v4("en0", "192.168.1.20", "02:00:00:00:00:01", "192.168.1.20/24"),
      v4("utun5", "100.101.102.103"),
      v4("eth2", "100.94.167.5", MAC, "100.94.167.5/32"),
      v4("eth3", "100.70.1.2", "02:00:00:00:00:03", "100.70.1.2/10"),
    ];
    const none = vi.fn(async () => null);
    await build(facts({ reverseLookup: none, networkInterfaces: interfaces })).service.getNodeNetwork();
    expect(none.mock.calls).toEqual([["100.101.102.103"]]);
    const mirrored = vi.fn(async () => null);
    await build(facts({ wslNetworking: () => "mirrored", reverseLookup: mirrored, networkInterfaces: interfaces })).service.getNodeNetwork();
    expect(mirrored.mock.calls).toEqual([["100.101.102.103"], ["100.94.167.5"]]);
  });

  it("UC-5: in mirrored WSL the founder's shape reports Tailscale and gives admission the interface's IPv4 and IPv6 Tailscale addresses", async () => {
    const { service } = build(mirroredShape({ wslNetworking: () => "mirrored" }));
    await expect(service.getNodeNetwork()).resolves.toMatchObject({
      wslNetworking: "mirrored",
      tailscale: { address: "100.94.167.5", dnsName: "pc.example-tailnet.ts.net" },
      localNetwork: { addresses: ["192.168.1.9"] },
    });
    await expect(service.readAdmissionFacts()).resolves.toMatchObject({
      tailscaleAddresses: ["100.94.167.5", "fd7a:115c:a1e0::8829:a706"],
      localNetwork: { subnets: ["192.168.1.9/24"] },
    });
  });

  it("UC-5 (CR-2): the same shape without mirrored WSL, or with a /24 lease or no prefix length in it, is not Tailscale: no reverse lookup, no Tailscale admission address", async () => {
    const cases: Array<[string, Partial<NodeNetworkFactsSource>, string | null]> = [
      ["no mode (macOS, Linux, Docker)", { wslNetworking: () => null }, "100.94.167.5/32"],
      ["a /24 lease in mirrored WSL", { wslNetworking: () => "mirrored" }, "100.94.167.5/24"],
      ["no prefix length in mirrored WSL", { wslNetworking: () => "mirrored" }, null],
    ];
    for (const [, overrides, lease] of cases) {
      const reverseLookup = vi.fn(async () => "pc.example-tailnet.ts.net.");
      const { service } = build(mirroredShape({ ...overrides, reverseLookup }, lease));
      expect((await service.getNodeNetwork()).tailscale).toBeNull();
      await expect(service.readAdmissionFacts()).resolves.toMatchObject({ tailscaleAddresses: [] });
      expect(reverseLookup).not.toHaveBeenCalled();
    }
  });

  it("UC-5 (CR-2): in NAT-mode WSL admission reads no Tailscale address from the interfaces either", async () => {
    const reverseLookup = vi.fn(async () => "pc.example-tailnet.ts.net.");
    const { service } = build(mirroredShape({ wslNetworking: () => "nat", reverseLookup }));
    await expect(service.readAdmissionFacts()).resolves.toMatchObject({ tailscaleAddresses: [] });
    expect(reverseLookup).not.toHaveBeenCalled();
  });

  it("reads the WSL networking mode from AUTOBYTEUS_WSL_NETWORKING in one place: mirrored, nat, or null for anything else", () => {
    expect(parseWslNetworking("mirrored")).toBe("mirrored");
    expect(parseWslNetworking("nat")).toBe("nat");
    for (const other of [undefined, "", "Mirrored", "bridged", "mirrored "]) expect(parseWslNetworking(other)).toBeNull();
  });

  it("keeps a company configured address and remembers the allow answer for that network only", async () => {
    const { service } = build(facts({ configuredBaseUrl: () => "https://autobyteus.example.com/" }));
    const first = await service.getNodeNetwork();
    expect(first.configuredBaseUrl).toBe("https://autobyteus.example.com");
    const networkId = first.localNetwork!.networkId;

    await service.setLocalNetworkAllowed(networkId, true);
    expect((await service.getNodeNetwork()).localNetwork?.allowed).toBe(true);
    expect(JSON.parse(await readFile(path.join(tempDir, "remote-access", "allowed-local-networks.json"), "utf8")))
      .toEqual({ networkIds: [networkId] });

    const otherNetwork = build(facts({
      defaultRoute: async () => ({ interfaceName: "en0", gatewayHardwareAddress: "02:00:00:0d:0e:0f" }),
    }));
    expect((await otherNetwork.service.getNodeNetwork()).localNetwork?.allowed).toBe(false);

    await service.setLocalNetworkAllowed(networkId, false);
    expect((await service.getNodeNetwork()).localNetwork?.allowed).toBe(false);
  });

  it("uses this-computer when the router cannot be recognised", async () => {
    const { service } = build(facts({ defaultRoute: async () => ({ interfaceName: null, gatewayHardwareAddress: null }) }));
    expect((await service.getNodeNetwork()).localNetwork?.networkId).toBe("this-computer");
  });

  it("reports no local network when the computer has none", async () => {
    const { service } = build(facts({ networkInterfaces: () => [v4("utun5", "100.101.102.103")] }));
    expect((await service.getNodeNetwork()).localNetwork).toBeNull();
  });

  it("in a container reports no addresses (E-04) but keeps its configured address and its own this-computer answer", async () => {
    const networkInterfaces = vi.fn(() => [v4("eth0", "172.17.0.2", "02:42:ac:11:00:02")]);
    const { service } = build(facts({
      runsInContainer: () => true,
      networkInterfaces,
      configuredBaseUrl: () => "http://host.docker.internal:8001",
    }));
    await service.setLocalNetworkAllowed("this-computer", true);
    expect(await service.getNodeNetwork()).toEqual({
      computerName: "Test Computer",
      runsInContainer: true,
      configuredBaseUrl: null,
      wslNetworking: null,
      tailscale: null,
      vpnAddresses: [],
      localNetwork: { networkId: "this-computer", addresses: [], allowed: true },
    });
    expect(networkInterfaces).not.toHaveBeenCalled();
  });

  it("refuses a network ID of another shape", async () => {
    const { service } = build(facts());
    await expect(service.setLocalNetworkAllowed("../settings", true))
      .rejects.toMatchObject({ code: "REMOTE_ACCESS_NETWORK_ID_INVALID", statusCode: 400 });
    await expect(service.setLocalNetworkAllowed("gw_XYZ", true))
      .rejects.toMatchObject({ code: "REMOTE_ACCESS_NETWORK_ID_INVALID" });
  });
  it("M-6: admission facts are this computer's Tailscale addresses (IPv4 and IPv6), its local subnets and the allowed flag", async () => {
    const { service } = build(facts());
    await expect(service.readAdmissionFacts()).resolves.toEqual({
      runsInContainer: false,
      tailscaleAddresses: ["100.101.102.103", "fd7a:115c:a1e0::66"],
      localNetwork: { subnets: ["192.168.1.20/24"], allowed: false },
      vpnNetwork: null,
    });
    const changed = vi.fn();
    service.onAdmissionFactsChanged(changed);
    const network = await service.getNodeNetwork();
    await service.setLocalNetworkAllowed(network.localNetwork!.networkId, true);
    expect(changed).toHaveBeenCalledOnce();
    await expect(service.readAdmissionFacts()).resolves.toMatchObject({ localNetwork: { allowed: true } });
  });

  it("M-6: in a container, admission is decided by where the port is published (every arrival)", async () => {
    const { service } = build(facts({ runsInContainer: () => true }));
    await expect(service.readAdmissionFacts()).resolves.toEqual({ runsInContainer: true, tailscaleAddresses: [], localNetwork: null, vpnNetwork: null });
  });

  it("PFU-004: delegates the Tailscale Serve read to the facts source", async () => {
    const tailscaleServeStatus = vi.fn(async () => ({
      status: "read" as const,
      servedPorts: [{ port: 8443, localPort: 8001 }],
    }));
    const { service } = build(facts({ tailscaleServeStatus }));
    await expect(service.getTailscaleServe()).resolves.toEqual({
      status: "read",
      servedPorts: [{ port: 8443, localPort: 8001 }],
    });
    expect(tailscaleServeStatus).toHaveBeenCalledOnce();
  });

  it("PFU-004: in a container, Tailscale Serve is unreadable without running anything (it cannot see the host's state)", async () => {
    const tailscaleServeStatus = vi.fn(async () => ({ status: "read" as const, servedPorts: [] }));
    const { service } = build(facts({ runsInContainer: () => true, tailscaleServeStatus }));
    await expect(service.getTailscaleServe()).resolves.toEqual({ status: "unreadable" });
    expect(tailscaleServeStatus).not.toHaveBeenCalled();
  });
});
