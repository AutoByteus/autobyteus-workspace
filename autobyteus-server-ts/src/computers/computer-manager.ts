import { randomBytes } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import { createServerLogger } from "../logging/server-app-logger.js";
import type { AvailableCollaboratorEntry } from "../agent-collaboration/collaborators/available-collaborator-entry.js";
import type { PeerDirectory } from "../remote-collaboration/settings/peer-directory.js";
import { PROVIDER_RELAY_PEER_SETTING } from "../credential-proxy/provider-relays/provider-relay-settings.js";
import type { DesktopTarget } from "../desktop-streams/desktop-stream.js";
import type { ComputerDocker } from "./computer-docker.js";
import type { ComputerEngine } from "./computer-engine.js";
import { computersFolder, DATA_IN_COMPUTER, MEMORY_IN_COMPUTER, SHARED_FOLDER_ROOT_IN_COMPUTER, WORKSPACE_IN_COMPUTER } from "./computer-folders.js";
import { resolveAgentPackages, resolveSharedFolders, type SharedFolder } from "./computer-inputs.js";
import type { ComputerLifecycleEvent, ComputerLifecycleListener, ComputerRemovalReason, ComputerSummary } from "./computer-lifecycle.js";
import { ComputerPairingError, type ComputerPairing } from "./computer-pairing.js";
import type { ComputerReadiness } from "./computer-readiness.js";
import type { ComputerRecord, ComputerRecordsStore } from "./computer-records-store.js";
import { ComputerRefusal } from "./computer-refusal.js";
import { COMPUTER_LIMITS } from "./computer-settings.js";

const logger = createServerLogger("computers");

/** How long a new computer's node may take to hand out its setup code. */
const NODE_START_DEADLINE_MS = 180_000;
const EXEC_DEFAULT_SECONDS = 60;
const EXEC_MAX_SECONDS = 600;
const EXEC_OUTPUT_MAX_BYTES = 64 * 1024;
/** `timeout` sends KILL this long after TERM; the Docker client's own limit is a backstop this much later (DS-002). */
const EXEC_KILL_AFTER_SECONDS = 5;
const EXEC_BACKSTOP_EXTRA_SECONDS = 15;
/** At most one `lastUsedAt` write per computer, and one records read per peer node, in this time. */
const USE_THROTTLE_MS = 60_000;
const IDLE_SWEEP_INTERVAL_MS = 60_000;
/** The base image's switch that starts Chromium without its own sandbox (DEC-003). */
const CHROMIUM_NO_SANDBOX_SWITCH = { CHROMIUM_NO_SANDBOX: "1" } as const;

/** Who asks: the run of an agent that has the tools (the only way a computer is created, used or removed). */
export type ComputerCaller = Readonly<{ kind: "run"; runId: string }>;

export type CreateComputerInput = Readonly<{
  sharedFolders: readonly SharedFolder[];
  /** Present: a computer with AutoByteus, with these agent packages imported into its node. */
  autobyteus: Readonly<{ agentPackages: readonly string[] }> | null;
}>;

type CollaboratorAddress = Readonly<{ name: string; address: string }>;

/** data-contract §1.1. */
export type CreatedComputer = Readonly<{
  computerId: string;
  workspaceFolder: string;
  sharedFolders: readonly Readonly<{ name: string; pathInComputer: string }>[];
  node: Readonly<{
    peerName: string;
    runMemoryFolder: string;
    agents: readonly CollaboratorAddress[];
    teams: readonly CollaboratorAddress[];
  }> | null;
}>;

/** data-contract §1.2: `timedOut` means the command was stopped inside the computer at its limit. */
export type ComputerCommandResult = Readonly<{
  exitCode: number | null;
  timedOut: boolean;
  stdout: string;
  stderr: string;
  truncated: boolean;
}>;

/** One computer of a run as Studio lists it (data-contract §2). */
export type RunComputer = Readonly<{ computerId: string; state: "starting" | "ready" }>;

const freeLoopbackPort = (): Promise<number> => new Promise((resolve, reject) => {
  const server = createServer();
  server.once("error", reject);
  server.listen(0, "127.0.0.1", () => {
    const address = server.address();
    server.close(() => (address && typeof address === "object" ? resolve(address.port) : reject(new Error("no port"))));
  });
});

const entryOf = (entry: AvailableCollaboratorEntry): CollaboratorAddress => Object.freeze({ name: entry.name, address: entry.address });

const summaryOf = (record: ComputerRecord): ComputerSummary => Object.freeze({
  computerId: record.computerId,
  state: record.state === "ready" ? "ready" : "starting",
  kind: record.node ? "autobyteus" : "plain",
  createdByRunId: record.createdByRunId,
  createdAt: record.createdAt,
});

/** A start whose computer another owner removed meanwhile (AR-001): that owner removes it; the start cleans up nothing. */
const removedWhileStarting = () => new ComputerRefusal("COMPUTER_REMOVED_WHILE_STARTING",
  "The computer was removed while it started: its application was stopped or removed it.");

/**
 * This node's computers (DS-001, DS-002, DS-003, DS-006, DS-009) and the only reader and writer of their records.
 * Creates one (checks, then one container: a plain desktop from the release's pinned base image, or a computer with
 * AutoByteus from this node's server image, its node paired as a normal peer marked `computer` and relayed through
 * this node), waits until its Chromium answers, runs time-limited commands in it, records its use, and removes it on
 * destroy, after `idleMinutes` without use, at this node's start and when its application asks (autobyteus-752). The
 * limit check and the `starting` write are serialized. Removal removes the container and its volumes, unpairs its node,
 * and keeps its folders. Computers run only in the Computer Engine (autobyteus-770): its start is enqueued in the step that
 * writes a record, its stop in the step that deletes the last one, and every computer goes when its provider stops.
 *
 * Lifecycle (autobyteus-752, AR-001): every state change is a compare-and-set in the serialized tail. `starting → ready`
 * is written and announced in one step; a removal claims `starting | ready → removing`, and only its winner removes;
 * `removed` is announced iff the claimed state was `ready`. So the persisted `ready` is the one record of "announced".
 */
export class ComputerManager {
  private tail: Promise<unknown> = Promise.resolve();
  private idleSweep: NodeJS.Timeout | null = null;
  private sweeping = false;
  private readonly useNotedAt = new Map<string, number>();
  private readonly peerNotedAt = new Map<string, number>();
  private readonly listeners: ComputerLifecycleListener[] = [];

  constructor(private readonly deps: Readonly<{
    /** `remove` is called only through `engine.whenRunning` (a container in a stopped engine is gone with it). */
    docker: Pick<ComputerDocker, "startContainer" | "exec" | "remove">;
    engine: Pick<ComputerEngine, "availability" | "ensureRunning" | "whenRunning" | "stop" | "forget">;
    readiness: Pick<ComputerReadiness, "waitForBrowser">;
    records: Pick<ComputerRecordsStore, "read" | "write">;
    pairing: Pick<ComputerPairing, "connect" | "pair" | "importPackages">;
    peers: Pick<PeerDirectory, "list" | "remove">;
    hostNodeId: () => Promise<string>;
    /** C1's relay lists this node offers a new computer's node now (DEC-109). */
    relayOffer: () => Promise<Readonly<Record<string, string>>>;
    /** The image of each kind (`computer-images.ts`), or `null` when unknown. */
    images: Readonly<{ plain: () => string | null; node: () => string | null }>;
    appDataDir: string;
    /** Folders a computer may never receive beyond the user's credential folders: the test vault when one is set. */
    testVault: string | null;
    /** Whether the calling run can still act, asked at the record write (SR-005); `computers/` imports no execution. */
    isRunActive: (runId: string) => boolean;
    freePort?: () => Promise<number>;
    now?: () => number;
    /** Minutes without use before removal (tests shorten it). */
    idleMinutes?: number;
  }>) {}

  async create(caller: ComputerCaller, input: CreateComputerInput): Promise<CreatedComputer> {
    const refusal = await this.deps.engine.availability();
    if (refusal) throw refusal;
    const autobyteus = input.autobyteus;
    const image = autobyteus ? this.deps.images.node() : this.deps.images.plain();
    if (!image) {
      throw new ComputerRefusal("COMPUTER_IMAGE_UNKNOWN", autobyteus
        ? "This node's release is unknown (a development build), so no server image matches it. Set AUTOBYTEUS_COMPUTER_NODE_IMAGE."
        : "This node's release does not name its desktop image (docker/system-level.json is missing or unreadable).");
    }
    const protectedFolders = { appDataDir: this.deps.appDataDir, testVault: this.deps.testVault };
    const packages = autobyteus ? await resolveAgentPackages(autobyteus.agentPackages, protectedFolders) : [];
    const shared = await resolveSharedFolders(input.sharedFolders, protectedFolders);

    const computerId = `cmp_${randomBytes(5).toString("hex")}`;
    const folderRoot = path.join(await computersFolder(this.deps.appDataDir), computerId);
    const freePort = this.deps.freePort ?? freeLoopbackPort;
    const createdAt = new Date(this.now()).toISOString();
    const record: ComputerRecord = Object.freeze({
      computerId,
      image,
      workspaceFolder: path.join(folderRoot, "workspace"),
      screenPort: await freePort(),
      node: autobyteus
        ? Object.freeze({ port: await freePort(), nodeId: null, runMemoryFolder: path.join(folderRoot, "run-memory") })
        : null,
      createdAt,
      lastUsedAt: createdAt,
      createdByRunId: caller.runId,
      state: "starting",
    });
    const { engineReady } = await this.serialized(async () => {
      // SR-005 (AR-006): every remover ends the runs first and lists afterwards, so a run that ended writes nothing.
      if (!this.deps.isRunActive(caller.runId)) throw new ComputerRefusal("COMPUTER_RUN_ENDED", "The run that asked for this computer has ended.");
      const records = await this.deps.records.read();
      if (records.length >= COMPUTER_LIMITS.maxComputers) {
        throw new ComputerRefusal("COMPUTER_LIMIT_REACHED", `This node already has ${COMPUTER_LIMITS.maxComputers} computers: destroy one first.`);
      }
      await this.deps.records.write([...records, record]);
      // autobyteus-770 DS-002: enqueued in this step (not awaited in it), so the engine sees starts and stops in the order
      // the records changed; a failure is a value here and the start's cleanup below.
      return { engineReady: this.deps.engine.ensureRunning().then(() => null, (error: unknown) => error) };
    });
    try {
      const engineFailure = await engineReady;
      if (engineFailure) throw engineFailure;
      return await this.startComputer(record, packages, shared);
    } catch (error) {
      if (error instanceof ComputerRefusal && error.code === "COMPUTER_REMOVED_WHILE_STARTING") throw error;
      // A refused or failed start leaves nothing behind: container, pairing, record and its new, empty folders. When
      // another owner claimed the removal first, that owner removes it, and the start was removed while it started.
      const ownCleanup = await this.claimRemoval(computerId)
        .then(async (claimed) => (claimed ? (await this.removeClaimed(claimed, "start_failed"), true) : false))
        .catch((cleanup) => {
          logger.error(`Computer ${computerId} could not be cleaned up after a failed start: ${String(cleanup)}`);
          return true;
        });
      if (!ownCleanup) throw removedWhileStarting();
      if (error instanceof ComputerRefusal) throw error;
      if (error instanceof ComputerPairingError) throw new ComputerRefusal(error.code, error.message);
      throw new ComputerRefusal("COMPUTER_START_FAILED", `The computer could not start: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * Runs an argument list (never a shell string) in the caller's ready computer, in its workspace, under `timeout`, so
   * the computer itself stops it at the limit; the Docker client's own limit is only a backstop. A timed-out command
   * exits 124 (TERM) or 137 (KILL) after at least the limit, so a program's own quick 124 is not mistaken for one.
   */
  async runIn(caller: ComputerCaller, computerId: string, argv: readonly string[], timeoutSeconds: number | null): Promise<ComputerCommandResult> {
    if (!Array.isArray(argv) || argv.length === 0 || argv.some((part) => typeof part !== "string")) {
      throw new ComputerRefusal("COMPUTER_ARGUMENT_INVALID", "argv must be a non-empty list of strings.");
    }
    const seconds = timeoutSeconds ?? EXEC_DEFAULT_SECONDS;
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > EXEC_MAX_SECONDS) {
      throw new ComputerRefusal("COMPUTER_ARGUMENT_INVALID", `timeoutSeconds must be a whole number from 1 to ${EXEC_MAX_SECONDS}.`);
    }
    const record = await this.requireOwned(caller, computerId);
    if (record.state !== "ready") throw new ComputerRefusal("COMPUTER_NOT_READY", `Computer ${computerId} is ${record.state}.`);
    await this.recordUse(record.computerId);
    const startedAt = this.now();
    const result = await this.deps.docker.exec(record.computerId,
      ["timeout", "--signal=TERM", `--kill-after=${EXEC_KILL_AFTER_SECONDS}`, String(seconds), ...argv],
      { workdir: WORKSPACE_IN_COMPUTER, timeoutMs: (seconds + EXEC_BACKSTOP_EXTRA_SECONDS) * 1000, maxOutputBytes: EXEC_OUTPUT_MAX_BYTES });
    const timedOut = result.timedOut
      || ((result.exitCode === 124 || result.exitCode === 137) && this.now() - startedAt >= seconds * 1000);
    await this.recordUse(record.computerId, { force: true });
    return Object.freeze({
      exitCode: timedOut ? null : result.exitCode,
      timedOut,
      stdout: result.stdout,
      stderr: result.stderr,
      truncated: result.truncated,
    });
  }

  /** Removes the caller's computer: container and volumes, its node's pairing, record; its folders stay for their results. */
  async destroy(caller: ComputerCaller, computerId: string): Promise<Readonly<{ removed: true; foldersKept: true }>> {
    const record = await this.requireOwned(caller, computerId);
    await this.remove(record.computerId, "destroyed_by_agent");
    return Object.freeze({ removed: true, foldersKept: true });
  }

  /** Removes a computer for `reason` through the removal claim (DS-004), keeping its folders; one already claimed is left. */
  async remove(computerId: string, reason: ComputerRemovalReason): Promise<void> {
    const claimed = await this.claimRemoval(computerId);
    if (claimed) await this.removeClaimed(claimed, reason);
  }

  /** This node's starting or ready computers, oldest first; read in the serialized tail, after queued writes (SR-005). */
  async listComputers(): Promise<readonly ComputerSummary[]> {
    return this.serialized(async () => (await this.deps.records.read())
      .filter((record) => record.state !== "removing")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map(summaryOf));
  }

  /** The computers a run created, oldest first, while they start or are ready (Studio's tiles, data-contract §2). */
  async listForRun(runId: string): Promise<readonly RunComputer[]> {
    return (await this.listComputers())
      .filter((computer) => computer.createdByRunId === runId)
      .map((computer) => Object.freeze({ computerId: computer.computerId, state: computer.state }));
  }

  /** Adds a listener of `ready` and `removed` (the application side's relay in Studio). */
  onLifecycle(listener: ComputerLifecycleListener): void {
    this.listeners.push(listener);
  }

  /** Where a ready computer's screen listens on this node; `null` for any other (data-contract §2.1). */
  async desktopTarget(computerId: string): Promise<DesktopTarget | null> {
    const record = (await this.deps.records.read()).find((entry) => entry.computerId === computerId);
    return record?.state === "ready" ? Object.freeze({ host: "127.0.0.1", port: record.screenPort }) : null;
  }

  /** A person typed or pointed on the computer's screen in Control mode: that is use (DS-005); at most one write a minute. */
  noteControlInput(computerId: string): void {
    void this.recordUse(computerId);
  }

  /**
   * A signed request from a peer node reached this node (DS-009). When that node is a computer's node, its computer is
   * in use (a delegated run working there calls this node for its model calls and results). At most one records read
   * a minute per node; never throws.
   */
  notePeerActivity(nodeId: string): void {
    const now = this.now();
    const last = this.peerNotedAt.get(nodeId);
    if (last !== undefined && now - last < USE_THROTTLE_MS) return;
    this.peerNotedAt.set(nodeId, now);
    void this.deps.records.read()
      .then((records) => records.find((record) => record.node?.nodeId === nodeId))
      .then((record) => (record ? this.recordUse(record.computerId) : undefined))
      .catch((error) => logger.warn(`A peer request could not be recorded as computer use: ${String(error)}`));
  }

  /**
   * Starts the idle sweep: once a minute, every ready computer unused for `idleMinutes` is removed (DS-006). A sweep
   * still removing (Docker slow to answer) is not overlapped by the next one.
   */
  startIdleSweep(): void {
    if (this.idleSweep) return;
    this.idleSweep = setInterval(() => {
      if (this.sweeping) return;
      this.sweeping = true;
      void this.removeIdle().finally(() => { this.sweeping = false; });
    }, IDLE_SWEEP_INTERVAL_MS);
    this.idleSweep.unref?.();
  }

  /** One idle sweep: removes every ready computer whose last use is `idleMinutes` old; logs and goes on. */
  async removeIdle(): Promise<void> {
    const idleMinutes = this.deps.idleMinutes ?? COMPUTER_LIMITS.idleMinutes;
    const now = this.now();
    let records: readonly ComputerRecord[];
    try {
      records = await this.deps.records.read();
    } catch (error) {
      logger.warn(`The idle sweep could not read the computers: ${String(error)}`);
      return;
    }
    for (const record of records) {
      if (record.state !== "ready" || now - Date.parse(record.lastUsedAt) < idleMinutes * 60_000) continue;
      logger.info(`Computer ${record.computerId} was not used for ${idleMinutes} minutes; removing it.`);
      await this.remove(record.computerId, "idle")
        .catch((error) => logger.warn(`Idle computer ${record.computerId} not removed: ${String(error)}`));
    }
  }

  /**
   * The provider of the Computer Engine stopped (autobyteus-770 DS-004: turned off, updated or removed): the engine is
   * forgotten and every computer removed with `computer_engine_stopped`. Logs and goes on; never rejects.
   */
  async engineStopped(): Promise<void> {
    try {
      await this.deps.engine.forget();
      for (const record of await this.deps.records.read()) {
        await this.claimRemoval(record.computerId)
          .then((claimed) => (claimed ? this.removeClaimed(claimed, "computer_engine_stopped") : undefined))
          .catch((error) => logger.warn(`Computer ${record.computerId} not removed after the Computer Engine stopped: ${String(error)}`));
      }
    } catch (error) {
      logger.warn(`The computers were not removed after the Computer Engine stopped: ${String(error)}`);
    }
  }

  /** This node's start (752 DS-009): the start sweep, then the idle sweep; called once the application side listens. */
  async start(): Promise<void> {
    await this.sweepAtStart();
    this.startIdleSweep();
  }

  /**
   * At this node's start (DS-003; autobyteus-770 DS-006): every computer from before it has no owner run any more. Stops
   * the engine first (a crash may have left it running; its containers stop with it and go at its next start), then
   * removes every listed computer (also one an earlier process left `removing`; `removed(node_restarted)` announced for
   * those persisted `ready`) and every peer marked `computer`. Logs and goes on; never throws.
   */
  async sweepAtStart(): Promise<void> {
    try {
      await this.deps.engine.stop();
      for (const record of await this.deps.records.read()) {
        await this.claimRemoval(record.computerId, { leftRemoving: true })
          .then((claimed) => (claimed ? this.removeClaimed(claimed, "node_restarted") : undefined))
          .catch((error) => logger.warn(`Computer ${record.computerId} not removed at start: ${String(error)}`));
      }
      for (const peer of await this.deps.peers.list()) {
        if (peer.computer) await this.deps.peers.remove(peer.nodeId).catch(() => undefined);
      }
    } catch (error) {
      logger.warn(`The computer start sweep did not finish: ${String(error)}`);
    }
  }

  /** Stops the idle sweep (server shutdown); the computers themselves go at the next start. */
  close(): void {
    if (this.idleSweep) clearInterval(this.idleSweep);
    this.idleSweep = null;
  }

  private async startComputer(record: ComputerRecord, packages: readonly string[], shared: readonly SharedFolder[]): Promise<CreatedComputer> {
    const { computerId, node } = record;
    await mkdir(record.workspaceFolder, { recursive: true });
    if (node) await mkdir(node.runMemoryFolder, { recursive: true });
    const hostNodeId = await this.deps.hostNodeId();
    const started = await this.deps.docker.startContainer({
      computerId,
      hostNodeId,
      image: record.image,
      screenPort: record.screenPort,
      nodePort: node?.port ?? null,
      memory: COMPUTER_LIMITS.memory,
      cpus: COMPUTER_LIMITS.cpus,
      mounts: [
        { hostPath: record.workspaceFolder, containerPath: WORKSPACE_IN_COMPUTER, readOnly: false },
        // The node's own memory folder (inside its data volume): the server always keeps memory at <data>/memory.
        ...(node ? [{ hostPath: node.runMemoryFolder, containerPath: MEMORY_IN_COMPUTER, readOnly: false }] : []),
        ...shared.map((folder) => ({ hostPath: folder.path, containerPath: `${SHARED_FOLDER_ROOT_IN_COMPUTER}/${folder.name}`, readOnly: true })),
      ],
      anonymousVolumes: node ? [DATA_IN_COMPUTER, "/root", "/home/autobyteus/server-packages"] : [],
      // data-contract §3.2: the Chromium switch; for a node, the relay and node settings. Never a key, token or credential.
      environment: node
        ? {
          ...CHROMIUM_NO_SANDBOX_SWITCH,
          [PROVIDER_RELAY_PEER_SETTING]: hostNodeId,
          ...(await this.deps.relayOffer()),
          AUTOBYTEUS_TEMP_WORKSPACE_DIR: WORKSPACE_IN_COMPUTER,
          AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${node.port}`,
        }
        : { ...CHROMIUM_NO_SANDBOX_SWITCH },
    });
    if (started.exitCode !== 0) {
      if (/manifest unknown|not found|pull access denied|repository does not exist/i.test(started.stderr)) {
        throw new ComputerRefusal("COMPUTER_IMAGE_UNKNOWN", `The image ${record.image} is not available.`);
      }
      throw new ComputerRefusal("COMPUTER_START_FAILED", `Docker could not start the computer: ${started.stderr.trim().slice(0, 300)}`);
    }
    let createdNode: CreatedComputer["node"] = null;
    if (node) {
      const session = await this.deps.pairing.connect(computerId, `http://127.0.0.1:${node.port}`, this.now() + NODE_START_DEADLINE_MS);
      const nodeId = await this.deps.pairing.pair(session, computerId);
      await this.updateStarting(computerId, (current) => ({ ...current, node: Object.freeze({ ...node, nodeId }) }));
      const imported = await this.deps.pairing.importPackages(session, computerId, packages);
      createdNode = Object.freeze({
        peerName: computerId,
        runMemoryFolder: node.runMemoryFolder,
        agents: imported.agents.map(entryOf),
        teams: imported.teams.map(entryOf),
      });
    }
    await this.deps.readiness.waitForBrowser(computerId);
    await this.updateStarting(computerId, (current) => ({ ...current, state: "ready", lastUsedAt: new Date(this.now()).toISOString() }));
    return Object.freeze({
      computerId,
      workspaceFolder: record.workspaceFolder,
      sharedFolders: shared.map((folder) => Object.freeze({ name: folder.name, pathInComputer: `${SHARED_FOLDER_ROOT_IN_COMPUTER}/${folder.name}` })),
      node: createdNode,
    });
  }

  /**
   * Writes `lastUsedAt` now for a computer still listed and not being removed: at most once a minute per computer,
   * unless `force` (the end of a command, which may have run longer than the idle limit).
   */
  private async recordUse(computerId: string, options: Readonly<{ force?: boolean }> = {}): Promise<void> {
    const now = this.now();
    const last = this.useNotedAt.get(computerId);
    if (!options.force && last !== undefined && now - last < USE_THROTTLE_MS) return;
    this.useNotedAt.set(computerId, now);
    await this.serialized(async () => {
      const records = await this.deps.records.read();
      const current = records.find((entry) => entry.computerId === computerId);
      if (!current || current.state === "removing") return;
      const changed = Object.freeze({ ...current, lastUsedAt: new Date(now).toISOString() });
      await this.deps.records.write(records.map((entry) => (entry.computerId === computerId ? changed : entry)));
    }).catch((error) => logger.warn(`The use of computer ${computerId} could not be recorded: ${String(error)}`));
  }

  /**
   * The removal claim (AR-001), in one serialized step: `starting | ready → removing`. Returns the record as it was (its
   * state is the claimed one), or `null` when it is gone or already `removing` (its claimer removes it). The start
   * sweep also claims a record an earlier process left `removing` (`leftRemoving`).
   */
  private claimRemoval(computerId: string, options: Readonly<{ leftRemoving?: boolean }> = {}): Promise<ComputerRecord | null> {
    return this.serialized(async () => {
      const records = await this.deps.records.read();
      const current = records.find((entry) => entry.computerId === computerId);
      if (!current || (current.state === "removing" && !options.leftRemoving)) return null;
      await this.deps.records.write(records.map((entry) => (entry === current ? Object.freeze({ ...current, state: "removing" as const }) : entry)));
      return current;
    });
  }

  /**
   * Removes a claimed computer: container and volumes → its node's pairing (record and mark gone) → record, announcing
   * `removed(reason)` in the same step iff it was `ready`; its folders stay unless its start failed. When the container
   * or pairing cannot be removed, a `ready` record is put back, so the next removal (destroy, the idle sweep, Stop's Try
   * again) repeats it and its `removed` is still announced once. The step that deletes the last record enqueues the
   * engine's stop (autobyteus-770 DS-003, REQ-005).
   */
  private async removeClaimed(claimed: ComputerRecord, reason: ComputerRemovalReason): Promise<void> {
    const { computerId, node } = claimed;
    this.useNotedAt.delete(computerId);
    try {
      await this.deps.engine.whenRunning(() => this.deps.docker.remove(computerId));
      if (node) {
        const peer = (await this.deps.peers.list()).find((entry) =>
          (node.nodeId !== null && entry.nodeId === node.nodeId) || (entry.computer && entry.name === computerId));
        if (peer) {
          await this.deps.peers.remove(peer.nodeId);
          this.peerNotedAt.delete(peer.nodeId);
        }
      }
    } catch (error) {
      if (claimed.state === "ready") {
        await this.serialized(async () => {
          const records = await this.deps.records.read();
          await this.deps.records.write(records.map((entry) => (entry.computerId === computerId && entry.state === "removing" ? claimed : entry)));
        }).catch(() => undefined);
      }
      throw error;
    }
    await this.serialized(async () => {
      const left = (await this.deps.records.read()).filter((entry) => entry.computerId !== computerId);
      await this.deps.records.write(left);
      if (claimed.state === "ready") this.announce({ type: "removed", computer: summaryOf(claimed), reason });
      if (left.length === 0) void this.deps.engine.stop();
    });
    if (reason === "start_failed") await rm(path.dirname(claimed.workspaceFolder), { recursive: true, force: true });
  }

  private announce(event: ComputerLifecycleEvent): void {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (error) {
        logger.warn(`A computer ${event.type} announcement listener failed for ${event.computer.computerId}: ${String(error)}`);
      }
    }
  }

  private async requireOwned(caller: ComputerCaller, computerId: unknown): Promise<ComputerRecord> {
    const record = typeof computerId === "string"
      ? (await this.deps.records.read()).find((entry) => entry.computerId === computerId)
      : undefined;
    if (!record) {
      throw new ComputerRefusal("COMPUTER_NOT_FOUND", `There is no computer ${String(computerId)} on this node `
        + `(a computer unused for ${this.deps.idleMinutes ?? COMPUTER_LIMITS.idleMinutes} minutes is removed; create a new one).`);
    }
    if (caller.runId !== record.createdByRunId) {
      throw new ComputerRefusal("COMPUTER_NOT_YOURS", `Computer ${record.computerId} was created by another run.`);
    }
    return record;
  }

  /**
   * A start's own write to its `starting` record; one that becomes `ready` is announced in the same serialized step
   * (AR-001). A record that is no longer `starting`, or gone, was removed while it started.
   */
  private updateStarting(computerId: string, change: (record: ComputerRecord) => ComputerRecord): Promise<void> {
    return this.serialized(async () => {
      const records = await this.deps.records.read();
      const current = records.find((entry) => entry.computerId === computerId);
      if (current?.state !== "starting") throw removedWhileStarting();
      const changed = Object.freeze(change(current));
      await this.deps.records.write(records.map((entry) => (entry === current ? changed : entry)));
      if (changed.state === "ready") this.announce({ type: "ready", computer: summaryOf(changed) });
    });
  }

  private now(): number {
    return (this.deps.now ?? Date.now)();
  }

  private serialized<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.tail.then(operation, operation);
    this.tail = next.catch(() => undefined);
    return next;
  }
}
