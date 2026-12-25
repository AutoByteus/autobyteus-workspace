import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import type { HostVpn } from "../remote-access/services/vpn-facts.js";

/** The network program's states (design § Data Contract, role action `status`). */
export type PrivateNetworkState = "notJoined" | "waitingApproval" | "joined" | "expired" | "signedOut" | "unreachable";
const STATES: readonly PrivateNetworkState[] = ["notJoined", "waitingApproval", "joined", "expired", "signedOut", "unreachable"];

/** One machine of the private network: its name, private address, stable machine ID and the account that added it. */
export type PrivateNetworkMachine = Readonly<{ name: string; ip: string; id: string; account: string | null; sharedBy: string | null; online: boolean }>;
/**
 * A network whose server is an AutoByteus computer (contract 6): its name, whether it is this computer, its port, and
 * on that computer the names of the devices that have connected to it.
 */
export type PrivateNetworkServer = Readonly<{ name: string; here: boolean; port: number; devices: readonly string[] }>;
/** Why the state is `unreachable` (contract 6): the server's port is taken, or a joined computer's server is silent. */
export type PrivateNetworkProblem = "portInUse" | "noAnswer";
export type PrivateNetworkStatus = Readonly<{
  state: PrivateNetworkState;
  machine: Readonly<{ name: string; ip: string; id: string; account: string | null }> | null;
  message: string;
  /** Contract 6: the network's own range; `null` when the provider names none. */
  range: string | null;
  server: PrivateNetworkServer | null;
  problem: PrivateNetworkProblem | null;
}>;
/**
 * A phone on the network (contract 8): `old` while it has not used its latest code or carries an old address or port,
 * else whether it is connected now.
 */
export type PrivateNetworkPhoneState = "old" | "connected" | "away";
const PHONE_STATES: readonly PrivateNetworkPhoneState[] = ["old", "connected", "away"];
/** A phone of the network's server (role action `phones`, contract 8). */
export type PrivateNetworkPhone = Readonly<{ device: string; name: string; state: PrivateNetworkPhoneState }>;
/** From this contract version `phones` answers each phone's `state`; versions 6 and 7 answer `onNetwork`. */
const PHONE_STATE_CONTRACT_VERSION = 8;
/** The network program's local relay: an HTTP CONNECT proxy on 127.0.0.1 with a credential new at every start. */
export type PrivateNetworkRelay = Readonly<{ port: number; credential: string }>;

/**
 * The port the network program listens on at its machine's private address and hands over to its node (design DS-2;
 * contract §1 address `100.88.80.80:8000`). Every node is its own machine on the private network, so the port is the
 * same for all.
 */
export const PRIVATE_NETWORK_NODE_PORT = 8000;
/** Where a node is reached on the private network: its machine's private address and the program's port. */
export const privateNetworkAddressOf = (ip: string): string =>
  `http://${ip.includes(":") ? `[${ip}]` : ip}:${PRIVATE_NETWORK_NODE_PORT}`;

/** The private network as this node's owner and the desktop see it: its state, this machine while joined, and the
 * network's other machines (empty unless joined). `notSetUp` without an extension that provides the role. */
export type PrivateNetworkOverview = Readonly<{
  state: PrivateNetworkState | "notSetUp";
  message: string;
  machine: PrivateNetworkStatus["machine"];
  machines: readonly PrivateNetworkMachine[];
  range: string | null;
  server: PrivateNetworkServer | null;
}>;

/** A network provider's kind (autobyteus-736 C-1): `routed` uses the computer's own VPN; `overlay` runs its own network (Tailscale). */
export type NetworkProviderKind = "routed" | "overlay";

/** A routed provider's stored choice (C-2): by the VPN's range, or by its address when the range is not known. */
export type VpnChoice = Readonly<{ range: string }> | Readonly<{ address: string }>;
/** A VPN as the card lists it. */
export type VpnSummary = Readonly<{ address: string; range: string | null; interface: string }>;
/** A routed provider's `status` (C-2): `joined` ⇔ the chosen VPN is connected (`network`). */
export type RoutedStatus = Readonly<{
  state: "notJoined" | "joined" | "unreachable";
  message: string;
  chosen: VpnChoice | null;
  network: VpnSummary | null;
}>;
/** The VPN this node uses now, with what core's facts say it accepts (admission, discovery, access code, pairing). */
export type VpnInUse = Readonly<{ provider: string; address: string; range: string | null; acceptedRanges: readonly string[] }>;

/** The Private network card's VPN part (C-2a, C-5), classified here only. */
export type VpnOverview = Readonly<{
  state: "noVpn" | "vpnOff" | "offer" | "vpnChanged" | "inUse" | "container" | "notRouted";
  vpns: readonly VpnSummary[];
  inUse: Readonly<{ address: string; range: string | null }> | null;
  previous: VpnChoice | null;
}>;

const ROUTED_STATES: readonly RoutedStatus["state"][] = ["notJoined", "joined", "unreachable"];

/** Why the role could not answer: no extension provides it here, or its answer was not what the role promises. */
export class PrivateNetworkUnavailableError extends Error {
  constructor(readonly code: "PRIVATE_NETWORK_NOT_SET_UP" | "PRIVATE_NETWORK_BAD_ANSWER" | "VPN_NOT_CONNECTED", message: string) {
    super(message);
    this.name = "PrivateNetworkUnavailableError";
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, max = 512): value is string => typeof value === "string" && value.length > 0 && value.length <= max;
const optionalText = (value: unknown): string | null => (text(value) ? value : null);

const choiceOf = (value: unknown): VpnChoice | null | undefined => {
  if (value === null) return null;
  if (isRecord(value) && text(value.range, 64)) return Object.freeze({ range: value.range });
  if (isRecord(value) && text(value.address, 64)) return Object.freeze({ address: value.address });
  return undefined;
};

const vpnOf = (value: unknown): VpnSummary | null | undefined => {
  if (value === null) return null;
  if (!isRecord(value) || !text(value.address, 64) || !text(value.interface, 64) || !(value.range === null || text(value.range, 64))) return undefined;
  return Object.freeze({ address: value.address, range: value.range as string | null, interface: value.interface });
};

const summaryOf = (vpn: HostVpn): VpnSummary => Object.freeze({ address: vpn.address, range: vpn.range, interface: vpn.interface });

const isPort = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 65535;

const serverOf = (value: unknown): PrivateNetworkServer | null | undefined => {
  if (value === undefined || value === null) return null;
  if (!isRecord(value) || !text(value.name) || typeof value.here !== "boolean" || !isPort(value.port)) return undefined;
  const devices = value.devices ?? [];
  if (!Array.isArray(devices) || !devices.every((name) => text(name))) return undefined;
  return Object.freeze({ name: value.name, here: value.here, port: value.port, devices: Object.freeze([...devices] as string[]) });
};

const problemOf = (value: unknown): PrivateNetworkProblem | null | undefined =>
  value === undefined || value === null ? null : value === "portInUse" || value === "noAnswer" ? value : undefined;

const phoneOf = (value: unknown): PrivateNetworkPhone | null => (
  isRecord(value) && text(value.device, 128) && text(value.name) && PHONE_STATES.includes(value.state as PrivateNetworkPhoneState)
    ? Object.freeze({ device: value.device, name: value.name, state: value.state as PrivateNetworkPhoneState }) : null
);

/** A phone as contracts 6 and 7 answer it; only which device it is is read. */
const earlierPhoneDeviceOf = (value: unknown): string | null => (
  isRecord(value) && text(value.device, 128) && text(value.name) && typeof value.onNetwork === "boolean" ? value.device : null
);

const machineOf = (value: unknown): PrivateNetworkMachine | null => {
  if (!isRecord(value) || !text(value.name) || !text(value.ip, 64) || !text(value.id) || typeof value.online !== "boolean") return null;
  return Object.freeze({ name: value.name, ip: value.ip, id: value.id, account: optionalText(value.account), sharedBy: optionalText(value.sharedBy), online: value.online });
};

/**
 * The `private-network` role of this node (autobyteus-661, design `PrivateNetworkRole`): the extension that is on and
 * provides it, resolved at every call through the Extension Manager (the core never imports the extension), and its
 * role actions read strictly. Without such an extension every call says "No private network is set up" (an explicit
 * result, never a silent fallback).
 */
export class PrivateNetworkRole {
  constructor(private readonly dependencies: Readonly<{
    extensions: Pick<ExtensionManager, "enabledProvider" | "callAction" | "list" | "installedDescription">;
    /** autobyteus-736: the VPNs this computer is on (core's facts), whether this node runs in a container, and the
     * admission refresh after a routed provider's choice changes. */
    hostVpns?(): Promise<readonly HostVpn[]>;
    runsInContainer?(): boolean;
    changed?(): void;
  }>) {}

  async status(): Promise<PrivateNetworkStatus> {
    const answer = await this.call("status");
    if (!isRecord(answer) || !STATES.includes(answer.state as PrivateNetworkState) || typeof answer.message !== "string") throw this.bad("status");
    const machine = isRecord(answer.machine) && text(answer.machine.name) && text(answer.machine.ip, 64) && text(answer.machine.id)
      ? Object.freeze({ name: answer.machine.name, ip: answer.machine.ip, id: answer.machine.id, account: optionalText(answer.machine.account) }) : null;
    const server = serverOf(answer.server);
    const problem = problemOf(answer.problem);
    const range = answer.range ?? null;
    if (server === undefined || problem === undefined || !(range === null || text(range, 64))) throw this.bad("status");
    return Object.freeze({ state: answer.state as PrivateNetworkState, machine, message: answer.message, range, server, problem });
  }

  /** The phones of the network's server with their state (contract 8); none on any other computer. */
  phones(): Promise<readonly PrivateNetworkPhone[]> {
    return this.readList("phones", phoneOf);
  }

  /** Which devices are phones of the network's server, whichever contract version the provider is. */
  async phoneDevices(): Promise<readonly string[]> {
    return await this.statesPhones()
      ? (await this.phones()).map((phone) => phone.device)
      : this.readList("phones", earlierPhoneDeviceOf);
  }

  /** Whether the provider that is on says which state its phones are in (contract 8). */
  async statesPhones(): Promise<boolean> {
    const id = await this.providerId();
    const version = id ? (await this.dependencies.extensions.installedDescription(id))?.contractVersion : undefined;
    return (version ?? 0) >= PHONE_STATE_CONTRACT_VERSION;
  }

  /** Gives a phone the name it says it has. */
  async namePhone(device: string, name: string): Promise<void> {
    await this.call("namePhone", { device, name });
  }

  machines(): Promise<readonly PrivateNetworkMachine[]> {
    return this.readList("machines", machineOf);
  }

  async relay(): Promise<PrivateNetworkRelay> {
    const answer = await this.call("relay");
    if (!isRecord(answer) || !Number.isInteger(answer.port) || (answer.port as number) < 1 || (answer.port as number) > 65535 || !text(answer.credential)) {
      throw this.bad("relay");
    }
    return Object.freeze({ port: answer.port as number, credential: answer.credential });
  }

  /**
   * The state and the machine list together (the Nodes tab's This node line; the desktop's proxy, which lists exactly
   * these machines' addresses). Never throws: no provider reads as `notSetUp`, an extension that cannot answer as
   * `unreachable` with its reason.
   */
  async overview(): Promise<PrivateNetworkOverview> {
    let status: PrivateNetworkStatus;
    try {
      status = await this.status();
    } catch (error) {
      const notSetUp = error instanceof PrivateNetworkUnavailableError && error.code === "PRIVATE_NETWORK_NOT_SET_UP";
      return Object.freeze({ state: notSetUp ? "notSetUp" : "unreachable", message: error instanceof Error ? error.message : String(error),
        machine: null, machines: Object.freeze([]), range: null, server: null });
    }
    // A routed provider (autobyteus-736) keeps no machine list: its VPN part is `vpnOverview`.
    const listsMachines = status.state === "joined" && status.machine !== null;
    const machines = listsMachines ? await this.machines().catch(() => Object.freeze([]) as readonly PrivateNetworkMachine[]) : Object.freeze([]);
    return Object.freeze({ state: status.state, message: status.message, machine: status.machine, machines,
      range: status.range, server: status.server });
  }

  /** Where other machines reach this node: its private address while joined; `null` otherwise or without a private network. */
  async ownAddress(): Promise<string | null> {
    const status = await this.status().catch((error: unknown) => {
      if (error instanceof PrivateNetworkUnavailableError && error.code === "PRIVATE_NETWORK_NOT_SET_UP") return null;
      throw error;
    });
    return status?.state === "joined" && status.machine ? privateNetworkAddressOf(status.machine.ip) : null;
  }

  /** The machine `id` of the network's current list, or `null` when the network does not list it. */
  async machine(id: string): Promise<PrivateNetworkMachine | null> {
    return (await this.machines()).find((machine) => machine.id === id) ?? null;
  }

  /** The kind of a network provider (autobyteus-736): `routed` from its package's `networkKind`; `null` when it is not installed. */
  async kindOf(id: string): Promise<NetworkProviderKind | null> {
    const description = await this.dependencies.extensions.installedDescription(id);
    if (description?.provides !== "private-network") return null;
    return description.networkKind === "routed" ? "routed" : "overlay";
  }

  /** A routed provider's status (C-2), read strictly. */
  async routedStatus(): Promise<RoutedStatus> {
    return this.readRouted(await this.call("status"), "status");
  }

  /**
   * "Use this network" (C-2 `useNetwork`): the routed provider stores the choice; admission reads its facts again now.
   * `VPN_NOT_CONNECTED` when no VPN of this computer has that address.
   */
  async useNetwork(address: string): Promise<RoutedStatus> {
    await this.requireRouted();
    if (!(await this.hostVpns()).some((vpn) => vpn.address === address)) {
      throw new PrivateNetworkUnavailableError("VPN_NOT_CONNECTED", `No VPN is connected at ${address} on this computer.`);
    }
    try {
      return this.readRouted(await this.call("useNetwork", { address }), "useNetwork");
    } finally {
      this.dependencies.changed?.();
    }
  }

  /** "Stop using this network" (C-2 `stopUsing`). */
  async stopUsing(): Promise<RoutedStatus> {
    await this.requireRouted();
    try {
      return this.readRouted(await this.call("stopUsing"), "stopUsing");
    } finally {
      this.dependencies.changed?.();
    }
  }

  /**
   * The VPN this node uses now (`null`: no routed provider on, or its chosen VPN is not connected). Its accepted ranges
   * come from core's own facts for the VPN the provider names, never from the extension.
   */
  async vpnInUse(): Promise<VpnInUse | null> {
    const provider = await this.providerId();
    if (!provider || await this.kindOf(provider) !== "routed") return null;
    const status = await this.routedStatus();
    if (!status.network) return null;
    const network = status.network;
    const vpn = (await this.hostVpns()).find((candidate) => candidate.address === network.address);
    return vpn ? Object.freeze({ provider, address: vpn.address, range: vpn.range, acceptedRanges: vpn.acceptedRanges }) : null;
  }

  /**
   * The card's VPN state (C-2a), in this order: container → not routed → in use → changed → off → offer → none.
   * Never throws: a routed provider that cannot answer reads as `notRouted` (the overview says why).
   */
  async vpnOverview(): Promise<VpnOverview> {
    const overview = (state: VpnOverview["state"], vpns: readonly VpnSummary[] = [], inUse: VpnOverview["inUse"] = null, previous: VpnChoice | null = null) =>
      Object.freeze({ state, vpns: Object.freeze([...vpns]), inUse, previous });
    if (this.dependencies.runsInContainer?.()) return overview("container");
    const provider = await this.providerId();
    if (!provider || await this.kindOf(provider) !== "routed") return overview("notRouted");
    let status: RoutedStatus;
    let vpns: VpnSummary[];
    try {
      [status, vpns] = await Promise.all([this.routedStatus(), this.hostVpns().then((all) => all.map(summaryOf))]);
    } catch {
      return overview("notRouted");
    }
    if (status.network) return overview("inUse", vpns, Object.freeze({ address: status.network.address, range: status.network.range }));
    if (status.chosen) return overview(vpns.length ? "vpnChanged" : "vpnOff", vpns, null, status.chosen);
    return overview(vpns.length ? "offer" : "noVpn", vpns);
  }

  /** The VPNs this computer is on now (core's facts); none where they cannot be read. */
  hostVpns(): Promise<readonly HostVpn[]> {
    return this.dependencies.hostVpns?.() ?? Promise.resolve([]);
  }

  /** The network provider extension that is on and provides the role (e.g. `private-network-tailscale`); `null` when none is. */
  providerId(): Promise<string | null> {
    return this.dependencies.extensions.enabledProvider("private-network");
  }

  /** The provider that is on, when it is one whose network the owner makes (`ownerRun`); `null` otherwise. */
  async ownerRunProvider(): Promise<string | null> {
    const id = await this.providerId();
    return id && (await this.dependencies.extensions.installedDescription(id))?.ownerRun ? id : null;
  }

  /** The name a network provider is shown by: its installed package's, else its catalog entry's, else its id. */
  async providerName(id: string): Promise<string> {
    const { extensions } = await this.dependencies.extensions.list({ refreshCatalog: false });
    return extensions.find((item) => item.id === id)?.name ?? id;
  }

  /** A list answer, every entry read by `read`: one entry in another form refuses the whole answer. */
  private async readList<T>(action: "machines" | "phones", read: (value: unknown) => T | null): Promise<readonly T[]> {
    const answer = await this.call(action);
    if (!Array.isArray(answer)) throw this.bad(action);
    const entries = answer.map(read);
    if (entries.some((entry) => entry === null)) throw this.bad(action);
    return Object.freeze(entries as T[]);
  }

  private async call(action: "status" | "machines" | "relay" | "useNetwork" | "stopUsing" | "phones" | "namePhone",
    json: unknown = null): Promise<unknown> {
    const id = await this.providerId();
    if (!id) throw new PrivateNetworkUnavailableError("PRIVATE_NETWORK_NOT_SET_UP", "No private network is set up on this node.");
    return this.dependencies.extensions.callAction(id, action, { json, bytes: null });
  }

  /** `useNetwork` and `stopUsing` are a routed provider's actions only. */
  private async requireRouted(): Promise<void> {
    const provider = await this.providerId();
    if (!provider || await this.kindOf(provider) !== "routed") {
      throw new PrivateNetworkUnavailableError("PRIVATE_NETWORK_NOT_SET_UP", "No network provider that uses this computer's VPN is on on this node.");
    }
  }

  private readRouted(answer: unknown, action: string): RoutedStatus {
    if (!isRecord(answer) || !ROUTED_STATES.includes(answer.state as RoutedStatus["state"]) || typeof answer.message !== "string") throw this.bad(action);
    const chosen = choiceOf(answer.chosen ?? null);
    const network = vpnOf(answer.network ?? null);
    if (chosen === undefined || network === undefined) throw this.bad(action);
    return Object.freeze({ state: answer.state as RoutedStatus["state"], message: answer.message, chosen, network });
  }

  private bad(action: string): PrivateNetworkUnavailableError {
    return new PrivateNetworkUnavailableError("PRIVATE_NETWORK_BAD_ANSWER", `The network extension answered ${action} in a form this node does not read.`);
  }
}
