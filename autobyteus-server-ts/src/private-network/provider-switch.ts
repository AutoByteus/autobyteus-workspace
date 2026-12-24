import type { ExtensionManager } from "../extensions/services/extension-manager.js";
import type { NodeVisibility } from "./node-visibility.js";
import type { PrivateNetworkRole, PrivateNetworkStatus, VpnSummary } from "./private-network-role.js";

/** How long a switch waits for the new provider to be on its network before it puts the old one back (C-6 step 4). */
export const PROVIDER_SWITCH_READY_TIMEOUT_MS = 60_000;
/** How often the new provider's status is read while waiting. */
export const PROVIDER_SWITCH_POLL_MS = 1_000;

export type ProviderSwitchErrorCode =
  | "VPN_NOT_CONNECTED" | "VPN_NOT_CHOSEN" | "EXTENSION_NOT_INSTALLED" | "PROVIDER_ALREADY_ON" | "PROVIDER_SWITCH_RUNNING";

/** Why a switch was refused before anything changed. */
export class ProviderSwitchError extends Error {
  constructor(readonly code: ProviderSwitchErrorCode, message: string) {
    super(message);
    this.name = "ProviderSwitchError";
  }
}

/**
 * Why a switch to an owner-run network went back (contract 6), taken from its last status; the dialog holds the sentence
 * for each code. `notStarted`: anything the status does not name.
 */
export type ProviderSwitchCause = Readonly<{ code: "noAnswer" | "portInUse" | "notStarted"; server: string | null; port: number | null }>;

/** The last switch's result, kept in memory: a window that lost the node during the switch reads it after reconnecting. */
export type LastProviderSwitch = Readonly<{
  to: string; outcome: "switched" | "failed"; reason: string | null; cause: ProviderSwitchCause | null; at: string;
}>;

/**
 * What a switch to `to` would change (C-5 `GET /rest/private-network/provider-switch`). The controlled nodes reached
 * over the old provider and the window's own way to the node are worked out by the desktop app (UIS-005).
 */
export type ProviderSwitchPreview = Readonly<{
  from: string | null;
  to: string;
  toKind: "routed" | "overlay";
  /** The VPNs this computer is on (a routed target uses one of them). */
  vpns: readonly VpnSummary[];
  /** The peers paired over the old provider: unavailable after the switch, until it is switched back. */
  pairedOverFrom: readonly Readonly<{ nodeId: string; name: string }>[];
  /** A routed target with several VPNs connected: one must be chosen (C9). */
  needsChoice: boolean;
  /** A routed target with no VPN connected: the switch is refused. */
  blocked: "VPN_NOT_CONNECTED" | null;
  /** `yes`: a routed target with a VPN connected; `unknown`: an overlay target tells only once it is on. */
  targetReady: "yes" | "unknown";
  /** An owner-run target not set up yet: the switch is done at once, and the owner sets it up afterwards. */
  needsSetup: boolean;
  /** The devices for which the present provider's network ends, when this computer is its server. */
  endsFor: readonly string[];
  switching: boolean;
  lastSwitch: LastProviderSwitch | null;
}>;

type Validated = Readonly<{
  from: string | null; to: string; toName: string; routed: boolean; address: string | null; ownerRun: boolean; needsSetup: boolean;
}>;

/**
 * The provider switch (autobyteus-736 C-6, DEC-737-11): the only place that turns one network provider off and another
 * on, as one step on the node. Rule: the node is never left unreachable through the network it was reachable on until
 * the new provider is ready.
 * 1. validate (installed; a routed target needs a connected VPN, and a choice among several);
 * 2. hold the old routed provider's accepted ranges in admission (an overlay one cannot stay on: one program per node);
 * 3. the old one off, the new one on (and `useNetwork` when routed);
 * 4. wait for the new one to be on its network, at most 60 s (a routed one is at once, and so is an owner-run one that
 *    is not set up yet: its owner sets it up after the switch);
 * 5. ready: release the hold, the shared visibility switch off; otherwise the new one off, the old one on again (a
 *    routed one with its kept choice), the hold released. For an owner-run one the cause is kept, read before it is off.
 * The request returns once the switch has started: the node finishes it even when the window that asked loses it.
 */
export class ProviderSwitch {
  private held: readonly string[] | null = null;
  private running: Promise<void> | null = null;
  private last: LastProviderSwitch | null = null;

  constructor(private readonly dependencies: Readonly<{
    extensions: Pick<ExtensionManager, "enabledProvider" | "setEnabled" | "installedDescription" | "list">;
    role: Pick<PrivateNetworkRole, "kindOf" | "hostVpns" | "useNetwork" | "status" | "vpnInUse" | "providerName">;
    peers: Readonly<{ list(): Promise<readonly Readonly<{ nodeId: string; name: string; provider: string | null }>[]> }>;
    visibility: Pick<NodeVisibility, "resetShared">;
    /** Admission reads its facts again (the hold was set or released). */
    changed(): void;
    readyTimeoutMs?: number;
    pollMs?: number;
    now?(): number;
  }>) {}

  /** The old routed provider's accepted ranges while a switch runs (admission keeps them); `null` otherwise. */
  heldRanges(): readonly string[] | null {
    return this.held;
  }

  async preview(to: string): Promise<ProviderSwitchPreview> {
    const [from, kind, vpns] = await Promise.all([
      this.dependencies.extensions.enabledProvider("private-network"),
      this.kindOfInstalled(to),
      this.dependencies.role.hostVpns(),
    ]);
    const routed = kind === "routed";
    const peers = from ? await this.dependencies.peers.list() : [];
    const [{ needsSetup }, status] = await Promise.all([
      this.ownerRunFactsOf(to),
      from ? this.dependencies.role.status().catch(() => null) : null,
    ]);
    return Object.freeze({
      from, to, toKind: kind,
      vpns: Object.freeze(vpns.map((vpn) => Object.freeze({ address: vpn.address, range: vpn.range, interface: vpn.interface }))),
      pairedOverFrom: Object.freeze(peers.filter((peer) => peer.provider === from).map((peer) => Object.freeze({ nodeId: peer.nodeId, name: peer.name }))),
      needsChoice: routed && vpns.length > 1,
      blocked: routed && vpns.length === 0 ? "VPN_NOT_CONNECTED" : null,
      targetReady: routed && vpns.length > 0 ? "yes" : "unknown",
      needsSetup,
      endsFor: Object.freeze(status?.server?.here ? [...status.server.devices] : []),
      switching: this.running !== null,
      lastSwitch: this.last,
    });
  }

  /** Validates and starts the switch; it then runs on the node. Refusals change nothing. */
  async start(to: string, address: string | null = null): Promise<void> {
    if (this.running) throw new ProviderSwitchError("PROVIDER_SWITCH_RUNNING", "A switch is already running on this node.");
    const validated = await this.validate(to, address);
    if (this.running) throw new ProviderSwitchError("PROVIDER_SWITCH_RUNNING", "A switch is already running on this node.");
    this.running = this.run(validated).finally(() => { this.running = null; });
  }

  /** Waits for the switch that runs now (tests and shutdown). */
  async settled(): Promise<void> {
    await this.running;
  }

  private async validate(to: string, address: string | null): Promise<Validated> {
    const kind = await this.kindOfInstalled(to);
    const from = await this.dependencies.extensions.enabledProvider("private-network");
    if (from === to) throw new ProviderSwitchError("PROVIDER_ALREADY_ON", "That network provider is already on.");
    const toName = await this.dependencies.role.providerName(to);
    const facts = await this.ownerRunFactsOf(to);
    if (kind !== "routed") return Object.freeze({ from, to, toName, routed: false, address: null, ...facts });
    const vpns = await this.dependencies.role.hostVpns();
    if (!vpns.length) {
      throw new ProviderSwitchError("VPN_NOT_CONNECTED", "No VPN is connected on this computer: connect it first.");
    }
    if (address !== null && !vpns.some((vpn) => vpn.address === address)) {
      throw new ProviderSwitchError("VPN_NOT_CONNECTED", `No VPN is connected at ${address} on this computer.`);
    }
    if (address === null && vpns.length > 1) {
      throw new ProviderSwitchError("VPN_NOT_CHOSEN", "Several VPNs are connected: choose the one to use.");
    }
    return Object.freeze({ from, to, toName, routed: true, address: address ?? vpns[0]!.address, ...facts });
  }

  private async run(target: Validated): Promise<void> {
    const { extensions, role } = this.dependencies;
    let reason: string | null = null;
    let cause: ProviderSwitchCause | null = null;
    try {
      // 2. The old routed provider's VPN stays accepted until the new provider is ready (or the old one is back).
      if (target.from && await role.kindOf(target.from) === "routed") {
        this.held = (await role.vpnInUse().catch(() => null))?.acceptedRanges ?? null;
        this.dependencies.changed();
      }
      // 3.
      if (target.from) await extensions.setEnabled(target.from, false);
      await extensions.setEnabled(target.to, true);
      // 4.
      const timeoutMs = this.dependencies.readyTimeoutMs ?? PROVIDER_SWITCH_READY_TIMEOUT_MS;
      if (target.routed) {
        if ((await role.useNetwork(target.address!)).network === null) reason = `${target.toName} could not use the VPN at ${target.address}.`;
      } else if (!target.needsSetup) {
        const status = await this.joinedWithin(timeoutMs);
        if (status?.state !== "joined") {
          const seconds = Math.round(timeoutMs / 1000);
          if (target.ownerRun) {
            cause = causeOf(status);
            reason = `${target.toName} did not start within ${seconds} s.`;
          } else {
            reason = `${target.toName} did not connect within ${seconds} s: open ${target.toName} on this node to sign in, then switch again.`;
          }
        }
      }
    } catch (error) {
      reason = `Switching to ${target.toName} failed: ${error instanceof Error ? error.message : String(error)}`;
    }
    // 5.
    if (reason === null) {
      this.dependencies.visibility.resetShared();
    } else {
      await extensions.setEnabled(target.to, false).catch(() => undefined);
      if (target.from) await extensions.setEnabled(target.from, true).catch(() => undefined);
    }
    this.held = null;
    this.dependencies.changed();
    this.last = Object.freeze({ to: target.to, outcome: reason === null ? "switched" : "failed", reason, cause,
      at: new Date(this.now()).toISOString() });
  }

  /** Reads the new overlay provider's status until it is on its network, or the time is up: the last one read. */
  private async joinedWithin(timeoutMs: number): Promise<PrivateNetworkStatus | null> {
    const deadline = this.now() + timeoutMs;
    for (;;) {
      const status = await this.dependencies.role.status().catch(() => null);
      if (status?.state === "joined" || this.now() >= deadline) return status;
      await new Promise((resolve) => setTimeout(resolve, Math.min(this.dependencies.pollMs ?? PROVIDER_SWITCH_POLL_MS, Math.max(0, deadline - this.now()))));
    }
  }

  private async kindOfInstalled(id: string): Promise<"routed" | "overlay"> {
    const kind = await this.dependencies.role.kindOf(id);
    if (!kind) throw new ProviderSwitchError("EXTENSION_NOT_INSTALLED", `${id} is not a network provider installed on this node.`);
    return kind;
  }

  /** Whether `id` is a network its owner makes, and whether he still has to (the extension list says both). */
  private async ownerRunFactsOf(id: string): Promise<Readonly<{ ownerRun: boolean; needsSetup: boolean }>> {
    const { extensions } = await this.dependencies.extensions.list({ refreshCatalog: false });
    const item = extensions.find((entry) => entry.id === id);
    const ownerRun = item?.ownerRun === true;
    return Object.freeze({ ownerRun, needsSetup: ownerRun && item?.needsSetup === true });
  }

  private now(): number {
    return this.dependencies.now?.() ?? Date.now();
  }
}

/** What the last status of an owner-run network says about why it is not on. */
const causeOf = (status: PrivateNetworkStatus | null): ProviderSwitchCause => Object.freeze({
  code: status?.problem ?? "notStarted",
  server: status?.server?.name ?? null,
  port: status?.server?.port ?? null,
});
