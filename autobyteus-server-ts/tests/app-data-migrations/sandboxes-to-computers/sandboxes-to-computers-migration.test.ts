/**
 * autobyteus-739 `20261207_sandboxes_to_computers` (data-contract §3.4, design Migration Plan and its fixtures). Docker
 * is a fake `docker` command script whose behavior a state file sets: up (lists the labelled containers, removes any),
 * down (refuses), hanging (never answers) or absent (the command does not exist).
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import {
  SANDBOXES_TO_COMPUTERS_MIGRATION_ID,
  SandboxesToComputersMigration,
} from "../../../src/app-data-migrations/migrations/sandboxes-to-computers/sandboxes-to-computers-migration.js";

const HOST = "srv_host_0123456789abcdefghijklmnopqrstuv";
const ADDED = "2026-12-01T10:00:00.000Z";
const SBX_A = "sbx_0a1b2c3d4e";
const SBX_B = "sbx_9f8e7d6c5b";
const SBX_LABELLED = "sbx_1111111111";

let root = "";
let appDataDir = "";
let dockerDir = "";
const at = (...parts: string[]) => path.join(appDataDir, ...parts);
const docker = () => path.join(dockerDir, "docker");
const calls = async () => (await fs.readFile(path.join(dockerDir, "calls.log"), "utf8").catch(() => "")).trim().split("\n").filter(Boolean);

/** The fake Docker: `state` is up | down | hang; `labelled` lists the containers `ps` finds; `calls.log` records every call. */
const fakeDocker = async (state: "up" | "down" | "hang", labelled: readonly string[] = []) => {
  await fs.writeFile(path.join(dockerDir, "state"), state);
  await fs.writeFile(path.join(dockerDir, "labelled"), labelled.map((id) => `${id}\n`).join(""));
};

const run = (options: { platform?: NodeJS.Platform; dockerCommand?: string } = {}) => new SandboxesToComputersMigration({
  appDataDir,
  dockerCommand: options.dockerCommand ?? docker(),
  platform: options.platform ?? "darwin",
  dockerTimeouts: { listMs: 1_000, removeMs: 1_000 },
}).execute();

const writeFile = async (relative: string, content: string, mode = 0o600) => {
  await fs.mkdir(path.dirname(at(relative)), { recursive: true });
  await fs.writeFile(at(relative), content, { mode });
};
const sandboxRow = (sandboxId: string) => ({ sandboxId, nodeId: `srv_${sandboxId}`, image: "autobyteus/autobyteus-server:1.5.15-beta.7",
  workspaceFolder: at("sandboxes", sandboxId, "workspace"), runMemoryFolder: at("sandboxes", sandboxId, "run-memory"), hostPort: 47_581,
  createdAt: ADDED, expiresAt: ADDED, createdByRunId: "run-1", state: "ready" });
const writeRecords = (...ids: string[]) => writeFile("sandboxes/sandboxes.json", `${JSON.stringify({ sandboxes: ids.map(sandboxRow) }, null, 2)}\n`);
const PLAIN_PEER = { nodeId: "srv_lan", name: "lan-peer", publicKey: "MCowBQYDK2VwAyEAlan", address: "http://192.168.2.21:29695",
  machine: null, account: null, relation: "teammate", addedAt: ADDED };
const NETWORK_PEER = { nodeId: "srv_ts", name: "mac-mini", publicKey: "MCowBQYDK2VwAyEAts", address: "http://100.64.0.9:8000",
  machine: "nXyZ123CNTRL", account: "alex@example.com", provider: "private-network-tailscale", relation: "own", addedAt: ADDED };
const SANDBOX_PEER = { nodeId: `srv_${SBX_A}`, name: SBX_A, publicKey: "MCowBQYDK2VwAyEAsbx", address: "http://127.0.0.1:47581",
  machine: null, account: null, relation: "own", sandbox: true, addedAt: ADDED };
const writePeers = (rows: unknown[]) => writeFile("remote-collaboration/peers.json", `${JSON.stringify({ peers: rows }, null, 2)}\n`);
const detailOf = (result: Awaited<ReturnType<typeof run>>, itemId: string) => result.summary.details.find((detail) => detail.itemId === itemId)!;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-739-sandboxes-"));
  appDataDir = path.join(root, "data");
  dockerDir = path.join(root, "bin");
  await fs.mkdir(dockerDir, { recursive: true });
  await writeFile("remote-access/node-identity.json", JSON.stringify({ nodeId: HOST, createdAt: ADDED }));
  await fs.writeFile(docker(), [
    "#!/bin/bash",
    `dir="${dockerDir}"`,
    'echo "$*" >> "$dir/calls.log"',
    'state=$(cat "$dir/state")',
    'if [[ "$state" == "hang" ]]; then sleep 5; exit 0; fi',
    'if [[ "$state" == "down" ]]; then echo "Cannot connect to the Docker daemon" >&2; exit 1; fi',
    'if [[ "$1" == "ps" ]]; then cat "$dir/labelled"; exit 0; fi',
    'exit 0',
  ].join("\n"), { mode: 0o755 });
  await fakeDocker("up");
});
afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

describe("SandboxesToComputersMigration (20261207_sandboxes_to_computers)", () => {
  it("is registered after its prerequisite; startup only; holds nothing back", () => {
    const definitions = new AppDataMigrationRegistry().listDefinitions();
    const index = definitions.findIndex((definition) => definition.id === SANDBOXES_TO_COMPUTERS_MIGRATION_ID);
    expect(index).toBeGreaterThan(definitions.findIndex((definition) => definition.id === "20261206_peer_private_network_provider"));
    expect(definitions[index]).toBeInstanceOf(SandboxesToComputersMigration);
    expect(definitions[index]).toMatchObject({
      id: SANDBOXES_TO_COMPUTERS_MIGRATION_ID, requiredOnStartup: true, executionPolicy: "STARTUP_ONLY",
      prerequisiteMigrationIds: ["20261206_peer_private_network_provider"], holdsBackCapabilities: [],
    });
  });

  it("no sandbox data: SUCCEEDED, every item skipped, Docker never called", async () => {
    await writePeers([PLAIN_PEER]);
    const result = await run();
    expect(result.status).toBe("SUCCEEDED");
    expect(result.summary.details.map((detail) => [detail.itemId, detail.status])).toEqual([
      ["containers", "SKIPPED"], ["records", "SKIPPED"], ["peers", "SKIPPED"], ["folders", "SKIPPED"], ["setting", "SKIPPED"]]);
    expect(await calls()).toEqual([]);
  });

  it("records with 2 rows: their containers and a labelled one removed, the records file gone, folders moved with their files", async () => {
    await writeRecords(SBX_A, SBX_B);
    await writeFile(`sandboxes/${SBX_A}/workspace/result.md`, "done");
    await writeFile(`sandboxes/${SBX_B}/run-memory/agents/run-1/trace.jsonl`, "{}\n");
    await fakeDocker("up", [SBX_A, SBX_LABELLED]);
    const result = await run();
    expect(result.status).toBe("SUCCEEDED");
    expect(await calls()).toEqual([
      `ps -a --filter label=autobyteus.sandbox.host=${HOST} --format {{.Label "autobyteus.sandbox"}}`,
      `rm -f -v autobyteus-${SBX_A}`, `rm -f -v autobyteus-${SBX_B}`, `rm -f -v autobyteus-${SBX_LABELLED}`,
    ]);
    expect(detailOf(result, "containers")).toMatchObject({ status: "MIGRATED", message: "Removed 3 sandbox container(s) and their volumes." });
    expect(detailOf(result, "records").status).toBe("MIGRATED");
    expect(detailOf(result, "folders").status).toBe("MIGRATED");
    expect(await fs.readFile(at("computers", SBX_A, "workspace", "result.md"), "utf8")).toBe("done");
    expect(await fs.readFile(at("computers", SBX_B, "run-memory", "agents", "run-1", "trace.jsonl"), "utf8")).toBe("{}\n");
    await expect(fs.stat(at("sandboxes"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("a label-only container (no records file, a sandbox peer) is removed; the sandbox peer goes, the others stay byte for byte", async () => {
    await writePeers([PLAIN_PEER, SANDBOX_PEER, NETWORK_PEER]);
    await fs.chmod(at("remote-collaboration/peers.json"), 0o600);
    await fakeDocker("up", [SBX_A]);
    const result = await run();
    expect(result.status).toBe("SUCCEEDED");
    expect(await calls()).toContain(`rm -f -v autobyteus-${SBX_A}`);
    expect(await fs.readFile(at("remote-collaboration/peers.json"), "utf8")).toBe(`${JSON.stringify({ peers: [PLAIN_PEER, NETWORK_PEER] }, null, 2)}\n`);
    expect((await fs.stat(at("remote-collaboration/peers.json"))).mode & 0o777).toBe(0o600);
  });

  it("Docker down, then up: FAILED to retry with the records file kept and the rest done; the next start removes the containers", async () => {
    await writeRecords(SBX_A);
    await writeFile(`sandboxes/${SBX_A}/workspace/result.md`, "done");
    await writePeers([PLAIN_PEER, SANDBOX_PEER]);
    await writeFile(".env", "AUTOBYTEUS_SANDBOX_IMAGE=local/server:581\n");
    await fakeDocker("down");
    const first = await run();
    expect(first.status).toBe("FAILED");
    expect(detailOf(first, "containers")).toMatchObject({ status: "FAILED", message: expect.stringMatching(/^Will retry at the next start: docker ps failed: Cannot connect/) });
    expect(detailOf(first, "records")).toMatchObject({ status: "SKIPPED", message: expect.stringContaining("kept for the containers' retry") });
    expect(await fs.readFile(at("sandboxes/sandboxes.json"), "utf8")).toContain(SBX_A);
    expect(["peers", "folders", "setting"].map((item) => detailOf(first, item).status)).toEqual(["MIGRATED", "MIGRATED", "MIGRATED"]);

    await fakeDocker("up", [SBX_A]);
    const second = await run();
    expect(second.status).toBe("SUCCEEDED");
    expect(second.summary.details.map((detail) => [detail.itemId, detail.status])).toEqual([
      ["containers", "MIGRATED"], ["records", "MIGRATED"], ["peers", "SKIPPED"], ["folders", "SKIPPED"], ["setting", "SKIPPED"]]);
    await expect(fs.stat(at("sandboxes"))).rejects.toMatchObject({ code: "ENOENT" });
    expect(await fs.readFile(at("computers", SBX_A, "workspace", "result.md"), "utf8")).toBe("done");
  });

  it("a records-less node whose peers and folders were done still retries the containers (its moved folders say it had sandboxes)", async () => {
    await writeFile(`computers/${SBX_A}/workspace/result.md`, "done");
    await fakeDocker("up", [SBX_A]);
    const result = await run();
    expect(detailOf(result, "containers").status).toBe("MIGRATED");
    expect(await calls()).toContain(`rm -f -v autobyteus-${SBX_A}`);
  });

  it("Docker hanging: the run ends within the bound as FAILED to retry", async () => {
    await writeRecords(SBX_A);
    await fakeDocker("hang");
    const startedAt = Date.now();
    const result = await run();
    expect(Date.now() - startedAt).toBeLessThan(4_000);
    expect(result.status).toBe("FAILED");
    expect(detailOf(result, "containers").message).toBe("Will retry at the next start: docker ps did not answer in time.");
  });

  it("Docker not installed, or not macOS: nothing can be left; the records file is removed", async () => {
    await writeRecords(SBX_A);
    const absent = await run({ dockerCommand: path.join(dockerDir, "no-such-docker") });
    expect(absent.status).toBe("SUCCEEDED");
    expect(detailOf(absent, "containers")).toMatchObject({ status: "SKIPPED", message: "Docker is not installed; no sandbox container can exist." });
    expect(detailOf(absent, "records").status).toBe("MIGRATED");

    await writeRecords(SBX_A);
    const linux = await run({ platform: "linux" });
    expect(detailOf(linux, "containers").status).toBe("SKIPPED");
    expect(await calls()).toEqual([]);
  });

  it("an unparsable records file: SUCCEEDED_WITH_WARNINGS, the file untouched, labelled containers still removed", async () => {
    await writeFile("sandboxes/sandboxes.json", "{ not json");
    await fakeDocker("up", [SBX_A]);
    const result = await run();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(detailOf(result, "records")).toMatchObject({ status: "FAILED", message: expect.stringMatching(/^Needs a manual fix:/) });
    expect(await fs.readFile(at("sandboxes/sandboxes.json"), "utf8")).toBe("{ not json");
    expect(await calls()).toContain(`rm -f -v autobyteus-${SBX_A}`);
  });

  it("an unreadable peers file is left as it is and reported", async () => {
    await writeFile("remote-collaboration/peers.json", "[]");
    const result = await run();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(detailOf(result, "peers")).toMatchObject({ status: "FAILED", message: expect.stringMatching(/^Needs a manual fix: peers.json/) });
    expect(await fs.readFile(at("remote-collaboration/peers.json"), "utf8")).toBe("[]");
  });

  it("an existing target folder is left and reported; the migration succeeds and is not run again", async () => {
    await writeFile(`sandboxes/${SBX_A}/workspace/a.md`, "old");
    await writeFile(`computers/${SBX_A}/workspace/a.md`, "new");
    await writeFile(`sandboxes/${SBX_B}/workspace/b.md`, "b");
    await fakeDocker("up");
    const result = await run();
    expect(result.status).toBe("SUCCEEDED");
    expect(detailOf(result, "folders")).toMatchObject({ status: "MIGRATED", message: expect.stringContaining(`already exists`) });
    expect(await fs.readFile(at("sandboxes", SBX_A, "workspace", "a.md"), "utf8")).toBe("old");
    expect(await fs.readFile(at("computers", SBX_A, "workspace", "a.md"), "utf8")).toBe("new");
    expect(await fs.readFile(at("computers", SBX_B, "workspace", "b.md"), "utf8")).toBe("b");
  });

  it(".env: the old key renamed with its value; with both keys the old line goes; with neither nothing changes", async () => {
    await writeFile(".env", "A=1\nexport AUTOBYTEUS_SANDBOX_IMAGE=local/server:581\r\nB=2", 0o640);
    expect(detailOf(await run(), "setting").status).toBe("MIGRATED");
    expect(await fs.readFile(at(".env"), "utf8")).toBe("A=1\nexport AUTOBYTEUS_COMPUTER_NODE_IMAGE=local/server:581\r\nB=2");
    expect((await fs.stat(at(".env"))).mode & 0o777).toBe(0o640);

    await writeFile(".env", "AUTOBYTEUS_COMPUTER_NODE_IMAGE=new\nAUTOBYTEUS_SANDBOX_IMAGE=old\nC=3\n");
    expect(detailOf(await run(), "setting").status).toBe("MIGRATED");
    expect(await fs.readFile(at(".env"), "utf8")).toBe("AUTOBYTEUS_COMPUTER_NODE_IMAGE=new\nC=3\n");

    await writeFile(".env", "C=3\n# AUTOBYTEUS_SANDBOX_IMAGE=commented\n");
    expect(detailOf(await run(), "setting").status).toBe("SKIPPED");
    expect(await fs.readFile(at(".env"), "utf8")).toBe("C=3\n# AUTOBYTEUS_SANDBOX_IMAGE=commented\n");
  });

  it("a second run after success changes nothing", async () => {
    await writeRecords(SBX_A);
    await writeFile(`sandboxes/${SBX_A}/workspace/result.md`, "done");
    await writePeers([PLAIN_PEER, SANDBOX_PEER]);
    await writeFile(".env", "AUTOBYTEUS_SANDBOX_IMAGE=x\n");
    await fakeDocker("up", [SBX_A]);
    expect((await run()).status).toBe("SUCCEEDED");
    const peers = await fs.readFile(at("remote-collaboration/peers.json"), "utf8");
    const env = await fs.readFile(at(".env"), "utf8");
    await fakeDocker("up");
    const again = await run();
    expect(again.status).toBe("SUCCEEDED");
    expect(again.summary.details.filter((detail) => detail.itemId !== "containers").map((detail) => detail.status))
      .toEqual(["SKIPPED", "SKIPPED", "SKIPPED", "SKIPPED"]);
    expect(await fs.readFile(at("remote-collaboration/peers.json"), "utf8")).toBe(peers);
    expect(await fs.readFile(at(".env"), "utf8")).toBe(env);
    expect(await fs.readFile(at("computers", SBX_A, "workspace", "result.md"), "utf8")).toBe("done");
  });
});
