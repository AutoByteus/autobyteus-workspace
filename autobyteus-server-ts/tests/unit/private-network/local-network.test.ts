import { EventEmitter } from "node:events";
import { createRequire } from "node:module";
import { describe, expect, it, vi } from "vitest";
import { LocalNetworkAnnouncer } from "../../../src/private-network/local-network-announcer.js";
import { LocalNetworkBrowser } from "../../../src/private-network/local-network-browser.js";
import type { Mdns, MdnsFactory, MdnsService } from "../../../src/private-network/local-network-mdns.js";
import { LOCAL_NETWORK_VISIBLE_SETTING, NodeVisibility } from "../../../src/private-network/node-visibility.js";

/**
 * autobyteus-661 contract §4b, REQ-018, AC-013 (design DS-8): the announcement follows "Visible on my local network",
 * and browsing lists the nodes announced as `_autobyteus._tcp` with TXT `id`. autobyteus-944 REQ-011, AC-014: TXT
 * `addresses` carries the node's local addresses as they are now. The multicast network is in memory here; the gated
 * integration test runs the real stack.
 */

const SELF = "srv_self_node_000000000000000000000000";
const OTHER = "srv_node_b_00000000000000000000000000";

type Published = { name: string; type: string; port: number; txt: Record<string, string>; host: string; addresses: string[]; live: boolean };

const announcerOf = (network: ReturnType<typeof memoryNetwork>, addresses: () => readonly string[] = () => ["192.168.2.10"]) =>
  new LocalNetworkAnnouncer({ visibility: { state: async () => ({ privateNetwork: false, localNetwork: true }) }, localNetworkAllowed: async () => true,
    localAddresses: async () => addresses(), ownNodeId: async () => SELF, ownName: async () => "home-mac", port: () => 29695, mdns: network.factory });

/** An in-memory multicast network: what each stack publishes, every other stack's browser sees. */
const memoryNetwork = () => {
  const published: Published[] = [];
  const stacks: Array<{ destroyed: boolean; fail(error: Error): void }> = [];
  const factory: MdnsFactory = (failed) => {
    const stack = { destroyed: false, fail: failed };
    stacks.push(stack);
    const mdns: Mdns = {
      publish: (config) => {
        // The library publishes address records for every interface, a container bridge included.
        const entry: Published = { ...config, txt: { ...config.txt }, host: "home-mac.local", addresses: ["fe80::1", "172.17.0.1"], live: true };
        published.push(entry);
        return { stop: (callback) => { entry.live = false; callback?.(); } };
      },
      find: (config) => ({
        get services(): MdnsService[] { return published.filter((entry) => entry.live && entry.type === config.type); },
        update: vi.fn(), expire: vi.fn(), stop: vi.fn(),
      }),
      destroy: (callback) => { stack.destroyed = true; callback?.(); },
    };
    return mdns;
  };
  return { published, stacks, factory, live: () => published.filter((entry) => entry.live) };
};

const settingsStore = (initial: Record<string, boolean> = {}) => {
  const values = new Map(Object.entries(initial));
  return { getBooleanSetting: (key: string) => values.get(key) ?? null, setBooleanSetting: (key: string, on: boolean) => { values.set(key, on); } };
};

describe("LocalNetworkAnnouncer", () => {
  it("AC-013 announces this node (`_autobyteus._tcp`, its name, port, TXT id) while the switch is on and the node accepts its local network; off withdraws it", async () => {
    const network = memoryNetwork();
    let allowed = true;
    let announcer: LocalNetworkAnnouncer | null = null;
    const visibility = new NodeVisibility({ ownerRunNetworkOn: async () => false, settings: settingsStore(), localNetworkAllowed: async () => allowed, changed: () => void announcer?.sync() });
    announcer = new LocalNetworkAnnouncer({ visibility, localNetworkAllowed: async () => allowed, localAddresses: async () => ["192.168.2.10", "198.51.100.4"],
      ownNodeId: async () => SELF, ownName: async () => "home-mac", port: () => 29695, mdns: network.factory });
    await announcer.sync();
    expect(network.published).toEqual([]);

    await visibility.set({ localNetwork: true });
    await announcer.sync();
    expect(network.live()).toEqual([expect.objectContaining({ name: "home-mac", type: "autobyteus", port: 29695, txt: { id: SELF, addresses: "192.168.2.10,198.51.100.4" } })]);
    await announcer.sync();
    expect(network.published).toHaveLength(1);

    await visibility.set({ localNetwork: false });
    await announcer.sync();
    expect(network.live()).toEqual([]);
    expect(network.stacks.every((stack) => stack.destroyed)).toBe(true);

    // The node stops accepting its local network while the switch stays on: nothing is announced.
    await visibility.set({ localNetwork: true });
    allowed = false;
    await announcer.sync();
    expect(network.live()).toEqual([]);
  });

  it("announces again under a new name or port, shortens a name to one DNS label, and withdraws on close", async () => {
    const network = memoryNetwork();
    let name = "home-mac";
    let port: number | null = null;
    const announcer = new LocalNetworkAnnouncer({ visibility: { state: async () => ({ privateNetwork: false, localNetwork: true }) }, localNetworkAllowed: async () => true,
      localAddresses: async () => ["192.168.2.10"], ownNodeId: async () => SELF, ownName: async () => name, port: () => port, mdns: network.factory });
    await announcer.sync();
    expect(network.published).toEqual([]);
    port = 29695;
    await announcer.sync();
    name = "ä".repeat(40);
    await announcer.sync();
    expect(network.live()).toEqual([expect.objectContaining({ name: "ä".repeat(31), port: 29695 })]);
    port = 29700;
    await announcer.sync();
    expect(network.live().map((entry) => entry.port)).toEqual([29700]);
    await announcer.close();
    expect(network.live()).toEqual([]);
  });

  it("AC-014 announces the addresses the node has now: again after they change, not at all with none, at most 8", async () => {
    const network = memoryNetwork();
    let addresses: string[] = ["192.168.2.10"];
    const announcer = announcerOf(network, () => addresses);
    await announcer.sync();
    await announcer.sync();
    expect(network.published.map((entry) => entry.txt.addresses)).toEqual(["192.168.2.10"]);
    addresses = ["192.168.2.23"];
    await announcer.sync();
    expect(network.live().map((entry) => entry.txt.addresses)).toEqual(["192.168.2.23"]);
    addresses = [];
    await announcer.sync();
    expect(network.live()).toEqual([]);
    addresses = Array.from({ length: 11 }, (_, index) => `192.168.2.${index + 1}`);
    await announcer.sync();
    expect(network.live()[0]!.txt.addresses!.split(",")).toEqual(addresses.slice(0, 8));
  });

  it("a failure of the network stack is reported and leaves the node unannounced; it never throws", async () => {
    const network = memoryNetwork();
    const warn = vi.fn();
    const announcer = new LocalNetworkAnnouncer({ visibility: { state: async () => ({ privateNetwork: false, localNetwork: true }) }, localNetworkAllowed: async () => true,
      localAddresses: async () => ["192.168.2.10"], ownNodeId: async () => SELF, ownName: async () => "home-mac", port: () => 29695, mdns: network.factory, warn });
    await announcer.sync();
    expect(network.live()).toHaveLength(1);
    network.stacks[0]!.fail(Object.assign(new Error("bind EADDRINUSE 0.0.0.0:5353"), { code: "EADDRINUSE" }));
    // The failed stack's announcement is withdrawn and the stack closed.
    await vi.waitFor(() => expect(network.live()).toEqual([]));
    expect(network.stacks[0]!.destroyed).toBe(true);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("EADDRINUSE"));
    const broken = new LocalNetworkAnnouncer({ visibility: { state: async () => ({ privateNetwork: false, localNetwork: true }) }, localNetworkAllowed: async () => true,
      localAddresses: async () => ["192.168.2.10"], ownNodeId: async () => SELF, ownName: async () => "home-mac", port: () => 29695,
      mdns: () => { throw new Error("no multicast here"); }, warn });
    await expect(broken.sync()).resolves.toBeUndefined();
    expect(warn).toHaveBeenLastCalledWith(expect.stringContaining("no multicast here"));
  });
});

describe("LocalNetworkBrowser", () => {
  const service = (overrides: Partial<Published> & { txt?: Record<string, string> }) => ({
    name: "office-pc", type: "autobyteus", port: 29695, txt: { id: OTHER, addresses: "192.168.2.40" }, host: "office-pc.local", addresses: ["172.17.0.1"], live: true, ...overrides });
  const txt = (letter: string, addresses?: string) => ({ id: `srv_node_${letter}_00000000000000000000000000`, ...(addresses === undefined ? {} : { addresses }) });

  it("AC-013 lists each node announced on the local network as name, node ID and the first address it announces; reads strictly", async () => {
    const network = memoryNetwork();
    network.published.push(
      service({}),
      service({ name: "same-node-again", txt: { id: OTHER, addresses: "192.168.2.41" } }),
      service({ name: "no-id", txt: { addresses: "192.168.2.40" } }),
      service({ name: "bad-id", txt: { id: "not-a-node", addresses: "192.168.2.40" } }),
      service({ name: "two-addresses", txt: txt("c", "192.168.2.42,198.51.100.4"), port: 8001 }),
      // Without a valid TXT `addresses`, the library's own address records are not used instead.
      service({ name: "no-addresses", txt: txt("d") }),
      service({ name: "empty", txt: txt("e", "") }),
      service({ name: "not-an-address", txt: txt("f", "192.168.2.43,nonsense") }),
      service({ name: "ipv6", txt: txt("g", "fd00::5") }),
      service({ name: "nine", txt: txt("h", Array(9).fill("192.168.2.44").join(",")) }),
      service({ name: "printer", type: "ipp", txt: txt("i", "192.168.2.45") }),
    );
    const waits: number[] = [];
    const browser = new LocalNetworkBrowser({ mdns: network.factory, wait: async (ms) => { waits.push(ms); } });
    await expect(browser.found()).resolves.toEqual([
      { nodeId: OTHER, name: "office-pc", address: "http://192.168.2.40:29695" },
      { nodeId: "srv_node_c_00000000000000000000000000", name: "two-addresses", address: "http://192.168.2.42:8001" },
    ]);
    network.published[0]!.live = false;
    await expect(browser.found()).resolves.toHaveLength(2);
    // Every look waits the same time.
    expect(waits).toEqual([1_000, 1_000]);
    expect(network.stacks).toHaveLength(1);
    browser.close();
    expect(network.stacks[0]!.destroyed).toBe(true);
  });

  it("AC-014 shows the address a later answer carries, also when the earlier announcement's goodbye was lost", async () => {
    // The library's own browser over a transport in memory: what it keeps of an answer is the thing under test.
    const { Browser } = createRequire(import.meta.url)("bonjour-service/dist/lib/browser.js") as {
      Browser: new (mdns: EventEmitter, options: { type: string }) => Mdns extends { find(config: never): infer B } ? B : never;
    };
    const transport = Object.assign(new EventEmitter(), { query: () => undefined });
    const fqdn = "office-pc._autobyteus._tcp.local";
    const answer = (addresses: string) => transport.emit("response", { additionals: [], answers: [
      { name: "_autobyteus._tcp.local", type: "PTR", ttl: 120, data: fqdn },
      { name: fqdn, type: "SRV", ttl: 120, data: { target: "office-pc.local", port: 29695 } },
      { name: fqdn, type: "TXT", ttl: 120, data: [Buffer.from(`id=${OTHER}`), Buffer.from(`addresses=${addresses}`)] },
      { name: "office-pc.local", type: "A", ttl: 120, data: "192.168.2.40" },
    ] }, {});
    const browser = new LocalNetworkBrowser({ wait: async () => undefined, mdns: () => ({
      publish: () => { throw new Error("not publishing"); }, find: ({ type }) => new Browser(transport, { type }), destroy: () => undefined,
    }) });
    await browser.found();
    answer("192.168.2.40");
    await expect(browser.found()).resolves.toMatchObject([{ address: "http://192.168.2.40:29695" }]);
    // The node moved and announced again; the browser never heard it withdraw the earlier announcement.
    answer("192.168.2.23");
    await expect(browser.found()).resolves.toMatchObject([{ address: "http://192.168.2.23:29695" }]);
    browser.close();
  });

  it("stops browsing when nobody looked for a while; a failure lists nothing and is reported", async () => {
    vi.useFakeTimers();
    try {
      const network = memoryNetwork();
      const browser = new LocalNetworkBrowser({ mdns: network.factory, wait: async () => undefined, idleMs: 1_000 });
      await browser.found();
      vi.advanceTimersByTime(1_001);
      expect(network.stacks[0]!.destroyed).toBe(true);
      await browser.found();
      expect(network.stacks).toHaveLength(2);
      browser.close();
    } finally {
      vi.useRealTimers();
    }
    const warn = vi.fn();
    const broken = new LocalNetworkBrowser({ mdns: () => { throw new Error("no multicast here"); }, wait: async () => undefined, warn });
    await expect(broken.found()).resolves.toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("no multicast here"));
  });
});

describe("NodeVisibility", () => {
  it("REQ-018 tells its listener after each change", async () => {
    const changed = vi.fn();
    const visibility = new NodeVisibility({ ownerRunNetworkOn: async () => false, settings: settingsStore({ [LOCAL_NETWORK_VISIBLE_SETTING]: false }), localNetworkAllowed: async () => true, changed });
    await visibility.set({ localNetwork: true });
    expect(changed).toHaveBeenCalledOnce();
  });
});
