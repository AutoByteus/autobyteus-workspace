/** "Visible on my private network" (contract §1 `visible`). Absent means off. */
export const PRIVATE_NETWORK_VISIBLE_SETTING = "PRIVATE_NETWORK_VISIBLE";
/**
 * The same switch while the provider on is one whose network the owner makes (autobyteus-945, `ownerRun`): only devices
 * he added are on it, so absent means on.
 */
export const OWNER_RUN_NETWORK_VISIBLE_SETTING = "OWNER_RUN_NETWORK_VISIBLE";
/** "Visible on my local network" (contract §1 `visibleOnLocalNetwork`, D-6). Absent means off. */
export const LOCAL_NETWORK_VISIBLE_SETTING = "LOCAL_NETWORK_VISIBLE";

export class NodeVisibilityError extends Error {
  constructor(readonly code: "LOCAL_NETWORK_NOT_ALLOWED", message: string) {
    super(message);
    this.name = "NodeVisibilityError";
  }
}

export type NodeVisibilityState = Readonly<{ privateNetwork: boolean; localNetwork: boolean }>;

/** The two settings NodeVisibility reads and writes (the server settings service provides them). */
type VisibilitySettings = Readonly<{
  getBooleanSetting(key: string): boolean | null;
  setBooleanSetting(key: string, enabled: boolean): void;
}>;

/**
 * Whether other nodes may find this node (autobyteus-661 contract §1, §4, §4b; REQ-005, REQ-018): two owner
 * switches in `<data>/.env`. Turning the local one on needs this node to accept connections from its local network
 * (the existing allowed-local-network setting): a node that is found must also be reachable there.
 *
 * The private network's switch has two stored values, and the provider on decides which one it is (autobyteus-945): a
 * network the owner runs has its own, on by default; any other shares one, off by default. The defaults live here only.
 */
export class NodeVisibility {
  constructor(private readonly dependencies: Readonly<{
    settings: VisibilitySettings;
    /** Whether this node accepts connections from the local network it is on now. */
    localNetworkAllowed(): Promise<boolean>;
    /** Whether the network provider that is on is one whose network the owner makes (`ownerRun`). */
    ownerRunNetworkOn(): Promise<boolean>;
    /** Told after every change (the local network announcement follows the switch). */
    changed?(): void;
  }>) {}

  async state(): Promise<NodeVisibilityState> {
    const ownerRun = await this.dependencies.ownerRunNetworkOn().catch(() => false);
    return Object.freeze({
      privateNetwork: ownerRun
        ? this.dependencies.settings.getBooleanSetting(OWNER_RUN_NETWORK_VISIBLE_SETTING) !== false
        : this.dependencies.settings.getBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING) === true,
      localNetwork: this.dependencies.settings.getBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING) === true,
    });
  }

  async set(change: Readonly<{ privateNetwork?: boolean | null; localNetwork?: boolean | null }>): Promise<NodeVisibilityState> {
    if (change.localNetwork === true && !await this.dependencies.localNetworkAllowed()) {
      throw new NodeVisibilityError("LOCAL_NETWORK_NOT_ALLOWED",
        "To be visible on the local network, this node must accept connections from this local network first.");
    }
    if (typeof change.privateNetwork === "boolean") {
      const key = await this.dependencies.ownerRunNetworkOn() ? OWNER_RUN_NETWORK_VISIBLE_SETTING : PRIVATE_NETWORK_VISIBLE_SETTING;
      this.dependencies.settings.setBooleanSetting(key, change.privateNetwork);
    }
    if (typeof change.localNetwork === "boolean") this.dependencies.settings.setBooleanSetting(LOCAL_NETWORK_VISIBLE_SETTING, change.localNetwork);
    this.dependencies.changed?.();
    return this.state();
  }

  /** The shared private network's switch back to its default, off: after a provider switch, or a routed provider's removal. */
  resetShared(): void {
    this.dependencies.settings.setBooleanSetting(PRIVATE_NETWORK_VISIBLE_SETTING, false);
    this.dependencies.changed?.();
  }

  /** The owner-run network's switch back to its default, on: after that provider's removal. */
  resetOwn(): void {
    this.dependencies.settings.setBooleanSetting(OWNER_RUN_NETWORK_VISIBLE_SETTING, true);
    this.dependencies.changed?.();
  }
}
