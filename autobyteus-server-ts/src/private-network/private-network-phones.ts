import type { PrivateNetworkDeviceRef } from "../remote-access/domain/models.js";
import type { PairedDeviceService } from "../remote-access/services/paired-device-service.js";
import type { RemoteAccessPairingService } from "../remote-access/services/remote-access-pairing-service.js";
import type { PrivateNetworkCaller } from "./private-network-listener.js";
import type { PrivateNetworkPhone, PrivateNetworkRole, PrivateNetworkServer } from "./private-network-role.js";

/** How long after its code a phone counts as just added (contract 6). */
export const ADDED_PHONE_WINDOW_MS = 30 * 60 * 1000;

/** A phone's new code, and until when the phone counts as just added (`null`: it is paired already). */
export type AddedPhoneCode =
  | Readonly<{ device: string; qrText: string; expiresAt: string | null }>
  | Readonly<{ refused: "notServer" | "noAddress" }>;

/** What Phone Setup shows: the network's server, and on that computer its phones. */
export type PhoneSetupPhones = Readonly<{
  server: Readonly<Pick<PrivateNetworkServer, "name" | "here" | "port">> | null;
  phones: readonly Readonly<PrivateNetworkPhone & { paired: boolean }>[];
}>;

/**
 * The phones of an owner-run private network whose server is this computer (autobyteus-945). The owner makes a phone's
 * code here; for 30 minutes, and until it has paired, that phone may ask over the network who this is and get an
 * ordinary pairing link. Which phone a caller is comes from the caller line of its connection, never from the request.
 * The 30 minutes are kept in memory, like pairing codes. It holds no code of the network and no credential.
 */
export class PrivateNetworkPhones {
  /** The one phone that waits: a new code replaces an unused one. */
  private waiting: Readonly<PrivateNetworkDeviceRef & { until: number }> | null = null;

  constructor(private readonly dependencies: Readonly<{
    role: Pick<PrivateNetworkRole, "providerId" | "ownerRunProvider" | "status" | "ownAddress" | "addPhone" | "phones" | "namePhone">;
    pairing: Pick<RemoteAccessPairingService, "createPairingSession">;
    devices: Pick<PairedDeviceService, "privateNetworkDevicesOf" | "revokePrivateNetworkDevice">;
    phoneAccessEnabled(): Promise<boolean>;
    ownName(): Promise<string>;
    now?(): number;
  }>) {}

  /** The owner's "Show QR code": a code for a new phone, or a new one for the phone `device`. */
  async add(device: string | null = null): Promise<AddedPhoneCode> {
    const provider = await this.dependencies.role.ownerRunProvider();
    if (!provider) return Object.freeze({ refused: "notServer" });
    const code = await this.dependencies.role.addPhone(device);
    if ("refused" in code) return code;
    if ((await this.dependencies.devices.privateNetworkDevicesOf(provider)).has(code.device)) {
      return Object.freeze({ ...code, expiresAt: null });
    }
    const until = this.now() + ADDED_PHONE_WINDOW_MS;
    this.waiting = Object.freeze({ provider, device: code.device, until });
    return Object.freeze({ ...code, expiresAt: new Date(until).toISOString() });
  }

  async list(): Promise<PhoneSetupPhones> {
    const provider = await this.dependencies.role.ownerRunProvider();
    const server = provider ? (await this.dependencies.role.status()).server : null;
    if (!provider || !server) return Object.freeze({ server: null, phones: Object.freeze([]) });
    const summary = Object.freeze({ name: server.name, here: server.here, port: server.port });
    if (!server.here) return Object.freeze({ server: summary, phones: Object.freeze([]) });
    const [phones, paired] = await Promise.all([
      this.dependencies.role.phones(),
      this.dependencies.devices.privateNetworkDevicesOf(provider),
    ]);
    return Object.freeze({
      server: summary,
      phones: Object.freeze(phones.map((phone) => Object.freeze({ ...phone, paired: paired.has(phone.device) }))),
    });
  }

  /** This node's name, for a phone just added; `null` for anyone else. */
  async addedName(caller: PrivateNetworkCaller | null): Promise<string | null> {
    return await this.isJustAdded(caller) ? this.dependencies.ownName() : null;
  }

  /** An ordinary pairing link at this node's private network address, for a phone just added; `null` for anyone else. */
  async link(caller: PrivateNetworkCaller | null): Promise<string | null> {
    if (!await this.isJustAdded(caller)) return null;
    const address = await this.dependencies.role.ownAddress();
    if (!address) return null;
    const session = await this.dependencies.pairing.createPairingSession({
      serverBaseUrl: address,
      serverName: await this.dependencies.ownName(),
      connectionWay: "vpn",
      // Plain HTTP inside the network's own encryption.
      trustedPrivateHttpAcknowledged: true,
    });
    return session.mobileUrl;
  }

  /**
   * The device a pairing phone is, when it came over the network whose server is this computer: its paired record keeps
   * it, so that removing the device revokes the phone. `null` for every other connection.
   */
  async deviceOf(caller: PrivateNetworkCaller | null): Promise<PrivateNetworkDeviceRef | null> {
    if (!caller) return null;
    const provider = await this.dependencies.role.ownerRunProvider();
    if (!provider || provider !== caller.provider) return null;
    const isPhone = (await this.dependencies.role.phones()).some((phone) => phone.device === caller.machine);
    return isPhone ? Object.freeze({ provider, device: caller.machine }) : null;
  }

  /** The phone `ref` paired: it no longer counts as just added, and its device takes its name. */
  async paired(ref: PrivateNetworkDeviceRef, name: string): Promise<void> {
    this.forget(ref);
    try {
      await this.dependencies.role.namePhone(ref.device, name);
    } catch (error) {
      // The phone is paired; its device keeps the name it had.
      console.warn(`The private network did not take the phone's name: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /** The owner removed the device from the network: the phone that carries it loses its access. */
  async removed(provider: string, device: string): Promise<void> {
    this.forget({ provider, device });
    await this.dependencies.devices.revokePrivateNetworkDevice({ provider, device });
  }

  private async isJustAdded(caller: PrivateNetworkCaller | null): Promise<boolean> {
    const waiting = this.waiting;
    if (!caller || !waiting || caller.provider !== waiting.provider || caller.machine !== waiting.device || this.now() >= waiting.until) {
      return false;
    }
    return await this.dependencies.phoneAccessEnabled() && await this.dependencies.role.providerId() === waiting.provider;
  }

  private forget(ref: PrivateNetworkDeviceRef): void {
    if (this.waiting?.provider === ref.provider && this.waiting.device === ref.device) this.waiting = null;
  }

  private now(): number {
    return this.dependencies.now?.() ?? Date.now();
  }
}
