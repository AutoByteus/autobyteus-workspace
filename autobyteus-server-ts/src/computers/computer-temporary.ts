import { randomBytes } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { createServerLogger } from "../logging/server-app-logger.js";
import type { AvailableCollaboratorEntry } from "../agent-collaboration/collaborators/available-collaborator-entry.js";
import type { PeerDirectory } from "../remote-collaboration/settings/peer-directory.js";
import type { CollaboratorAddress, ComputerCaller, CreateComputerInput, CreatedComputer } from "./computer-calls.js";
import { containerSpecOf, environmentOf, pathInComputerOf } from "./computer-container-spec.js";
import type { ComputerDocker } from "./computer-docker.js";
import type { ComputerEngine } from "./computer-engine.js";
import { computersFolder } from "./computer-folders.js";
import type { ComputerImagePulls } from "./computer-image-pulls.js";
import { resolveAgentPackages } from "./computer-inputs.js";
import type { ComputerLifecycleEvent, ComputerLifecycleListener, ComputerRemovalReason } from "./computer-lifecycle.js";
import { ComputerPairingError, type ComputerPairing } from "./computer-pairing.js";
import type { ComputerReadiness } from "./computer-readiness.js";
import { isActive, keptIds, type ComputerRecordSteps } from "./computer-record-steps.js";
import type { ComputerRecord } from "./computer-records-store.js";
import { ComputerRefusal } from "./computer-refusal.js";
import { COMPUTER_LIMITS } from "./computer-settings.js";
import { summaryOf } from "./computer-views.js";
import type { SharedFolders } from "./shared-folders.js";

const logger = createServerLogger("computers");

/** How long a new computer's node may take to hand out its setup code. */
const NODE_START_DEADLINE_MS = 180_000;

const entryOf = (entry: AvailableCollaboratorEntry): CollaboratorAddress => Object.freeze({ name: entry.name, address: entry.address });

/** A start whose computer another owner removed meanwhile (AR-001): that owner removes it; the start cleans up nothing. */
const removedWhileStarting = () => new ComputerRefusal("COMPUTER_REMOVED_WHILE_STARTING",
  "The computer was removed while it started: its application was stopped or removed it.");

/**
 * Temporary computers (739, 752; autobyteus-808 DS-001): an agent's computer, created with folders from the Shared
 * folders list (a plain desktop from the release's pinned base image, or a computer with AutoByteus from this node's
 * server image, its node paired as a normal peer marked `computer`), and removed through the removal claim. Its state
 * machine is today's (`starting → ready → removing`): every change is a step of `ComputerManager`'s records tail;
 * `starting → ready` is written and announced in one step, and `removed` is announced iff the claimed state was `ready`
 * (AR-001), so the persisted `ready` is the one record of "announced". Only `ComputerManager` uses it.
 */
export class TemporaryComputers {
  private readonly listeners: ComputerLifecycleListener[] = [];

  constructor(private readonly deps: Readonly<{
    steps: ComputerRecordSteps;
    docker: Pick<ComputerDocker, "startContainer" | "remove">;
    engine: Pick<ComputerEngine, "availability" | "ensureRunning" | "whenRunning" | "applied">;
    pulls: Pick<ComputerImagePulls, "prepare">;
    readiness: Pick<ComputerReadiness, "waitForBrowser">;
    pairing: Pick<ComputerPairing, "connect" | "pair" | "importPackages">;
    peers: Pick<PeerDirectory, "list" | "remove">;
    sharedFolders: Pick<SharedFolders, "resolveForComputer">;
    hostNodeId: () => Promise<string>;
    relayOffer: () => Promise<Readonly<Record<string, string>>>;
    images: Readonly<{ plain: () => string | null; node: () => string | null }>;
    appDataDir: string;
    testCredentialsDir: string | null;
    isRunActive: (runId: string) => boolean;
    freePort: () => Promise<number>;
    now: () => number;
    engineIdle: (records: readonly ComputerRecord[]) => void;
  }>) {}

  /** Adds a listener of `ready` and `removed` (the application side's relay in Studio). */
  onLifecycle(listener: ComputerLifecycleListener): void {
    this.listeners.push(listener);
  }

  /** An agent's temporary computer (DS-001): its folders from the Shared folders list, then one container. */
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
    const packages = autobyteus ? await resolveAgentPackages(autobyteus.agentPackages, { appDataDir: this.deps.appDataDir, testCredentialsDir: this.deps.testCredentialsDir }) : [];
    const folders = await this.deps.sharedFolders.resolveForComputer(input.sharedFolders, this.deps.engine.applied());
    const computerId = `cmp_${randomBytes(5).toString("hex")}`;
    const folderRoot = path.join(await computersFolder(this.deps.appDataDir), computerId);
    const freePort = this.deps.freePort;
    const createdAt = new Date(this.deps.now()).toISOString();
    const screenPort = await freePort();
    const node = autobyteus ? Object.freeze({ port: await freePort(), nodeId: null, runMemoryFolder: path.join(folderRoot, "run-memory") }) : null;
    const hostNodeId = await this.deps.hostNodeId();
    const owner = Object.freeze({ kind: "run" as const, runId: caller.runId });
    const environment = environmentOf({ node, owner }, hostNodeId, node ? await this.deps.relayOffer() : {});
    const record: ComputerRecord = Object.freeze({
      computerId,
      owner,
      image,
      workspaceFolder: path.join(folderRoot, "workspace"),
      screenPort,
      node,
      applied: Object.freeze({ folders, environment }),
      createdAt,
      lastUsedAt: createdAt,
      state: "starting",
    });
    const { engineReady } = await this.deps.steps.step((records) => {
      // SR-005 (AR-006): every remover ends the runs first and lists afterwards, so a run that ended writes nothing.
      if (!this.deps.isRunActive(caller.runId)) throw new ComputerRefusal("COMPUTER_RUN_ENDED", "The run that asked for this computer has ended.");
      if (records.filter(isActive).length >= COMPUTER_LIMITS.maxRunning) {
        throw new ComputerRefusal("COMPUTER_LIMIT_REACHED", `${COMPUTER_LIMITS.maxRunning} computers are running on this node: `
          + "destroy one of yours, or ask the user to stop one.");
      }
      // autobyteus-770 DS-002: enqueued in this step (not awaited in it), so the engine sees starts and stops in the order
      // the records changed; a failure is a value here and the start's cleanup below. Wrapped: a promise as the step's
      // value would be awaited inside the tail, so every later step would wait for the engine's start.
      const engineReady = this.deps.engine.ensureRunning(keptIds(records)).then(() => null, (error: unknown) => error);
      return { write: [...records, record], value: { engineReady } };
    });
    try {
      const engineFailure = await engineReady;
      if (engineFailure) throw engineFailure;
      return await this.startTemporary(record, packages, hostNodeId);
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
   * The removal claim of a temporary computer (AR-001), in one step: `starting | ready → removing`. Returns the record
   * as it was, or `null` when it is gone, kept, or already `removing` (its claimer removes it); the start sweep also
   * claims a record an earlier process left `removing` (`leftRemoving`).
   */
  claimRemoval(computerId: string, options: Readonly<{ leftRemoving?: boolean }> = {}): Promise<ComputerRecord | null> {
    return this.deps.steps.update(computerId, (current) => (!current || current.owner.kind !== "run" || (current.state === "removing" && !options.leftRemoving)
      ? null : { ...current, state: "removing" }));
  }

  /**
   * Removes a claimed temporary computer: container and volumes → its node's peer → record, announcing `removed(reason)`
   * in the same step iff it was `ready`; its folders stay unless its start failed. When the container or peer cannot be
   * removed, a `ready` record is put back, so the next removal repeats it and its `removed` is still announced once.
   */
  async removeClaimed(claimed: ComputerRecord, reason: ComputerRemovalReason): Promise<void> {
    const { computerId, node } = claimed;
    try {
      await this.deps.engine.whenRunning(() => this.deps.docker.remove(computerId));
      if (node) {
        const peer = (await this.deps.peers.list()).find((entry) =>
          (node.nodeId !== null && entry.nodeId === node.nodeId) || (entry.computer && entry.name === computerId));
        if (peer) await this.deps.peers.remove(peer.nodeId);
      }
    } catch (error) {
      if (claimed.state === "ready") {
        await this.deps.steps.update(computerId, (current) => (current?.state === "removing" ? claimed : null)).catch(() => undefined);
      }
      throw error;
    }
    await this.deps.steps.update(computerId, (current) => (current ? "delete" : null), (left) => {
      if (claimed.state === "ready") this.announce({ type: "removed", computer: summaryOf(claimed), reason });
      this.deps.engineIdle(left);
    });
    if (reason === "start_failed") await rm(path.dirname(claimed.workspaceFolder), { recursive: true, force: true });
  }

  private async startTemporary(record: ComputerRecord, packages: readonly string[], hostNodeId: string): Promise<CreatedComputer> {
    const { computerId, node } = record;
    const applied = record.applied!;
    await mkdir(record.workspaceFolder, { recursive: true });
    if (node) await mkdir(node.runMemoryFolder, { recursive: true });
    await this.deps.pulls.prepare(computerId, record.image, { what: node ? "autobyteus" : "desktop", version: null });
    const started = await this.deps.docker.startContainer(containerSpecOf(record, hostNodeId, { image: record.image, ...applied }));
    if (started.exitCode !== 0) {
      if (/manifest unknown|not found|pull access denied|repository does not exist/i.test(started.stderr)) {
        throw new ComputerRefusal("COMPUTER_IMAGE_UNKNOWN", `The image ${record.image} is not available.`);
      }
      throw new ComputerRefusal("COMPUTER_START_FAILED", `Docker could not start the computer: ${started.stderr.trim().slice(0, 300)}`);
    }
    let createdNode: CreatedComputer["node"] = null;
    if (node) {
      const session = await this.deps.pairing.connect(computerId, `http://127.0.0.1:${node.port}`, this.deps.now() + NODE_START_DEADLINE_MS);
      const nodeId = await this.deps.pairing.pair(session, computerId);
      await this.updateStarting(computerId, (current) => ({ ...current, node: Object.freeze({ ...node, nodeId }) }));
      const imported = await this.deps.pairing.importPackages(session, computerId, packages);
      createdNode = Object.freeze({
        peerName: computerId, runMemoryFolder: node.runMemoryFolder, agents: imported.agents.map(entryOf), teams: imported.teams.map(entryOf),
      });
    }
    await this.deps.readiness.waitForBrowser(computerId);
    await this.updateStarting(computerId, (current) => ({ ...current, state: "ready", lastUsedAt: new Date(this.deps.now()).toISOString() }));
    return Object.freeze({
      computerId,
      workspaceFolder: record.workspaceFolder,
      sharedFolders: applied.folders.map((folder) => Object.freeze({
        name: folder.name, pathInComputer: pathInComputerOf(folder), access: folder.writable ? "read, write" as const : "read" as const,
      })),
      node: createdNode,
    });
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

  /** A temporary start's own write to its `starting` record; `ready` is announced in the same step (AR-001). */
  private async updateStarting(computerId: string, change: (record: ComputerRecord) => ComputerRecord): Promise<void> {
    const before = await this.deps.steps.update(computerId, (current) => (current?.state === "starting" ? change(current) : null), (records) => {
      const changed = records.find((record) => record.computerId === computerId);
      if (changed?.state === "ready") this.announce({ type: "ready", computer: summaryOf(changed) });
    });
    if (!before) throw removedWhileStarting();
  }
}
