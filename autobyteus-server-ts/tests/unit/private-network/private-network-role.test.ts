import { describe, expect, it, vi } from "vitest";
import { PrivateNetworkRole } from "../../../src/private-network/private-network-role.js";

/** autobyteus-661 design `PrivateNetworkRole`: the provider resolved per call; role answers read strictly. */

const roleWith = (provider: string | null, answers: Record<string, unknown>) => {
  const callAction = vi.fn(async (_id: string, action: string) => answers[action]);
  return { callAction, role: new PrivateNetworkRole({ extensions: { enabledProvider: vi.fn(async () => provider), callAction } as never }) };
};

describe("PrivateNetworkRole", () => {
  it("autobyteus-737: names the provider that is on, and a provider by its item's name, else by its id", async () => {
    const list = vi.fn(async () => ({ extensions: [{ id: "private-network-tailscale", name: "Tailscale" }] }));
    const role = new PrivateNetworkRole({ extensions: { enabledProvider: vi.fn(async () => "private-network-tailscale"), callAction: vi.fn(), list } as never });
    await expect(role.providerId()).resolves.toBe("private-network-tailscale");
    await expect(role.providerName("private-network-tailscale")).resolves.toBe("Tailscale");
    await expect(role.providerName("private-network-removed")).resolves.toBe("private-network-removed");
    expect(list).toHaveBeenCalledWith({ refreshCatalog: false });
  });

  it("says no private network is set up when no extension that is on provides it", async () => {
    const f = roleWith(null, {});
    for (const call of [() => f.role.status(), () => f.role.machines(), () => f.role.relay()]) {
      await expect(call()).rejects.toMatchObject({ code: "PRIVATE_NETWORK_NOT_SET_UP", message: "No private network is set up on this node." });
    }
    expect(f.callAction).not.toHaveBeenCalled();
  });

  it("calls the provider's role actions and reads their answers", async () => {
    const f = roleWith("private-network-tailscale", {
      status: { state: "joined", machine: { name: "home-mac", ip: "100.88.10.10", id: "nKx", account: "alex@example.com" }, message: "Connected as home-mac." },
      machines: [{ name: "linux-box", ip: "100.88.80.80", id: "m2", account: "alex@example.com", online: true },
        { name: "bob-laptop", ip: "100.88.80.81", id: "m3", account: "bob@example.com", sharedBy: "bob@example.com", online: false }],
      relay: { port: 41000, credential: "relay-credential" },
    });
    await expect(f.role.status()).resolves.toEqual({ state: "joined", machine: { name: "home-mac", ip: "100.88.10.10", id: "nKx", account: "alex@example.com" },
      message: "Connected as home-mac.", range: null, server: null, problem: null });
    await expect(f.role.machines()).resolves.toEqual([
      { name: "linux-box", ip: "100.88.80.80", id: "m2", account: "alex@example.com", sharedBy: null, online: true },
      { name: "bob-laptop", ip: "100.88.80.81", id: "m3", account: "bob@example.com", sharedBy: "bob@example.com", online: false },
    ]);
    await expect(f.role.relay()).resolves.toEqual({ port: 41000, credential: "relay-credential" });
    expect(f.callAction.mock.calls.map(([id, action]) => `${id}.${action}`)).toEqual(["private-network-tailscale.status", "private-network-tailscale.machines", "private-network-tailscale.relay"]);
  });

  it("refuses an answer in another form instead of guessing", async () => {
    const f = roleWith("private-network-tailscale", { status: { state: "online", message: "x" }, machines: [{ name: "x" }], relay: { port: 0, credential: "c" } });
    for (const call of [() => f.role.status(), () => f.role.machines(), () => f.role.relay()]) {
      await expect(call()).rejects.toMatchObject({ code: "PRIVATE_NETWORK_BAD_ANSWER" });
    }
  });

  it("T-6 overview: state, this machine and the network's machines while joined; never throws", async () => {
    const joined = roleWith("private-network-tailscale", {
      status: { state: "joined", machine: { name: "home-mac", ip: "100.88.10.10", id: "nKx", account: "alex@example.com" }, message: "Connected." },
      machines: [{ name: "linux-box", ip: "100.88.80.80", id: "m2", account: "alex@example.com", online: true }],
    });
    await expect(joined.role.overview()).resolves.toEqual({ state: "joined", message: "Connected.",
      machine: { name: "home-mac", ip: "100.88.10.10", id: "nKx", account: "alex@example.com" },
      machines: [{ name: "linux-box", ip: "100.88.80.80", id: "m2", account: "alex@example.com", sharedBy: null, online: true }],
      range: null, server: null });
    const expired = roleWith("private-network-tailscale", { status: { state: "expired", message: "Sign in again." }, machines: [] });
    await expect(expired.role.overview()).resolves.toEqual({ state: "expired", message: "Sign in again.", machine: null, machines: [],
      range: null, server: null });
    expect(expired.callAction.mock.calls.map(([, action]) => action)).toEqual(["status"]);
    await expect(roleWith(null, {}).role.overview()).resolves.toMatchObject({ state: "notSetUp", machines: [] });
    await expect(roleWith("private-network-tailscale", { status: { state: "nonsense" } }).role.overview()).resolves.toMatchObject({ state: "unreachable", machines: [] });
  });

  describe("a network its owner makes (autobyteus-945, contract 6)", () => {
    const VPN = "private-network-autobyteus";
    const server = { name: "Home Mac", here: true, port: 51820, devices: ["Laptop"] };
    const status = { state: "unreachable", message: "The VPN is not running.", machine: null, range: "10.94.0.0/24", server, problem: "portInUse" };

    it("reads its range, server and problem, and passes range and server on in the overview", async () => {
      const f = roleWith(VPN, { status, machines: [] });
      await expect(f.role.status()).resolves.toEqual(status);
      await expect(f.role.overview()).resolves.toEqual({ state: "unreachable", message: "The VPN is not running.", machine: null, machines: [],
        range: "10.94.0.0/24", server });
    });

    it("refuses a range, server or problem in another form", async () => {
      for (const bad of [{ range: 4 }, { server: { name: "x", here: "yes", port: 1 } }, { server: { ...server, devices: [1] } }, { problem: "broken" }]) {
        await expect(roleWith(VPN, { status: { ...status, ...bad } }).role.status()).rejects.toMatchObject({ code: "PRIVATE_NETWORK_BAD_ANSWER" });
      }
    });

    /** The provider as installed at `contractVersion`, answering `phones` with `phones`. */
    const phonesRole = (contractVersion: number, phones: unknown) => {
      const callAction = vi.fn(async (_id: string, action: string, _input: unknown) => (action === "phones" ? phones : {}));
      return { callAction, role: new PrivateNetworkRole({ extensions: { enabledProvider: async () => VPN, callAction,
        installedDescription: async () => ({ provides: "private-network", ownerRun: true, contractVersion }) } as never }) };
    };

    it("autobyteus-951: lists the phones with their state, and names one", async () => {
      const phones = (["old", "connected", "away"] as const).map((state, index) => ({ device: `dev_${index}`, name: `Phone ${index}`, state }));
      const f = phonesRole(9, phones);
      await expect(f.role.statesPhones()).resolves.toBe(true);
      await expect(f.role.phones()).resolves.toEqual(phones);
      await expect(f.role.phoneDevices()).resolves.toEqual(["dev_0", "dev_1", "dev_2"]);
      await f.role.namePhone("dev_1", "Sam's iPhone");
      expect(f.callAction.mock.calls.map((call) => [call[1], call[2]])).toEqual([
        ["phones", { json: null, bytes: null }], ["phones", { json: null, bytes: null }],
        ["namePhone", { json: { device: "dev_1", name: "Sam's iPhone" }, bytes: null }],
      ]);
      // Version 9 must answer each phone's state.
      for (const bad of [{}, [{ device: "dev_1", name: "Phone" }], [{ device: "dev_1", name: "Phone", state: "new" }],
        [{ device: "dev_1", name: "Phone", onNetwork: true }]]) {
        for (const call of [(role: PrivateNetworkRole) => role.phones(), (role: PrivateNetworkRole) => role.phoneDevices()]) {
          await expect(call(phonesRole(9, bad).role)).rejects.toMatchObject({ code: "PRIVATE_NETWORK_BAD_ANSWER" });
        }
      }
    });

    it("autobyteus-951: finds the phone devices of an extension at contract 6 to 8, which answers no state", async () => {
      for (const version of [6, 7, 8]) {
        const f = phonesRole(version, [{ device: "dev_1", name: "Phone", onNetwork: false }]);
        await expect(f.role.statesPhones()).resolves.toBe(false);
        await expect(f.role.phoneDevices()).resolves.toEqual(["dev_1"]);
        await expect(phonesRole(version, [{ device: "dev_1", name: "Phone" }]).role.phoneDevices())
          .rejects.toMatchObject({ code: "PRIVATE_NETWORK_BAD_ANSWER" });
      }
    });

    it("names the provider that is on only when its package says the owner makes its network", async () => {
      const roleOf = (ownerRun: boolean) => new PrivateNetworkRole({ extensions: { enabledProvider: async () => VPN, callAction: vi.fn(),
        installedDescription: async () => ({ provides: "private-network", ownerRun }) } as never });
      await expect(roleOf(true).ownerRunProvider()).resolves.toBe(VPN);
      await expect(roleOf(false).ownerRunProvider()).resolves.toBeNull();
      await expect(roleWith(null, {}).role.ownerRunProvider()).resolves.toBeNull();
    });
  });

  describe("a routed provider (autobyteus-736 C-2, C-2a)", () => {
    const OWN_VPN = "private-network-own-vpn";
    const VPN = { interface: "utun4", address: "10.77.0.2", range: "10.77.0.0/24", acceptedRanges: ["10.77.0.0/24", "10.78.0.0/16"] };
    const OTHER = { interface: "utun5", address: "10.9.0.4", range: "10.9.0.0/24", acceptedRanges: ["10.9.0.0/24"] };
    const routedRole = (input: { provider?: string | null; status?: unknown; vpns?: typeof VPN[]; container?: boolean; kind?: "routed" | null }) => {
      const callAction = vi.fn(async (_id: string, _action: string, _input: unknown) => input.status);
      const changed = vi.fn();
      const role = new PrivateNetworkRole({
        extensions: { enabledProvider: vi.fn(async () => (input.provider === undefined ? OWN_VPN : input.provider)), callAction, list: vi.fn(),
          installedDescription: vi.fn(async (id: string) => (id === OWN_VPN ? { provides: "private-network", networkKind: input.kind === undefined ? "routed" : input.kind }
            : id === "private-network-tailscale" ? { provides: "private-network", networkKind: null } : null)) } as never,
        hostVpns: async () => input.vpns ?? [VPN], runsInContainer: () => input.container === true, changed,
      });
      return { role, callAction, changed };
    };
    const status = (chosen: unknown, network: unknown) => ({ state: network ? "joined" : "notJoined", message: "", machine: null, chosen, network });
    const IN_USE = status({ range: "10.77.0.0/24" }, { address: "10.77.0.2", range: "10.77.0.0/24", interface: "utun4" });

    it("knows a provider's kind from its installed description", async () => {
      const f = routedRole({});
      await expect(f.role.kindOf(OWN_VPN)).resolves.toBe("routed");
      await expect(f.role.kindOf("private-network-tailscale")).resolves.toBe("overlay");
      await expect(f.role.kindOf("private-network-gone")).resolves.toBeNull();
    });

    it("the card's VPN state, in the rule order container → not routed → in use → changed → off → offer → none", async () => {
      const vpnState = async (input: Parameters<typeof routedRole>[0]) => (await routedRole(input).role.vpnOverview());
      await expect(vpnState({ container: true, status: IN_USE })).resolves.toEqual({ state: "container", vpns: [], inUse: null, previous: null });
      await expect(vpnState({ provider: "private-network-tailscale" })).resolves.toMatchObject({ state: "notRouted" });
      await expect(vpnState({ provider: null })).resolves.toMatchObject({ state: "notRouted" });
      await expect(vpnState({ status: IN_USE })).resolves.toEqual({ state: "inUse", vpns: [{ address: "10.77.0.2", range: "10.77.0.0/24", interface: "utun4" }],
        inUse: { address: "10.77.0.2", range: "10.77.0.0/24" }, previous: null });
      await expect(vpnState({ status: status({ range: "10.77.0.0/24" }, null), vpns: [OTHER] })).resolves.toEqual({ state: "vpnChanged",
        vpns: [{ address: "10.9.0.4", range: "10.9.0.0/24", interface: "utun5" }], inUse: null, previous: { range: "10.77.0.0/24" } });
      await expect(vpnState({ status: status({ address: "10.77.0.2" }, null), vpns: [] })).resolves.toEqual({ state: "vpnOff", vpns: [], inUse: null,
        previous: { address: "10.77.0.2" } });
      await expect(vpnState({ status: status(null, null), vpns: [VPN, OTHER] })).resolves.toMatchObject({ state: "offer", vpns: [{ address: "10.77.0.2" }, { address: "10.9.0.4" }] });
      await expect(vpnState({ status: status(null, null), vpns: [] })).resolves.toMatchObject({ state: "noVpn" });
      // An answer the role does not read never throws here.
      await expect(vpnState({ status: { state: "joined" } })).resolves.toMatchObject({ state: "notRouted" });
    });

    it("the VPN in use takes its accepted ranges from core's facts, matched by address; none when not in use or the VPN is gone", async () => {
      await expect(routedRole({ status: IN_USE }).role.vpnInUse()).resolves.toEqual({ provider: OWN_VPN, address: "10.77.0.2", range: "10.77.0.0/24",
        acceptedRanges: ["10.77.0.0/24", "10.78.0.0/16"] });
      await expect(routedRole({ status: IN_USE, vpns: [] }).role.vpnInUse()).resolves.toBeNull();
      await expect(routedRole({ status: status(null, null) }).role.vpnInUse()).resolves.toBeNull();
      await expect(routedRole({ provider: "private-network-tailscale", status: IN_USE }).role.vpnInUse()).resolves.toBeNull();
    });

    it("useNetwork and stopUsing: only a connected VPN, only on a routed provider; admission is told after each", async () => {
      const f = routedRole({ status: IN_USE });
      await expect(f.role.useNetwork("10.77.0.2")).resolves.toMatchObject({ state: "joined", network: { address: "10.77.0.2" } });
      expect(f.callAction).toHaveBeenLastCalledWith(OWN_VPN, "useNetwork", { json: { address: "10.77.0.2" }, bytes: null });
      await expect(f.role.useNetwork("10.1.1.1")).rejects.toMatchObject({ code: "VPN_NOT_CONNECTED" });
      await expect(f.role.stopUsing()).resolves.toMatchObject({ state: "joined" });
      expect(f.callAction.mock.calls.map(([, action]) => action)).toEqual(["useNetwork", "stopUsing"]);
      expect(f.changed).toHaveBeenCalledTimes(2);
      const overlay = routedRole({ provider: "private-network-tailscale", status: IN_USE });
      await expect(overlay.role.useNetwork("10.77.0.2")).rejects.toMatchObject({ code: "PRIVATE_NETWORK_NOT_SET_UP" });
      await expect(overlay.role.stopUsing()).rejects.toMatchObject({ code: "PRIVATE_NETWORK_NOT_SET_UP" });
      expect(overlay.callAction).not.toHaveBeenCalled();
      // An answer in another form is refused.
      await expect(routedRole({ status: { state: "joined", message: "", chosen: "10.77.0.0/24", network: null } }).role.routedStatus())
        .rejects.toMatchObject({ code: "PRIVATE_NETWORK_BAD_ANSWER" });
    });
  });
});

