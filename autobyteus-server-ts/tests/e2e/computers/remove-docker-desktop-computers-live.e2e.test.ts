/**
 * The upgrade from computers in Docker Desktop, live (autobyteus-770 AC-011, REQ-012; design C-4): a test-owned data
 * folder seeded with what a released 739/752 node left (its node identity, a records file with a plain and a node-kind
 * computer, a `computer: true` peer beside a normal one, the computers' result folders) and, in a test-owned Docker,
 * the containers the released code left: the two recorded computers and an unrecorded one labelled with this node (each
 * with an anonymous volume), plus what must stay: a Docker node container, an unlabelled `autobyteus-cmp_…` container
 * and a computer of another host. The BUILT server (this worktree's `dist/app.js`) starts on it with a PATH `docker`
 * that runs the test-owned Docker (the migration calls PATH `docker`, as it calls Docker Desktop's on a user's Mac).
 *
 * The test-owned Docker is the test engine's (`helpers/test-engine.ts`); these suites never call Docker Desktop.
 *
 * Cases:
 * - RDC-01: the first start removes the three containers of this node with their volumes, leaves the other three, and
 *   the start sweep removes the computer peer; the node lists no computer, and the released records file is left as it
 *   was (autobyteus-808: neither read nor deleted); the result folders stay; the migration SUCCEEDED.
 * - RDC-02: a second start calls no `docker` and changes nothing.
 * - RDC-03: Docker does not answer (a PATH `docker` that never returns): the start goes on after the 20 s limit, the
 *   migration SUCCEEDED_WITH_WARNINGS naming the containers to remove, and the node lists no computer and the peer is
 *   gone all the same (the released records file left as it was).
 *
 * Gate: RUN_COMPUTER_LIVE_E2E=1 on macOS or Linux, a built server (`pnpm -C autobyteus-server-ts build`), the test engine
 * (COMPUTER_LIVE_E2E_DOCKER_HOST and COMPUTER_LIVE_E2E_DOCKER_COMMAND, as `helpers/test-engine-host.mjs` prints them) and
 * REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_IMAGE: an image in that engine with `sleep`. Command (repository root; about
 * 2 minutes):
 *   RUN_COMPUTER_LIVE_E2E=1 COMPUTER_LIVE_E2E_DOCKER_HOST=<unix://…> COMPUTER_LIVE_E2E_DOCKER_COMMAND=<docker> \
 *     REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_IMAGE=<image> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts --no-watch
 * REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_EVIDENCE_DIR (optional) keeps a value-free JSON summary per case.
 */
import { generateKeyPairSync, randomBytes } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  removeOwnedTestRuntime,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { dockerCallsOf, engineDocker, engineDockerShim, hangingDockerShim, testEngineEndpoint } from "./helpers/test-engine.js";

type Json = Record<string, any>;

const GATE = process.env.RUN_COMPUTER_LIVE_E2E === "1";
const IMAGE = process.env.REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_IMAGE?.trim() ?? "";
const EVIDENCE_DIR = process.env.REMOVE_DOCKER_DESKTOP_COMPUTERS_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const ENGINE = testEngineEndpoint();
const READY = GATE && Boolean(IMAGE) && ENGINE !== null && ["darwin", "linux"].includes(process.platform);
const MIGRATION_ID = "20261211_remove_docker_desktop_computers";
const ADDED = "2026-12-05T10:00:00.000Z";
const docker = ENGINE ? engineDocker(ENGINE) : async () => ({ code: 1, stdout: "", stderr: "no test engine" });
const cmp = () => `cmp_${randomBytes(5).toString("hex")}`;
const srv = () => `srv_${randomBytes(24).toString("base64url")}`;
const evidence = (name: string, summary: Json) => {
  if (!EVIDENCE_DIR) return;
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
};
const exists = async (name: string) => (await docker("container", "inspect", "--format", "{{.Name}}", name)).code === 0;
const volumeExists = async (name: string) => (await docker("volume", "inspect", name)).code === 0;

/** Every container this test created, by exact name (the failsafe removes exactly these). */
const created = new Set<string>();
const startContainer = async (name: string, labels: Record<string, string>): Promise<string | null> => {
  const args = ["run", "-d", "--name", name, "-v", "/home/autobyteus/data"];
  for (const [key, value] of Object.entries(labels)) args.push("--label", `${key}=${value}`);
  const started = await docker(...args, "--entrypoint", "sleep", IMAGE, "900");
  expect(started.code, `${name} starts: ${started.stderr.slice(0, 300)}`).toBe(0);
  created.add(name);
  const mounts = JSON.parse((await docker("inspect", name, "--format", "{{json .Mounts}}")).stdout) as Json[];
  return mounts.find((m) => m.Type === "volume")?.Name ?? null;
};

/** What a released 739/752 node left in its data folder. */
class ReleasedNodeData {
  readonly root = path.join(testRuntimeRoot, `rdc-${randomBytes(4).toString("hex")}`);
  readonly nodeId = srv();
  readonly plain = cmp();
  readonly nodeKind = cmp();
  readonly lanPeer = { nodeId: srv(), name: "lan-peer" };
  readonly computerPeer = { nodeId: srv(), name: this.nodeKind };

  at(...parts: string[]): string { return path.join(this.root, ...parts); }

  private write(relative: string, content: string): void {
    fs.mkdirSync(path.dirname(this.at(relative)), { recursive: true, mode: 0o700 });
    fs.writeFileSync(this.at(relative), content, { mode: 0o600 });
  }

  seed(): void {
    this.write("remote-access/node-identity.json", `${JSON.stringify({ nodeId: this.nodeId, createdAt: ADDED })}\n`);
    const record = (computerId: string, node: Json | null, screenPort: number) => ({
      computerId, image: "autobyteus/chrome-vnc:released", workspaceFolder: this.at("computers", computerId, "workspace"), screenPort, node,
      createdAt: ADDED, lastUsedAt: ADDED, createdByRunId: "run-released", state: "ready" });
    this.write("computers/computers.json", `${JSON.stringify({ computers: [
      record(this.plain, null, 47_101),
      record(this.nodeKind, { port: 47_202, nodeId: this.computerPeer.nodeId, runMemoryFolder: this.at("computers", this.nodeKind, "run-memory") }, 47_102),
    ] }, null, 2)}\n`);
    for (const id of [this.plain, this.nodeKind]) this.write(`computers/${id}/workspace/result.md`, `result of ${id}\n`);
    this.write(`computers/${this.nodeKind}/run-memory/agents/run-1/raw_traces_active.jsonl`, `{"computer":"${this.nodeKind}"}\n`);
    const publicKey = () => generateKeyPairSync("ed25519").publicKey.export({ type: "spki", format: "der" }).toString("base64");
    const peer = (row: { nodeId: string; name: string }, address: string, relation: string, computer: boolean) => ({
      nodeId: row.nodeId, name: row.name, publicKey: publicKey(), address, machine: null, account: null, provider: null, relation, computer, addedAt: ADDED });
    this.write("remote-collaboration/peers.json", `${JSON.stringify({ peers: [
      peer(this.lanPeer, "http://192.168.2.21:29695", "teammate", false),
      peer(this.computerPeer, "http://127.0.0.1:47202", "own", true),
    ] }, null, 2)}\n`);
  }

  /** The node's records (autobyteus-808: `computer-lists/computers.json`); `null` when it has written none. */
  records(): Json[] | null {
    const file = this.at("computer-lists", "computers.json");
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).computers : null;
  }

  /** The released records file's computer IDs: autobyteus-808 neither reads nor deletes it (design: Discard or Rebuild). */
  releasedRecords(): string[] | null {
    const file = this.at("computers", "computers.json");
    return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, "utf8")).computers as Json[]).map((r) => r.computerId) : null;
  }

  peers(): string[] {
    return (JSON.parse(fs.readFileSync(this.at("remote-collaboration", "peers.json"), "utf8")).peers as Json[]).map((p) => p.name);
  }

  resultsKept(): boolean {
    return [this.plain, this.nodeKind].every((id) => fs.existsSync(this.at("computers", id, "workspace", "result.md")))
      && fs.existsSync(this.at("computers", this.nodeKind, "run-memory", "agents", "run-1", "raw_traces_active.jsonl"));
  }
}

/** Starts the built node on the data with `bin` first on its PATH; returns this migration's ledger row and the start's output. */
const startOnce = async (data: ReleasedNodeData, bin: string) => {
  const node = await startBuiltTestServer({
    runtimeRoot: data.root, environment: { PATH: `${bin}:${process.env.PATH ?? "/usr/bin:/bin"}` }, timeoutMs: 180_000 });
  try {
    const response = await fetch(`http://127.0.0.1:${node.port}/graphql`, { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ query: "{ getAppDataMigrations { migrationId status attempts summary errorMessage } }" }) });
    const rows = ((await response.json()) as Json).data.getAppDataMigrations as Json[];
    // The start sweep runs once the node listens (752 DS-009): as a running node would, let it finish (records and
    // `computer` peers gone, at most 60 s) before this test stops the node.
    const listening = Date.now();
    for (const until = listening + 60_000; Date.now() < until; await new Promise((resolve) => setTimeout(resolve, 250))) {
      if ((data.records() ?? []).length === 0 && data.peers().every((peer) => peer === "lan-peer")) break;
    }
    return { sweepMs: Date.now() - listening, migration: rows.find((row) => row.migrationId === MIGRATION_ID) ?? null,
      output: node.output().split("\n").filter((line) => /docker_desktop|Docker Desktop/i.test(line)).map((line) => line.slice(0, 400)) };
  } finally {
    await node.stop();
  }
};

describe.skipIf(!READY)("the upgrade from computers in Docker Desktop, live (autobyteus-770 AC-011)", () => {
  const data = new ReleasedNodeData();
  const hanging = new ReleasedNodeData();
  const bin = path.join(data.root + "-bin");
  const hangingBin = path.join(hanging.root + "-bin");
  const otherHost = srv();
  const names = {
    plain: `autobyteus-${data.plain}`, nodeKind: `autobyteus-${data.nodeKind}`, unrecorded: `autobyteus-${cmp()}`,
    dockerNode: `autobyteus-docker-node-${randomBytes(3).toString("hex")}`, unlabelled: `autobyteus-${cmp()}`, otherHost: `autobyteus-${cmp()}`,
  };
  const volumes: Record<string, string | null> = {};

  afterAll(async () => {
    for (const name of created) if (await exists(name)) await docker("rm", "-f", "-v", name);
    for (const root of [data.root, hanging.root, bin, hangingBin]) await removeOwnedTestRuntime(root).catch(() => undefined);
  }, 180_000);

  it("RDC-01: the first start removes this node's computer containers and leaves every other container", async () => {
    data.seed();
    const label = (computerId: string, host: string) => ({ "autobyteus.computer": computerId, "autobyteus.computer.host": host });
    volumes.plain = await startContainer(names.plain, label(data.plain, data.nodeId));
    volumes.nodeKind = await startContainer(names.nodeKind, label(data.nodeKind, data.nodeId));
    volumes.unrecorded = await startContainer(names.unrecorded, label(names.unrecorded.slice("autobyteus-".length), data.nodeId));
    await startContainer(names.dockerNode, { "autobyteus.node": "docker" });
    await startContainer(names.unlabelled, {});
    await startContainer(names.otherHost, label(names.otherHost.slice("autobyteus-".length), otherHost));
    engineDockerShim(ENGINE!, bin);

    const first = await startOnce(data, bin);
    const left: Json = {};
    for (const [key, name] of Object.entries(names)) left[key] = await exists(name);
    const volumesLeft: Json = {};
    for (const [key, volume] of Object.entries(volumes)) volumesLeft[key] = volume ? await volumeExists(volume) : null;
    const summary = { sweepMs: first.sweepMs, migration: first.migration, output: first.output, containersLeft: left, volumesLeft,
      records: data.records(), releasedRecords: data.releasedRecords(), peers: data.peers(), resultsKept: data.resultsKept(), dockerCalls: dockerCallsOf(bin) };
    evidence("RDC-01", summary);
    expect(first.migration).toMatchObject({ status: "SUCCEEDED", attempts: 1 });
    expect(left).toEqual({ plain: false, nodeKind: false, unrecorded: false, dockerNode: true, unlabelled: true, otherHost: true });
    expect(volumesLeft).toEqual({ plain: false, nodeKind: false, unrecorded: false });
    expect(data.records() ?? []).toEqual([]);
    expect(data.releasedRecords()).toEqual([data.plain, data.nodeKind]);
    expect(data.peers()).toEqual(["lan-peer"]);
    expect(data.resultsKept()).toBe(true);
    expect(dockerCallsOf(bin)[0]).toBe(`ps -a --filter label=autobyteus.computer.host=${data.nodeId} --format {{.Label "autobyteus.computer"}}`);
    expect(dockerCallsOf(bin).slice(1).every((call) => /^rm -f -v autobyteus-cmp_[0-9a-f]{10}$/.test(call))).toBe(true);
  }, 600_000);

  it("RDC-02: a second start calls no docker and changes nothing", async () => {
    const callsBefore = dockerCallsOf(bin).length;
    const before = { records: data.records(), peers: data.peers() };
    const second = await startOnce(data, bin);
    const left: Json = {};
    for (const key of ["dockerNode", "unlabelled", "otherHost"] as const) left[key] = await exists(names[key]);
    evidence("RDC-02", { migration: second.migration, newDockerCalls: dockerCallsOf(bin).slice(callsBefore), containersLeft: left });
    expect(second.migration).toMatchObject({ status: "SUCCEEDED", attempts: 1 });
    expect(dockerCallsOf(bin).length).toBe(callsBefore);
    expect({ records: data.records(), peers: data.peers() }).toEqual(before);
    expect(left).toEqual({ dockerNode: true, unlabelled: true, otherHost: true });
  }, 600_000);

  it("RDC-03: Docker does not answer: the start goes on, the migration names the containers, records and peer are gone", async () => {
    hanging.seed();
    hangingDockerShim(hangingBin);
    const started = Date.now();
    const run = await startOnce(hanging, hangingBin);
    const tookMs = Date.now() - started;
    const summary = { tookMs, sweepMs: run.sweepMs, migration: run.migration, output: run.output, records: hanging.records(), releasedRecords: hanging.releasedRecords(), peers: hanging.peers(),
      resultsKept: hanging.resultsKept(), dockerCalls: dockerCallsOf(hangingBin) };
    evidence("RDC-03", summary);
    expect(run.migration).toMatchObject({ status: "SUCCEEDED_WITH_WARNINGS", attempts: 1 });
    const named = `${run.migration?.summary ?? ""} ${run.migration?.errorMessage ?? ""}`;
    expect(named).toContain(`autobyteus-${hanging.plain}`);
    expect(named).toContain(`autobyteus-${hanging.nodeKind}`);
    expect(named).toMatch(/Remove these containers in Docker Desktop/);
    expect(dockerCallsOf(hangingBin)).toEqual([`ps -a --filter label=autobyteus.computer.host=${hanging.nodeId} --format {{.Label "autobyteus.computer"}}`]);
    expect(hanging.records() ?? []).toEqual([]);
    expect(hanging.releasedRecords()).toEqual([hanging.plain, hanging.nodeKind]);
    expect(hanging.peers()).toEqual(["lan-peer"]);
    expect(hanging.resultsKept()).toBe(true);
  }, 600_000);
});
