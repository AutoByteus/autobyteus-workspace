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
import {
  ComputerFolderError,
  DATA_IN_COMPUTER,
  isSharedFolderName,
  MEMORY_IN_COMPUTER,
  resolveGivenFolder,
  SHARED_FOLDER_ROOT_IN_COMPUTER,
  WORKSPACE_IN_COMPUTER,
} from "./computer-folders.js";
import { ComputerPairingError, type ComputerPairing } from "./computer-pairing.js";
import type { ComputerPlatformCheck } from "./computer-platform.js";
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

type SharedFolder = Readonly<{ path: string; name: string }>;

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

/**
 * This node's computers (DS-001, DS-002, DS-003, DS-006, DS-009) and the only reader and writer of their records.
 * Creates one (checks, then one container: a plain desktop from the release's pinned base image, or a computer with
 * AutoByteus from this node's server image, its node paired as a normal peer marked `computer` and relayed through
 * this node), waits until its Chromium answers, runs time-limited commands in it, records its use, and removes it on
 * destroy, after `idleMinutes` without use and at this node's start. The limit check and the `starting` write are
 * serialized. Removal removes the container and its volumes, unpairs its node, and keeps its folders.
 */
export class ComputerManager {
  private tail: Promise<unknown> = Promise.resolve();
  private idleSweep: NodeJS.Timeout | null = null;
  private sweeping = false;
  private readonly useNotedAt = new Map<string, number>();
  private readonly peerNotedAt = new Map<string, number>();

  constructor(private readonly deps: Readonly<{
    docker: Pick<ComputerDocker, "startContainer" | "exec" | "remove" | "listHostComputers">;
    readiness: Pick<ComputerReadiness, "waitForBrowser">;
    records: Pick<ComputerRecordsStore, "read" | "write">;
    pairing: Pick<ComputerPairing, "connect" | "pair" | "importPackages">;
    peers: Pick<PeerDirectory, "list" | "remove">;
    checkPlatform: () => Promise<ComputerPlatformCheck>;
    hostNodeId: () => Promise<string>;
    /** C1's relay lists this node offers a new computer's node now (DEC-109). */
    relayOffer: () => Promise<Readonly<Record<string, string>>>;
    /** The image of each kind (`computer-images.ts`), or `null` when unknown. */
    images: Readonly<{ plain: () => string | null; node: () => string | null }>;
    appDataDir: string;
    /** Folders a computer may never receive beyond the user's credential folders: the test vault when one is set. */
    testVault: string | null;
    freePort?: () => Promise<number>;
    now?: () => number;
    /** Minutes without use before removal (tests shorten it). */
    idleMinutes?: number;
  }>) {}

  async create(caller: ComputerCaller, input: CreateComputerInput): Promise<CreatedComputer> {
    const platform = await this.deps.checkPlatform();
    if (!platform.supported) throw new ComputerRefusal(platform.code, platform.message);
    const autobyteus = input.autobyteus;
    const image = autobyteus ? this.deps.images.node() : this.deps.images.plain();
    if (!image) {
      throw new ComputerRefusal("COMPUTER_IMAGE_UNKNOWN", autobyteus
        ? "This node's release is unknown (a development build), so no server image matches it. Set AUTOBYTEUS_COMPUTER_NODE_IMAGE."
        : "This node's release does not name its desktop image (docker/system-level.json is missing or unreadable).");
    }
    const packages = autobyteus ? await this.resolvePackages(autobyteus.agentPackages) : [];
    const shared = await this.resolveShared(input.sharedFolders);

    const computerId = `cmp_${randomBytes(5).toString("hex")}`;
    const folderRoot = path.join(this.deps.appDataDir, "computers", computerId);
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
    await this.serialized(async () => {
      const records = await this.deps.records.read();
      if (records.length >= COMPUTER_LIMITS.maxComputers) {
        throw new ComputerRefusal("COMPUTER_LIMIT_REACHED", `This node already has ${COMPUTER_LIMITS.maxComputers} computers: destroy one first.`);
      }
      await this.deps.records.write([...records, record]);
    });
    try {
      return await this.start(record, packages, shared);
    } catch (error) {
      // A refused or failed start leaves nothing behind: container, pairing, record and its new, empty folders.
      await this.removeRecord(record, { keepFolders: false }).catch((cleanup) =>
        logger.error(`Computer ${computerId} could not be cleaned up after a failed start: ${String(cleanup)}`));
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
    await this.removeRecord(record, { keepFolders: true });
    return Object.freeze({ removed: true, foldersKept: true });
  }

  /** The computers a run created, oldest first, while they start or are ready (Studio's tiles, data-contract §2). */
  async listForRun(runId: string): Promise<readonly RunComputer[]> {
    return (await this.deps.records.read())
      .filter((record) => record.createdByRunId === runId && record.state !== "removing")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((record) => Object.freeze({ computerId: record.computerId, state: record.state as RunComputer["state"] }));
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
      await this.removeRecord(record, { keepFolders: true })
        .catch((error) => logger.warn(`Idle computer ${record.computerId} not removed: ${String(error)}`));
    }
  }

  /**
   * At this node's start (DS-003): every computer from before it has no owner run any more. Removes every listed one,
   * every container labelled with this node, and every peer marked `computer`. Logs and goes on; never throws.
   */
  async sweepAtStart(): Promise<void> {
    try {
      for (const record of await this.deps.records.read()) {
        await this.removeRecord(record, { keepFolders: true })
          .catch((error) => logger.warn(`Computer ${record.computerId} not removed at start: ${String(error)}`));
      }
      const hostNodeId = await this.deps.hostNodeId();
      const containers = await this.deps.docker.listHostComputers(hostNodeId).catch(() => [] as readonly string[]);
      for (const computerId of containers) {
        await this.deps.docker.remove(computerId)
          .catch((error) => logger.warn(`Computer container ${computerId} not removed at start: ${String(error)}`));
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

  private async start(record: ComputerRecord, packages: readonly string[], shared: readonly SharedFolder[]): Promise<CreatedComputer> {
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
      await this.update(computerId, (current) => ({ ...current, node: Object.freeze({ ...node, nodeId }) }));
      const imported = await this.deps.pairing.importPackages(session, computerId, packages);
      createdNode = Object.freeze({
        peerName: computerId,
        runMemoryFolder: node.runMemoryFolder,
        agents: imported.agents.map(entryOf),
        teams: imported.teams.map(entryOf),
      });
    }
    await this.deps.readiness.waitForBrowser(computerId);
    await this.update(computerId, (current) => ({ ...current, state: "ready", lastUsedAt: new Date(this.now()).toISOString() }));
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

  /** `removing` → container and volumes → its node's pairing (record and mark gone) → record; folders by `keepFolders`. */
  private async removeRecord(record: ComputerRecord, options: Readonly<{ keepFolders: boolean }>): Promise<void> {
    this.useNotedAt.delete(record.computerId);
    await this.update(record.computerId, (current) => ({ ...current, state: "removing" })).catch(() => undefined);
    await this.deps.docker.remove(record.computerId);
    if (record.node) {
      const nodeId = (await this.deps.records.read()).find((entry) => entry.computerId === record.computerId)?.node?.nodeId
        ?? record.node.nodeId;
      const peer = (await this.deps.peers.list()).find((entry) =>
        (nodeId !== null && entry.nodeId === nodeId) || (entry.computer && entry.name === record.computerId));
      if (peer) {
        await this.deps.peers.remove(peer.nodeId);
        this.peerNotedAt.delete(peer.nodeId);
      }
    }
    await this.serialized(async () => {
      await this.deps.records.write((await this.deps.records.read()).filter((entry) => entry.computerId !== record.computerId));
    });
    if (!options.keepFolders) await rm(path.dirname(record.workspaceFolder), { recursive: true, force: true });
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

  private async update(computerId: string, change: (record: ComputerRecord) => ComputerRecord): Promise<ComputerRecord> {
    return this.serialized(async () => {
      const records = await this.deps.records.read();
      const current = records.find((entry) => entry.computerId === computerId);
      if (!current) throw new Error(`Computer ${computerId} is no longer listed.`);
      const changed = Object.freeze(change(current));
      await this.deps.records.write(records.map((entry) => (entry.computerId === computerId ? changed : entry)));
      return changed;
    });
  }

  private async resolvePackages(given: readonly unknown[]): Promise<string[]> {
    const resolved: string[] = [];
    for (const folder of given) {
      try {
        resolved.push(await resolveGivenFolder(folder, { appDataDir: this.deps.appDataDir, testVault: this.deps.testVault }));
      } catch (error) {
        throw new ComputerRefusal("COMPUTER_PACKAGE_INVALID",
          `The agent package ${String(folder)} cannot be used: ${error instanceof ComputerFolderError ? error.message : String(error)}`);
      }
    }
    return resolved;
  }

  private async resolveShared(given: readonly SharedFolder[]): Promise<SharedFolder[]> {
    const names = new Set<string>();
    const resolved: SharedFolder[] = [];
    for (const folder of given) {
      const refuse = (reason: string) => new ComputerRefusal("COMPUTER_SHARED_FOLDER_INVALID", `The shared folder ${String(folder?.path)} cannot be used: ${reason}`);
      if (!isSharedFolderName(folder?.name)) throw refuse("its name must be 1 to 40 lower-case letters, digits or '-', starting with a letter or digit.");
      if (names.has(folder.name)) throw refuse(`the name '${folder.name}' is used twice.`);
      names.add(folder.name);
      try {
        resolved.push(Object.freeze({
          path: await resolveGivenFolder(folder.path, { appDataDir: this.deps.appDataDir, testVault: this.deps.testVault }),
          name: folder.name,
        }));
      } catch (error) {
        throw refuse(error instanceof ComputerFolderError ? error.message : String(error));
      }
    }
    return resolved;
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
