import { describe, expect, it, vi } from "vitest";
import { parseIpNetwork, type IpNetwork } from "../../../src/node-access/domain/ip-network.js";
import type { NetworkAdmissionFacts } from "../../../src/node-access/domain/network-admission-facts.js";
import { NetworkAdmission } from "../../../src/node-access/services/network-admission.js";

/** Node access model NA-3, NA-4; design M-6 (the compared address) and DS-007 (the snapshot). */

const HOME: NetworkAdmissionFacts = {
  runsInContainer: false,
  tailscaleAddresses: ["100.88.1.2", "fd7a:115c:a1e0::2"],
  localNetwork: { subnets: ["192.168.2.10/24"], allowed: true },
  vpnNetwork: null,
};

const admission = (facts: NetworkAdmissionFacts, configured: IpNetwork[] = [], now = () => 0) => {
  let current = facts;
  let listener: (() => void) | null = null;
  const source = {
    readAdmissionFacts: vi.fn(async () => current),
    onAdmissionFactsChanged: (changed: () => void) => { listener = changed; return () => { listener = null; }; },
  };
  return {
    admission: new NetworkAdmission(source, configured, now),
    source,
    set: (next: NetworkAdmissionFacts) => { current = next; },
    changed: () => listener?.(),
  };
};
const from = (clientAddress: string, localAddress = "192.168.2.10") => ({ clientAddress, localAddress });

describe("NetworkAdmission", () => {
  it("NAS-14 admits this computer (127.0.0.0/8, ::1, IPv4-mapped loopback)", async () => {
    const f = admission({ runsInContainer: false, tailscaleAddresses: [], localNetwork: null, vpnNetwork: null });
    for (const address of ["127.0.0.1", "127.8.9.10", "::1", "::ffff:127.0.0.1"]) {
      await expect(f.admission.admits(from(address, "127.0.0.1"))).resolves.toBe(true);
    }
  });

  it("NAS-05 admits a Tailscale client only when it arrived on one of this computer's Tailscale addresses", async () => {
    const f = admission(HOME);
    await expect(f.admission.admits(from("100.101.7.9", "100.88.1.2"))).resolves.toBe(true);
    await expect(f.admission.admits(from("fd7a:115c:a1e0::9", "fd7a:115c:a1e0::2"))).resolves.toBe(true);
    // A 100.64/10 address arriving on the Wi-Fi address (a local network using that range) is not Tailscale.
    const noLocal = admission({ ...HOME, localNetwork: null });
    await expect(noLocal.admission.admits(from("100.64.5.5", "192.168.2.10"))).resolves.toBe(false);
  });

  it("NAS-06 admits a client of the local network this computer is on while the owner allowed it; NAS-07, NAS-11 refuse it otherwise", async () => {
    const home = admission(HOME);
    await expect(home.admission.admits(from("192.168.2.40"))).resolves.toBe(true);
    await expect(home.admission.admits(from("192.168.3.40"))).resolves.toBe(false);
    const cafe = admission({ ...HOME, localNetwork: { subnets: ["10.20.0.5/16"], allowed: false } });
    await expect(cafe.admission.admits(from("10.20.1.1", "10.20.0.5"))).resolves.toBe(false);
  });

  it("NAS-62 admits this computer over any of its own addresses (client = local), even while that network is not allowed", async () => {
    const notAllowed = admission({ ...HOME, localNetwork: { subnets: ["192.168.2.10/24"], allowed: false } });
    // Phone Setup's own readiness check of this computer's Wi-Fi/LAN address (phone-setup-lan-self-admission).
    await expect(notAllowed.admission.admits(from("192.168.2.10", "192.168.2.10"))).resolves.toBe(true);
    await expect(notAllowed.admission.admits(from("::ffff:192.168.2.10", "::ffff:192.168.2.10"))).resolves.toBe(true);
    await expect(notAllowed.admission.admits(from("::ffff:192.168.2.10", "192.168.2.10"))).resolves.toBe(true);
    // Another device on the same not-yet-allowed subnet still has client != local: refused as before.
    await expect(notAllowed.admission.admits(from("192.168.2.40", "192.168.2.10"))).resolves.toBe(false);
  });

  it("autobyteus-661 REQ-003 admits a connection the network program handed over (no address: it came on the caller socket)", async () => {
    const f = admission({ runsInContainer: false, tailscaleAddresses: [], localNetwork: null, vpnNetwork: null });
    await expect(f.admission.admits({ clientAddress: undefined, localAddress: undefined, privateNetwork: true })).resolves.toBe(true);
    await expect(f.admission.admits({ clientAddress: undefined, localAddress: undefined })).resolves.toBe(false);
  });

  it("NAS-28 admits a network listed in AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS", async () => {
    const f = admission({ ...HOME, localNetwork: null }, [parseIpNetwork("10.8.0.0/16")!]);
    await expect(f.admission.admits(from("10.8.3.4", "10.8.0.2"))).resolves.toBe(true);
    await expect(f.admission.admits(from("10.9.3.4", "10.8.0.2"))).resolves.toBe(false);
  });

  it("NA-4 admits every arrival in a container (the published port decides)", async () => {
    const f = admission({ runsInContainer: true, tailscaleAddresses: [], localNetwork: null, vpnNetwork: null });
    await expect(f.admission.admits(from("172.64.155.209", "172.17.0.2"))).resolves.toBe(true);
  });

  it("DS-007 reads the facts again when the owner allows a network, and when a refused address arrives (at most every 5 s)", async () => {
    let now = 0;
    const f = admission({ ...HOME, localNetwork: { subnets: ["192.168.2.10/24"], allowed: false } }, [], () => now);
    await expect(f.admission.admits(from("192.168.2.40"))).resolves.toBe(false);
    expect(f.source.readAdmissionFacts).toHaveBeenCalledTimes(1);
    f.set(HOME);
    now = 1_000;
    await expect(f.admission.admits(from("192.168.2.40"))).resolves.toBe(false);
    expect(f.source.readAdmissionFacts).toHaveBeenCalledTimes(1);
    now = 6_000;
    await expect(f.admission.admits(from("192.168.2.40"))).resolves.toBe(true);
    expect(f.source.readAdmissionFacts).toHaveBeenCalledTimes(2);
    f.set({ ...HOME, localNetwork: { subnets: ["192.168.2.10/24"], allowed: false } });
    f.changed();
    await vi.waitFor(() => expect(f.source.readAdmissionFacts).toHaveBeenCalledTimes(3));
    await expect(f.admission.admits(from("192.168.2.40"))).resolves.toBe(false);
  });

  it("fails closed when the facts cannot be read: only this computer and the configured networks", async () => {
    const source = { readAdmissionFacts: vi.fn(async () => { throw new Error("no interfaces"); }), onAdmissionFactsChanged: () => () => undefined };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const closed = new NetworkAdmission(source, [parseIpNetwork("10.8.0.0/16")!]);
    await expect(closed.admits(from("127.0.0.1"))).resolves.toBe(true);
    await expect(closed.admits(from("10.8.0.9"))).resolves.toBe(true);
    await expect(closed.admits(from("192.168.2.40"))).resolves.toBe(false);
    // NAS-62: a self-connection needs no facts snapshot either.
    await expect(closed.admits(from("192.168.2.10", "192.168.2.10"))).resolves.toBe(true);
    warn.mockRestore();
  });

  it("autobyteus-736 C-3 NAS-64 NAS-65 NAS-66: admits a client inside the accepted ranges of the VPN in use, read again at once when they change; never a public, LAN or 0/0 range", async () => {
    const vpnNode: NetworkAdmissionFacts = { ...HOME, localNetwork: { subnets: ["192.168.2.10/24"], allowed: false }, vpnNetwork: null };
    const f = admission(vpnNode);
    await expect(f.admission.admits(from("10.77.0.9", "10.77.0.2"))).resolves.toBe(false);
    f.set({ ...vpnNode, vpnNetwork: { acceptedRanges: ["10.77.0.0/24"] } });
    f.changed();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await expect(f.admission.admits(from("10.77.0.9", "10.77.0.2"))).resolves.toBe(true);
    await expect(f.admission.admits(from("::ffff:10.77.0.9", "::ffff:10.77.0.2"))).resolves.toBe(true);
    await expect(f.admission.admits(from("10.78.0.9", "10.77.0.2"))).resolves.toBe(false);
    await expect(f.admission.admits(from("192.168.2.40"))).resolves.toBe(false);
    // A malformed, IPv6 or 0/0 range never widens admission.
    const odd = admission({ ...vpnNode, vpnNetwork: { acceptedRanges: ["0.0.0.0/0", "nonsense", "fd00::/8"] } });
    for (const address of ["8.8.8.8", "10.1.2.3", "fd00::1"]) await expect(odd.admission.admits(from(address, "10.77.0.2"))).resolves.toBe(false);
  });

  it("autobyteus-736: a change raised while the facts are being read is read again after it (a switch's hold set and released in quick succession)", async () => {
    let release: () => void = () => undefined;
    const f = admission({ ...HOME, vpnNetwork: { acceptedRanges: ["10.77.0.0/24"] } });
    await expect(f.admission.admits(from("10.77.0.9", "10.77.0.2"))).resolves.toBe(true);
    const slow = new Promise<void>((resolve) => { release = resolve; });
    f.source.readAdmissionFacts.mockImplementationOnce(async () => { await slow; return { ...HOME, vpnNetwork: { acceptedRanges: ["10.77.0.0/24"] } }; });
    f.changed();
    f.set({ ...HOME, vpnNetwork: null });
    f.changed();
    release();
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
    await expect(f.admission.admits(from("10.77.0.9", "10.77.0.2"))).resolves.toBe(false);
  });

  it("autobyteus-916 AC-004: accepts the local network an address is on when the owner allowed it or a listed network overlaps it, also in part", async () => {
    const off: NetworkAdmissionFacts = { ...HOME, localNetwork: { subnets: ["192.168.2.10/24"], allowed: false } };
    const asked = (facts: NetworkAdmissionFacts, listed: string[] = []) =>
      admission(facts, listed.map((value) => parseIpNetwork(value)!)).admission.acceptsNetworkOf("192.168.2.10");

    await expect(asked(HOME)).resolves.toBe(true);
    await expect(asked(off)).resolves.toBe(false);
    // The whole network, a wider one, and only a part of it: at least those computers get in.
    for (const listed of ["192.168.2.0/24", "192.168.0.0/16", "192.168.2.200/29", "192.168.2.77/32"]) {
      await expect(asked(off, [listed])).resolves.toBe(true);
    }
    for (const listed of ["192.168.3.0/24", "172.17.0.0/16", "fd00::/8"]) {
      await expect(asked(off, [listed])).resolves.toBe(false);
    }
    const part = admission(off, [parseIpNetwork("192.168.2.77/32")!]).admission;
    await expect(part.admits(from("192.168.2.77"))).resolves.toBe(true);
    await expect(part.admits(from("192.168.2.40"))).resolves.toBe(false);
  });

  it("autobyteus-916: judges each address by its own local network, IPv6 included; an address on none is not accepted", async () => {
    const two = admission(
      { ...HOME, localNetwork: { subnets: ["192.168.2.10/24", "10.0.0.5/24", "fd12::10/64"], allowed: false } },
      [parseIpNetwork("10.0.0.0/24")!, parseIpNetwork("fd12::/48")!],
    );

    await expect(Promise.all(["192.168.2.10", "10.0.0.5", "fd12::10", "172.20.1.1", "not an address"]
      .map((address) => two.admission.acceptsNetworkOf(address)))).resolves.toEqual([false, true, true, false, false]);
    // Asked together, the addresses share one read of the facts.
    expect(two.source.readAdmissionFacts).toHaveBeenCalledTimes(1);
  });

  it("autobyteus-916: reads the facts again before it answers, and says no while they cannot be read", async () => {
    const f = admission({ ...HOME, localNetwork: { subnets: ["192.168.2.10/24"], allowed: false } });
    await expect(f.admission.acceptsNetworkOf("192.168.2.10")).resolves.toBe(false);
    f.set(HOME);
    await expect(f.admission.acceptsNetworkOf("192.168.2.10")).resolves.toBe(true);

    const source = { readAdmissionFacts: vi.fn(async () => { throw new Error("no interfaces"); }), onAdmissionFactsChanged: () => () => undefined };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const unread = new NetworkAdmission(source, [parseIpNetwork("192.168.2.0/24")!]);
    await expect(unread.acceptsNetworkOf("192.168.2.10")).resolves.toBe(false);
    warn.mockRestore();
  });
  it("autobyteus-944 AC-010 AC-011: says whether an address is another computer's on a local network of this one, and whether it is admitted from there", async () => {
    const asks = async (facts: NetworkAdmissionFacts, address: string, configured: IpNetwork[] = []) =>
      admission(facts, configured).admission.localNetworkOf(address);
    const refused = { ...HOME, localNetwork: { subnets: ["192.168.2.10/24"], allowed: false } };
    await expect(asks(HOME, "192.168.2.40")).resolves.toBe("accepted");
    await expect(asks(refused, "192.168.2.40")).resolves.toBe("notAccepted");
    // Accepted by AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS alone.
    await expect(asks(refused, "192.168.2.40", [parseIpNetwork("192.168.2.0/24")!])).resolves.toBe("accepted");
    // This computer's own address (a container here), another subnet, loopback and a name that is no address.
    for (const address of ["192.168.2.10", "192.168.7.40", "127.0.0.1", "::1", "office-pc"]) {
      await expect(asks(HOME, address)).resolves.toBe("none");
      await expect(asks(refused, address)).resolves.toBe("none");
    }
    // A Tailscale address, also inside a local subnet (a tunnel that was not recognized).
    await expect(asks({ ...HOME, localNetwork: { subnets: ["100.64.0.2/10"], allowed: true } }, "100.101.7.9")).resolves.toBe("none");
    await expect(asks({ ...HOME, localNetwork: null }, "192.168.2.40")).resolves.toBe("none");
    await expect(asks({ runsInContainer: true, tailscaleAddresses: [], localNetwork: null, vpnNetwork: null }, "192.168.2.40")).resolves.toBe("none");
  });

  it("autobyteus-944: reads the facts again before it says, and changes nothing about who is admitted", async () => {
    const f = admission({ ...HOME, localNetwork: { subnets: ["192.168.2.10/24"], allowed: false } });
    await expect(f.admission.localNetworkOf("192.168.2.40")).resolves.toBe("notAccepted");
    f.set(HOME);
    await expect(f.admission.localNetworkOf("192.168.2.40")).resolves.toBe("accepted");
    expect(f.source.readAdmissionFacts).toHaveBeenCalledTimes(2);
  });
});
