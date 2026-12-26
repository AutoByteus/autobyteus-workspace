import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import { AppDataMigrationRunner } from "../../../src/app-data-migrations/app-data-migration-runner.js";
import type { AppDataMigrationRecordRepositoryLike, AppDataMigrationRecordSnapshot } from "../../../src/app-data-migrations/domain/app-data-migration-types.js";
import {
  EXTENSION_PRIVATE_NETWORK_TAILSCALE_ID_MIGRATION_ID,
  ExtensionPrivateNetworkTailscaleIdMigration,
} from "../../../src/app-data-migrations/migrations/extension-private-network-tailscale-id/extension-private-network-tailscale-id-migration.js";
import { composeExtensions } from "../../../src/compositions/extensions-composition.js";
import { CATALOG_URL, TestCatalogPublisher, TestWeb } from "../../fixtures/extension-packages.js";

/**
 * autobyteus-737 (REQ-011; design-spec SR-003, Data Migration Guideline checklist §3): the Tailscale extension's id moves
 * from `private-network` to `private-network-tailscale`. Synthesized fixtures only (TESTING.md), each in the shape the
 * released build and the released 1.0.0 package leave on a node:
 * - `package/extension.json`: the released 1.0.0 package's own file, byte for byte (RELEASED_MANIFEST; the package copies
 *   the repository's `private-network/extension.json` at autobyteus-extensions `0f3077a`);
 * - `state.json`: the released writer's form (`ExtensionStateStore.update`: one line, then a newline), with another
 *   extension's entry beside it;
 * - `data/`: what the 1.0.0 server part's install leaves in ctx.dir (program/, state/ with the membership,
 *   installation.json, last-machine.json), and `extension.log`;
 * - a staged `package.new/` (an update cut short), a `state.json` key without a folder, a folder without a key.
 */

const RELEASED_MANIFEST = `{
  "id": "private-network",
  "name": "Private Network",
  "description": "Connect your AutoByteus nodes through your Tailscale account. AutoByteus is never opened to the internet. Needs no administrator password; downloads about 30 MB on install.",
  "version": "1.0.0",
  "contractVersion": 1,
  "offeredOn": "every-node",
  "provides": "private-network",
  "platforms": [
    "darwin-arm64",
    "darwin-x64",
    "linux-x64",
    "linux-arm64",
    "win32-x64"
  ],
  "translations": {
    "zh-CN": {
      "name": "私有网络",
      "description": "通过你的 Tailscale 账号连接你的 AutoByteus 节点。AutoByteus 永远不会暴露到互联网。无需管理员密码；安装时下载约 30 MB。"
    }
  }
}
`;
/**
 * A stand-in for the released 1.0.0 server part with its one property that matters here: every path it uses comes from
 * ctx.dir at run time (the released part's `paths(ctx)`; the Solution Designer's probe ran the real 1.0.0 part from the
 * moved folder, `evidence/solution-design/poc-737-contract-result.txt`). Its status reports what it found there.
 */
const RELEASED_SERVER_PART = `
import fs from "node:fs/promises";
import path from "node:path";
const found = async (ctx) => {
  const installation = JSON.parse(await fs.readFile(path.join(ctx.dir, "installation.json"), "utf8"));
  const membership = (await fs.readFile(path.join(ctx.dir, "state", "tailscaled.state"), "utf8")).trim();
  return { ready: true, message: installation.programVersion + " " + installation.binary + " " + membership + " in " + path.basename(path.dirname(ctx.dir)) };
};
export default {
  async install() {},
  async start(ctx) { await found(ctx); },
  async status(ctx) { return found(ctx); },
  async stop() {},
  actions: {},
};
`;
const RELEASED_STATES = { "private-network": { enabled: true }, "voice-input": { enabled: false } };
const OLD = "private-network";
const NEW = "private-network-tailscale";

let appDataDir: string;
const extensions = () => path.join(appDataDir, "extensions");
const folder = (id: string) => path.join(extensions(), id);
const stateFile = () => path.join(extensions(), "state.json");
const run = () => new ExtensionPrivateNetworkTailscaleIdMigration(appDataDir).execute();
const write = async (file: string, text: string, mode = 0o644) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, text, { mode });
};
const writeStates = (states: unknown) => write(stateFile(), `${JSON.stringify(states)}\n`);

/** The released node: the 1.0.0 package installed and on, its membership and program in data/, its log. */
const writeReleasedNode = async (options: { staged?: boolean; states?: unknown } = {}) => {
  const root = folder(OLD);
  await write(path.join(root, "package", "extension.json"), RELEASED_MANIFEST);
  await write(path.join(root, "package", "server", "index.mjs"), RELEASED_SERVER_PART);
  await write(path.join(root, "package", "ui", "index.html"), "<!doctype html><title>Private Network</title>");
  if (options.staged) await write(path.join(root, "package.new", "extension.json"), RELEASED_MANIFEST.replace('"1.0.0"', '"1.0.1"'));
  await write(path.join(root, "data", "program", "autobyteus-network"), "#!/bin/sh\nexit 0\n", 0o755);
  await write(path.join(root, "data", "state", "tailscaled.state"), "synthetic-membership\n", 0o600);
  await write(path.join(root, "data", "installation.json"), `${JSON.stringify({ programVersion: "0.1.0", binary: "autobyteus-network" }, null, 2)}\n`);
  await write(path.join(root, "data", "last-machine.json"), `${JSON.stringify({ name: "mac-mini", ip: "100.64.0.7", account: "alex@example.com" })}\n`);
  await write(path.join(root, "extension.log"), "install: network program 0.1.0 ready\n");
  await writeStates(options.states ?? RELEASED_STATES);
};

/** Every file under a folder with its bytes and mode, to show a move kept them exactly. */
const snapshot = async (root: string): Promise<Record<string, string>> => {
  const out: Record<string, string> = {};
  for (const entry of await fs.readdir(root, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    out[path.relative(root, file)] = `${((await fs.stat(file)).mode & 0o777).toString(8)} ${await fs.readFile(file, "utf8")}`;
  }
  return out;
};
const readJson = async (file: string) => JSON.parse(await fs.readFile(file, "utf8")) as Record<string, unknown>;
const statuses = (result: Awaited<ReturnType<typeof run>>) => result.summary.details.map((detail) => [detail.itemId, detail.status]);

beforeEach(async () => { appDataDir = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-737-extension-id-")); });
afterEach(async () => { await fs.rm(appDataDir, { recursive: true, force: true }); });

describe("ExtensionPrivateNetworkTailscaleIdMigration (20261206_extension_private_network_tailscale_id)", () => {
  it("is registered after the released migrations, before the peer provider migration, runs at startup only and holds nothing back", () => {
    const ids = new AppDataMigrationRegistry().listDefinitions().map((definition) => definition.id);
    expect(ids.slice(ids.indexOf(EXTENSION_PRIVATE_NETWORK_TAILSCALE_ID_MIGRATION_ID), ids.indexOf("20261216_remove_old_model_routing_logs") + 1)).toEqual([EXTENSION_PRIVATE_NETWORK_TAILSCALE_ID_MIGRATION_ID, "20261206_peer_private_network_provider", "20261207_sandboxes_to_computers",
      "20261211_remove_docker_desktop_computers", "20261216_remove_old_model_routing_logs"]);
    const migration = new ExtensionPrivateNetworkTailscaleIdMigration("/unused");
    expect(migration).toMatchObject({ requiredOnStartup: true, executionPolicy: "STARTUP_ONLY" });
    expect((migration as { holdsBackCapabilities?: unknown }).holdsBackCapabilities).toBeUndefined();
    expect((migration as { prerequisiteMigrationIds?: unknown }).prerequisiteMigrationIds).toBeUndefined();
  });

  it("moves the released node's extension: the folder with every byte and mode, only the package id, the on/off entry in place", async () => {
    await writeReleasedNode({ staged: true });
    const before = await snapshot(folder(OLD));
    const result = await run();
    expect(result.status).toBe("SUCCEEDED");
    expect(statuses(result)).toEqual([
      ["extensions/private-network", "MIGRATED"],
      ["extensions/private-network-tailscale/package/extension.json", "MIGRATED"],
      ["extensions/state.json", "MIGRATED"],
    ]);
    expect(await fs.readdir(extensions())).toEqual(expect.arrayContaining([NEW, "state.json"]));
    expect((await fs.readdir(extensions())).sort()).toEqual([NEW, "state.json"]);
    // Every file moved as it was (membership, program with its mode, log, staged package), except the package's id.
    const manifest = path.join("package", "extension.json");
    const after = await snapshot(folder(NEW));
    expect({ ...after, [manifest]: null }).toEqual({ ...before, [manifest]: null });
    expect(await fs.readFile(path.join(folder(NEW), manifest), "utf8")).toBe(RELEASED_MANIFEST.replace('"id": "private-network"', `"id": "${NEW}"`));
    expect(await fs.readFile(stateFile(), "utf8")).toBe(`${JSON.stringify({ [NEW]: { enabled: true }, "voice-input": { enabled: false } })}\n`);
    // No temporary file or backup is left anywhere.
    expect(Object.keys(after).filter((name) => name.includes(".tmp"))).toEqual([]);
    expect((await fs.readdir(path.join(folder(NEW), "package"))).sort()).toEqual(["extension.json", "server", "ui"]);
  });

  it("the current manager reads the moved extension: installed 1.0.0, on, the network's provider, its server part started from the new folder", async () => {
    await writeReleasedNode();
    await run();
    const web = new TestWeb();
    const publisher = new TestCatalogPublisher(web);
    const manager = composeExtensions({
      dataDir: appDataDir, platform: "linux-x64", isDesktopNode: true,
      catalogSource: { url: CATALOG_URL, publicKeyPem: publisher.publicKeyPem }, fetch: web.fetch,
      readUserDesktop: async () => null,
    });
    try {
      const { extensions: items } = await manager.list({ refreshCatalog: false });
      expect(items).toEqual([expect.objectContaining({
        id: NEW, name: "Private Network", state: "installed", installedVersion: "1.0.0", enabled: true, provides: "private-network",
        ready: true, message: `0.1.0 autobyteus-network synthetic-membership in ${NEW}`,
      })]);
      await expect(manager.enabledProvider("private-network")).resolves.toBe(NEW);
    } finally {
      await manager.stopAll();
    }
  });

  it("retries from each partial state: folder moved only, or folder and id; the result equals one complete run", async () => {
    await writeReleasedNode();
    await run();
    const complete = { folder: await snapshot(folder(NEW)), states: await fs.readFile(stateFile(), "utf8") };

    // Cut short after the rename: the package still says private-network, state.json still has its key.
    await fs.rm(appDataDir, { recursive: true, force: true });
    await writeReleasedNode();
    await fs.rename(folder(OLD), folder(NEW));
    const afterRename = await run();
    expect(afterRename.status).toBe("SUCCEEDED");
    expect(statuses(afterRename)).toEqual([
      ["extensions/private-network", "SKIPPED"],
      ["extensions/private-network-tailscale/package/extension.json", "MIGRATED"],
      ["extensions/state.json", "MIGRATED"],
    ]);
    expect({ folder: await snapshot(folder(NEW)), states: await fs.readFile(stateFile(), "utf8") }).toEqual(complete);

    // Cut short after the id: only the state.json key is left to move.
    await writeStates(RELEASED_STATES);
    const afterId = await run();
    expect(afterId.status).toBe("SUCCEEDED");
    expect(statuses(afterId)).toEqual([
      ["extensions/private-network", "SKIPPED"],
      ["extensions/private-network-tailscale/package/extension.json", "SKIPPED"],
      ["extensions/state.json", "MIGRATED"],
    ]);
    expect({ folder: await snapshot(folder(NEW)), states: await fs.readFile(stateFile(), "utf8") }).toEqual(complete);
  });

  it("is idempotent: a second run skips every step and changes no byte", async () => {
    await writeReleasedNode({ staged: true });
    await run();
    const [files, states] = [await snapshot(extensions()), await fs.readFile(stateFile(), "utf8")];
    const again = await run();
    expect(again.status).toBe("SUCCEEDED");
    expect(again.summary).toMatchObject({ migratedCount: 0, failedCount: 0, skippedCount: 3 });
    expect(await snapshot(extensions())).toEqual(files);
    expect(await fs.readFile(stateFile(), "utf8")).toBe(states);
  });

  it("nothing installed: no extensions folder, or a state.json key without a folder, is left as it is", async () => {
    expect(statuses(await run())).toEqual([["extensions/private-network", "SKIPPED"]]);
    await expect(fs.access(extensions())).rejects.toMatchObject({ code: "ENOENT" });

    await writeStates(RELEASED_STATES);
    const keyOnly = await run();
    expect(keyOnly.status).toBe("SUCCEEDED");
    expect(statuses(keyOnly)).toEqual([["extensions/private-network", "SKIPPED"]]);
    expect(await readJson(stateFile())).toEqual(RELEASED_STATES);
  });

  it("a folder without a state.json key (Off), and a node without state.json, move the folder and id and leave the states alone", async () => {
    await writeReleasedNode({ states: { "voice-input": { enabled: true } } });
    const noKey = await run();
    expect(noKey.status).toBe("SUCCEEDED");
    expect(statuses(noKey).at(-1)).toEqual(["extensions/state.json", "SKIPPED"]);
    expect(await readJson(stateFile())).toEqual({ "voice-input": { enabled: true } });

    await fs.rm(appDataDir, { recursive: true, force: true });
    await writeReleasedNode();
    await fs.rm(stateFile());
    const noFile = await run();
    expect(noFile.status).toBe("SUCCEEDED");
    expect(statuses(noFile).at(-1)).toEqual(["extensions/state.json", "SKIPPED"]);
    await expect(fs.access(stateFile())).rejects.toMatchObject({ code: "ENOENT" });
    expect((await readJson(path.join(folder(NEW), "package", "extension.json"))).id).toBe(NEW);
  });

  it("both folders present: both are left as they are, with a warning; nothing else changes", async () => {
    await writeReleasedNode();
    await write(path.join(folder(NEW), "package", "extension.json"), RELEASED_MANIFEST.replace('"id": "private-network"', `"id": "${NEW}"`));
    await writeStates({ ...RELEASED_STATES, [NEW]: { enabled: false } });
    const before = await snapshot(extensions());
    const result = await run();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(result.summary.details).toEqual([expect.objectContaining({ itemId: "extensions/private-network", status: "FAILED",
      message: expect.stringContaining("Remove one of them") })]);
    expect(await snapshot(extensions())).toEqual(before);
  });

  it("an unreadable package, or one with another id, fails the run and leaves the package and state.json as they are; a later start finishes", async () => {
    await writeReleasedNode();
    await write(path.join(folder(OLD), "package", "extension.json"), "{ not json");
    const unreadable = await run();
    expect(unreadable.status).toBe("FAILED");
    expect(statuses(unreadable)).toEqual([
      ["extensions/private-network", "MIGRATED"],
      ["extensions/private-network-tailscale/package/extension.json", "FAILED"],
    ]);
    expect(await fs.readFile(path.join(folder(NEW), "package", "extension.json"), "utf8")).toBe("{ not json");
    expect(await readJson(stateFile())).toEqual(RELEASED_STATES);

    await write(path.join(folder(NEW), "package", "extension.json"), RELEASED_MANIFEST.replace('"id": "private-network"', '"id": "voice-input"'));
    const otherId = await run();
    expect(otherId.status).toBe("FAILED");
    expect(otherId.errorMessage).toContain('"voice-input"');
    expect(await readJson(stateFile())).toEqual(RELEASED_STATES);

    // Once the package is readable again (e.g. reinstalled 1.0.0 files), the next start finishes the move.
    await write(path.join(folder(NEW), "package", "extension.json"), RELEASED_MANIFEST);
    expect((await run()).status).toBe("SUCCEEDED");
    expect(await readJson(stateFile())).toEqual({ [NEW]: { enabled: true }, "voice-input": { enabled: false } });
  });

  it("state.json that is not an object fails that step and is left byte-identical; an entry already under the new id is kept", async () => {
    await writeReleasedNode();
    await write(stateFile(), "[]\n");
    const result = await run();
    expect(result.status).toBe("FAILED");
    expect(statuses(result).at(-1)).toEqual(["extensions/state.json", "FAILED"]);
    expect(await fs.readFile(stateFile(), "utf8")).toBe("[]\n");

    await writeStates({ [OLD]: { enabled: true }, [NEW]: { enabled: false } });
    const both = await run();
    expect(both.status).toBe("SUCCEEDED");
    expect(statuses(both).at(-1)).toEqual(["extensions/state.json", "SKIPPED"]);
    expect(await readJson(stateFile())).toEqual({ [OLD]: { enabled: true }, [NEW]: { enabled: false } });
  });

  it("keeps the files' modes on the rewritten package id and state.json", async () => {
    if (process.platform === "win32") return;
    await writeReleasedNode();
    await fs.chmod(path.join(folder(OLD), "package", "extension.json"), 0o640);
    await fs.chmod(stateFile(), 0o600);
    await run();
    expect((await fs.stat(path.join(folder(NEW), "package", "extension.json"))).mode & 0o777).toBe(0o640);
    expect((await fs.stat(stateFile())).mode & 0o777).toBe(0o600);
  });

  it("through the startup runner: a failed start is retried at the next start, then recorded as succeeded and not run again", async () => {
    const records = new Map<string, AppDataMigrationRecordSnapshot>();
    const save = (input: any): AppDataMigrationRecordSnapshot => {
      const value = { attempts: 1, startedAt: null, completedAt: null, summary: null, errorMessage: null, logPath: null, ...input };
      records.set(input.migrationId, value);
      return value;
    };
    const repository: AppDataMigrationRecordRepositoryLike = {
      getRecord: async (id) => records.get(id) ?? null, listRecords: async () => [...records.values()],
      markRunning: async (input) => save({ ...input, status: "RUNNING" }),
      complete: async (input) => save(input),
      markFailed: async (input) => save({ ...input, status: "FAILED" }),
    };
    const startUp = () => new AppDataMigrationRunner(
      new AppDataMigrationRegistry([new ExtensionPrivateNetworkTailscaleIdMigration(appDataDir)]), repository,
      { logsDir: path.join(appDataDir, "logs") },
    ).runPending();

    await writeReleasedNode();
    await write(stateFile(), "[]\n");
    expect(await startUp()).toEqual([expect.objectContaining({ migrationId: EXTENSION_PRIVATE_NETWORK_TAILSCALE_ID_MIGRATION_ID, status: "FAILED", recoveryAction: "RESTART_TO_RETRY" })]);
    await writeStates(RELEASED_STATES);
    expect(await startUp()).toEqual([expect.objectContaining({ status: "SUCCEEDED" })]);
    expect(await readJson(stateFile())).toEqual({ [NEW]: { enabled: true }, "voice-input": { enabled: false } });
    // Recorded: a later start does not run it, even on data an older app wrote again.
    await writeStates(RELEASED_STATES);
    expect(await startUp()).toEqual([expect.objectContaining({ status: "SUCCEEDED" })]);
    expect(await readJson(stateFile())).toEqual(RELEASED_STATES);
  });
});
