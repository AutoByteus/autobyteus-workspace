/**
 * Plain computers end to end on this computer (autobyteus-739): the real ComputerManager in this process, with real
 * Docker, the real readiness check and records store in a test-owned data folder, and a locally built base image
 * (before the base image is published, TESTING.md, Computers). A plain computer never pairs, so the pairing and peer
 * parts are stubs that fail the test when called. One computer at a time, removed by its exact container name.
 * Value-free: nothing credential-like is printed or stored (environment variable names only, never values).
 *
 * Cases (in order):
 * - PLC-01 (AC-002, QR-001, QR-003, QR-004): `create({})` is ready in ≤ 30 s with data-contract §1.1's result and
 *   `node: null`; Chromium's debugging port answers inside; no AutoByteus process, no node port, no credential-like
 *   environment name; the screen is published on the host's loopback only; mounts are the workspace and the read-only
 *   shared folder.
 * - PLC-02 (AC-005): `sleep 30` with `timeoutSeconds: 2` gives `timedOut: true`, `exitCode: null` and leaves no `sleep`;
 *   a `nohup` job started earlier still runs.
 * - PLC-03 (AC-004 idle, DS-005, DS-006): with the idle time injected as 2 minutes and the manager's clock moved
 *   forward, a computer used by a command and then by Control input is kept; left alone for the idle time it is
 *   removed by the idle sweep, folders kept.
 * - PLC-04 (AC-004 restart, DS-003): a new manager on the same data removes the computer a closed manager left.
 *
 * Gate: RUN_COMPUTER_LIVE_E2E=1 on an Apple silicon Mac or Linux x86_64, the test engine (autobyteus-770, `helpers/test-engine.ts`): its Docker socket
 * COMPUTER_LIVE_E2E_DOCKER_HOST (`unix://…/docker.sock`) and its own `docker` client COMPUTER_LIVE_E2E_DOCKER_COMMAND (an
 * absolute path; never the host's Docker), as `helpers/test-engine-host.mjs` prints them, and PLAIN_COMPUTER_LIVE_E2E_IMAGE: a base image with the Chromium switch (for example
 * `autobyteus-local/chrome-vnc:739-default`, built from the base image repository's branch) loaded into that engine.
 * The engine stands in for the role's provider: its `start` answers that endpoint, its `stop` does nothing. Command
 * (repository root; about 2 minutes):
 *   RUN_COMPUTER_LIVE_E2E=1 COMPUTER_LIVE_E2E_DOCKER_HOST=<socket> COMPUTER_LIVE_E2E_DOCKER_COMMAND=<docker> PLAIN_COMPUTER_LIVE_E2E_IMAGE=<tag> \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/plain-computer-live.e2e.test.ts --no-watch
 * PLAIN_COMPUTER_LIVE_E2E_EVIDENCE_DIR (optional) keeps one value-free JSON summary per case.
 */
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ComputerDocker } from "../../../src/computers/computer-docker.js";
import { ComputerEngine } from "../../../src/computers/computer-engine.js";
import { ComputerManager } from "../../../src/computers/computer-manager.js";
import { ComputerReadiness } from "../../../src/computers/computer-readiness.js";
import { ComputerRecordsStore } from "../../../src/computers/computer-records-store.js";
import { SharedFolders, type FolderRequest } from "../../../src/computers/shared-folders.js";
import { SharedFoldersStore } from "../../../src/computers/shared-folders-store.js";
import { removeOwnedTestRuntime, testRuntimeRoot } from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { engineDocker, testEngineEndpoint } from "./helpers/test-engine.js";

type Json = Record<string, any>;

const GATE = process.env.RUN_COMPUTER_LIVE_E2E === "1";
const IMAGE = process.env.PLAIN_COMPUTER_LIVE_E2E_IMAGE?.trim() ?? "";
const EVIDENCE_DIR = process.env.PLAIN_COMPUTER_LIVE_E2E_EVIDENCE_DIR?.trim() || "";
const ENGINE = testEngineEndpoint();
const READY = GATE && Boolean(IMAGE) && ENGINE !== null;
const SUFFIX = randomUUID().slice(0, 8);
const DATA_ROOT = path.join(testRuntimeRoot, `plain-computer-live-${SUFFIX}`);
const ENDPOINT = { dockerCommand: ENGINE?.dockerCommand ?? "", dockerHost: ENGINE?.dockerHost ?? "", dockerConfig: path.join(DATA_ROOT, "docker-config") };
/** A folder to share, outside the node's data (a computer never receives AutoByteus data). */
const SHARED_ROOT = path.join(testRuntimeRoot, `plain-computer-live-shared-${SUFFIX}`);
/** This test's own host node ID: the label of every container it creates. */
const HOST_NODE_ID = `plain-computer-live-${SUFFIX}`;
const RUN = { kind: "run", runId: `plain-computer-live-run-${SUFFIX}` } as const;
const IDLE_MINUTES = 2;
const CASE_TIMEOUT = 300_000;
const CREDENTIAL_LIKE = /KEY|TOKEN|SECRET|PASS|CREDENTIAL|AUTH|COOKIE|SESSION/i;

const docker = engineDocker(ENDPOINT);
const containerExists = async (computerId: string) =>
  (await docker("container", "inspect", "--format", "{{.Name}}", `autobyteus-${computerId}`)).code === 0;
const inspect = async (computerId: string, format: string) =>
  (await docker("inspect", `autobyteus-${computerId}`, "--format", format)).stdout.trim();
const evidence = (name: string, summary: Json) => {
  if (!EVIDENCE_DIR) return;
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE_DIR, `${name}.json`), `${JSON.stringify(summary, null, 2)}\n`);
};
const records = (): Json[] => {
  const file = path.join(DATA_ROOT, "computer-lists", "computers.json");
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")).computers : [];
};

/** The manager's clock: real time plus what a case moved it forward. */
let clockOffsetMs = 0;
const createdIds = new Set<string>();
const neverCalled = (what: string) => () => { throw new Error(`a plain computer called ${what}`); };
const newManager = () => {
  const realDocker = new ComputerDocker();
  const engine = new ComputerEngine({
    role: { unavailable: async () => null, start: async () => ENDPOINT, stop: async () => undefined },
    docker: realDocker,
    hostFolders: async () => [],
    hostNodeId: async () => HOST_NODE_ID,
  });
  return new ComputerManager({
    docker: realDocker,
    engine,
    readiness: new ComputerReadiness({ docker: realDocker }),
    records: new ComputerRecordsStore(DATA_ROOT),
    // autobyteus-808: SHARED_ROOT is the home whose AutoByteus-Shared (read by default) holds the shared input.
    sharedFolders: new SharedFolders({ store: new SharedFoldersStore(DATA_ROOT), engine,
      places: { appDataDir: DATA_ROOT, testCredentialsDir: null, home: SHARED_ROOT } }),
    pairing: { connect: neverCalled("pairing.connect"), pair: neverCalled("pairing.pair"), importPackages: neverCalled("pairing.importPackages") } as any,
    peers: { list: async () => [], remove: neverCalled("peers.remove") } as any,
    hostNodeId: async () => HOST_NODE_ID,
    relayOffer: neverCalled("relayOffer") as any,
    images: { plain: () => IMAGE, node: () => null },
    appDataDir: DATA_ROOT,
    testCredentialsDir: null,
    isRunActive: () => true,
    isApplicationRun: () => false,
    runLabelsOf: async () => ({ agentName: null, conversation: null, application: null }),
    now: () => Date.now() + clockOffsetMs,
    idleMinutes: IDLE_MINUTES,
  });
};
const create = async (manager: ComputerManager, sharedFolders: FolderRequest[] = []) => {
  const created = await manager.create(RUN, { name: null, sharedFolders, autobyteus: null });
  createdIds.add(created.computerId);
  return created;
};

describe.skipIf(!READY)("plain computers end to end (autobyteus-739)", () => {
  let manager: ComputerManager;
  let sharedDir = "";

  beforeAll(() => {
    fs.mkdirSync(DATA_ROOT, { recursive: true });
    sharedDir = path.join(SHARED_ROOT, "AutoByteus-Shared", "inputs");
    fs.mkdirSync(sharedDir, { recursive: true });
    fs.writeFileSync(path.join(sharedDir, "input.txt"), "shared input\n");
    manager = newManager();
  });

  afterAll(async () => {
    manager?.close();
    // Failsafe: only the computers this test created, by exact name.
    for (const id of new Set([...createdIds, ...records().map((r) => r.computerId as string)])) {
      if (await containerExists(id)) await docker("rm", "-f", "-v", `autobyteus-${id}`);
    }
    for (const root of [DATA_ROOT, SHARED_ROOT]) await removeOwnedTestRuntime(root).catch(() => undefined);
  }, 120_000);

  let computerId = "";

  it("PLC-01 (AC-002, QR-001, QR-003, QR-004): a plain computer is ready in 30 s with a desktop browser and nothing else", async () => {
    const started = Date.now();
    const created = await create(manager, [{ name: "inputs" }]);
    const readyMs = Date.now() - started;
    computerId = created.computerId;
    expect(created).toEqual({ computerId, name: null, workspaceFolder: path.join(DATA_ROOT, "computers", computerId, "workspace"),
      sharedFolders: [{ name: "inputs", pathInComputer: "/home/autobyteus/shared/inputs", access: "read" }], node: null });
    expect(records()).toEqual([expect.objectContaining({ computerId, state: "ready", node: null, image: IMAGE, owner: { kind: "run", runId: RUN.runId } })]);
    expect(readyMs, "QR-001: ready in at most 30 s").toBeLessThanOrEqual(30_000);

    const cdp = await docker("exec", `autobyteus-${computerId}`, "curl", "-s", "-m", "5", "http://127.0.0.1:9222/json/version");
    const browser = cdp.code === 0 ? (JSON.parse(cdp.stdout) as Json).Browser as string : null;
    const processes = (await docker("exec", `autobyteus-${computerId}`, "ps", "-eo", "args")).stdout.split("\n").map((l) => l.trim()).filter(Boolean);
    const autobyteusProcesses = processes.filter((args) => /server-package|autobyteus-server|dist\/app\.js/.test(args));
    const environmentNames = (JSON.parse(await inspect(computerId, "{{json .Config.Env}}")) as string[]).map((entry) => entry.split("=")[0]!);
    const ports = JSON.parse(await inspect(computerId, "{{json .HostConfig.PortBindings}}")) as Json;
    const mounts = (JSON.parse(await inspect(computerId, "{{json .Mounts}}")) as Json[])
      .filter((m) => m.Type === "bind").map((m) => ({ destination: m.Destination, readOnly: !m.RW }))
      .sort((a, b) => a.destination.localeCompare(b.destination));
    const labels = JSON.parse(await inspect(computerId, "{{json .Config.Labels}}")) as Json;
    const limits = await inspect(computerId, "{{.HostConfig.Memory}} {{.HostConfig.NanoCpus}}");
    const readOnly = await manager.runIn(RUN, { computerId },
      ["sh", "-c", "cat /home/autobyteus/shared/inputs/input.txt; touch /home/autobyteus/shared/inputs/x; echo touch=$?"], 30);
    evidence("PLC-01", { readyMs, result: { ...created, workspaceFolder: "<data>/computers/<id>/workspace" }, browser,
      processCount: processes.length, autobyteusProcesses: autobyteusProcesses.length, environmentNames,
      credentialLikeNames: environmentNames.filter((n) => CREDENTIAL_LIKE.test(n)), ports, mounts, limits,
      labels: { computer: labels["autobyteus.computer"] === computerId, host: labels["autobyteus.computer.host"] === HOST_NODE_ID },
      sharedReadOnly: readOnly.stdout.trim() });
    expect(browser).toMatch(/Chrome|Chromium/);
    expect(autobyteusProcesses).toEqual([]);
    expect(environmentNames).toContain("CHROMIUM_NO_SANDBOX");
    expect(environmentNames.filter((n) => CREDENTIAL_LIKE.test(n))).toEqual([]);
    expect(Object.keys(ports)).toEqual(["5900/tcp"]);
    expect(ports["5900/tcp"]).toEqual([{ HostIp: "127.0.0.1", HostPort: String(records()[0]!.screenPort) }]);
    expect(mounts).toEqual([
      { destination: "/home/autobyteus/shared/inputs", readOnly: true },
      { destination: "/home/autobyteus/workspace", readOnly: false },
    ]);
    expect(limits).toBe(`${6 * 1024 ** 3} ${4 * 1e9}`);
    expect(readOnly.stdout).toMatch(/shared input\ntouch=1/);
    expect(fs.existsSync(path.join(sharedDir, "x"))).toBe(false);
  }, CASE_TIMEOUT);

  it("PLC-02 (AC-005): a command is stopped inside the computer at its limit; an earlier nohup job keeps running", async () => {
    expect(computerId, "PLC-01 created the computer").not.toBe("");
    const job = await manager.runIn(RUN, { computerId }, ["sh", "-c", "nohup sleep 600 >/dev/null 2>&1 & echo started"], 10);
    expect(job).toMatchObject({ exitCode: 0, timedOut: false });
    const started = Date.now();
    const stopped = await manager.runIn(RUN, { computerId }, ["sleep", "30"], 2);
    const tookMs = Date.now() - started;
    const sleeps = (await docker("exec", `autobyteus-${computerId}`, "sh", "-c", "ps -eo args | grep '^sleep ' || true")).stdout.trim().split("\n").filter(Boolean);
    evidence("PLC-02", { stopped: { exitCode: stopped.exitCode, timedOut: stopped.timedOut }, tookMs, sleepsLeft: sleeps });
    expect(stopped).toMatchObject({ exitCode: null, timedOut: true });
    expect(tookMs).toBeLessThan(15_000);
    // The base image keeps its own `sleep infinity`; this case's are `sleep 30` (stopped) and `sleep 600` (kept).
    expect(sleeps.filter((args) => args === "sleep 30" || args === "sleep 600")).toEqual(["sleep 600"]);
  }, CASE_TIMEOUT);

  it("PLC-03 (AC-004, DS-005, DS-006): use keeps a computer; left alone for the idle time, the idle sweep removes it", async () => {
    expect(computerId, "PLC-01 created the computer").not.toBe("");
    const minutes = (n: number) => n * 60_000;
    const lastUsed = () => Date.parse(records().find((r) => r.computerId === computerId)?.lastUsedAt ?? "0");
    const steps: Json[] = [];
    // Used by a command, then 1.5 idle times later by Control input 1 idle time after the command: kept each sweep.
    await manager.runIn(RUN, { computerId }, ["true"], 10);
    clockOffsetMs += minutes(IDLE_MINUTES) - 30_000;
    await manager.removeIdle();
    steps.push({ step: "1.5 min after a command", kept: await containerExists(computerId) });
    manager.noteControlInput(computerId);
    await expect.poll(lastUsed, { timeout: 10_000 }).toBeGreaterThanOrEqual(Date.now() + clockOffsetMs - 5_000);
    clockOffsetMs += minutes(IDLE_MINUTES) - 30_000;
    await manager.removeIdle();
    steps.push({ step: "1.5 min after Control input (3 min after the command)", kept: await containerExists(computerId) });
    // Left alone for the idle time.
    clockOffsetMs += 31_000;
    await manager.removeIdle();
    const removed = !(await containerExists(computerId));
    const folderKept = fs.existsSync(path.join(DATA_ROOT, "computers", computerId, "workspace"));
    steps.push({ step: "2 min 1 s after the last use", kept: !removed });
    evidence("PLC-03", { idleMinutes: IDLE_MINUTES, steps, removed, records: records().length, folderKept });
    expect(steps.map((s) => s.kept)).toEqual([true, true, false]);
    expect(records()).toEqual([]);
    expect(folderKept).toBe(true);
    clockOffsetMs = 0;
  }, CASE_TIMEOUT);

  it("PLC-04 (AC-004, DS-003; autobyteus-770 DS-006): at a node's start, the computers from before it are removed", async () => {
    const created = await create(manager);
    expect(await containerExists(created.computerId)).toBe(true);
    manager.close();
    manager = newManager();
    await manager.sweepAtStart();
    const swept = { records: records().length, folderKept: fs.existsSync(created.workspaceFolder) };
    // This test's engine stand-in does not stop the engine, so the container is still there: the engine's next start
    // (the next create) removes the containers this node left in it.
    const next = await create(manager);
    const left = { ...swept, container: await containerExists(created.computerId) };
    evidence("PLC-04", left);
    expect(left).toEqual({ container: false, records: 0, folderKept: true });
    await manager.destroy(RUN, next.computerId);
  }, CASE_TIMEOUT);
});
