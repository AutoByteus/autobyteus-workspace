import type { FoundOnLocalNetwork } from "./found-nodes.js";
import { announcedAddresses, ANNOUNCED_NODE_ID, createBonjourMdns, LOCAL_NETWORK_SERVICE_TYPE, type Mdns, type MdnsBrowser, type MdnsFactory, type MdnsService } from "./local-network-mdns.js";

/** A look asks the network and waits this long for answers; the app looks several times (autobyteus-944). */
export const LOCAL_BROWSE_WAIT_MS = 1_000;
/** Browsing stops after this long without a look (the Nodes tab closed). */
export const LOCAL_BROWSE_IDLE_MS = 10 * 60 * 1000;
const NAME_MAX = 128;

/** A found service read strictly: a node ID in TXT `id`, a name, a port and the node's addresses; otherwise not an entry. */
const entryOf = (service: MdnsService): FoundOnLocalNetwork | null => {
  const id = (service.txt as { id?: unknown } | undefined)?.id;
  const name = typeof service.name === "string" ? service.name.trim() : "";
  if (typeof id !== "string" || !ANNOUNCED_NODE_ID.test(id) || !name || name.length > NAME_MAX) return null;
  if (!Number.isInteger(service.port) || service.port < 1 || service.port > 65535) return null;
  const [address] = announcedAddresses(service.txt);
  return address ? Object.freeze({ nodeId: id, name, address: `http://${address}:${service.port}` }) : null;
};

/**
 * "Found on your local network" (autobyteus-661 contract §4b, REQ-018; design DS-8): browses `_autobyteus._tcp` while
 * the Nodes tab looks, and lists each node announced there once, as "<name> at <address>" with its node ID (TXT `id`)
 * and the first address it announces (TXT `addresses`). The first look starts browsing; a later one asks again; each
 * waits for answers, and nodes already known stay listed. Browsing stops when nobody looked for a while. A failure of
 * the network stack lists nothing (it never stops the node). `FoundNodes` leaves out this node and its peers.
 */
export class LocalNetworkBrowser {
  private browsing: Readonly<{ mdns: Mdns; browser: MdnsBrowser }> | null = null;
  private idleTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(private readonly dependencies: Readonly<{
    mdns?: MdnsFactory;
    wait?(ms: number): Promise<void>;
    idleMs?: number;
    /** The DNS-SD type browsed; `_autobyteus._tcp` unless a test uses its own. */
    serviceType?: string;
    warn?(message: string): void;
  }> = {}) {}

  async found(): Promise<readonly FoundOnLocalNetwork[]> {
    const wait = this.dependencies.wait ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
    if (this.browsing) this.browsing.browser.update();
    else if (!this.start()) return [];
    await wait(LOCAL_BROWSE_WAIT_MS);
    this.keepBrowsing();
    const browsing = this.browsing as { browser: MdnsBrowser } | null;
    if (!browsing) return [];
    browsing.browser.expire();
    const seen = new Set<string>();
    return Object.freeze(browsing.browser.services.flatMap((service) => {
      const entry = entryOf(service);
      if (!entry || seen.has(entry.nodeId)) return [];
      seen.add(entry.nodeId);
      return [entry];
    }));
  }

  /** Stops browsing (the server closes). */
  close(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = null;
    const browsing = this.browsing;
    this.browsing = null;
    if (!browsing) return;
    try { browsing.browser.stop(); } catch { /* already stopped */ }
    browsing.mdns.destroy();
  }

  private start(): boolean {
    let mdns: Mdns | null = null;
    try {
      mdns = (this.dependencies.mdns ?? createBonjourMdns)((error) => {
        this.warn(`This node could not look for nodes on the local network: ${error.message}`);
        if (this.browsing?.mdns === mdns) this.close();
      });
      this.browsing = Object.freeze({ mdns, browser: mdns.find({ type: this.dependencies.serviceType ?? LOCAL_NETWORK_SERVICE_TYPE }) });
      return true;
    } catch (error) {
      mdns?.destroy();
      this.warn(`This node could not look for nodes on the local network: ${error instanceof Error ? error.message : String(error)}`);
      return false;
    }
  }

  private keepBrowsing(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    if (!this.browsing) return;
    this.idleTimer = setTimeout(() => this.close(), this.dependencies.idleMs ?? LOCAL_BROWSE_IDLE_MS);
    this.idleTimer.unref?.();
  }

  private warn(message: string): void {
    (this.dependencies.warn ?? ((text: string) => console.warn(text)))(message);
  }
}
