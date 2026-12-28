import { EventEmitter } from "node:events";
import { afterEach, describe, expect, it } from "vitest";
import { NetworkAdmission } from "../../../src/node-access/services/network-admission.js";
import type { NetworkAdmissionFacts } from "../../../src/node-access/domain/network-admission-facts.js";
import { PrivateNetworkRole } from "../../../src/private-network/private-network-role.js";
import { ProviderSwitch } from "../../../src/private-network/provider-switch.js";
import type { HostVpn } from "../../../src/remote-access/services/vpn-facts.js";

/**
 * autobyteus-736 C-6 (DEC-737-11, ARCH-REV-001 AR-002): the provider switch runs on the node. A switch never leaves the
 * node unreachable through the network it was reachable on until the new provider is ready: the old routed provider's
 * VPN stays accepted (the hold) through the bounded wait, and a target that never joins puts the old provider back.
 * The role and admission are the real ones; the two providers are stand-ins behind a fake extension manager.
 */

const OWN_VPN = "private-network-own-vpn";
const STANDIN = "private-network-standin";
/** A network its owner makes (autobyteus-945, `ownerRun`). */
const OWNED = "private-network-owned";
const VPN: HostVpn = Object.freeze({ interface: "utun4", address: "10.77.0.2", range: "10.77.0.0/24", acceptedRanges: Object.freeze(["10.77.0.0/24"]) });
const OTHER_VPN: HostVpn = Object.freeze({ interface: "utun5", address: "10.9.0.4", range: "10.9.0.0/24", acceptedRanges: Object.freeze(["10.9.0.0/24"]) });
/** A client on the VPN (another node over Your VPN), and one on the LAN. */
const VPN_CLIENT = { clientAddress: "10.77.0.9", localAddress: "10.77.0.2" };
const LAN_CLIENT = { clientAddress: "192.168.1.50", localAddress: "192.168.1.20" };

const stops: Array<() => void> = [];
afterEach(() => { for (const stop of stops.splice(0)) stop(); });

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

/** One node: two installed providers (Your VPN routed, a stand-in overlay), the real role, admission and switch. */
const nodeWith = (input: {
  on: string | null; standinJoins: boolean; vpns?: HostVpn[]; chosen?: string | null;
  owned?: { needsSetup: boolean; status: Record<string, unknown> };
}) => {
  const enabled = new Set<string>(input.on ? [input.on] : []);
  const turned: string[] = [];
  let vpns = input.vpns ?? [VPN];
  // Your VPN's stored choice (its choice.json): it survives off and on.
  let chosen: string | null = input.chosen === undefined ? (input.on === OWN_VPN ? VPN.range : null) : input.chosen;
  const routedStatus = () => {
    const network = vpns.find((vpn) => vpn.range === chosen) ?? null;
    return { state: network ? "joined" : "notJoined", message: "", machine: null, chosen: chosen ? { range: chosen } : null,
      network: network ? { address: network.address, range: network.range, interface: network.interface } : null };
  };
  const parts: Record<string, (action: string, json: unknown) => unknown> = {
    [OWN_VPN]: (action, json) => {
      if (action === "useNetwork") chosen = vpns.find((vpn) => vpn.address === (json as { address: string }).address)?.range ?? null;
      if (action === "stopUsing") chosen = null;
      return routedStatus();
    },
    [STANDIN]: (action) => {
      if (action !== "status") throw new Error(`no ${action}`);
      return input.standinJoins
        ? { state: "joined", message: "Connected.", machine: { name: "node", ip: "100.88.10.10", id: "m-1", account: null } }
        : { state: "notJoined", message: "Sign in.", machine: null };
    },
    [OWNED]: (action) => {
      if (action !== "status") throw new Error(`no ${action}`);
      return input.owned!.status;
    },
  };
  const descriptions: Record<string, { provides: "private-network"; networkKind: "routed" | null; ownerRun?: boolean }> = {
    [OWN_VPN]: { provides: "private-network", networkKind: "routed" },
    [STANDIN]: { provides: "private-network", networkKind: null },
    [OWNED]: { provides: "private-network", networkKind: null, ownerRun: true },
  };
  const extensions = {
    enabledProvider: async () => [...enabled][0] ?? null,
    installedDescription: async (id: string) => (descriptions[id] ?? null) as never,
    list: async () => ({ catalog: "verified", platform: "darwin-arm64",
      extensions: [{ id: OWN_VPN, name: "Your VPN" }, { id: STANDIN, name: "Stand-in" },
        { id: OWNED, name: "AutoByteus VPN", ownerRun: true, needsSetup: input.owned?.needsSetup ?? false }] }) as never,
    callAction: async (id: string, action: string, actionInput: { json: unknown }) => {
      if (!enabled.has(id)) throw Object.assign(new Error(`${id} is turned off on this node.`), { code: "EXTENSION_OFF" });
      return parts[id]!(action, actionInput.json);
    },
    setEnabled: async (id: string, on: boolean) => {
      if (on && enabled.size && !enabled.has(id)) throw Object.assign(new Error("role taken"), { code: "EXTENSION_ROLE_TAKEN" });
      if (on) enabled.add(id); else enabled.delete(id);
      turned.push(`${id} ${on ? "on" : "off"}`);
      return null;
    },
  };
  const events = new EventEmitter();
  const changed = () => events.emit("changed");
  const role = new PrivateNetworkRole({ extensions, hostVpns: async () => vpns, runsInContainer: () => false, changed });
  let visible = true;
  const visibility = { resetShared: () => { visible = false; } };
  const peers = { list: async () => [{ nodeId: "srv_b", name: "linux-box", provider: OWN_VPN }, { nodeId: "srv_c", name: "nas", provider: null }] };
  const providerSwitch = new ProviderSwitch({ extensions, role, peers, visibility, changed, readyTimeoutMs: 150, pollMs: 10 });
  // As the composition: admission accepts the VPN in use and, during a switch, the held ranges.
  const facts = async (): Promise<NetworkAdmissionFacts> => {
    const inUse = await role.vpnInUse().catch(() => null);
    const ranges = [...(providerSwitch.heldRanges() ?? []), ...(inUse?.acceptedRanges ?? [])];
    return { runsInContainer: false, tailscaleAddresses: [], localNetwork: null, vpnNetwork: ranges.length ? { acceptedRanges: ranges } : null };
  };
  // A fixed clock: the snapshot changes only when the facts are said to have changed (no refresh on a refusal).
  const admission = new NetworkAdmission({ readAdmissionFacts: facts, onAdmissionFactsChanged: (listener) => {
    events.on("changed", listener);
    return () => events.off("changed", listener);
  } }, [], () => 0);
  stops.push(() => admission.stop());
  return { providerSwitch, admission, role, enabled, turned, visible: () => visible, chosen: () => chosen, setVpns: (next: HostVpn[]) => { vpns = next; } };
};

describe("ProviderSwitch (autobyteus-736 C-6)", () => {
  it("a stand-in overlay that never joins: Your VPN is put back with its choice after the bounded wait; a VPN client is admitted before, during and after", async () => {
    const node = nodeWith({ on: OWN_VPN, standinJoins: false });
    expect(await node.admission.admits(VPN_CLIENT)).toBe(true);
    expect(await node.admission.admits(LAN_CLIENT)).toBe(false);

    await node.providerSwitch.start(STANDIN);
    await new Promise((resolve) => setTimeout(resolve, 50));
    // During the wait: Your VPN is off and the stand-in on; the hold keeps the VPN accepted.
    expect([...node.enabled]).toEqual([STANDIN]);
    expect(node.providerSwitch.heldRanges()).toEqual(["10.77.0.0/24"]);
    await flush();
    expect(await node.admission.admits(VPN_CLIENT)).toBe(true);
    expect(await node.admission.admits(LAN_CLIENT)).toBe(false);
    expect((await node.providerSwitch.preview(STANDIN)).switching).toBe(true);
    await expect(node.providerSwitch.start(STANDIN)).rejects.toMatchObject({ code: "PROVIDER_SWITCH_RUNNING" });

    await node.providerSwitch.settled();
    await flush();
    expect(node.turned).toEqual([`${OWN_VPN} off`, `${STANDIN} on`, `${STANDIN} off`, `${OWN_VPN} on`]);
    expect(node.chosen()).toBe("10.77.0.0/24");
    await expect(node.role.vpnInUse()).resolves.toMatchObject({ provider: OWN_VPN, address: "10.77.0.2" });
    expect(node.providerSwitch.heldRanges()).toBeNull();
    expect(await node.admission.admits(VPN_CLIENT)).toBe(true);
    expect(node.visible()).toBe(true);
    const preview = await node.providerSwitch.preview(STANDIN);
    expect(preview).toMatchObject({ from: OWN_VPN, switching: false, lastSwitch: { to: STANDIN, outcome: "failed" } });
    expect(preview.lastSwitch!.reason).toMatch(/^Stand-in did not connect within \d+ s: open Stand-in on this node to sign in, then switch again\.$/);
  });

  it("a stand-in overlay that joins: switched; the hold is released (the VPN is no longer accepted) and visibility is off", async () => {
    const node = nodeWith({ on: OWN_VPN, standinJoins: true });
    expect(await node.admission.admits(VPN_CLIENT)).toBe(true);
    await node.providerSwitch.start(STANDIN);
    await node.providerSwitch.settled();
    await flush();
    expect(node.turned).toEqual([`${OWN_VPN} off`, `${STANDIN} on`]);
    expect([...node.enabled]).toEqual([STANDIN]);
    expect(node.providerSwitch.heldRanges()).toBeNull();
    expect(await node.admission.admits(VPN_CLIENT)).toBe(false);
    expect(node.visible()).toBe(false);
    expect((await node.providerSwitch.preview(OWN_VPN)).lastSwitch).toMatchObject({ to: STANDIN, outcome: "switched", reason: null });
  });

  it("to Your VPN: it uses the chosen VPN at once (ready without waiting) and the VPN is accepted without a restart", async () => {
    const node = nodeWith({ on: STANDIN, standinJoins: true, chosen: null });
    expect(await node.admission.admits(VPN_CLIENT)).toBe(false);
    await node.providerSwitch.start(OWN_VPN);
    await node.providerSwitch.settled();
    await flush();
    expect(node.turned).toEqual([`${STANDIN} off`, `${OWN_VPN} on`]);
    expect(node.chosen()).toBe("10.77.0.0/24");
    expect(await node.admission.admits(VPN_CLIENT)).toBe(true);
    expect(await node.admission.admits(LAN_CLIENT)).toBe(false);
    expect(node.visible()).toBe(false);
  });

  it("a routed target with no VPN connected, or several and none chosen, is refused before any change", async () => {
    const none = nodeWith({ on: STANDIN, standinJoins: true, vpns: [] });
    await expect(none.providerSwitch.start(OWN_VPN)).rejects.toMatchObject({ code: "VPN_NOT_CONNECTED" });
    await expect(none.providerSwitch.preview(OWN_VPN)).resolves.toMatchObject({ toKind: "routed", blocked: "VPN_NOT_CONNECTED", targetReady: "unknown" });
    expect(none.turned).toEqual([]);

    const several = nodeWith({ on: STANDIN, standinJoins: true, vpns: [VPN, OTHER_VPN] });
    await expect(several.providerSwitch.start(OWN_VPN)).rejects.toMatchObject({ code: "VPN_NOT_CHOSEN" });
    await expect(several.providerSwitch.start(OWN_VPN, "10.1.1.1")).rejects.toMatchObject({ code: "VPN_NOT_CONNECTED" });
    expect(several.turned).toEqual([]);
    await expect(several.providerSwitch.preview(OWN_VPN)).resolves.toMatchObject({ needsChoice: true, blocked: null, targetReady: "yes" });
    await several.providerSwitch.start(OWN_VPN, OTHER_VPN.address);
    await several.providerSwitch.settled();
    expect(several.chosen()).toBe("10.9.0.0/24");

    const unknown = nodeWith({ on: OWN_VPN, standinJoins: true });
    await expect(unknown.providerSwitch.start("private-network-nothing")).rejects.toMatchObject({ code: "EXTENSION_NOT_INSTALLED" });
    await expect(unknown.providerSwitch.start(OWN_VPN)).rejects.toMatchObject({ code: "PROVIDER_ALREADY_ON" });
    expect(unknown.turned).toEqual([]);
  });

  it("the preview names the old provider, the peers paired over it and the overlay target's readiness as unknown", async () => {
    const node = nodeWith({ on: OWN_VPN, standinJoins: false });
    await expect(node.providerSwitch.preview(STANDIN)).resolves.toEqual({
      from: OWN_VPN, to: STANDIN, toKind: "overlay", vpns: [{ address: "10.77.0.2", range: "10.77.0.0/24", interface: "utun4" }],
      pairedOverFrom: [{ nodeId: "srv_b", name: "linux-box" }], needsChoice: false, blocked: null, targetReady: "unknown",
      needsSetup: false, endsFor: [], switching: false, lastSwitch: null,
    });
  });
});

describe("ProviderSwitch to and from a network its owner makes (autobyteus-945)", () => {
  const joined = (extra: Record<string, unknown> = {}) => ({ state: "joined", message: "", machine: { name: "node", ip: "10.94.0.1", id: "server", account: null },
    range: "10.94.0.0/24", ...extra });
  const notOn = (problem: string | null) => ({ state: "unreachable", message: "The VPN is not running.", machine: null, range: "10.94.0.0/24",
    server: { name: "Home Mac", here: true, port: 51820, devices: ["Laptop", "Sam's iPhone"] }, problem });

  it("one not set up yet is switched to at once, without waiting for it", async () => {
    const node = nodeWith({ on: STANDIN, standinJoins: true, owned: { needsSetup: true, status: { state: "notJoined", message: "", machine: null } } });
    await expect(node.providerSwitch.preview(OWNED)).resolves.toMatchObject({ toKind: "overlay", needsSetup: true, endsFor: [] });
    const before = Date.now();
    await node.providerSwitch.start(OWNED);
    await node.providerSwitch.settled();
    expect(Date.now() - before).toBeLessThan(150);
    expect([...node.enabled]).toEqual([OWNED]);
    expect(node.visible()).toBe(false);
    expect((await node.providerSwitch.preview(STANDIN)).lastSwitch).toMatchObject({ to: OWNED, outcome: "switched", reason: null, cause: null });
  });

  it("one that is set up and joins is switched to, as any overlay", async () => {
    const node = nodeWith({ on: STANDIN, standinJoins: true, owned: { needsSetup: false, status: joined() } });
    await node.providerSwitch.start(OWNED);
    await node.providerSwitch.settled();
    expect((await node.providerSwitch.preview(STANDIN)).lastSwitch).toMatchObject({ outcome: "switched", cause: null });
  });

  for (const [problem, code] of [["portInUse", "portInUse"], ["noAnswer", "noAnswer"], [null, "notStarted"]] as const) {
    it(`one that is not on in time puts the old provider back and keeps the cause ${code}, read before it is off`, async () => {
      const node = nodeWith({ on: STANDIN, standinJoins: true, owned: { needsSetup: false, status: notOn(problem) } });
      await node.providerSwitch.start(OWNED);
      await node.providerSwitch.settled();
      expect(node.turned).toEqual([`${STANDIN} off`, `${OWNED} on`, `${OWNED} off`, `${STANDIN} on`]);
      const { lastSwitch } = await node.providerSwitch.preview(OWNED);
      expect(lastSwitch).toMatchObject({ to: OWNED, outcome: "failed", cause: { code, server: "Home Mac", port: 51820 } });
      expect(lastSwitch!.reason).toMatch(/^AutoByteus VPN did not start within \d+ s\.$/);
      expect(node.visible()).toBe(true);
    });
  }

  it("away from it on its server: the preview names the devices for which its network ends", async () => {
    const node = nodeWith({ on: OWNED, standinJoins: true, owned: { needsSetup: false,
      status: joined({ server: { name: "Home Mac", here: true, port: 51820, devices: ["Laptop", "Sam's iPhone"] } }) } });
    await expect(node.providerSwitch.preview(STANDIN)).resolves.toMatchObject({ from: OWNED, needsSetup: false, endsFor: ["Laptop", "Sam's iPhone"] });
    const member = nodeWith({ on: OWNED, standinJoins: true, owned: { needsSetup: false,
      status: joined({ server: { name: "Home Mac", here: false, port: 51820, devices: [] } }) } });
    await expect(member.providerSwitch.preview(STANDIN)).resolves.toMatchObject({ endsFor: [] });
  });
});
