/**
 * The harness of `ComputerManager`'s tests (739, 752, 770; autobyteus-808): the real `ComputerEngine` with a scripted role,
 * the real `SharedFolders` over a temporary home, the real records store, and a scripted Docker, readiness, pairing and
 * peers. `calls` records the engine role's and Docker's calls in their real order (`engine-start`, `connect`, `run <id>`,
 * `rm <id>`, `disconnect`, `engine-stop`, …).
 */
import fs from "node:fs";
import path from "node:path";
import { expect, vi } from "vitest";
import type { CreateComputerInput } from "../../../src/computers/computer-calls.js";
import type { ComputerContainerSpec, PullProgress } from "../../../src/computers/computer-docker.js";
import { ComputerEngine } from "../../../src/computers/computer-engine.js";
import type { ComputerLifecycleEvent } from "../../../src/computers/computer-lifecycle.js";
import { ComputerManager } from "../../../src/computers/computer-manager.js";
import { ComputerRecordsStore } from "../../../src/computers/computer-records-store.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";
import { SharedFolders } from "../../../src/computers/shared-folders.js";
import { SharedFoldersStore } from "../../../src/computers/shared-folders-store.js";
import type { PeerNode } from "../../../src/remote-collaboration/domain/peer-node.js";

export const HOST = "srv_host_000000000000000000000000000000000";
export const CALLER = { kind: "run" as const, runId: "run-evaluator" };
export const OTHER = { kind: "run" as const, runId: "run-other" };
export const APP_RUN = { kind: "run" as const, runId: "run-application" };
export const PLAIN_IMAGE = `autobyteus/chrome-vnc@sha256:${"a".repeat(64)}`;
export const NODE_IMAGE = "autobyteus/autobyteus-server:1.5.15-beta.7";
export const START = Date.parse("2026-12-07T12:00:00.000Z");
export const MINUTE = 60_000;
export const ENDPOINT = { dockerCommand: "/engine/bin/docker", dockerHost: "unix:///engine/sock/docker.sock", dockerConfig: "/engine/docker-config" };

const ok = { exitCode: 0 as number | null, stdout: "id", stderr: "", truncated: false, timedOut: false };

/** A scripted Docker as the manager and the engine call it; `calls` is the order of container and engine calls. */
export const scriptedDocker = (state: Readonly<{
  started: ComputerContainerSpec[]; removed: string[]; calls: string[];
  execs: Array<{ computerId: string; argv: readonly string[]; options: Record<string, unknown> }>;
}>) => {
  const containers = new Set<string>();
  const images = new Set<string>([PLAIN_IMAGE, NODE_IMAGE]);
  return {
    containers,
    images,
    startContainer: vi.fn(async (spec: ComputerContainerSpec) => {
      state.calls.push(`run ${spec.computerId}`);
      state.started.push(spec);
      containers.add(spec.computerId);
      return ok;
    }),
    exec: vi.fn(async (computerId: string, argv: readonly string[], options: Record<string, unknown>) => {
      state.execs.push({ computerId, argv, options });
      return { exitCode: 0 as number | null, stdout: "ok\n", stderr: "", truncated: false, timedOut: false };
    }),
    remove: vi.fn(async (computerId: string) => { state.calls.push(`rm ${computerId}`); state.removed.push(computerId); containers.delete(computerId); }),
    start: vi.fn(async (computerId: string) => { state.calls.push(`start ${computerId}`); return ok; }),
    stop: vi.fn(async (computerId: string) => { state.calls.push(`stop ${computerId}`); }),
    containerExists: vi.fn(async (computerId: string) => containers.has(computerId)),
    imagePresent: vi.fn(async (image: string) => images.has(image)),
    pullImage: vi.fn(async (image: string, onProgress: (progress: PullProgress) => void, _signal?: AbortSignal) => {
      state.calls.push(`pull ${image}`);
      onProgress({ doneBytes: 1, totalBytes: 2 });
      images.add(image);
    }),
    removeVolume: vi.fn(async (name: string) => { state.calls.push(`rm-volume ${name}`); }),
    listHostVolumes: vi.fn(async () => [] as Array<{ name: string; computerId: string }>),
    listHostComputers: vi.fn(async () => [] as string[]),
    connect: vi.fn(() => { state.calls.push("connect"); }),
    disconnect: vi.fn(() => { state.calls.push("disconnect"); }),
  };
};
export type ScriptedDocker = ReturnType<typeof scriptedDocker>;

/** The Computer Engine's role as the provider answers it; `calls` records `start` and `stop` in order. */
const scriptedRole = (calls: string[]) => ({
  unavailable: vi.fn(async () => null as ComputerRefusal | null),
  start: vi.fn(async (_hostFolders: unknown) => { calls.push("engine-start"); return ENDPOINT; }),
  stop: vi.fn(async () => { calls.push("engine-stop"); }),
});

type ManagerDeps = ConstructorParameters<typeof ComputerManager>[0];

/** A computer peer as the pairing adds it. */
export const computerPeer = (nodeId: string, name: string): PeerNode => ({
  nodeId, name, address: "http://127.0.0.1:1", addedAt: "t", paired: true, machine: null, account: null, provider: null, relation: "own", computer: true,
});

let harnesses = 0;

/**
 * One node's computers under `root` (a real temporary folder): its data folder, a home with AutoByteus-Shared, the
 * engine, the Shared folders list and the manager. `scripted`, `records`, `peers` and `shared` let a second harness
 * share them (a restarted node).
 */
export const harness = (root: string, overrides: Partial<ManagerDeps> & {
  scripted?: ScriptedDocker; shared?: Readonly<{ home: string; dataDir: string }>;
} = {}) => {
  harnesses += 1;
  const dataDir = overrides.shared?.dataDir ?? path.join(root, `data-${harnesses}`);
  const home = overrides.shared?.home ?? path.join(root, `home-${harnesses}`);
  fs.mkdirSync(home, { recursive: true });
  const started: ComputerContainerSpec[] = [];
  const removed: string[] = [];
  const execs: Array<{ computerId: string; argv: readonly string[]; options: Record<string, unknown> }> = [];
  const calls: string[] = [];
  let peers: PeerNode[] = [];
  let ports = 47_580;
  const clock = { now: START };
  const { scripted, shared: _shared, ...managerOverrides } = overrides;
  const docker = scripted ?? scriptedDocker({ started, removed, execs, calls });
  // A restarted node's harness shares the first one's Docker (its calls go there) and has its own role.
  const role = scriptedRole(calls);
  let folders: SharedFolders | null = null;
  const engine = new ComputerEngine({ role, docker, hostFolders: () => folders!.hostFolders(), hostNodeId: async () => HOST });
  folders = new SharedFolders({ store: new SharedFoldersStore(dataDir), engine, places: { appDataDir: dataDir, testCredentialsDir: null, home } });
  const readiness = { waitForBrowser: vi.fn(async (_id: string, _deadline?: number, _signal?: AbortSignal) => undefined) };
  const pairing = {
    connect: vi.fn(async (_id: string, baseUrl: string, _deadline: number, _signal?: AbortSignal) => ({ baseUrl, graphql: vi.fn() })),
    pair: vi.fn(async (_session: unknown, peerName: string, _signal?: AbortSignal) => {
      const nodeId = `srv_${peerName.replace(/\W/g, "_")}`;
      peers.push(computerPeer(nodeId, peerName));
      return nodeId;
    }),
    importPackages: vi.fn(async () => ({ agents: [{ name: "Writer", kind: "agent" as const, address: "/Writer" }], teams: [] })),
    readSetupCode: vi.fn(async () => ({ setupCode: "ABCD-EFGH", expiresAt: "2026-12-07T12:10:00.000Z" })),
    waitUntilAnswering: vi.fn(async () => undefined),
  };
  const records = new ComputerRecordsStore(dataDir);
  const changePeer = (nodeId: string, change: Partial<PeerNode>): PeerNode => {
    peers = peers.map((peer) => (peer.nodeId === nodeId ? { ...peer, ...change } : peer));
    return peers.find((peer) => peer.nodeId === nodeId)!;
  };
  const peerDirectory = {
    list: async () => peers,
    remove: vi.fn(async (nodeId: string) => { peers = peers.filter((peer) => peer.nodeId !== nodeId); }),
    changeAddress: vi.fn(async (nodeId: string, address: string) => changePeer(nodeId, { address })),
    rename: vi.fn(async (nodeId: string, name: string) => changePeer(nodeId, { name })),
  };
  const manager = new ComputerManager({
    docker,
    engine,
    readiness,
    records,
    pairing: pairing as never,
    peers: peerDirectory,
    sharedFolders: folders,
    hostNodeId: async () => HOST,
    relayOffer: async () => ({ AUTOBYTEUS_PROVIDER_RELAYS: "anthropic,openai", AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES: "" }),
    images: { plain: () => PLAIN_IMAGE, node: () => NODE_IMAGE },
    appDataDir: dataDir,
    testCredentialsDir: null,
    isRunActive: () => true,
    isApplicationRun: (runId: string) => runId === APP_RUN.runId,
    runLabelsOf: async (runId: string) => ({ agentName: `agent of ${runId}`, conversation: null, application: null }),
    freePort: async () => (ports += 1),
    portFree: async () => true,
    now: () => clock.now,
    ...managerOverrides,
  });
  // As the composition wires it: an added folder that leaves the list is forgotten by kept computers.
  folders.onRemoved(manager.forgetFolder);
  const recordOf = async (computerId: string) => (await records.read()).find((record) => record.computerId === computerId);
  /** A folder in the home, made (`AutoByteus-Shared/…` for one inside it). */
  const folder = (...parts: string[]) => {
    const dir = path.join(fs.realpathSync(home), ...parts);
    fs.mkdirSync(dir, { recursive: true });
    return dir;
  };
  return {
    manager, docker, role, engine, calls, readiness, pairing, records, recordOf, started, removed, execs, dataDir, home, clock, folders,
    folder, peerDirectory, peers: () => peers, setPeers: (next: PeerNode[]) => { peers = next; },
  };
};
export type Harness = ReturnType<typeof harness>;

/** A temporary computer's input (no name). */
export type TemporaryInput = Extract<CreateComputerInput, { name: null }>;
export const plain = (overrides: Partial<TemporaryInput> = {}): TemporaryInput => ({ name: null, sharedFolders: [], autobyteus: null, ...overrides });
export const withNode = (packageFolder: string, overrides: Partial<TemporaryInput> = {}): TemporaryInput =>
  ({ name: null, sharedFolders: [], autobyteus: { agentPackages: [packageFolder] }, ...overrides });
/** A computer that stays (autobyteus-910): its name and whole listed folders. */
export const named = (name: string, folders: readonly string[] = []): CreateComputerInput =>
  ({ name, sharedFolders: folders.map((folder) => ({ name: folder })), autobyteus: null });

export const deferred = <T = void>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};

/** The manager's announcements, as the application side's relay hears them (autobyteus-752). */
export const listen = (manager: ComputerManager) => {
  const events: ComputerLifecycleEvent[] = [];
  manager.onLifecycle((event) => events.push(event));
  return events;
};

export const refusalOf = async (promise: Promise<unknown>) => {
  const error = await promise.catch((caught) => caught);
  expect(error).toBeInstanceOf(ComputerRefusal);
  return error as ComputerRefusal;
};

/**
 * Runs `step` while no folder can be made for a new computer: a file is where the `computers` folder belongs. A folder
 * without write permission would not do: root, as in a container, still writes to it.
 */
export const withoutComputersFolder = async (h: Harness, step: () => Promise<unknown>) => {
  const computers = path.join(h.dataDir, "computers");
  const aside = `${computers}-aside`;
  fs.mkdirSync(computers, { recursive: true });
  fs.renameSync(computers, aside);
  fs.writeFileSync(computers, "");
  try {
    await step();
  } finally {
    fs.rmSync(computers);
    fs.renameSync(aside, computers);
  }
};

/** Waits for what the engine's queue holds (a stop enqueued by a step that ended the last running computer). */
export const drained = (h: Harness) => h.engine.whenRunning(async () => undefined);
