import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PeerStore } from "../../../../src/remote-collaboration/settings/peer-store.js";

/** autobyteus-661 contract §1: peers.json read tolerantly (known fields), written exactly, mode 0600. */
describe("PeerStore (peers.json)", () => {
  let dataDir: string;
  let store: PeerStore;
  const addedAt = "2026-11-08T10:00:00.000Z";

  beforeEach(async () => {
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "peer-store-"));
    store = new PeerStore({ getAppDataDir: () => dataDir });
    await fs.mkdir(path.join(dataDir, "remote-collaboration"), { recursive: true });
  });

  afterEach(async () => {
    await fs.rm(dataDir, { recursive: true, force: true });
  });

  it("NAS-23 reads a migrated row (no key) and a current row; unknown fields are dropped and absent ones written as null", async () => {
    await fs.writeFile(store.filePath(), JSON.stringify({ peers: [
      { nodeId: "srv_legacy", name: "legacy", address: "http://127.0.0.1:9", addedAt, computer: true },
      { nodeId: "srv_paired", name: "paired", publicKey: "MCowBQYDK2VwAyEA", address: "http://127.0.0.1:9", machine: null, account: null,
        relation: "teammate", addedAt, note: "left by a newer build" },
    ] }));

    const peers = await store.read();
    expect(peers.map((peer) => [peer.publicKey, peer.relation, peer.computer])).toEqual([[null, null, true], ["MCowBQYDK2VwAyEA", "teammate", false]]);

    await store.write(peers);
    expect(JSON.parse(await fs.readFile(store.filePath(), "utf8"))).toEqual({ peers: [
      { nodeId: "srv_legacy", name: "legacy", publicKey: null, address: "http://127.0.0.1:9", machine: null, account: null, provider: null, relation: null, computer: true, addedAt },
      { nodeId: "srv_paired", name: "paired", publicKey: "MCowBQYDK2VwAyEA", address: "http://127.0.0.1:9", machine: null, account: null, provider: null, relation: "teammate", addedAt },
    ] });
    if (process.platform !== "win32") expect((await fs.stat(store.filePath())).mode & 0o777).toBe(0o600);
  });

  it("reads only the current shape: a released row (baseUrl, peerSecret) is not read, and an unknown relation is refused", async () => {
    await fs.writeFile(store.filePath(), JSON.stringify({ peers: [
      { nodeId: "srv_old", name: "old", baseUrl: "http://127.0.0.1:9", addedAt, peerSecret: "s" }] }));
    await expect(store.read()).rejects.toThrow("address");
    await fs.writeFile(store.filePath(), JSON.stringify({ peers: [
      { nodeId: "srv_x", name: "x", address: "http://127.0.0.1:9", addedAt, relation: "admin" }] }));
    await expect(store.read()).rejects.toThrow("relation");
  });

  it("AC-013 (autobyteus-737): a row with a machine and no provider is left out with a warning, and kept exactly on write until the migration converts it", async () => {
    const unconverted = { nodeId: "srv_ts", name: "mac-mini", publicKey: "MCowBQYDK2VwAyEAts", address: "http://100.64.0.9:8000",
      machine: "nXyZ123CNTRL", account: "alex@example.com", relation: "own", addedAt };
    const converted = { ...unconverted, nodeId: "srv_ts2", name: "linux-box", provider: "private-network-tailscale" };
    const plain = { nodeId: "srv_lan", name: "lan", publicKey: null, address: "http://192.168.2.21:29695", machine: null, account: null,
      provider: null, relation: "teammate", addedAt };
    await fs.writeFile(store.filePath(), JSON.stringify({ peers: [unconverted, converted, plain] }));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const peers = await store.read();
      expect(peers.map((peer) => [peer.nodeId, peer.provider])).toEqual([["srv_ts2", "private-network-tailscale"], ["srv_lan", null]]);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("PEERS_WITHOUT_PROVIDER: 1 peer(s)"));
      await store.read();
      expect(warn).toHaveBeenCalledTimes(1);

      // A write (a rename here) keeps the left-out row exactly as it was read.
      await store.write(peers.map((peer) => (peer.nodeId === "srv_lan" ? { ...peer, name: "lan-2" } : peer)));
      const written = JSON.parse(await fs.readFile(store.filePath(), "utf8")) as { peers: Record<string, unknown>[] };
      expect(written.peers.map((row) => row.name)).toEqual(["linux-box", "lan-2", "mac-mini"]);
      expect(written.peers[2]).toEqual(unconverted);
      expect(Object.keys(written.peers[0]!)).toEqual(["nodeId", "name", "publicKey", "address", "machine", "account", "provider", "relation", "addedAt"]);

      // Pairing that node again under its node ID replaces the left-out row.
      await store.write([...await store.read(), { ...converted, nodeId: "srv_ts", name: "mac-mini", relation: "own", computer: false }]);
      const repaired = JSON.parse(await fs.readFile(store.filePath(), "utf8")) as { peers: Record<string, unknown>[] };
      expect(repaired.peers.map((row) => [row.nodeId, row.provider])).toEqual([
        ["srv_ts2", "private-network-tailscale"], ["srv_lan", null], ["srv_ts", "private-network-tailscale"]]);
    } finally {
      warn.mockRestore();
    }
  });

  it("a missing file has no peers", async () => {
    await expect(store.read()).resolves.toEqual([]);
  });
});
