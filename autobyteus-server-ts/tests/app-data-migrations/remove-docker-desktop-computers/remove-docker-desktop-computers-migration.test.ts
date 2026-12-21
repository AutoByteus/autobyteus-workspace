/**
 * autobyteus-770 `20261211_remove_docker_desktop_computers` (C-4, REQ-012, AC-011 on synthesized data). Docker Desktop
 * is a fake `docker` command script whose behavior a state file sets: up (lists the containers labelled with the host
 * it is asked about, removes any), down (refuses), hang (never answers in time) or absent (the command does not exist).
 * The fake keeps a Docker node's container and an unlabelled container that the migration must never name.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AppDataMigrationRegistry } from "../../../src/app-data-migrations/app-data-migration-registry.js";
import {
  REMOVE_DOCKER_DESKTOP_COMPUTERS_MIGRATION_ID,
  RemoveDockerDesktopComputersMigration,
} from "../../../src/app-data-migrations/migrations/remove-docker-desktop-computers/remove-docker-desktop-computers-migration.js";

const HOST = "srv_host_0123456789abcdefghijklmnopqrstuv";
const AT = "2026-12-08T10:00:00.000Z";
const PLAIN = "cmp_0a1b2c3d4e";
const WITH_NODE = "cmp_9f8e7d6c5b";
const LABELLED = "cmp_1111111111";

let root = "";
let appDataDir = "";
let dockerDir = "";
const at = (...parts: string[]) => path.join(appDataDir, ...parts);
const docker = () => path.join(dockerDir, "docker");
const calls = async () => (await fs.readFile(path.join(dockerDir, "calls.log"), "utf8").catch(() => "")).trim().split("\n").filter(Boolean);

/** `state`: up | down | hang; `labelled`: the computers `ps` lists for this node's label. */
const fakeDocker = async (state: "up" | "down" | "hang", labelled: readonly string[] = []) => {
  await fs.writeFile(path.join(dockerDir, "state"), state);
  await fs.writeFile(path.join(dockerDir, "labelled"), labelled.map((id) => `${id}\n`).join(""));
};

const run = (dockerCommand = docker()) => new RemoveDockerDesktopComputersMigration({
  appDataDir, dockerCommand, dockerTimeouts: { listMs: 1_000, removeMs: 1_000 },
}).execute();

const writeFile = async (relative: string, content: string) => {
  await fs.mkdir(path.dirname(at(relative)), { recursive: true });
  await fs.writeFile(at(relative), content, { mode: 0o600 });
};
const row = (computerId: string, node: boolean) => ({
  computerId, image: node ? "autobyteus/autobyteus-server:1.5.15-beta.7" : `autobyteus/chrome-vnc@sha256:${"a".repeat(64)}`,
  workspaceFolder: at("computers", computerId, "workspace"), screenPort: 47_581,
  node: node ? { port: 47_582, nodeId: `srv_${computerId}`, runMemoryFolder: at("computers", computerId, "run-memory") } : null,
  createdAt: AT, lastUsedAt: AT, createdByRunId: "run-1", state: "ready",
});
const writeRecords = (rows: unknown[]) => writeFile("computers/computers.json", `${JSON.stringify({ computers: rows }, null, 2)}\n`);
const COMPUTER_PEER = { nodeId: `srv_${WITH_NODE}`, name: WITH_NODE, publicKey: "MCowBQYDK2VwAyEAcmp", address: "http://127.0.0.1:47582",
  machine: null, account: null, relation: "own", computer: true, addedAt: AT };

/** Every app data file with its content: the migration writes none. */
const snapshot = async (): Promise<Record<string, string>> => {
  const files: Record<string, string> = {};
  const walk = async (dir: string): Promise<void> => {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) await walk(full);
      else files[path.relative(appDataDir, full)] = await fs.readFile(full, "utf8");
    }
  };
  await walk(appDataDir);
  return files;
};

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-770-docker-desktop-"));
  appDataDir = path.join(root, "data");
  dockerDir = path.join(root, "bin");
  await fs.mkdir(dockerDir, { recursive: true });
  await writeFile("remote-access/node-identity.json", JSON.stringify({ nodeId: HOST, createdAt: AT }));
  await fs.writeFile(docker(), [
    "#!/bin/bash",
    `dir="${dockerDir}"`,
    'echo "$*" >> "$dir/calls.log"',
    'state=$(cat "$dir/state")',
    'if [[ "$state" == "hang" ]]; then sleep 5; exit 0; fi',
    'if [[ "$state" == "down" ]]; then echo "Cannot connect to the Docker daemon" >&2; exit 1; fi',
    // Only this node's label lists its computers; a Docker node container and an unlabelled one are never listed.
    `if [[ "$1" == "ps" ]]; then if [[ "$*" == *"label=autobyteus.computer.host=${HOST} "* ]]; then cat "$dir/labelled"; fi; exit 0; fi`,
    'if [[ "$1" == "rm" && ( "$4" == autobyteus-node* || "$4" == unlabelled* ) ]]; then echo "touched a container that is not a computer" >&2; exit 3; fi',
    'exit 0',
  ].join("\n"), { mode: 0o755 });
  await fakeDocker("up");
});
afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

describe("RemoveDockerDesktopComputersMigration (20261211_remove_docker_desktop_computers)", () => {
  it("is registered after its prerequisite and before the model routing logs migration; startup only; holds nothing back", () => {
    const definitions = new AppDataMigrationRegistry().listDefinitions();
    const index = definitions.findIndex(({ id }) => id === REMOVE_DOCKER_DESKTOP_COMPUTERS_MIGRATION_ID);
    expect(definitions[index + 1]?.id).toBe("20261216_remove_old_model_routing_logs");
    expect(definitions[index]).toBeInstanceOf(RemoveDockerDesktopComputersMigration);
    expect(definitions[index - 1]?.id).toBe("20261207_sandboxes_to_computers");
    expect(definitions[index]).toMatchObject({
      id: REMOVE_DOCKER_DESKTOP_COMPUTERS_MIGRATION_ID, requiredOnStartup: true, executionPolicy: "STARTUP_ONLY",
      prerequisiteMigrationIds: ["20261207_sandboxes_to_computers"], holdsBackCapabilities: [],
    });
  });

  it("no computers file, or one listing no computer: SUCCEEDED, Docker never called", async () => {
    expect(await run()).toMatchObject({ status: "SUCCEEDED", errorMessage: null,
      summary: { details: [{ itemId: "containers", status: "SKIPPED", message: "No computer ran in Docker Desktop on this node." }] } });
    await writeRecords([]);
    expect((await run()).status).toBe("SUCCEEDED");
    expect(await calls()).toEqual([]);
  });

  it("a plain and a node-kind record: their containers and one labelled with this node removed with their volumes; no app data written", async () => {
    await writeRecords([row(PLAIN, false), row(WITH_NODE, true)]);
    await writeFile("remote-collaboration/peers.json", `${JSON.stringify({ peers: [COMPUTER_PEER] }, null, 2)}\n`);
    await writeFile(`computers/${PLAIN}/workspace/result.md`, "done");
    await fakeDocker("up", [PLAIN, LABELLED]);
    const before = await snapshot();
    const result = await run();
    expect(result).toMatchObject({ status: "SUCCEEDED", errorMessage: null, summary: { scannedCount: 1, migratedCount: 1, failedCount: 0,
      details: [{ itemId: "containers", status: "MIGRATED", message: "Removed 3 computer container(s) and their volumes from Docker Desktop." }] } });
    expect(await calls()).toEqual([
      `ps -a --filter label=autobyteus.computer.host=${HOST} --format {{.Label "autobyteus.computer"}}`,
      `rm -f -v autobyteus-${PLAIN}`, `rm -f -v autobyteus-${WITH_NODE}`, `rm -f -v autobyteus-${LABELLED}`,
    ]);
    // Records and the computer peer are the start sweep's; the result folders stay.
    expect(await snapshot()).toEqual(before);
  });

  it("Docker not installed: SUCCEEDED, nothing removed", async () => {
    await writeRecords([row(PLAIN, false)]);
    const result = await run(path.join(dockerDir, "no-docker-here"));
    expect(result).toMatchObject({ status: "SUCCEEDED",
      summary: { details: [{ status: "SKIPPED", message: "Docker is not installed; no computer container can exist." }] } });
  });

  it("Docker not answering or refusing: SUCCEEDED_WITH_WARNINGS naming the containers to remove in Docker Desktop; never retried", async () => {
    await writeRecords([row(PLAIN, false), row(WITH_NODE, true)]);
    await fakeDocker("hang");
    const hung = await run();
    expect(hung.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(hung.summary.details[0]).toMatchObject({ status: "FAILED",
      message: `docker ps did not answer in time. Remove these containers in Docker Desktop: autobyteus-${PLAIN}, autobyteus-${WITH_NODE}.` });
    expect(hung.errorMessage).toContain("containers: docker ps did not answer in time.");

    await fakeDocker("down");
    const down = await run();
    expect(down.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(down.summary.details[0]!.message).toBe(
      `docker ps failed: Cannot connect to the Docker daemon. Remove these containers in Docker Desktop: autobyteus-${PLAIN}, autobyteus-${WITH_NODE}.`);
  });

  it("a removal that does not answer names the containers not yet removed", async () => {
    await writeRecords([row(PLAIN, false), row(WITH_NODE, true)]);
    await fs.writeFile(docker(), [
      "#!/bin/bash",
      `echo "$*" >> "${dockerDir}/calls.log"`,
      `if [[ "$1" == "rm" && "$4" == "autobyteus-${WITH_NODE}" ]]; then sleep 5; fi`,
      "exit 0",
    ].join("\n"), { mode: 0o755 });
    const result = await run();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(result.summary.details[0]!.message).toBe(`docker rm did not answer in time. Remove these containers in Docker Desktop: autobyteus-${WITH_NODE}.`);
  });

  it("an unreadable computers file: SUCCEEDED_WITH_WARNINGS, Docker never called, the file left as it is", async () => {
    await writeFile("computers/computers.json", "{ not json");
    const result = await run();
    expect(result.status).toBe("SUCCEEDED_WITH_WARNINGS");
    expect(result.summary.details[0]).toMatchObject({ status: "FAILED",
      message: "The computers file cannot be read, so no Docker Desktop container was removed: remove the containers named autobyteus-cmp_… in Docker Desktop." });
    expect(await calls()).toEqual([]);
    expect(await fs.readFile(at("computers", "computers.json"), "utf8")).toBe("{ not json");
  });

  it("no readable node identity: the recorded containers only, no listing", async () => {
    await writeRecords([row(PLAIN, false), { computerId: "not-a-computer-id" }]);
    await writeFile("remote-access/node-identity.json", "{}");
    const result = await run();
    expect(result.status).toBe("SUCCEEDED");
    expect(await calls()).toEqual([`rm -f -v autobyteus-${PLAIN}`]);
  });
});
