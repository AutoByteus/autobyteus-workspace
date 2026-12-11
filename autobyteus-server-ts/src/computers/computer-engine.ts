import { createServerLogger } from "../logging/server-app-logger.js";
import type { ComputerDocker } from "./computer-docker.js";
import type { ComputerEngineRole } from "./computer-engine-role.js";
import type { HostFolder } from "./computer-folders.js";
import type { ComputerRefusal } from "./computer-refusal.js";

const logger = createServerLogger("computers");

/**
 * The engine computers run in, as core sees it (autobyteus-770 DS-002, DS-003, DS-004, DS-006): whether it is running,
 * and one queue for its start, its stop, forgetting it, and removals that must wait for a start in flight. Starting it
 * connects `ComputerDocker` to its endpoint and then removes the containers this node left in it (an engine start is
 * the only moment no current computer has a container yet: each is started after this step). `ComputerManager` enqueues
 * `ensureRunning` and `stop` only inside its own serialized steps, so this queue sees them in the order the records changed.
 */
export class ComputerEngine {
  private queue: Promise<unknown> = Promise.resolve();
  private running = false;

  constructor(private readonly deps: Readonly<{
    role: Pick<ComputerEngineRole, "unavailable" | "start" | "stop">;
    docker: Pick<ComputerDocker, "connect" | "disconnect" | "listHostComputers" | "remove">;
    /** The folders the engine's virtual machine shares (`engineHostFolders`). */
    hostFolders: () => Promise<readonly HostFolder[]>;
    hostNodeId: () => Promise<string>;
  }>) {}

  /** Why no computer can be created now, or `null` (C-3). */
  availability(): Promise<ComputerRefusal | null> {
    return this.deps.role.unavailable();
  }

  /** The engine runs when this resolves; refuses as the role does (`COMPUTER_ENGINE_UNAVAILABLE`, `COMPUTER_START_FAILED`). */
  ensureRunning(): Promise<void> {
    return this.enqueue(async () => {
      if (this.running) return;
      const endpoint = await this.deps.role.start(await this.deps.hostFolders());
      this.deps.docker.connect(endpoint);
      this.running = true;
      await this.removeLeftovers();
    });
  }

  /** Runs `operation` after any start in flight, only while the engine runs (a container in a stopped engine is gone with it). */
  whenRunning(operation: () => Promise<void>): Promise<void> {
    return this.enqueue(async () => {
      if (this.running) await operation();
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
      await this.deps.role.stop().catch((error: unknown) => logger.warn(`The Computer Engine did not stop: ${String(error)}`));
    });
  }

  /** The provider stopped by itself (turned off, updated or removed): disconnects without calling it. */
  forget(): Promise<void> {
    return this.enqueue(async () => {
      this.deps.docker.disconnect();
      this.running = false;
    });
  }

  /** The containers this node left in the engine when it stopped; logs and goes on (a failed listing fails no create). */
  private async removeLeftovers(): Promise<void> {
    try {
      for (const computerId of await this.deps.docker.listHostComputers(await this.deps.hostNodeId())) {
        await this.deps.docker.remove(computerId)
          .catch((error: unknown) => logger.warn(`Computer container ${computerId} not removed at the engine's start: ${String(error)}`));
      }
    } catch (error) {
      logger.warn(`The computer containers left in the Computer Engine were not listed: ${String(error)}`);
    }
  }

  private enqueue(operation: () => Promise<void>): Promise<void> {
    const next = this.queue.then(operation, operation);
    this.queue = next.catch(() => undefined);
    return next;
  }
}
