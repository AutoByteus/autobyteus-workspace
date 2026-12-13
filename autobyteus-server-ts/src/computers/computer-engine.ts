import { createServerLogger } from "../logging/server-app-logger.js";
import type { ComputerDocker } from "./computer-docker.js";
import type { ComputerEngineRole } from "./computer-engine-role.js";
import type { HostFolder } from "./computer-folders.js";
import { ComputerRefusal } from "./computer-refusal.js";

const logger = createServerLogger("computers");

/** An engine start of an older epoch: the provider was turned off, updated or removed meanwhile (`release`). */
const releasedWhileStarting = () =>
  new ComputerRefusal("COMPUTER_ENGINE_UNAVAILABLE", "The Computer Engine was turned off, updated or removed while it started.");

/**
 * The engine computers run in, as core sees it (autobyteus-770 DS-002, DS-003, DS-004, DS-006): whether it is running,
 * and one queue for its start, its stop, and removals that must wait for a start in flight. Starting it connects
 * `ComputerDocker` to its endpoint, remembers the folders the virtual machine got (`applied`, autobyteus-808 DS-002), and
 * then removes the containers and labelled volumes this node left in it except the kept computers' (`keep`; an engine
 * start is the only moment no other computer has a container yet: each is started after this step). `ComputerManager`
 * enqueues `ensureRunning` and `stop` only inside its own serialized steps, so this queue sees them in the order the
 * records changed.
 *
 * `release()` (SR-008, the provider is about to stop) acts at once, outside the queue, and advances the epoch: a start
 * of an older epoch never connects, and a removal no longer waits for it (SR-009 AR-009), so nothing awaited before the
 * provider's stop waits on this queue.
 */
export class ComputerEngine {
  private queue: Promise<unknown> = Promise.resolve();
  private running = false;
  /** The folders the running virtual machine was started with; `null` while it is not running. */
  private appliedFolders: readonly HostFolder[] | null = null;
  private epoch = 0;
  /** The `ensureRunning` calls of the current epoch not yet settled, the one in flight at the queue's head included. */
  private startsPending = 0;

  constructor(private readonly deps: Readonly<{
    role: Pick<ComputerEngineRole, "unavailable" | "start" | "stop">;
    docker: Pick<ComputerDocker, "connect" | "disconnect" | "listHostComputers" | "remove" | "listHostVolumes" | "removeVolume">;
    /** The folders the engine's virtual machine shares at a start (`SharedFolders.hostFolders`). */
    hostFolders: () => Promise<readonly HostFolder[]>;
    hostNodeId: () => Promise<string>;
  }>) {}

  /** Why no computer can be created now, or `null` (C-3). */
  availability(): Promise<ComputerRefusal | null> {
    return this.deps.role.unavailable();
  }

  /** The folders the running virtual machine got at its start (C-2), or `null` when it is not running. */
  applied(): readonly HostFolder[] | null {
    return this.running ? this.appliedFolders : null;
  }

  /** Whether the engine runs or a start of it is pending: a call through `whenRunning` then reaches it. */
  isRunning(): boolean {
    return this.running || this.startsPending > 0;
  }

  /**
   * The engine runs when this resolves; refuses as the role does (`COMPUTER_ENGINE_UNAVAILABLE`, `COMPUTER_START_FAILED`).
   * A start removes what this node left in the engine except the containers and volumes of `keep` (the kept computers).
   */
  ensureRunning(keep: readonly string[]): Promise<void> {
    const epoch = this.epoch;
    this.startsPending += 1;
    const started = this.enqueue(async () => {
      if (epoch !== this.epoch) throw releasedWhileStarting();
      if (this.running) return;
      const hostFolders = await this.deps.hostFolders();
      if (epoch !== this.epoch) throw releasedWhileStarting();
      const endpoint = await this.deps.role.start(hostFolders).catch(async (error: unknown) => {
        // A start that failed after the machine booted (Docker did not answer) left it running: stopped, so no machine
        // runs that core counts as stopped (CRR-003 CR-6). Released meanwhile: the provider's own stop stops it.
        if (epoch === this.epoch) await this.stopProvider();
        throw error;
      });
      // Released while the provider started: its stop is cancelling this start, so the endpoint is going away.
      if (epoch !== this.epoch) throw releasedWhileStarting();
      this.deps.docker.connect(endpoint);
      this.running = true;
      this.appliedFolders = Object.freeze([...hostFolders]);
      await this.removeLeftovers(new Set(keep));
    });
    const settled = () => {
      if (epoch === this.epoch) this.startsPending -= 1;
    };
    started.then(settled, settled);
    return started;
  }

  /**
   * Runs `operation` after any start in flight, only while the engine runs (a container in a stopped engine is gone
   * with it). Not running and no start of this epoch pending: skipped at once, without the queue (AR-009); an item that
   * reaches the queue's head in a later epoch is skipped too.
   */
  whenRunning(operation: () => Promise<void>): Promise<void> {
    if (!this.running && this.startsPending === 0) return Promise.resolve();
    const epoch = this.epoch;
    return this.enqueue(async () => {
      if (epoch === this.epoch && this.running) await operation();
    });
  }

  /**
   * Stops the engine (no computer is left, or this node starts after a crash that left it running). A stop that fails
   * (the provider busy, or its action failed) is logged; the virtual machine then goes at its next stop or the node's.
   */
  stop(): Promise<void> {
    return this.enqueue(async () => {
      this.deps.docker.disconnect();
      this.running = false;
      this.appliedFolders = null;
      await this.stopProvider();
    });
  }

  private stopProvider(): Promise<void> {
    return this.deps.role.stop().then(() => undefined, (error: unknown) => logger.warn(`The Computer Engine did not stop: ${String(error)}`));
  }

  /**
   * The provider is about to stop (turned off, updated or removed; DS-004 step 3): at once, not in the queue, `ComputerDocker`
   * is disconnected, the engine is not running, and a new epoch begins, so a start in flight does not connect.
   */
  release(): void {
    this.deps.docker.disconnect();
    this.running = false;
    this.appliedFolders = null;
    this.epoch += 1;
    this.startsPending = 0;
  }

  /**
   * The containers and labelled volumes this node left in the engine, except the kept computers' (DS-002): a temporary
   * computer's, and a computer deleted while the engine was stopped (DS-011). Logs and goes on (a failed listing fails
   * no start).
   */
  private async removeLeftovers(keep: ReadonlySet<string>): Promise<void> {
    const hostNodeId = await this.deps.hostNodeId();
    try {
      for (const computerId of await this.deps.docker.listHostComputers(hostNodeId)) {
        if (keep.has(computerId)) continue;
        await this.deps.docker.remove(computerId)
          .catch((error: unknown) => logger.warn(`Computer container ${computerId} not removed at the engine's start: ${String(error)}`));
      }
      for (const volume of await this.deps.docker.listHostVolumes(hostNodeId)) {
        if (keep.has(volume.computerId)) continue;
        await this.deps.docker.removeVolume(volume.name)
          .catch((error: unknown) => logger.warn(`Computer volume ${volume.name} not removed at the engine's start: ${String(error)}`));
      }
    } catch (error) {
      logger.warn(`The computer containers and volumes left in the Computer Engine were not listed: ${String(error)}`);
    }
  }

  private enqueue(operation: () => Promise<void>): Promise<void> {
    const next = this.queue.then(operation, operation);
    this.queue = next.catch(() => undefined);
    return next;
  }
}
