import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import { AppDataMigrationRunner } from "../../../src/app-data-migrations/app-data-migration-runner.js";
import type { AppDataMigrationRecordRepositoryLike, AppDataMigrationRecordSnapshot } from "../../../src/app-data-migrations/domain/app-data-migration-types.js";
import {
  PEER_PRIVATE_NETWORK_PROVIDER_MIGRATION_ID,
  PeerPrivateNetworkProviderMigration,
} from "../../../src/app-data-migrations/migrations/peer-private-network-provider/peer-private-network-provider-migration.js";
import { PeerStore } from "../../../src/remote-collaboration/settings/peer-store.js";

/**
 * autobyteus-737 (REQ-012, AC-013; design-spec SR-003, Data Migration Guideline checklist §3): every `peers.json` row
 * paired over the private network names its provider. Synthesized fixtures only (TESTING.md), each the released writer's
 * exact output (`PeerStore.write` from autobyteus-661 through v1.5.15: two-space JSON, mode 0600, the fields in `toRow`'s
 * order, `sandbox` only when set). Shape inventory → fixture:
 * - (a) a pair made before node keys, as `20261201_peers_to_node_keys` left it (no publicKey, machine, account,
 *   relation): BEFORE_KEYS_ROW, and its sandbox variant BEFORE_KEYS_SANDBOX_ROW;
 * - (b) paired by plain address (`machine: null`): PLAIN_ROW;
 * - (c) paired over the private network (`machine` + `account`): NETWORK_ROW;
 * - (d) a sandbox paired over the private network: NETWORK_SANDBOX_ROW.
 */

const ADDED = "2026-12-01T10:00:00.000Z";
const id = (label: string) => `srv_${label}_${"0".repeat(36 - label.length)}`;
const BEFORE_KEYS_ROW = { nodeId: id("old"), name: "old-peer", address: "http://192.168.2.20:29695", addedAt: "2026-10-01T10:00:00.000Z" };
const BEFORE_KEYS_SANDBOX_ROW = { nodeId: id("oldsbx"), name: "sbx_0a1b2c3d4e", address: "http://127.0.0.1:47581", addedAt: "2026-10-01T10:00:00.000Z", sandbox: true };
const PLAIN_ROW = { nodeId: id("lan"), name: "lan-peer", publicKey: "MCowBQYDK2VwAyEAlan", address: "http://192.168.2.21:29695",
  machine: null, account: null, relation: "teammate", addedAt: ADDED };
const NETWORK_ROW = { nodeId: id("ts"), name: "mac-mini", publicKey: "MCowBQYDK2VwAyEAts", address: "http://100.64.0.9:8000",
  machine: "nXyZ123CNTRL", account: "alex@example.com", relation: "own", addedAt: ADDED };
const NETWORK_SANDBOX_ROW = { nodeId: id("tssbx"), name: "sbx_9f8e7d6c5b", publicKey: "MCowBQYDK2VwAyEAsbx", address: "http://100.64.0.10:8000",
  machine: "nAbC456CNTRL", account: "alex@example.com", relation: "own", sandbox: true, addedAt: ADDED };
const PROVIDER = "private-network-tailscale";
/** The row with `provider` where the current store writes it: right after `account`. */
const withProvider = ({ nodeId, name, publicKey, address, machine, account, ...rest }: typeof NETWORK_ROW & { sandbox?: boolean }) =>
  ({ nodeId, name, publicKey, address, machine, account, provider: PROVIDER, ...rest });

let appDataDir: string;
const peersFile = () => path.join(appDataDir, "remote-collaboration", "peers.json");
const writeReleasedPeers = async (rows: unknown[], raw?: string, mode = 0o600) => {
  await fs.mkdir(path.dirname(peersFile()), { recursive: true });
  await fs.writeFile(peersFile(), raw ?? `${JSON.stringify({ peers: rows }, null, 2)}\n`, { mode });
};
const run = () => new PeerPrivateNetworkProviderMigration(appDataDir).execute();
const readPeers = async () => JSON.parse(await fs.readFile(peersFile(), "utf8")) as { peers: Record<string, unknown>[] };

beforeEach(async () => { appDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-737-peer-provider-")); });
afterEach(async () => { await fs.rm(appDataDir, { recursive: true, force: true }); });

describe("PeerPrivateNetworkProviderMigration (20261206_peer_private_network_provider)", () => {
  it("is registered after every released migration, runs at startup only and holds nothing back", () => {
    const definitions = new AppDataMigrationRegistry().listDefinitions();
    const index = definitions.findIndex(({ id }) => id === PEER_PRIVATE_NETWORK_PROVIDER_MIGRATION_ID);
    expect(definitions[index]).toBeInstanceOf(PeerPrivateNetworkProviderMigration);
    expect(definitions.slice(index + 1, index + 4).map((definition) => definition.id)).toEqual(["20261207_sandboxes_to_computers", "20261211_remove_docker_desktop_computers", "20261216_remove_old_model_routing_logs"]);
    const migration = new PeerPrivateNetworkProviderMigration("/unused");
    expect(migration).toMatchObject({ id: PEER_PRIVATE_NETWORK_PROVIDER_MIGRATION_ID, requiredOnStartup: true, executionPolicy: "STARTUP_ONLY" });
    expect((migration as { holdsBackCapabilities?: unknown }).holdsBackCapabilities).toBeUndefined();
  });

  it("AC-013: only the rows paired over the private network gain the provider, after account; every other row is unchanged; mode 0600 kept", async () => {
    const rows = [BEFORE_KEYS_ROW, BEFORE_KEYS_SANDBOX_ROW, PLAIN_ROW, NETWORK_ROW, NETWORK_SANDBOX_ROW];
    await writeReleasedPeers(rows);
    const result = await run();
    expect(result.status).toBe("SUCCEEDED");
    expect(result.summary.details).toEqual([expect.objectContaining({ itemId: "remote-collaboration/peers", status: "MIGRATED",
      message: expect.stringContaining("2 peer(s)") })]);
    const text = await fs.readFile(peersFile(), "utf8");
    expect(text).toBe(`${JSON.stringify({ peers: [BEFORE_KEYS_ROW, BEFORE_KEYS_SANDBOX_ROW, PLAIN_ROW,
      withProvider(NETWORK_ROW), withProvider(NETWORK_SANDBOX_ROW)] }, null, 2)}\n`);
    expect(Object.keys((await readPeers()).peers[3]!)).toEqual(
      ["nodeId", "name", "publicKey", "address", "machine", "account", "provider", "relation", "addedAt"]);
    if (process.platform !== "win32") expect((await fs.stat(peersFile())).mode & 0o777).toBe(0o600);
    expect(await fs.readdir(path.dirname(peersFile()))).toEqual(["peers.json"]);
  });

  it("the current store reads every converted row: the provider with its machine, none for the others", async () => {
    await writeReleasedPeers([BEFORE_KEYS_ROW, PLAIN_ROW, NETWORK_ROW, NETWORK_SANDBOX_ROW]);
    await run();
    const peers = await new PeerStore({ getAppDataDir: () => appDataDir }).read();
    // The sandbox mark is not read any more: 20261207_sandboxes_to_computers removes such rows (autobyteus-739).
    expect(peers.map((peer) => [peer.name, peer.provider, peer.machine])).toEqual([
      ["old-peer", null, null],
      ["lan-peer", null, null],
      ["mac-mini", PROVIDER, "nXyZ123CNTRL"],
      ["sbx_9f8e7d6c5b", PROVIDER, "nAbC456CNTRL"],
    ]);
  });

  it("is idempotent: a second run skips and changes no byte; a file with nothing to convert is not rewritten", async () => {
    await writeReleasedPeers([PLAIN_ROW, NETWORK_ROW]);
    await run();
    const converted = await fs.readFile(peersFile(), "utf8");
    const again = await run();
    expect(again).toMatchObject({ status: "SUCCEEDED", summary: { migratedCount: 0, skippedCount: 1 } });
    expect(await fs.readFile(peersFile(), "utf8")).toBe(converted);

    // Only rows without a machine, written by the released writer in another layout: left byte for byte.
    const raw = `{"peers":[${JSON.stringify(BEFORE_KEYS_ROW)},${JSON.stringify(PLAIN_ROW)}]}`;
    await writeReleasedPeers([], raw);
    expect((await run()).summary.details[0]).toMatchObject({ status: "SKIPPED" });
    expect(await fs.readFile(peersFile(), "utf8")).toBe(raw);
  });

  it("keeps a row that already names a provider, and fills one that names null", async () => {
    const named = { ...withProvider(NETWORK_ROW), provider: "private-network-wireguard" };
    const nulled = { ...withProvider(NETWORK_SANDBOX_ROW), provider: null };
    await writeReleasedPeers([named, nulled]);
    await expect(run()).resolves.toMatchObject({ status: "SUCCEEDED" });
    expect((await readPeers()).peers).toEqual([named, withProvider(NETWORK_SANDBOX_ROW)]);
  });

  it("no peers file: nothing to do, no file made", async () => {
    await expect(run()).resolves.toMatchObject({ status: "SUCCEEDED", summary: { skippedCount: 1 } });
    await expect(fs.access(peersFile())).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("a file that is not JSON, or has no peers list, fails and is left byte-identical", async () => {
    for (const raw of ["{ not json", "{\"peers\": {}}\n", "[]\n", "null\n"]) {
      await writeReleasedPeers([], raw);
      const result = await run();
      expect(result.status).toBe("FAILED");
      expect(result.errorMessage).toContain("left as it is");
      expect(await fs.readFile(peersFile(), "utf8")).toBe(raw);
    }
  });

  it("through the startup runner: a failed start is retried at the next one; once succeeded it is not run again", async () => {
    const records = new Map<string, AppDataMigrationRecordSnapshot>();
    const save = (input: any): AppDataMigrationRecordSnapshot => {
      const value = { attempts: 1, startedAt: null, completedAt: null, summary: null, errorMessage: null, logPath: null, ...input };
      records.set(input.migrationId, value);
      return value;
    };
    const repository: AppDataMigrationRecordRepositoryLike = {
      getRecord: async (migrationId) => records.get(migrationId) ?? null, listRecords: async () => [...records.values()],
      markRunning: async (input) => save({ ...input, status: "RUNNING" }),
      complete: async (input) => save(input),
      markFailed: async (input) => save({ ...input, status: "FAILED" }),
    };
    const startUp = () => new AppDataMigrationRunner(
      new AppDataMigrationRegistry([new PeerPrivateNetworkProviderMigration(appDataDir)]), repository,
      { logsDir: path.join(appDataDir, "logs") },
    ).runPending();

    await writeReleasedPeers([], "{ not json");
    expect(await startUp()).toEqual([expect.objectContaining({ migrationId: PEER_PRIVATE_NETWORK_PROVIDER_MIGRATION_ID, status: "FAILED",
      recoveryAction: "RESTART_TO_RETRY" })]);
    await writeReleasedPeers([NETWORK_ROW]);
    expect(await startUp()).toEqual([expect.objectContaining({ status: "SUCCEEDED" })]);
    expect((await readPeers()).peers).toEqual([withProvider(NETWORK_ROW)]);
    await writeReleasedPeers([NETWORK_ROW]);
    expect(await startUp()).toEqual([expect.objectContaining({ status: "SUCCEEDED" })]);
    expect((await readPeers()).peers).toEqual([NETWORK_ROW]);
  });

  it("no other migration writes peers.json rows with a machine, or the Tailscale extension's files (CR-461-074: earlier migrations classified)", async () => {
    // Every migration source that names peers.json or the extensions folder, and why it needs no follow-up here.
    const root = fileURLToPath(new URL("../../../src/app-data-migrations/", import.meta.url));
    const sources = (await fs.readdir(root, { recursive: true }))
      .filter((name) => name.endsWith(".ts"))
      .filter((name) => !name.startsWith(path.join("migrations", "peer-private-network-provider"))
        && !name.startsWith(path.join("migrations", "extension-private-network-tailscale-id")));
    const naming = async (pattern: RegExp) => (await Promise.all(sources.map(async (name) =>
      pattern.test(await fs.readFile(path.join(root, name), "utf8")) ? name : null))).filter(Boolean).sort();
    expect(await naming(/peers\.json/)).toEqual([
      "app-data-migration-registry.ts", // comments
      path.join("frozen", "released-peers-file.ts"), // 20261201_peers_to_node_keys' reader: rows without a machine
      path.join("migrations", "peers-to-node-keys", "peers-to-node-keys-migration.ts"), // writes rows without a machine
      // autobyteus-739, after this one: removes sandbox rows and keeps every other row as it was serialized.
      path.join("migrations", "sandboxes-to-computers", "frozen", "released-sandbox-data.ts"),
      path.join("migrations", "sandboxes-to-computers", "sandboxes-to-computers-migration.ts"),
    ]);
    expect(await naming(/["']extensions["']|extensions\//)).toEqual([
      "app-data-migration-registry.ts", // remove_external_messaging_data's retired extensions/messaging-gateway/, and comments
    ]);
    const peersToNodeKeys = await fs.readFile(path.join(root, "migrations", "peers-to-node-keys", "peers-to-node-keys-migration.ts"), "utf8");
    expect(peersToNodeKeys).not.toMatch(/\bmachine\b/);
  });
});
