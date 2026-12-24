import { promises as dns } from "node:dns";
import { afterEach, describe, expect, it, vi } from "vitest";
import { localNetworkOfAddress, reachableAddressesFor, type ReachableAddressFacts } from "../../../src/compositions/node-access-composition.js";
import { parseIpNetwork, type IpNetwork } from "../../../src/node-access/domain/ip-network.js";
import { NetworkAdmission } from "../../../src/node-access/services/network-admission.js";

/**
 * autobyteus-944 REQ-005 (AC-008), REQ-007: which addresses an access code of this node names, decided with real
 * network admission, and how an address a person or a node entry writes is asked about.
 */

const LOCAL = ["192.0.2.10", "198.51.100.4"];
const admissionOf = (allowed: boolean, configured: IpNetwork[] = []) => new NetworkAdmission({
  readAdmissionFacts: async () => ({ runsInContainer: false, tailscaleAddresses: [], vpnNetwork: null,
    localNetwork: { subnets: ["192.0.2.10/24", "198.51.100.4/24"], allowed } }),
  onAdmissionFactsChanged: () => () => undefined,
}, configured);

const addresses = (input: Partial<ReachableAddressFacts> & Readonly<{ listen?: string | null; allowed?: boolean; configured?: IpNetwork[] }> = {}) => {
  const admission = admissionOf(input.allowed ?? true, input.configured);
  const listen = input.listen === null ? null : { host: input.listen ?? "0.0.0.0", port: 29695 };
  return reachableAddressesFor(listen, {
    privateAddress: async () => "http://100.64.0.2:8000",
    runsInContainer: () => false,
    vpnAddress: async () => null,
    candidates: () => [],
    localAddresses: async () => LOCAL,
    acceptsNetworkOf: (address) => admission.acceptsNetworkOf(address),
    ...input,
  })();
};
const url = (host: string) => `http://${host}:29695`;
const none = async () => null;

describe("the addresses an access code names", () => {
  it("AC-008 on the private network: that address by default, the accepted local ones besides", async () => {
    await expect(addresses()).resolves.toEqual({ address: "http://100.64.0.2:8000", otherAddresses: LOCAL.map(url) });
  });

  it("AC-008 off the private network the default is the VPN in use, then the computer's Tailscale, then the first local one", async () => {
    const tailnet = { kind: "tailnet_like" as const, baseUrl: "http://100.64.0.9:29695" };
    await expect(addresses({ privateAddress: none, vpnAddress: async () => "10.77.0.2", candidates: () => [tailnet] }))
      .resolves.toEqual({ address: url("10.77.0.2"), otherAddresses: LOCAL.map(url) });
    await expect(addresses({ privateAddress: none, candidates: () => [tailnet] })).resolves.toEqual({ address: url("100.64.0.9"), otherAddresses: LOCAL.map(url) });
    await expect(addresses({ privateAddress: none })).resolves.toEqual({ address: url(LOCAL[0]!), otherAddresses: [url(LOCAL[1]!)] });
  });

  it("AC-008 names no local address the node does not accept or does not listen on", async () => {
    const privateOnly = { address: "http://100.64.0.2:8000", otherAddresses: [] };
    await expect(addresses({ allowed: false })).resolves.toEqual(privateOnly);
    await expect(addresses({ allowed: false, privateAddress: none })).resolves.toBeNull();
    // Accepted by AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS alone.
    await expect(addresses({ allowed: false, configured: [parseIpNetwork("198.51.100.0/24")!] }))
      .resolves.toEqual({ address: "http://100.64.0.2:8000", otherAddresses: [url("198.51.100.4")] });
    await expect(addresses({ listen: "127.0.0.1" })).resolves.toEqual(privateOnly);
    await expect(addresses({ listen: "198.51.100.4" })).resolves.toEqual({ address: "http://100.64.0.2:8000", otherAddresses: [url("198.51.100.4")] });
  });

  it("AC-008 a container, or a node with no known listen address, has only its private-network address", async () => {
    for (const input of [{ runsInContainer: () => true }, { listen: null }]) {
      await expect(addresses(input)).resolves.toEqual({ address: "http://100.64.0.2:8000", otherAddresses: [] });
      await expect(addresses({ ...input, privateAddress: none })).resolves.toBeNull();
    }
  });
});

describe("localNetworkOf an address as written", () => {
  afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });
  const asking = (lookup?: (name: string) => Promise<string | null>) => {
    const localNetworkOf = vi.fn(async () => "accepted" as const);
    return { localNetworkOf, ask: localNetworkOfAddress({ localNetworkOf }, lookup) };
  };

  it("asks about the host of a URL or host[:port], a name by the address it is looked up to", async () => {
    const f = asking(async (name) => (name === "office-pc" ? "192.0.2.40" : null));
    for (const written of ["http://192.0.2.40:29695", "192.0.2.40:29695", "192.0.2.40", "http://office-pc:29695", "office-pc:29695"]) {
      await expect(f.ask(written)).resolves.toBe("accepted");
    }
    expect(f.localNetworkOf.mock.calls).toEqual(Array(5).fill(["192.0.2.40"]));
  });

  it("answers none, without asking admission, for no host or a name that is not found", async () => {
    const f = asking(async () => null);
    for (const written of ["", "http://", "not a url", "nowhere:29695"]) await expect(f.ask(written)).resolves.toBe("none");
    expect(f.localNetworkOf).not.toHaveBeenCalled();
  });

  it("looks a name up as this computer would connect to it (IPv4), and gives up after 2 s", async () => {
    const real = asking();
    await real.ask("localhost:29695");
    expect(real.localNetworkOf).toHaveBeenCalledWith("127.0.0.1");
    vi.useFakeTimers();
    vi.spyOn(dns, "lookup").mockReturnValue(new Promise(() => undefined) as never);
    const silent = asking();
    const answer = silent.ask("office-pc:29695");
    await vi.advanceTimersByTimeAsync(2_000);
    await expect(answer).resolves.toBe("none");
    expect(silent.localNetworkOf).not.toHaveBeenCalled();
  });
});
