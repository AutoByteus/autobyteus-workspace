/**
 * autobyteus-739 DS-001/002/003/006/009: `ComputerManager` with a scripted Docker, readiness, pairing and peers, real
 * folders in a temp root and the real records store. Covers both kinds (a plain computer: no pairing, the Chromium
 * switch only; a computer with AutoByteus: paired, relayed, packages imported), readiness, every creation refusal
 * leaving nothing behind, the shared-folder rules, only the creating run using or removing a computer, the time-limited
 * command and its `timedOut`, destroy keeping the folders, idle removal and what counts as use (commands, Control
 * input, the computer node's requests; throttled), the run's list and screen target, and the start sweep.
 * autobyteus-770: computers run in the Computer Engine; the harness uses the real `ComputerEngine` with a scripted role
 * (the provider's `start` and `stop`), so the engine's start, stop and removals are seen in their real order.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ComputerEngine } from "../../../src/computers/computer-engine.js";
import type { CreateComputerInput } from "../../../src/computers/computer-calls.js";
import { ComputerManager } from "../../../src/computers/computer-manager.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";
import { ComputerRecordsStore } from "../../../src/computers/computer-records-store.js";
import type { ComputerContainerSpec } from "../../../src/computers/computer-docker.js";
import { ComputerFolderError, resolveGivenFolder } from "../../../src/computers/computer-folders.js";
import type { PeerNode } from "../../../src/remote-collaboration/domain/peer-node.js";
import type { ComputerLifecycleEvent } from "../../../src/computers/computer-lifecycle.js";

const HOST = "srv_host_000000000000000000000000000000000";
const CALLER = { kind: "run" as const, runId: "run-evaluator" };
const OTHER = { kind: "run" as const, runId: "run-other" };
const PLAIN_IMAGE = `autobyteus/chrome-vnc@sha256:${"a".repeat(64)}`;
const NODE_IMAGE = "autobyteus/autobyteus-server:1.5.15-beta.7";
const START = Date.parse("2026-12-07T12:00:00.000Z");
const MINUTE = 60_000;

let root = "";
const realRoot = () => fs.realpathSync(root);
const mkdir = (...parts: string[]) => { const dir = path.join(realRoot(), ...parts); fs.mkdirSync(dir, { recursive: true }); return dir; };

const ENDPOINT = { dockerCommand: "/engine/bin/docker", dockerHost: "unix:///engine/sock/docker.sock", dockerConfig: "/engine/docker-config" };

/** A scripted Docker as both the manager and the engine call it; `calls` is the order of engine-side calls. */
const scriptedDocker = (started: ComputerContainerSpec[], removed: string[], execs: Array<{ computerId: string; argv: readonly string[]; options: Record<string, unknown> }>, calls: string[]) => ({
  startContainer: vi.fn(async (spec: ComputerContainerSpec) => { started.push(spec); return { exitCode: 0, stdout: "id", stderr: "", truncated: false, timedOut: false }; }),
  exec: vi.fn(async (computerId: string, argv: readonly string[], options: Record<string, unknown>) => {
    execs.push({ computerId, argv, options });
    return { exitCode: 0 as number | null, stdout: "ok\n", stderr: "", truncated: false, timedOut: false };
  }),
  remove: vi.fn(async (computerId: string) => { calls.push(`rm ${computerId}`); removed.push(computerId); }),
  listHostComputers: vi.fn(async () => [] as string[]),
  connect: vi.fn(() => { calls.push("connect"); }),
  disconnect: vi.fn(() => { calls.push("disconnect"); }),
});

/** The Computer Engine's role as the provider answers it; `calls` records `start` and `stop` in order. */
const scriptedRole = (calls: string[]) => ({
  unavailable: vi.fn(async () => null as ComputerRefusal | null),
  start: vi.fn(async () => { calls.push("start"); return ENDPOINT; }),
  stop: vi.fn(async () => { calls.push("stop"); }),
});

let harnesses = 0;
const harness = (overrides: Partial<ConstructorParameters<typeof ComputerManager>[0]> & { scripted?: ReturnType<typeof scriptedDocker> } = {}) => {
  const dataDir = path.join(realRoot(), `data-${harnesses += 1}`);
  const started: ComputerContainerSpec[] = [];
  const removed: string[] = [];
  const execs: Array<{ computerId: string; argv: readonly string[]; options: Record<string, unknown> }> = [];
  const engineCalls: string[] = [];
  let peers: PeerNode[] = [];
  let ports = 47_580;
  const clock = { now: START };
  const { scripted, ...managerOverrides } = overrides;
  const docker = scripted ?? scriptedDocker(started, removed, execs, engineCalls);
  const role = scriptedRole(engineCalls);
  const engine = new ComputerEngine({ role, docker, hostFolders: async () => [], hostNodeId: async () => HOST });
  const readiness = { waitForBrowser: vi.fn(async () => undefined) };
  const pairing = {
    connect: vi.fn(async (_id: string, baseUrl: string) => ({ baseUrl, graphql: vi.fn() })),
    pair: vi.fn(async (_session: unknown, computerId: string) => {
      peers.push({ nodeId: `srv_${computerId}`, name: computerId, address: "http://127.0.0.1:1", addedAt: "t", paired: true, machine: null, account: null, provider: null, relation: "own" as const, computer: true });
      return `srv_${computerId}`;
    }),
    importPackages: vi.fn(async () => ({ agents: [{ name: "Writer", kind: "agent" as const, address: "/Writer" }], teams: [] })),
  };
  const records = new ComputerRecordsStore(dataDir);
  const manager = new ComputerManager({
    docker,
    engine,
    readiness,
    records,
    pairing: pairing as never,
    peers: {
      list: async () => peers,
      remove: vi.fn(async (nodeId: string) => { peers = peers.filter((peer) => peer.nodeId !== nodeId); }),
    },
    hostNodeId: async () => HOST,
    relayOffer: async () => ({ AUTOBYTEUS_PROVIDER_RELAYS: "anthropic,openai", AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES: "" }),
    images: { plain: () => PLAIN_IMAGE, node: () => NODE_IMAGE },
    appDataDir: dataDir,
    testVault: null,
    isRunActive: () => true,
    freePort: async () => (ports += 1),
    now: () => clock.now,
    ...managerOverrides,
  });
  const recordOf = async (computerId: string) => (await records.read()).find((record) => record.computerId === computerId);
  return { manager, docker, role, engine, engineCalls, readiness, pairing, records, recordOf, started, removed, execs, dataDir, clock,
    peers: () => peers, setPeers: (next: PeerNode[]) => { peers = next; } };
};

const plain = (overrides: Partial<CreateComputerInput> = {}): CreateComputerInput => ({ sharedFolders: [], autobyteus: null, ...overrides });
const withNode = (overrides: Partial<CreateComputerInput> = {}): CreateComputerInput =>
  ({ sharedFolders: [], autobyteus: { agentPackages: [mkdir("packages", "writer")] }, ...overrides });

const deferred = <T = void>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

/** The manager's announcements, as the application side's relay hears them (autobyteus-752). */
const listen = (manager: ComputerManager) => {
  const events: ComputerLifecycleEvent[] = [];
  manager.onLifecycle((event) => events.push(event));
  return events;
};

const refusalOf = async (promise: Promise<unknown>) => {
  const error = await promise.catch((caught) => caught);
  expect(error).toBeInstanceOf(ComputerRefusal);
  return error as ComputerRefusal;
};

beforeEach(() => { root = fs.mkdtempSync(path.join(os.tmpdir(), "computer-manager-")); });
afterEach(() => { vi.useRealTimers(); fs.rmSync(root, { recursive: true, force: true }); });

describe("ComputerManager.create", () => {
  it("a plain computer: the pinned desktop image, the screen port, the Chromium switch only, no pairing; ready when Chromium answers (UC-001)", async () => {
    const h = harness();
    const shared = mkdir("articles");
    const created = await h.manager.create(CALLER, plain({ sharedFolders: [{ path: shared, name: "articles" }] }));
    expect(created.computerId).toMatch(/^cmp_[0-9a-f]{10}$/);
    expect(created).toEqual({
      computerId: created.computerId,
      workspaceFolder: path.join(h.dataDir, "computers", created.computerId, "workspace"),
      sharedFolders: [{ name: "articles", pathInComputer: "/home/autobyteus/shared/articles" }],
      node: null,
    });
    expect(fs.statSync(created.workspaceFolder).isDirectory()).toBe(true);
    expect(fs.existsSync(path.join(h.dataDir, "computers", created.computerId, "run-memory"))).toBe(false);
    const spec = h.started[0]!;
    expect(spec).toMatchObject({ computerId: created.computerId, hostNodeId: HOST, image: PLAIN_IMAGE, screenPort: 47_581, nodePort: null, memory: "6g", cpus: "4" });
    expect(spec.environment).toEqual({ CHROMIUM_NO_SANDBOX: "1" });
    expect(spec.mounts).toEqual([
      { hostPath: created.workspaceFolder, containerPath: "/home/autobyteus/workspace", readOnly: false },
      { hostPath: shared, containerPath: "/home/autobyteus/shared/articles", readOnly: true },
    ]);
    expect(spec.anonymousVolumes).toEqual([]);
    expect(h.pairing.connect).not.toHaveBeenCalled();
    expect(h.readiness.waitForBrowser).toHaveBeenCalledWith(created.computerId);
    expect(await h.recordOf(created.computerId)).toEqual({
      computerId: created.computerId, image: PLAIN_IMAGE, workspaceFolder: created.workspaceFolder, screenPort: 47_581, node: null,
      createdAt: "2026-12-07T12:00:00.000Z", lastUsedAt: "2026-12-07T12:00:00.000Z", createdByRunId: "run-evaluator", state: "ready",
    });
  });

  it("a computer with AutoByteus: the node image, both ports, relayed through this node, paired and imported; no credential (UC-004)", async () => {
    const h = harness();
    const created = await h.manager.create(CALLER, withNode());
    const runMemoryFolder = path.join(h.dataDir, "computers", created.computerId, "run-memory");
    expect(created.node).toEqual({ peerName: created.computerId, runMemoryFolder, agents: [{ name: "Writer", address: "/Writer" }], teams: [] });
    expect(created).not.toHaveProperty("nodeId");
    expect(created).not.toHaveProperty("image");
    expect(fs.statSync(runMemoryFolder).isDirectory()).toBe(true);
    const spec = h.started[0]!;
    expect(spec).toMatchObject({ image: NODE_IMAGE, screenPort: 47_581, nodePort: 47_582 });
    expect(spec.environment).toEqual({
      CHROMIUM_NO_SANDBOX: "1",
      AUTOBYTEUS_PROVIDER_RELAY_PEER: HOST,
      AUTOBYTEUS_PROVIDER_RELAYS: "anthropic,openai",
      AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES: "",
      AUTOBYTEUS_TEMP_WORKSPACE_DIR: "/home/autobyteus/workspace",
      AUTOBYTEUS_SERVER_HOST: "http://127.0.0.1:47582",
    });
    expect(spec.mounts).toEqual([
      { hostPath: created.workspaceFolder, containerPath: "/home/autobyteus/workspace", readOnly: false },
      { hostPath: runMemoryFolder, containerPath: "/home/autobyteus/data/memory", readOnly: false },
    ]);
    expect(spec.anonymousVolumes).toEqual(["/home/autobyteus/data", "/root", "/home/autobyteus/server-packages"]);
    expect(h.pairing.connect).toHaveBeenCalledWith(created.computerId, "http://127.0.0.1:47582", expect.any(Number));
    expect(h.peers()).toEqual([expect.objectContaining({ name: created.computerId, computer: true })]);
    expect((await h.recordOf(created.computerId))?.node).toEqual({ port: 47_582, nodeId: `srv_${created.computerId}`, runMemoryFolder });
  });

  it("refuses with its reason and creates nothing: no Computer Engine or not available here, no image of either kind", async () => {
    const noDocker = harness();
    noDocker.role.unavailable.mockResolvedValue(new ComputerRefusal("COMPUTER_ENGINE_UNAVAILABLE", "install it"));
    expect((await refusalOf(noDocker.manager.create(CALLER, plain()))).code).toBe("COMPUTER_ENGINE_UNAVAILABLE");
    const linux = harness();
    linux.role.unavailable.mockResolvedValue(new ComputerRefusal("COMPUTER_PLATFORM_NOT_SUPPORTED", "no build"));
    expect((await refusalOf(linux.manager.create(CALLER, plain()))).code).toBe("COMPUTER_PLATFORM_NOT_SUPPORTED");
    expect([...noDocker.engineCalls, ...linux.engineCalls]).toEqual([]);
    const noPlain = harness({ images: { plain: () => null, node: () => NODE_IMAGE } });
    expect((await refusalOf(noPlain.manager.create(CALLER, plain()))).code).toBe("COMPUTER_IMAGE_UNKNOWN");
    const dev = harness({ images: { plain: () => PLAIN_IMAGE, node: () => null } });
    const devRefusal = await refusalOf(dev.manager.create(CALLER, withNode()));
    expect(devRefusal.code).toBe("COMPUTER_IMAGE_UNKNOWN");
    expect(devRefusal.message).toContain("AUTOBYTEUS_COMPUTER_NODE_IMAGE");
    for (const h of [noDocker, linux, noPlain, dev]) {
      expect(h.started).toEqual([]);
      expect(await h.records.read()).toEqual([]);
    }
  });

  it("refuses a fifth computer of either kind, and an image Docker cannot find", async () => {
    const h = harness();
    for (let index = 0; index < 2; index += 1) await h.manager.create(CALLER, plain());
    for (let index = 0; index < 2; index += 1) await h.manager.create(CALLER, withNode());
    expect((await refusalOf(h.manager.create(CALLER, plain()))).code).toBe("COMPUTER_LIMIT_REACHED");
    expect(h.started).toHaveLength(4);
    const missing = harness();
    missing.docker.startContainer.mockResolvedValueOnce({ exitCode: 125, stdout: "", stderr: "manifest unknown", truncated: false, timedOut: false });
    expect((await refusalOf(missing.manager.create(CALLER, plain()))).code).toBe("COMPUTER_IMAGE_UNKNOWN");
    expect(await missing.records.read()).toEqual([]);
  });

  it("refuses shared folders and packages that reach the user's home, credentials or app data", async () => {
    const h = harness();
    const shared = mkdir("ok");
    const cases: Array<[CreateComputerInput, string]> = [
      [plain({ sharedFolders: [{ path: os.homedir(), name: "home" }] }), "COMPUTER_SHARED_FOLDER_INVALID"],
      [plain({ sharedFolders: [{ path: "/", name: "root" }] }), "COMPUTER_SHARED_FOLDER_INVALID"],
      [plain({ sharedFolders: [{ path: path.join(os.homedir(), ".ssh"), name: "ssh" }] }), "COMPUTER_SHARED_FOLDER_INVALID"],
      [plain({ sharedFolders: [{ path: shared, name: "Bad Name" }] }), "COMPUTER_SHARED_FOLDER_INVALID"],
      [plain({ sharedFolders: [{ path: shared, name: "a" }, { path: shared, name: "a" }] }), "COMPUTER_SHARED_FOLDER_INVALID"],
      [plain({ sharedFolders: [{ path: "relative/path", name: "rel" }] }), "COMPUTER_SHARED_FOLDER_INVALID"],
      [plain({ sharedFolders: [{ path: h.dataDir, name: "data" }] }), "COMPUTER_SHARED_FOLDER_INVALID"],
      [plain({ sharedFolders: [{ path: "/usr", name: "usr" }] }), "COMPUTER_SHARED_FOLDER_INVALID"],
      [plain({ autobyteus: { agentPackages: [path.join(realRoot(), "missing")] } }), "COMPUTER_PACKAGE_INVALID"],
      [plain({ autobyteus: { agentPackages: [path.join(os.homedir(), ".codex")] } }), "COMPUTER_PACKAGE_INVALID"],
    ];
    fs.mkdirSync(h.dataDir, { recursive: true });
    for (const [given, code] of cases) expect((await refusalOf(h.manager.create(CALLER, given))).code).toBe(code);
    expect((await refusalOf(h.manager.create(CALLER, plain({ sharedFolders: [{ path: "/usr", name: "usr" }] })))).message)
      .toBe("The shared folder /usr cannot be used: it is outside the folders computers can share: /Users, /Volumes, /private.");
    expect(h.started).toEqual([]);
    expect(await h.records.read()).toEqual([]);
  });

  it("a failed start removes the container, the pairing, the record and its new folders: import or Chromium never answering", async () => {
    const h = harness();
    h.pairing.importPackages.mockRejectedValueOnce(new Error("import exploded"));
    expect((await refusalOf(h.manager.create(CALLER, withNode()))).code).toBe("COMPUTER_START_FAILED");
    expect(h.removed).toHaveLength(1);
    expect(h.peers()).toEqual([]);
    expect(await h.records.read()).toEqual([]);
    expect(fs.existsSync(path.join(h.dataDir, "computers", h.removed[0]!))).toBe(false);

    h.readiness.waitForBrowser.mockRejectedValueOnce(new ComputerRefusal("COMPUTER_START_FAILED", "Chromium did not answer within 60 s."));
    const refusal = await refusalOf(h.manager.create(CALLER, plain()));
    expect(refusal).toMatchObject({ code: "COMPUTER_START_FAILED", message: "Chromium did not answer within 60 s." });
    expect(h.removed).toHaveLength(2);
    expect(await h.records.read()).toEqual([]);
    expect(fs.existsSync(path.join(h.dataDir, "computers", h.removed[1]!))).toBe(false);
  });
});

describe("using and removing a computer", () => {
  it("runs an argument list only for the creating run, in the workspace, under `timeout`, with a backstop (UC-003)", async () => {
    const h = harness();
    const { computerId } = await h.manager.create(CALLER, plain());
    expect(await h.manager.runIn(CALLER, computerId, ["ls", "-la"], 30)).toEqual({ exitCode: 0, timedOut: false, stdout: "ok\n", stderr: "", truncated: false });
    expect(h.execs).toEqual([{
      computerId,
      argv: ["timeout", "--signal=TERM", "--kill-after=5", "30", "ls", "-la"],
      options: { workdir: "/home/autobyteus/workspace", timeoutMs: 45_000, maxOutputBytes: 65_536 },
    }]);
    await h.manager.runIn(CALLER, computerId, ["true"], null);
    expect(h.execs[1]!.argv.slice(0, 4)).toEqual(["timeout", "--signal=TERM", "--kill-after=5", "60"]);
    expect((await refusalOf(h.manager.runIn(OTHER, computerId, ["ls"], null))).code).toBe("COMPUTER_NOT_YOURS");
    expect((await refusalOf(h.manager.destroy(OTHER, computerId))).code).toBe("COMPUTER_NOT_YOURS");
    const unknown = await refusalOf(h.manager.runIn(CALLER, "cmp_unknown", ["ls"], null));
    expect(unknown.code).toBe("COMPUTER_NOT_FOUND");
    expect(unknown.message).toContain("30 minutes");
    expect((await refusalOf(h.manager.runIn(CALLER, computerId, [], null))).code).toBe("COMPUTER_ARGUMENT_INVALID");
    expect((await refusalOf(h.manager.runIn(CALLER, computerId, ["ls"], 601))).code).toBe("COMPUTER_ARGUMENT_INVALID");
  });

  it("timedOut: exit 124 or 137 after the limit, or the backstop; a program's own quick 124 is its exit code (FU-731-02)", async () => {
    const h = harness();
    const { computerId } = await h.manager.create(CALLER, plain());
    const exitAfter = (exitCode: number | null, elapsedMs: number, timedOut = false) =>
      h.docker.exec.mockImplementationOnce(async () => {
        h.clock.now += elapsedMs;
        return { exitCode, stdout: "", stderr: "", truncated: false, timedOut };
      });
    exitAfter(124, 2_050);
    expect(await h.manager.runIn(CALLER, computerId, ["sleep", "30"], 2)).toMatchObject({ exitCode: null, timedOut: true });
    exitAfter(137, 7_000);
    expect(await h.manager.runIn(CALLER, computerId, ["stubborn"], 2)).toMatchObject({ exitCode: null, timedOut: true });
    exitAfter(124, 10);
    expect(await h.manager.runIn(CALLER, computerId, ["exits-124"], 2)).toMatchObject({ exitCode: 124, timedOut: false });
    exitAfter(null, 17_000, true);
    expect(await h.manager.runIn(CALLER, computerId, ["hangs"], 2)).toMatchObject({ exitCode: null, timedOut: true });
  });

  it("refuses a command while the computer starts", async () => {
    const h = harness();
    let release: () => void = () => undefined;
    h.readiness.waitForBrowser.mockImplementationOnce(() => new Promise<undefined>((resolve) => { release = () => resolve(undefined); }));
    const creating = h.manager.create(CALLER, plain());
    await vi.waitFor(async () => expect(await h.records.read()).toHaveLength(1));
    const [starting] = await h.records.read();
    expect((await refusalOf(h.manager.runIn(CALLER, starting!.computerId, ["ls"], null))).code).toBe("COMPUTER_NOT_READY");
    expect(await h.manager.listForRun("run-evaluator")).toEqual([{ computerId: starting!.computerId, state: "starting" }]);
    expect(await h.manager.desktopTarget(starting!.computerId)).toBeNull();
    release();
    await creating;
  });

  it("destroy removes the container, unpairs and deletes the record, and keeps the folders", async () => {
    const h = harness();
    const created = await h.manager.create(CALLER, withNode());
    fs.writeFileSync(path.join(created.workspaceFolder, "result.md"), "done");
    expect(await h.manager.destroy(CALLER, created.computerId)).toEqual({ removed: true, foldersKept: true });
    expect(h.removed).toEqual([created.computerId]);
    expect(h.peers()).toEqual([]);
    expect(await h.records.read()).toEqual([]);
    expect(fs.readFileSync(path.join(created.workspaceFolder, "result.md"), "utf8")).toBe("done");
    expect(fs.existsSync(created.node!.runMemoryFolder)).toBe(true);
    expect((await refusalOf(h.manager.destroy(CALLER, created.computerId))).code).toBe("COMPUTER_NOT_FOUND");
  });

  it("lists a run's computers oldest first and gives the screen of a ready one only (data-contract §2)", async () => {
    const h = harness();
    const first = await h.manager.create(CALLER, plain());
    h.clock.now += 1_000;
    const second = await h.manager.create(CALLER, withNode());
    await h.manager.create(OTHER, plain());
    expect(await h.manager.listForRun("run-evaluator")).toEqual([
      { computerId: first.computerId, state: "ready" },
      { computerId: second.computerId, state: "ready" },
    ]);
    expect(await h.manager.listForRun("run-unknown")).toEqual([]);
    expect(await h.manager.desktopTarget(first.computerId)).toEqual({ host: "127.0.0.1", port: 47_581 });
    expect(await h.manager.desktopTarget(second.computerId)).toEqual({ host: "127.0.0.1", port: 47_582 });
    expect(await h.manager.desktopTarget("cmp_unknown")).toBeNull();
    await h.manager.destroy(CALLER, first.computerId);
    expect(await h.manager.desktopTarget(first.computerId)).toBeNull();
  });
});

describe("idle removal (DEC-011, DS-006)", () => {
  it("removes a ready computer 30 minutes after its last use, keeping its folders; a used one stays", async () => {
    const h = harness();
    const idle = await h.manager.create(CALLER, plain());
    const used = await h.manager.create(CALLER, plain());
    h.clock.now += 20 * MINUTE;
    await h.manager.runIn(CALLER, used.computerId, ["true"], null);
    h.clock.now += 9 * MINUTE;
    await h.manager.removeIdle();
    expect(h.removed).toEqual([]);
    h.clock.now += 1 * MINUTE;
    await h.manager.removeIdle();
    expect(h.removed).toEqual([idle.computerId]);
    expect(fs.existsSync(idle.workspaceFolder)).toBe(true);
    expect((await refusalOf(h.manager.runIn(CALLER, idle.computerId, ["ls"], null))).code).toBe("COMPUTER_NOT_FOUND");
    h.clock.now += 20 * MINUTE;
    await h.manager.removeIdle();
    expect(h.removed).toEqual([idle.computerId, used.computerId]);
  });

  it("a command that ran longer than the idle limit counts as use when it ends", async () => {
    const h = harness();
    const { computerId } = await h.manager.create(CALLER, plain());
    h.docker.exec.mockImplementationOnce(async () => {
      h.clock.now += 40 * MINUTE;
      return { exitCode: 0, stdout: "", stderr: "", truncated: false, timedOut: false };
    });
    await h.manager.runIn(CALLER, computerId, ["long-job"], 600);
    expect((await h.recordOf(computerId))?.lastUsedAt).toBe(new Date(h.clock.now).toISOString());
    await h.manager.removeIdle();
    expect(h.removed).toEqual([]);
  });

  it("Control input counts as use, at most one write a minute; the sweep runs once a minute once started", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const h = harness({ idleMinutes: 2 });
    const { computerId } = await h.manager.create(CALLER, plain());
    const write = vi.spyOn(h.records, "write");
    h.clock.now += 90_000;
    h.manager.noteControlInput(computerId);
    h.manager.noteControlInput(computerId);
    await vi.waitFor(async () => expect((await h.recordOf(computerId))?.lastUsedAt).toBe("2026-12-07T12:01:30.000Z"));
    expect(write).toHaveBeenCalledTimes(1);
    h.clock.now += 30_000;
    h.manager.noteControlInput(computerId);
    await new Promise((resolve) => setImmediate(resolve));
    expect(write).toHaveBeenCalledTimes(1);
    expect((await h.recordOf(computerId))?.lastUsedAt).toBe("2026-12-07T12:01:30.000Z");

    h.manager.startIdleSweep();
    h.clock.now += 90_000;
    await vi.advanceTimersByTimeAsync(MINUTE);
    expect(h.removed).toEqual([]);
    h.clock.now += 60_000;
    await vi.advanceTimersByTimeAsync(MINUTE);
    await vi.waitFor(() => expect(h.removed).toEqual([computerId]));
    h.manager.close();
  });

  it("a request from a computer's node keeps that computer in use; another peer's does nothing; throttled per node (DS-009)", async () => {
    const h = harness();
    const created = await h.manager.create(CALLER, withNode());
    const nodeId = `srv_${created.computerId}`;
    const read = vi.spyOn(h.records, "read");
    h.clock.now += 25 * MINUTE;
    h.manager.notePeerActivity(nodeId);
    await vi.waitFor(async () => expect((await h.recordOf(created.computerId))?.lastUsedAt).toBe(new Date(h.clock.now).toISOString()));
    read.mockClear();
    h.manager.notePeerActivity(nodeId);
    expect(read).not.toHaveBeenCalled();
    h.manager.notePeerActivity("srv_a_desktop_peer");
    await new Promise((resolve) => setImmediate(resolve));
    h.clock.now += 25 * MINUTE;
    await h.manager.removeIdle();
    expect(h.removed).toEqual([]);
    expect(() => h.manager.notePeerActivity("srv_other")).not.toThrow();
  });
});

describe("start sweep (DS-003; autobyteus-770 DS-006)", () => {
  it("stops the engine first, then removes every listed computer and every computer peer; the containers go at the engine's next start", async () => {
    const h = harness();
    const created = await h.manager.create(CALLER, withNode());
    const orphan: PeerNode = { nodeId: "srv_orphan", name: "cmp_orphan", address: "http://x", addedAt: "t", paired: true, machine: null, account: null, provider: null, relation: "own" as const, computer: true };
    const normal: PeerNode = { nodeId: "srv_desktop", name: "desktop", address: "http://y", addedAt: "t", paired: true, machine: null, account: null, provider: null, relation: "own" as const, computer: false };
    h.setPeers([...h.peers(), orphan, normal]);
    h.docker.listHostComputers.mockClear();
    const restarted = harness({ scripted: h.docker, records: h.records, peers: { list: async () => h.peers(),
      remove: async (nodeId: string) => h.setPeers(h.peers().filter((peer) => peer.nodeId !== nodeId)) } });
    await restarted.manager.sweepAtStart();
    await restarted.engine.whenRunning(async () => undefined);
    expect(await h.records.read()).toEqual([]);
    expect(h.peers()).toEqual([normal]);
    // The new process's engine: stopped first (a crash may have left it running), never started; no container call.
    // The step that deletes the last record stops it again (the provider's stop answers at once when it is stopped).
    expect(restarted.engineCalls).toEqual(["stop", "stop"]);
    expect(h.removed).toEqual([]);
    expect(h.docker.listHostComputers).not.toHaveBeenCalled();

    // The next create starts the engine, which removes the container this node left in it before the new one starts.
    h.docker.listHostComputers.mockResolvedValueOnce([created.computerId]);
    const next = await restarted.manager.create(CALLER, plain());
    expect(h.docker.listHostComputers).toHaveBeenCalledWith(HOST);
    expect(h.removed).toEqual([created.computerId]);
    expect(h.started.map((spec) => spec.computerId)).toEqual([created.computerId, next.computerId]);
  });
});

describe("the Computer Engine's start and stop (autobyteus-770 DS-002, DS-003, DS-004)", () => {
  /** Waits for what the engine's queue holds (a stop enqueued by the step that deleted the last record). */
  const drained = (h: ReturnType<typeof harness>) => h.engine.whenRunning(async () => undefined);

  it("starts once for two creates, stays for the one left, stops after the last removal and starts again for the next create", async () => {
    const h = harness();
    const first = await h.manager.create(CALLER, plain());
    const second = await h.manager.create(CALLER, plain());
    expect(h.engineCalls).toEqual(["start", "connect"]);
    expect(h.role.start).toHaveBeenCalledWith([]);

    await h.manager.destroy(CALLER, first.computerId);
    await drained(h);
    expect(h.engineCalls).toEqual(["start", "connect", `rm ${first.computerId}`]);

    await h.manager.destroy(CALLER, second.computerId);
    await drained(h);
    expect(h.engineCalls).toEqual(["start", "connect", `rm ${first.computerId}`, `rm ${second.computerId}`, "disconnect", "stop"]);

    await h.manager.create(CALLER, plain());
    expect(h.engineCalls.slice(6)).toEqual(["start", "connect"]);
  });

  it("an engine that does not start refuses the create as the role did and leaves no record or container; the next create tries again", async () => {
    const h = harness();
    h.role.start.mockRejectedValueOnce(new ComputerRefusal("COMPUTER_START_FAILED", "The Computer Engine could not start: no space"));
    const refusal = await refusalOf(h.manager.create(CALLER, plain()));
    expect(refusal).toMatchObject({ code: "COMPUTER_START_FAILED", message: "The Computer Engine could not start: no space" });
    expect(h.started).toEqual([]);
    expect(h.removed).toEqual([]);
    expect(await h.records.read()).toEqual([]);

    h.role.start.mockRejectedValueOnce(new ComputerRefusal("COMPUTER_ENGINE_UNAVAILABLE", "turned off"));
    expect((await refusalOf(h.manager.create(CALLER, plain()))).code).toBe("COMPUTER_ENGINE_UNAVAILABLE");

    const created = await h.manager.create(CALLER, plain());
    expect(h.started.map((spec) => spec.computerId)).toEqual([created.computerId]);
  });

  it("a failed listing of the containers left in the engine is logged; the create goes on", async () => {
    const h = harness();
    h.docker.listHostComputers.mockRejectedValueOnce(new Error("daemon busy"));
    const created = await h.manager.create(CALLER, plain());
    expect(h.started.map((spec) => spec.computerId)).toEqual([created.computerId]);
  });

  it("the provider is stopping (Off, Update, Remove): released at once, every computer removed with computer_engine_stopped, no Docker call", async () => {
    const h = harness();
    const ready = await h.manager.create(CALLER, plain());
    const withAutoByteus = await h.manager.create(CALLER, withNode());
    const events = listen(h.manager);
    h.engineCalls.length = 0;

    await h.manager.engineStopping();
    // The engine's stop, enqueued by the step that deleted the last record, runs after the listener returned.
    await vi.waitFor(() => expect(h.engineCalls).toEqual(["disconnect", "disconnect", "stop"]));

    expect(events.map((event) => [event.type, event.type === "removed" ? event.reason : null, event.computer.computerId])).toEqual([
      ["removed", "computer_engine_stopped", ready.computerId],
      ["removed", "computer_engine_stopped", withAutoByteus.computerId],
    ]);
    expect(h.removed).toEqual([]);
    expect(h.peers()).toEqual([]);
    expect(await h.records.read()).toEqual([]);

    // The provider is back: the next create starts the engine again.
    await h.manager.create(CALLER, plain());
    expect(h.engineCalls.slice(3)).toEqual(["start", "connect"]);
  });

  it("the provider is stopping with no computer: released, nothing is announced; never rejects", async () => {
    const h = harness();
    const events = listen(h.manager);
    await expect(h.manager.engineStopping()).resolves.toBeUndefined();
    expect(events).toEqual([]);
    expect(h.engineCalls).toEqual(["disconnect"]);

    const broken = harness({ records: { read: async () => { throw new Error("unreadable"); }, write: async () => undefined } as never });
    await expect(broken.manager.engineStopping()).resolves.toBeUndefined();
  });

  it("FO-1: stopping while a computer's container starts: its record removed before the VM goes, no Docker call; the failed start ends COMPUTER_REMOVED_WHILE_STARTING", async () => {
    const h = harness();
    const events = listen(h.manager);
    const container = deferred<never>();
    h.docker.startContainer.mockImplementationOnce(async () => container.promise);
    const creating = h.manager.create(CALLER, plain());
    await vi.waitFor(() => expect(h.docker.startContainer).toHaveBeenCalled());
    const [starting] = await h.manager.listComputers();
    expect(starting?.state).toBe("starting");

    await h.manager.engineStopping();
    expect(await h.records.read()).toEqual([]);
    expect(h.removed).toEqual([]);

    // The part's stop takes the VM, and with it the container start.
    container.reject(new Error("Cannot connect to the Docker daemon"));
    expect((await refusalOf(creating)).code).toBe("COMPUTER_REMOVED_WHILE_STARTING");
    expect(events).toEqual([]);
    expect(h.removed).toEqual([]);
    expect(await h.records.read()).toEqual([]);
    const again = await h.manager.create(CALLER, plain());
    expect(h.started.map((spec) => spec.computerId)).toEqual([again.computerId]);
  });

  it("stopping during the engine's start: the listener does not wait for it; the endpoint that comes after is not used", async () => {
    const h = harness();
    const endpoint = deferred<typeof ENDPOINT>();
    h.role.start.mockImplementationOnce(async () => endpoint.promise);
    const creating = h.manager.create(CALLER, plain());
    await vi.waitFor(() => expect(h.role.start).toHaveBeenCalled());
    expect((await h.manager.listComputers()).map((computer) => computer.state)).toEqual(["starting"]);

    await h.manager.engineStopping();
    expect(await h.records.read()).toEqual([]);
    // A create whose record step comes after: its start (the new epoch) waits behind the old one, then is refused.
    h.role.start.mockRejectedValueOnce(new ComputerRefusal("COMPUTER_ENGINE_UNAVAILABLE", "The Computer Engine is turned off."));
    const later = h.manager.create(CALLER, plain());
    await vi.waitFor(async () => expect((await h.records.read()).length).toBe(1));

    // The part's stop cancels the provider's start; here the provider answers anyway.
    endpoint.resolve(ENDPOINT);
    expect((await refusalOf(creating)).code).toBe("COMPUTER_REMOVED_WHILE_STARTING");
    expect(h.docker.connect).not.toHaveBeenCalled();
    expect(h.started).toEqual([]);
    expect(await refusalOf(later)).toMatchObject({ code: "COMPUTER_ENGINE_UNAVAILABLE", message: "The Computer Engine is turned off." });
    expect(await h.records.read()).toEqual([]);
  });

  it("an engine stop that fails is logged; the next create starts it again", async () => {
    const h = harness();
    const created = await h.manager.create(CALLER, plain());
    h.role.stop.mockRejectedValueOnce(new Error("EXTENSION_BUSY"));
    await h.manager.destroy(CALLER, created.computerId);
    await drained(h);
    await h.manager.create(CALLER, plain());
    expect(h.role.start).toHaveBeenCalledTimes(2);
  });
});

describe("resolveGivenFolder", () => {
  it("resolves links before deciding: a link to a credential folder is refused like the folder", async () => {
    const home = mkdir("home");
    fs.mkdirSync(path.join(home, ".aws"));
    fs.mkdirSync(path.join(home, ".autobyteus-test"));
    const project = mkdir("home", "projects", "a");
    fs.symlinkSync(path.join(home, ".aws"), path.join(realRoot(), "aws-link"));
    const folders = { appDataDir: path.join(realRoot(), "appdata"), testVault: null, home };
    await expect(resolveGivenFolder(project, folders)).resolves.toBe(project);
    for (const given of [home, realRoot(), path.join(home, ".aws"), path.join(realRoot(), "aws-link"), path.join(home, ".autobyteus-test")]) {
      await expect(resolveGivenFolder(given, folders)).rejects.toBeInstanceOf(ComputerFolderError);
    }
  });
});

describe("lifecycle announcements and the removal claim (autobyteus-752, AR-001)", () => {
  it("announces ready once, with the computer's summary, in the step that writes ready; lists it for every caller", async () => {
    const h = harness();
    const events = listen(h.manager);
    const plainOne = await h.manager.create(CALLER, plain());
    h.clock.now += 1000;
    const withAutoByteus = await h.manager.create(OTHER, withNode());

    expect(events).toEqual([
      { type: "ready", computer: { computerId: plainOne.computerId, state: "ready", kind: "plain", createdByRunId: CALLER.runId, createdAt: new Date(START).toISOString() } },
      { type: "ready", computer: { computerId: withAutoByteus.computerId, state: "ready", kind: "autobyteus", createdByRunId: OTHER.runId, createdAt: new Date(START + 1000).toISOString() } },
    ]);
    expect((await h.manager.listComputers()).map((computer) => [computer.computerId, computer.kind])).toEqual([
      [plainOne.computerId, "plain"], [withAutoByteus.computerId, "autobyteus"],
    ]);
  });

  it("announces removed with each reason: destroyed by its agent, idle, asked by the application side", async () => {
    const h = harness();
    const events = listen(h.manager);
    const destroyed = await h.manager.create(CALLER, plain());
    const idle = await h.manager.create(CALLER, plain());
    const asked = await h.manager.create(CALLER, plain());
    events.length = 0;

    await h.manager.destroy(CALLER, destroyed.computerId);
    h.clock.now += 30 * MINUTE;
    await h.manager.runIn(CALLER, asked.computerId, ["true"], null);
    await h.manager.removeIdle();
    await h.manager.remove(asked.computerId, "removed_by_application");

    expect(events.map((event) => [event.type, event.computer.computerId, event.type === "removed" ? event.reason : null])).toEqual([
      ["removed", destroyed.computerId, "destroyed_by_agent"],
      ["removed", idle.computerId, "idle"],
      ["removed", asked.computerId, "removed_by_application"],
    ]);
    expect(events.every((event) => event.computer.state === "ready")).toBe(true);
    expect(fs.existsSync(asked.workspaceFolder)).toBe(true);
    await expect(h.manager.remove(asked.computerId, "removed_by_application")).resolves.toBeUndefined();
    expect(h.removed).toEqual([destroyed.computerId, idle.computerId, asked.computerId]);
  });

  it("Stop during start: the starting computer is removed at once; create ends COMPUTER_REMOVED_WHILE_STARTING; no ready, no removed, one docker rm, folders kept", async () => {
    const h = harness();
    const events = listen(h.manager);
    const browser = deferred();
    h.readiness.waitForBrowser.mockImplementationOnce(async () => { await browser.promise; });
    const creating = h.manager.create(CALLER, plain());
    await vi.waitFor(() => expect(h.readiness.waitForBrowser).toHaveBeenCalled());
    const [starting] = await h.manager.listComputers();
    expect(starting?.state).toBe("starting");

    await h.manager.remove(starting!.computerId, "application_stopped");
    expect(await h.records.read()).toEqual([]);
    browser.resolve();

    const refusal = await refusalOf(creating);
    expect(refusal.code).toBe("COMPUTER_REMOVED_WHILE_STARTING");
    expect(refusal.message).toBe("The computer was removed while it started: its application was stopped or removed it.");
    expect(events).toEqual([]);
    expect(h.removed).toEqual([starting!.computerId]);
    expect(fs.existsSync(path.join(h.dataDir, "computers", starting!.computerId, "workspace"))).toBe(true);
    expect(await h.records.read()).toEqual([]);
  });

  it("the application side's remove during start: same; a computer with AutoByteus whose pairing ends after the removal leaves its peer for the next start sweep", async () => {
    const h = harness();
    const events = listen(h.manager);
    const pairing = deferred();
    const pair = h.pairing.pair.getMockImplementation()!;
    h.pairing.pair.mockImplementationOnce(async (session: unknown, computerId: string) => { await pairing.promise; return pair(session, computerId); });
    const creating = h.manager.create(CALLER, withNode());
    await vi.waitFor(() => expect(h.pairing.pair).toHaveBeenCalled());
    const [starting] = await h.manager.listComputers();

    await h.manager.remove(starting!.computerId, "removed_by_application");
    pairing.resolve();

    expect((await refusalOf(creating)).code).toBe("COMPUTER_REMOVED_WHILE_STARTING");
    expect(events).toEqual([]);
    expect(h.removed).toEqual([starting!.computerId]);
    expect(h.pairing.importPackages).not.toHaveBeenCalled();
    expect(await h.records.read()).toEqual([]);
    expect(h.peers().map((peer) => peer.name)).toEqual([starting!.computerId]);
    expect(fs.existsSync(path.join(h.dataDir, "computers", starting!.computerId, "workspace"))).toBe(true);
  });

  it("a ready transition attempted on a removing record does not write ready (the claimer still removes it)", async () => {
    const h = harness();
    const events = listen(h.manager);
    const browser = deferred();
    const dockerRemove = deferred();
    h.readiness.waitForBrowser.mockImplementationOnce(async () => { await browser.promise; });
    h.docker.remove.mockImplementationOnce(async (computerId: string) => { await dockerRemove.promise; h.removed.push(computerId); });
    const creating = h.manager.create(CALLER, plain());
    await vi.waitFor(() => expect(h.readiness.waitForBrowser).toHaveBeenCalled());
    const [starting] = await h.manager.listComputers();

    const removing = h.manager.remove(starting!.computerId, "application_stopped");
    await vi.waitFor(async () => expect((await h.recordOf(starting!.computerId))?.state).toBe("removing"));
    browser.resolve();
    expect((await refusalOf(creating)).code).toBe("COMPUTER_REMOVED_WHILE_STARTING");
    expect((await h.recordOf(starting!.computerId))?.state).toBe("removing");
    expect(await h.manager.desktopTarget(starting!.computerId)).toBeNull();

    dockerRemove.resolve();
    await removing;
    expect(events).toEqual([]);
    expect(h.removed).toEqual([starting!.computerId]);
    expect(await h.records.read()).toEqual([]);
  });

  it("two concurrent removals of one computer claim once and announce once", async () => {
    const h = harness();
    const events = listen(h.manager);
    const { computerId } = await h.manager.create(CALLER, plain());
    events.length = 0;
    const dockerRemove = deferred();
    h.docker.remove.mockImplementationOnce(async (id: string) => { await dockerRemove.promise; h.removed.push(id); });

    const first = h.manager.remove(computerId, "idle");
    const second = h.manager.remove(computerId, "application_stopped");
    const third = h.manager.destroy(CALLER, computerId);
    await second;
    dockerRemove.resolve();
    await Promise.all([first, third]);

    expect(h.docker.remove).toHaveBeenCalledTimes(1);
    expect(events.map((event) => event.type === "removed" && event.reason)).toEqual(["idle"]);
    expect(await h.records.read()).toEqual([]);
  });

  it("a failed start's clean-up is not announced; it removes the record and its new folders", async () => {
    const h = harness();
    const events = listen(h.manager);
    h.readiness.waitForBrowser.mockRejectedValueOnce(new Error("Chromium never answered"));

    expect((await refusalOf(h.manager.create(CALLER, plain()))).code).toBe("COMPUTER_START_FAILED");

    expect(events).toEqual([]);
    expect(h.removed).toHaveLength(1);
    expect(fs.existsSync(path.join(h.dataDir, "computers", h.removed[0]!))).toBe(false);
    expect(await h.records.read()).toEqual([]);
  });

  it("a removal whose container cannot be removed puts the ready record back; the next removal repeats it and announces once", async () => {
    const h = harness();
    const events = listen(h.manager);
    const { computerId } = await h.manager.create(CALLER, plain());
    events.length = 0;
    h.docker.remove.mockRejectedValueOnce(new Error("docker rm failed"));

    await expect(h.manager.remove(computerId, "application_stopped")).rejects.toThrow("docker rm failed");
    expect((await h.recordOf(computerId))?.state).toBe("ready");
    expect(events).toEqual([]);

    await h.manager.remove(computerId, "application_stopped");
    expect(events.map((event) => event.type === "removed" && event.reason)).toEqual(["application_stopped"]);
    expect(await h.records.read()).toEqual([]);
  });

  it("the start sweep announces removed(node_restarted) only for records persisted ready, and removes every record (also one left removing)", async () => {
    const h = harness();
    const ready = await h.manager.create(CALLER, plain());
    const startingOne = await h.manager.create(CALLER, plain());
    const leftRemoving = await h.manager.create(OTHER, plain());
    const records = await h.records.read();
    await h.records.write(records.map((record) => (
      record.computerId === startingOne.computerId ? { ...record, state: "starting" as const }
        : record.computerId === leftRemoving.computerId ? { ...record, state: "removing" as const } : record)));
    const restarted = harness({ scripted: h.docker, records: h.records });
    const events = listen(restarted.manager);

    await restarted.manager.start();
    restarted.manager.close();

    expect(events).toEqual([{
      type: "removed", reason: "node_restarted",
      computer: { computerId: ready.computerId, state: "ready", kind: "plain", createdByRunId: CALLER.runId, createdAt: new Date(START).toISOString() },
    }]);
    // The engine was stopped first: their containers stopped with it and go at its next start (autobyteus-770 DS-006).
    expect(h.removed).toEqual([]);
    expect(await h.records.read()).toEqual([]);
  });

  it("a listener that throws is logged and changes nothing: the computer is still ready", async () => {
    const h = harness();
    h.manager.onLifecycle(() => { throw new Error("listener failed"); });
    const { computerId } = await h.manager.create(CALLER, plain());
    expect((await h.recordOf(computerId))?.state).toBe("ready");
  });
});

describe("the record-write check and the serialized list (autobyteus-752 SR-005, AR-006)", () => {
  /** Runs that can still act; a team's members leave with their team (AgentRunManager terminates each member's run). */
  const activeRuns = (...runIds: string[]) => {
    const active = new Set(runIds);
    return { active, isRunActive: vi.fn((runId: string) => active.has(runId)) };
  };

  it("a create held before its record write whose run then ended (Stop or run deletion) is refused COMPUTER_RUN_ENDED: no record, no container, no event", async () => {
    const runs = activeRuns(CALLER.runId);
    const port = deferred<number>();
    const freePort = vi.fn(() => port.promise);
    const h = harness({ isRunActive: runs.isRunActive, freePort });
    const events = listen(h.manager);
    const creating = h.manager.create(CALLER, plain());
    await vi.waitFor(() => expect(freePort).toHaveBeenCalled());
    expect(runs.isRunActive).not.toHaveBeenCalled();
    // The remover ends the run first, then lists: nothing is recorded yet.
    runs.active.delete(CALLER.runId);
    expect(await h.manager.listComputers()).toEqual([]);
    port.resolve(47_900);

    const refusal = await refusalOf(creating);
    expect(refusal.code).toBe("COMPUTER_RUN_ENDED");
    expect(refusal.message).toBe("The run that asked for this computer has ended.");
    expect(runs.isRunActive).toHaveBeenCalledExactlyOnceWith(CALLER.runId);
    expect(await h.records.read()).toEqual([]);
    expect(h.docker.startContainer).not.toHaveBeenCalled();
    expect(h.removed).toEqual([]);
    expect(events).toEqual([]);
    expect(await h.manager.listComputers()).toEqual([]);
  });

  it("a team member's create after its team run ended is refused; an active run's create is unaffected", async () => {
    const member = { kind: "run" as const, runId: "run-team-member" };
    const runs = activeRuns(member.runId, OTHER.runId);
    const h = harness({ isRunActive: runs.isRunActive });
    runs.active.delete(member.runId);

    expect((await refusalOf(h.manager.create(member, withNode()))).code).toBe("COMPUTER_RUN_ENDED");
    const created = await h.manager.create(OTHER, plain());

    expect(h.pairing.connect).not.toHaveBeenCalled();
    expect((await h.manager.listComputers()).map((computer) => [computer.computerId, computer.createdByRunId, computer.state]))
      .toEqual([[created.computerId, OTHER.runId, "ready"]]);
  });

  it("a create whose record was written before its run ended is found by the remover's list, which waits for the queued write", async () => {
    const write = deferred();
    const h = harness();
    const realWrite = h.records.write.bind(h.records);
    let held = false;
    vi.spyOn(h.records, "write").mockImplementation(async (records) => {
      if (!held) { held = true; await write.promise; }
      return realWrite(records);
    });
    const browser = deferred();
    h.readiness.waitForBrowser.mockImplementationOnce(async () => { await browser.promise; });
    const creating = h.manager.create(CALLER, plain());
    await vi.waitFor(() => expect(held).toBe(true));

    let listed: Awaited<ReturnType<ComputerManager["listComputers"]>> | null = null;
    const listing = h.manager.listComputers().then((computers) => { listed = computers; });
    await new Promise((resolve) => setImmediate(resolve));
    expect(listed).toBeNull();
    write.resolve();
    await listing;

    expect(listed!.map((computer) => [computer.createdByRunId, computer.state])).toEqual([[CALLER.runId, "starting"]]);
    await h.manager.remove(listed![0]!.computerId, "application_stopped");
    browser.resolve();
    expect((await refusalOf(creating)).code).toBe("COMPUTER_REMOVED_WHILE_STARTING");
    expect(await h.records.read()).toEqual([]);
  });
});
