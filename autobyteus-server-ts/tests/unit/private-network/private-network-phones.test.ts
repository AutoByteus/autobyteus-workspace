import { afterEach, describe, expect, it, vi } from "vitest";
import { PrivateNetworkPhones } from "../../../src/private-network/private-network-phones.js";

/**
 * autobyteus-945 C-6: the cases of the added phone that its routes do not show (the routes and the 30 minutes are in
 * tests/e2e/private-network/added-phone-routes.e2e.test.ts).
 */

const VPN = "private-network-autobyteus";
const caller = (machine: string, provider = VPN) => ({ provider, machine, account: null, ip: "10.94.0.2" });

const phonesOf = (input: {
  ownerRun?: boolean; here?: boolean; addPhone?: unknown; namePhone?: () => Promise<void>; server?: null;
} = {}) => {
  const phones = vi.fn(async () => [{ device: "dev_phone", name: "Phone", onNetwork: false }]);
  const revoke = vi.fn(async () => undefined);
  const service = new PrivateNetworkPhones({
    role: {
      providerId: async () => VPN,
      ownerRunProvider: async () => input.ownerRun === false ? null : VPN,
      status: async () => ({ state: "joined", message: "", machine: null, range: "10.94.0.0/24", problem: null,
        server: input.server === null ? null : { name: "Home Mac", here: input.here ?? true, port: 51820, devices: [] } }),
      ownAddress: async () => null,
      addPhone: async () => (input.addPhone ?? { device: "dev_phone", qrText: "qr" }) as never,
      phones,
      namePhone: input.namePhone ?? (async () => undefined),
    },
    pairing: { createPairingSession: async () => { throw new Error("not asked"); } },
    devices: { privateNetworkDevicesOf: async () => new Set<string>(), revokePrivateNetworkDevice: revoke },
    phoneAccessEnabled: async () => true,
    ownName: async () => "Home Mac",
  });
  return { service, phones, revoke };
};

afterEach(() => { vi.restoreAllMocks(); });

describe("PrivateNetworkPhones", () => {
  it("knows a pairing phone by its connection only: a phone of this server's VPN, not a computer, another network or none", async () => {
    const { service, phones } = phonesOf();
    await expect(service.deviceOf(caller("dev_phone"))).resolves.toEqual({ provider: VPN, device: "dev_phone" });
    await expect(service.deviceOf(caller("dev_laptop"))).resolves.toBeNull();
    phones.mockClear();
    await expect(service.deviceOf(null)).resolves.toBeNull();
    await expect(service.deviceOf(caller("dev_phone", "private-network-tailscale"))).resolves.toBeNull();
    await expect(phonesOf({ ownerRun: false }).service.deviceOf(caller("dev_phone"))).resolves.toBeNull();
    expect(phones).not.toHaveBeenCalled();
  });

  it("a paired phone stays paired when the network does not take its name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { service } = phonesOf({ namePhone: async () => { throw new Error("the program is not running"); } });
    await service.add();
    await expect(service.paired({ provider: VPN, device: "dev_phone" }, "Sam's iPhone")).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("the program is not running"));
    await expect(service.addedName(caller("dev_phone"))).resolves.toBeNull();
  });

  it("gives no link while this node has no address on the network, and forgets the phone whose device is removed", async () => {
    const { service, revoke } = phonesOf();
    await service.add();
    await expect(service.addedName(caller("dev_phone"))).resolves.toBe("Home Mac");
    await expect(service.link(caller("dev_phone"))).resolves.toBeNull();
    await service.removed(VPN, "dev_phone");
    expect(revoke).toHaveBeenCalledExactlyOnceWith({ provider: VPN, device: "dev_phone" });
    await expect(service.addedName(caller("dev_phone"))).resolves.toBeNull();
  });

  it("passes on the server's refusal, and lists phones only on the server", async () => {
    const refused = phonesOf({ addPhone: { refused: "noAddress" } });
    await expect(refused.service.add()).resolves.toEqual({ refused: "noAddress" });
    await expect(refused.service.addedName(caller("dev_phone"))).resolves.toBeNull();
    await expect(phonesOf({ ownerRun: false }).service.add()).resolves.toEqual({ refused: "notServer" });

    const member = phonesOf({ here: false });
    await expect(member.service.list()).resolves.toEqual({ server: { name: "Home Mac", here: false, port: 51820 }, phones: [] });
    expect(member.phones).not.toHaveBeenCalled();
    await expect(phonesOf({ server: null }).service.list()).resolves.toEqual({ server: null, phones: [] });
  });
});
