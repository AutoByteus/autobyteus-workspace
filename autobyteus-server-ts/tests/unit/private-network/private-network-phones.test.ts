import { afterEach, describe, expect, it, vi } from "vitest";
import { PrivateNetworkPhones } from "../../../src/private-network/private-network-phones.js";

/**
 * autobyteus-945 C-6: the cases of the added phone that its routes do not show (the routes and the 30 minutes are in
 * tests/e2e/private-network/added-phone-routes.e2e.test.ts).
 */

const VPN = "private-network-autobyteus";
const caller = (machine: string, provider = VPN) => ({ provider, machine, account: null, ip: "10.94.0.2" });

const phonesOf = (input: {
  ownerRun?: boolean; here?: boolean; namePhone?: () => Promise<void>; server?: null; outdated?: boolean; paired?: string[];
} = {}) => {
  const phones = vi.fn(async () => [{ device: "dev_phone", name: "Pixel 9", state: "connected" as const },
    { device: "dev_other", name: "Galaxy S24", state: "old" as const }]);
  const phoneDevices = vi.fn(async () => ["dev_phone", "dev_other"]);
  const paired = new Set(input.paired ?? []);
  const revoke = vi.fn(async () => undefined);
  const service = new PrivateNetworkPhones({
    role: {
      providerId: async () => VPN,
      ownerRunProvider: async () => input.ownerRun === false ? null : VPN,
      status: async () => ({ state: "joined", message: "", machine: null, range: "10.94.0.0/24", problem: null,
        server: input.server === null ? null : { name: "Home Mac", here: input.here ?? true, port: 51820, devices: [] } }),
      ownAddress: async () => null,
      phones,
      phoneDevices,
      statesPhones: async () => input.outdated !== true,
      namePhone: input.namePhone ?? (async () => undefined),
    },
    pairing: { createPairingSession: async () => { throw new Error("not asked"); } },
    devices: { privateNetworkDevicesOf: async () => new Set(paired), revokePrivateNetworkDevice: revoke },
    phoneAccessEnabled: async () => true,
    ownName: async () => "Home Mac",
  });
  return { service, phones, phoneDevices, revoke, paired };
};

afterEach(() => { vi.restoreAllMocks(); });

describe("PrivateNetworkPhones", () => {
  it("knows a pairing phone by its connection only: a phone of this server's VPN, not a computer, another network or none", async () => {
    const { service, phoneDevices } = phonesOf();
    await expect(service.deviceOf(caller("dev_phone"))).resolves.toEqual({ provider: VPN, device: "dev_phone" });
    await expect(service.deviceOf(caller("dev_laptop"))).resolves.toBeNull();
    phoneDevices.mockClear();
    await expect(service.deviceOf(null)).resolves.toBeNull();
    await expect(service.deviceOf(caller("dev_phone", "private-network-tailscale"))).resolves.toBeNull();
    await expect(phonesOf({ ownerRun: false }).service.deviceOf(caller("dev_phone"))).resolves.toBeNull();
    expect(phoneDevices).not.toHaveBeenCalled();
    // An extension at contract 6 to 8 still pairs its phones.
    await expect(phonesOf({ outdated: true }).service.deviceOf(caller("dev_phone"))).resolves.toEqual({ provider: VPN, device: "dev_phone" });
  });

  it("a paired phone stays paired when the network does not take its name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service } = phonesOf({ namePhone: async () => { throw new Error("the program is not running"); } });
    await service.added(VPN, "dev_phone");
    await expect(service.paired({ provider: VPN, device: "dev_phone" }, "Sam's iPhone")).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("the program is not running"));
    await expect(service.addedName(caller("dev_phone"))).resolves.toBeNull();
  });

  it("gives no link while this node has no address on the network, and forgets the phone whose device is removed", async () => {
    const { service, revoke } = phonesOf();
    await service.added(VPN, "dev_phone");
    await expect(service.addedName(caller("dev_phone"))).resolves.toBe("Home Mac");
    await expect(service.link(caller("dev_phone"))).resolves.toBeNull();
    await service.removed(VPN, "dev_phone");
    expect(revoke).toHaveBeenCalledExactlyOnceWith({ provider: VPN, device: "dev_phone" });
    await expect(service.addedName(caller("dev_phone"))).resolves.toBeNull();
  });

  it("autobyteus-951: a paired phone does not count as just added again, and the waiting one keeps waiting", async () => {
    const { service } = phonesOf({ paired: ["dev_other"] });
    await service.added(VPN, "dev_phone");
    await service.added(VPN, "dev_other"); // a new code for a phone whose app is connected already
    await expect(service.addedName(caller("dev_other"))).resolves.toBeNull();
    await expect(service.addedName(caller("dev_phone"))).resolves.toBe("Home Mac");
    await expect(service.connectedPhones(VPN)).resolves.toEqual(["dev_other"]);
  });

  it("autobyteus-951: lists the server's phones with their state and whether AutoByteus is connected", async () => {
    await expect(phonesOf({ paired: ["dev_other"] }).service.list()).resolves.toEqual({
      server: { name: "Home Mac", here: true, port: 51820 }, outdated: false, phones: [
        { device: "dev_phone", name: "Pixel 9", state: "connected", paired: false },
        { device: "dev_other", name: "Galaxy S24", state: "old", paired: true },
      ],
    });
  });

  it("lists phones only on the server, and only from an extension that says their state", async () => {
    const summary = { name: "Home Mac", here: true, port: 51820 };
    const outdated = phonesOf({ outdated: true });
    await expect(outdated.service.list()).resolves.toEqual({ server: summary, outdated: true, phones: [] });
    const member = phonesOf({ here: false, outdated: true });
    await expect(member.service.list()).resolves.toEqual({ server: { ...summary, here: false }, outdated: false, phones: [] });
    for (const none of [outdated, member]) expect(none.phones).not.toHaveBeenCalled();
    for (const none of [{ server: null }, { ownerRun: false }] as const) {
      await expect(phonesOf(none).service.list()).resolves.toEqual({ server: null, outdated: false, phones: [] });
    }
  });
});
