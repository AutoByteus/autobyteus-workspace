import { createServer } from "node:net";
import { createServerLogger } from "../logging/server-app-logger.js";
import type { PeerDirectory } from "../remote-collaboration/settings/peer-directory.js";
import type { DesktopTarget } from "../desktop-streams/desktop-stream.js";
import type {
  ComputerCaller, ComputerCommandResult, ComputerSelector, CreateComputerInput, CreatedComputer, KeptComputerChange, KeptComputerInput,
} from "./computer-calls.js";
import type { ComputerDocker } from "./computer-docker.js";
import type { ComputerEngine } from "./computer-engine.js";
import { WORKSPACE_IN_COMPUTER } from "./computer-folders.js";
import { ComputerImagePulls } from "./computer-image-pulls.js";
import { KeptComputers } from "./computer-kept.js";
import type { ComputerLifecycleListener, ComputerRemovalReason, ComputerSummary } from "./computer-lifecycle.js";
import type { ComputerPairing } from "./computer-pairing.js";
import type { ComputerReadiness } from "./computer-readiness.js";
import { ComputerRecordSteps, isActive } from "./computer-record-steps.js";
import type { ComputerRecord, ComputerRecordsStore } from "./computer-records-store.js";
import { ComputerRefusal } from "./computer-refusal.js";
import { COMPUTER_LIMITS } from "./computer-settings.js";
import { TemporaryComputers } from "./computer-temporary.js";
import {
  computersViewOf, summaryOf, usableComputerOf, type ComputerListItem, type ComputersView, type RunLabels, type UsableComputer,
} from "./computer-views.js";
import type { SharedFolders } from "./shared-folders.js";

const logger = createServerLogger("computers");

const EXEC_DEFAULT_SECONDS = 60;
const EXEC_MAX_SECONDS = 600;
const EXEC_OUTPUT_MAX_BYTES = 64 * 1024;
/** `timeout` sends KILL this long after TERM; the Docker client's own limit is a backstop this much later (DS-002). */
const EXEC_KILL_AFTER_SECONDS = 5;
const EXEC_BACKSTOP_EXTRA_SECONDS = 15;
/** At most one `lastUsedAt` write per computer, and one records read per peer node, in this time. */
const USE_THROTTLE_MS = 60_000;
const IDLE_SWEEP_INTERVAL_MS = 60_000;

const listenOnce = (port: number): Promise<number> => new Promise((resolve, reject) => {
  const server = createServer();
  server.once("error", reject);
  server.listen(port, "127.0.0.1", () => {
    const address = server.address();
    server.close(() => (address && typeof address === "object" ? resolve(address.port) : reject(new Error("no port"))));
  });
});
const freeLoopbackPort = (): Promise<number> => listenOnce(0);
const loopbackPortFree = (port: number): Promise<boolean> => listenOnce(port).then(() => true, () => false);

/**
 * This node's computers and the only reader and writer of their records (739, 752, 770; autobyteus-808): the routes and
 * tools call only it. Temporary computers belong to the run that created them (removed by `destroy_computer`, by the
 * user's Close, after `idleMinutes` without use, by their application, when the engine stops and at this node's start);
 * kept computers belong to the user, made in Settings or by a run with a name (`KeptComputers`: stopped, never removed, by
 * idleness, the engine's stops, a run's stop when no command runs in it, and this node's start; deleted only by the user
 * or with the engine's removal). Every state change is a compare-and-set in the
 * serialized records steps; `ready` and `removed` are announced only for temporary computers (DS-R1). The engine stops
 * when no record is `starting | ready | stopping` (`engineIdle`).
 */
export class ComputerManager {
  private readonly steps: ComputerRecordSteps;
  private readonly pulls: ComputerImagePulls;
  private readonly kept: KeptComputers;
  private readonly temporary: TemporaryComputers;
  private idleSweep: NodeJS.Timeout | null = null;
  private sweeping = false;
  private readonly useNotedAt = new Map<string, number>();
  /** How many commands run or wait to run in each computer now (autobyteus-910 DS-004): a run's stop is refused meanwhile. */
  private readonly commands = new Map<string, number>();
  private readonly peerNotedAt = new Map<string, number>();

  constructor(private readonly deps: Readonly<{
    /**
     * Outside a start, `remove`, `stop` and `removeVolume` are called only through `engine.whenRunning`; a kept
     * computer's start calls `remove` directly for its rebuild, after the engine is ready (`computer-kept.ts`).
     */
    docker: Pick<ComputerDocker, "startContainer" | "exec" | "remove" | "stop" | "start" | "containerExists" | "removeVolume" | "imagePresent" | "pullImage">;
    engine: Pick<ComputerEngine, "availability" | "ensureRunning" | "whenRunning" | "stop" | "release" | "applied" | "isRunning">;
    readiness: Pick<ComputerReadiness, "waitForBrowser">;
    records: Pick<ComputerRecordsStore, "read" | "write">;
    pairing: Pick<ComputerPairing, "connect" | "pair" | "importPackages" | "readSetupCode" | "waitUntilAnswering">;
    peers: Pick<PeerDirectory, "list" | "remove" | "changeAddress" | "rename">;
    sharedFolders: Pick<SharedFolders, "resolveForComputer" | "resolveKept" | "listedNames" | "listNamesFor">;
    hostNodeId: () => Promise<string>;
    /** C1's relay lists this node offers a new computer's node now (DEC-109). */
    relayOffer: () => Promise<Readonly<Record<string, string>>>;
    /** The image of each kind (`computer-images.ts`), or `null` when unknown. */
    images: Readonly<{ plain: () => string | null; node: () => string | null }>;
    appDataDir: string;
    /** Folders a computer may never receive beyond the user's credential folders: the test credentials directory. */
    testCredentialsDir: string | null;
    /** Whether the calling run can still act, asked at the record write (SR-005); `computers/` imports no execution. */
    isRunActive: (runId: string) => boolean;
    /** Whether an application's binding owns a run (A-13): its agents never use kept computers, nor does the user close its computers. */
    isApplicationRun: (runId: string) => boolean;
    /** A run's labels for the list (A-12, A-13): its agent and conversation, and its application. */
    runLabelsOf: (runId: string) => Promise<RunLabels>;
    freePort?: () => Promise<number>;
    portFree?: (port: number) => Promise<boolean>;
    now?: () => number;
    /** Minutes without use before a temporary computer is removed and a kept one stopped (tests shorten it). */
    idleMinutes?: number;
  }>) {
    this.steps = new ComputerRecordSteps(deps.records);
    this.pulls = new ComputerImagePulls({ docker: deps.docker });
    this.kept = new KeptComputers({
      steps: this.steps, engine: deps.engine, docker: deps.docker, pulls: this.pulls, readiness: deps.readiness,
      pairing: deps.pairing, peers: deps.peers, sharedFolders: deps.sharedFolders, images: deps.images,
      hostNodeId: deps.hostNodeId, relayOffer: deps.relayOffer, appDataDir: deps.appDataDir,
      freePort: deps.freePort ?? freeLoopbackPort, portFree: deps.portFree ?? loopbackPortFree, now: () => this.now(),
      engineIdle: (records) => this.engineIdle(records),
    });
    this.temporary = new TemporaryComputers({
      steps: this.steps, docker: deps.docker, engine: deps.engine, pulls: this.pulls, readiness: deps.readiness,
      pairing: deps.pairing, peers: deps.peers, sharedFolders: deps.sharedFolders, hostNodeId: deps.hostNodeId,
      relayOffer: deps.relayOffer, images: deps.images, appDataDir: deps.appDataDir, testCredentialsDir: deps.testCredentialsDir,
      isRunActive: deps.isRunActive, freePort: deps.freePort ?? freeLoopbackPort, now: () => this.now(),
      engineIdle: (records) => this.engineIdle(records),
    });
  }

  /** An agent's new computer (DS-001): without a name a temporary one, with a name one that stays, the user's. */
  async create(caller: ComputerCaller, input: CreateComputerInput): Promise<CreatedComputer> {
    if (input.name === null) return this.temporary.create(caller, input);
    if (this.deps.isApplicationRun(caller.runId)) {
      throw new ComputerRefusal("COMPUTER_NOT_YOURS", "An application's agents create only temporary computers: leave out name.");
    }
    const folders = await this.deps.sharedFolders.listNamesFor(input.sharedFolders, this.deps.engine.applied());
    return this.kept.createForRun({ name: input.name, folders }, { isRunActive: () => this.deps.isRunActive(caller.runId) });
  }

  /**
   * Runs an argument list (never a shell string) in a computer the caller may use (DS-013), in its workspace, under
   * `timeout`; a stopped kept computer is started first. A timed-out command exits 124 (TERM) or 137 (KILL) after at
   * least the limit, so a program's own quick 124 is not mistaken for one.
   */
  async runIn(caller: ComputerCaller, selector: ComputerSelector, argv: readonly string[], timeoutSeconds: number | null): Promise<ComputerCommandResult> {
    if (!Array.isArray(argv) || argv.length === 0 || argv.some((part) => typeof part !== "string")) {
      throw new ComputerRefusal("COMPUTER_ARGUMENT_INVALID", "argv must be a non-empty list of strings.");
    }
    const seconds = timeoutSeconds ?? EXEC_DEFAULT_SECONDS;
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > EXEC_MAX_SECONDS) {
      throw new ComputerRefusal("COMPUTER_ARGUMENT_INVALID", `timeoutSeconds must be a whole number from 1 to ${EXEC_MAX_SECONDS}.`);
    }
    const { computerId } = await this.requireUsable(caller, selector);
    return this.asCommand(computerId, async () => {
      // Read in a step, after the command counts: a run's stop claimed before is seen here, one claimed later refuses.
      let record = await this.steps.step((records) => ({ value: records.find((entry) => entry.computerId === computerId) }));
      if (!record || record.state === "removing") throw this.noComputer("computerId" in selector ? selector.computerId : selector.computerName);
      if (record.owner.kind === "user" && (record.state === "stopped" || record.state === "starting")) {
        record = await this.kept.start(computerId, { wait: true });
      }
      if (record.state !== "ready") throw new ComputerRefusal("COMPUTER_NOT_READY", `Computer ${computerId} is ${record.state}.`);
      await this.recordUse(computerId);
      const startedAt = this.now();
      const result = await this.deps.docker.exec(computerId,
        ["timeout", "--signal=TERM", `--kill-after=${EXEC_KILL_AFTER_SECONDS}`, String(seconds), ...argv],
        { workdir: WORKSPACE_IN_COMPUTER, timeoutMs: (seconds + EXEC_BACKSTOP_EXTRA_SECONDS) * 1000, maxOutputBytes: EXEC_OUTPUT_MAX_BYTES });
      const timedOut = result.timedOut
        || ((result.exitCode === 124 || result.exitCode === 137) && this.now() - startedAt >= seconds * 1000);
      await this.recordUse(computerId, { force: true });
      return Object.freeze({ exitCode: timedOut ? null : result.exitCode, timedOut, stdout: result.stdout, stderr: result.stderr, truncated: result.truncated });
    });
  }

  /**
   * A run's stop of a computer that stays (autobyteus-910 DS-002): refused while it starts or a command runs or waits in
   * it, asked inside the stop's own step, so no run's stop ends a command. A stopped one is answered as it is.
   */
  async stopIn(caller: ComputerCaller, selector: ComputerSelector): Promise<UsableComputer> {
    const { computerId, owner } = await this.requireUsable(caller, selector);
    if (owner.kind === "run") {
      throw new ComputerRefusal("COMPUTER_ARGUMENT_INVALID", `Computer ${computerId} is temporary: destroy it with destroy_computer `
        + "when you are done. Only a computer created with a name can be stopped and used again.");
    }
    await this.kept.stop(computerId, "agent", (record) => {
      if (record.state !== "starting" && !this.commands.has(computerId)) return;
      throw new ComputerRefusal("COMPUTER_IN_USE", record.state === "starting"
        ? `${owner.name} is starting: nothing was stopped. Try again when it runs.`
        : `A command is running in ${owner.name}: nothing was stopped. Try again when it has ended.`);
    });
    const left = await this.kept.remaining(computerId);
    if (!left) throw this.noComputer("computerId" in selector ? selector.computerId : selector.computerName);
    return usableComputerOf(left);
  }

  /** Removes the caller's temporary computer; its folders stay. A kept computer is the user's to delete. */
  async destroy(caller: ComputerCaller, computerId: string): Promise<Readonly<{ removed: true; foldersKept: true }>> {
    const record = await this.requireUsable(caller, { computerId });
    if (record.owner.kind === "user") {
      throw new ComputerRefusal("COMPUTER_NOT_YOURS", `${record.owner.name} is the user's computer: only the user deletes it.`);
    }
    await this.remove(record.computerId, "destroyed_by_agent");
    return Object.freeze({ removed: true, foldersKept: true });
  }

  /** Removes a temporary computer for `reason` through the removal claim (DS-004), keeping its folders. */
  async remove(computerId: string, reason: ComputerRemovalReason): Promise<void> {
    this.useNotedAt.delete(computerId);
    const claimed = await this.temporary.claimRemoval(computerId);
    if (claimed) await this.temporary.removeClaimed(claimed, reason);
  }

  /** The user's Close of a temporary computer of his own run (C-E); an application's computer is its application's. */
  async closeTemporary(computerId: string): Promise<void> {
    const record = (await this.steps.read()).find((entry) => entry.computerId === computerId);
    if (!record || record.owner.kind !== "run") throw new ComputerRefusal("COMPUTER_NOT_FOUND", `There is no temporary computer ${computerId}.`);
    if (this.deps.isApplicationRun(record.owner.runId)) {
      throw new ComputerRefusal("COMPUTER_NOT_YOURS", `Computer ${computerId} belongs to an application: its application closes it.`);
    }
    await this.remove(computerId, "closed_by_user");
  }

  /** Every computer for the app (DS-006): records with their runs' labels, downloads and notes. */
  async list(): Promise<ComputersView> {
    const records = await this.steps.read();
    const labels = new Map<string, RunLabels>();
    for (const record of records) {
      if (record.owner.kind === "run" && !labels.has(record.owner.runId)) {
        labels.set(record.owner.runId, await this.deps.runLabelsOf(record.owner.runId)
          .catch(() => Object.freeze({ agentName: null, conversation: null, application: null })));
      }
    }
    return computersViewOf({
      records, labels, progress: this.pulls.current(), notes: this.kept.notesOf(),
      images: this.kept.currentImages(), listedNames: await this.deps.sharedFolders.listedNames(),
    });
  }

  /** The computers an agent may use (C-F `list_computers`): its own temporary ones, and kept ones unless an application runs it. */
  async listUsable(caller: ComputerCaller): Promise<Readonly<{ computers: readonly UsableComputer[] }>> {
    const keptAllowed = !this.deps.isApplicationRun(caller.runId);
    const usable = (await this.steps.read()).filter((record) => record.state !== "removing"
      && (record.owner.kind === "run" ? record.owner.runId === caller.runId : keptAllowed));
    return Object.freeze({ computers: Object.freeze(usable.map(usableComputerOf)) });
  }

  /** Starting or ready computers, oldest first, for applications (752); read after queued steps (SR-005). */
  async listComputers(): Promise<readonly ComputerSummary[]> {
    return this.steps.step((records) => ({
      value: records.filter((record) => record.state === "starting" || record.state === "ready")
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map(summaryOf),
    }));
  }

  async createKept(input: KeptComputerInput): Promise<ComputerListItem> {
    return this.itemOf((await this.kept.create(input)).computerId);
  }

  async startKept(computerId: string): Promise<ComputerListItem> {
    return this.itemOf((await this.kept.start(computerId)).computerId);
  }

  async stopKept(computerId: string): Promise<ComputerListItem> {
    await this.kept.stop(computerId, "user");
    return this.itemOf(computerId);
  }

  async restartKept(computerId: string): Promise<ComputerListItem> {
    return this.itemOf((await this.kept.restart(computerId)).computerId);
  }

  async editKept(computerId: string, change: KeptComputerChange): Promise<ComputerListItem> {
    return this.itemOf((await this.kept.edit(computerId, change)).computerId);
  }

  deleteKept(computerId: string): Promise<void> {
    return this.kept.delete(computerId);
  }

  accessCode(computerId: string): Promise<string> {
    return this.kept.accessCode(computerId);
  }

  /**
   * Restart now (DS-005): in one step temporary computers are claimed for removal and kept ones move to `stopping` (their
   * starts ended); the engine's stop is enqueued there and awaited outside the tail; then the claimed temporary
   * computers go (their containers went with the VM) and the kept ones are `stopped`.
   */
  async restartEngine(): Promise<void> {
    const { claimed, stopped } = await this.steps.step((records) => {
      const claimedNow: ComputerRecord[] = [];
      const next = records.map((record): ComputerRecord => {
        if (record.state !== "starting" && record.state !== "ready") return record;
        if (record.owner.kind === "run") {
          claimedNow.push(record);
          return Object.freeze({ ...record, state: "removing" });
        }
        this.kept.endStart(record.computerId, "engine");
        return Object.freeze({ ...record, state: "stopping" });
      });
      return { write: next, value: { claimed: claimedNow, stopped: this.deps.engine.stop() } };
    });
    await stopped;
    for (const record of claimed) {
      await this.temporary.removeClaimed(record, "computer_engine_stopped")
        .catch((error) => logger.warn(`Computer ${record.computerId} not removed as the Computer Engine restarted: ${String(error)}`));
    }
    await this.steps.step((records) => ({
      write: records.map((record) => (record.owner.kind === "user" && record.state === "stopping" ? Object.freeze({ ...record, state: "stopped" as const }) : record)),
      value: undefined,
    }));
  }

  /** An added folder left the Shared folders list (DS-004): kept computers forget it in the next step. Returns at once. */
  readonly forgetFolder = (name: string): void => {
    void this.steps.step((records) => ({
      write: records.map((record) => (record.owner.kind === "user" && record.owner.folders.includes(name)
        ? Object.freeze({ ...record, owner: Object.freeze({ ...record.owner, folders: record.owner.folders.filter((folder) => folder !== name) }) })
        : record)),
      value: undefined,
    })).catch((error) => logger.warn(`Kept computers did not forget the shared folder ${name}: ${String(error)}`));
  };

  /** Adds a listener of temporary computers' `ready` and `removed` (the application side's relay in Studio). */
  onLifecycle(listener: ComputerLifecycleListener): void {
    this.temporary.onLifecycle(listener);
  }

  /** Where a ready computer's screen listens on this node; `null` for any other (data-contract §2.1). */
  async desktopTarget(computerId: string): Promise<DesktopTarget | null> {
    const record = (await this.steps.read()).find((entry) => entry.computerId === computerId);
    return record?.state === "ready" ? Object.freeze({ host: "127.0.0.1", port: record.screenPort }) : null;
  }

  /** A person typed or pointed on the computer's screen in Control mode: that is use (DS-005); at most one write a minute. */
  noteControlInput(computerId: string): void {
    void this.recordUse(computerId);
  }

  /** A signed request from a computer's node (DS-009) is use of its computer; one records read a minute per node; never throws. */
  notePeerActivity(nodeId: string): void {
    const now = this.now();
    const last = this.peerNotedAt.get(nodeId);
    if (last !== undefined && now - last < USE_THROTTLE_MS) return;
    this.peerNotedAt.set(nodeId, now);
    void this.steps.read()
      .then((records) => records.find((record) => record.node?.nodeId === nodeId))
      .then((record) => (record ? this.recordUse(record.computerId) : undefined))
      .catch((error) => logger.warn(`A peer request could not be recorded as computer use: ${String(error)}`));
  }

  /** The idle sweep (DS-L2): once a minute; a sweep still running is not overlapped by the next one. */
  startIdleSweep(): void {
    if (this.idleSweep) return;
    this.idleSweep = setInterval(() => {
      if (this.sweeping) return;
      this.sweeping = true;
      void this.removeIdle().finally(() => { this.sweeping = false; });
    }, IDLE_SWEEP_INTERVAL_MS);
    this.idleSweep.unref?.();
  }

  /** One idle sweep: every ready computer unused for `idleMinutes`: a temporary one removed, a kept one stopped. */
  async removeIdle(): Promise<void> {
    const idleMinutes = this.deps.idleMinutes ?? COMPUTER_LIMITS.idleMinutes;
    const now = this.now();
    let records: readonly ComputerRecord[];
    try {
      records = await this.steps.read();
    } catch (error) {
      logger.warn(`The idle sweep could not read the computers: ${String(error)}`);
      return;
    }
    for (const record of records) {
      if (record.state !== "ready" || now - Date.parse(record.lastUsedAt) < idleMinutes * 60_000) continue;
      logger.info(`Computer ${record.computerId} was not used for ${idleMinutes} minutes.`);
      await (record.owner.kind === "user" ? this.kept.stop(record.computerId, "idle") : this.remove(record.computerId, "idle"))
        .catch((error) => logger.warn(`Idle computer ${record.computerId} not stopped or removed: ${String(error)}`));
    }
  }

  /**
   * Every stop of the Computer Engine's provider (DS-016; Off, Update, Remove, Install again): the engine is released
   * at once; kept computers that run become `stopped` (their starts ended), temporary ones are removed with
   * `computer_engine_stopped` without a Docker call. Logs and goes on; never rejects.
   */
  async engineStopping(): Promise<void> {
    try {
      this.deps.engine.release();
      const temporary = await this.steps.step((records) => ({
        write: records.map((record) => {
          if (record.owner.kind !== "user" || !isActive(record)) return record;
          this.kept.endStart(record.computerId, "engine");
          return Object.freeze({ ...record, state: "stopped" as const });
        }),
        value: records.filter((record) => record.owner.kind === "run"),
      }));
      for (const record of temporary) {
        await this.temporary.claimRemoval(record.computerId)
          .then((claimed) => (claimed ? this.temporary.removeClaimed(claimed, "computer_engine_stopped") : undefined))
          .catch((error) => logger.warn(`Computer ${record.computerId} not removed as the Computer Engine stopped: ${String(error)}`));
      }
    } catch (error) {
      logger.warn(`The computers were not stopped as the Computer Engine stopped: ${String(error)}`);
    }
  }

  /**
   * The Computer Engine was removed (DS-016b, after its Remove succeeded): its VM and volumes are gone, so every kept
   * computer is forgotten, then its peer. Workspaces stay. Logs and goes on; never rejects.
   */
  async engineRemoved(): Promise<void> {
    try {
      const forgotten = await this.steps.step((records) => {
        const kept = records.filter((record) => record.owner.kind === "user");
        for (const record of kept) this.kept.forget(record.computerId);
        return { write: records.filter((record) => record.owner.kind !== "user"), value: kept };
      });
      for (const record of forgotten) {
        if (record.node?.nodeId) await this.deps.peers.remove(record.node.nodeId).catch((error) => logger.warn(`The peer of ${record.computerId} was not removed: ${String(error)}`));
      }
    } catch (error) {
      logger.warn(`The kept computers were not forgotten as the Computer Engine was removed: ${String(error)}`);
    }
  }

  /** This node's start (752 DS-009): the start sweep, then the idle sweep; called once the application side listens. */
  async start(): Promise<void> {
    await this.sweepAtStart();
    this.startIdleSweep();
  }

  /**
   * At this node's start (DS-014): stops the engine first (a crash may have left it running), removes every temporary
   * computer (`node_restarted`), makes running kept ones `stopped`, drops kept ones a Delete left `removing` (their
   * containers and volumes go at the engine's next start), and removes computer peers no kept record names. Never throws.
   */
  async sweepAtStart(): Promise<void> {
    try {
      await this.deps.engine.stop();
      for (const record of await this.steps.read()) {
        if (record.owner.kind !== "run") continue;
        await this.temporary.claimRemoval(record.computerId, { leftRemoving: true })
          .then((claimed) => (claimed ? this.temporary.removeClaimed(claimed, "node_restarted") : undefined))
          .catch((error) => logger.warn(`Computer ${record.computerId} not removed at start: ${String(error)}`));
      }
      const keptNodes = await this.steps.step((records) => {
        const next = records.flatMap((record): ComputerRecord[] => {
          if (record.owner.kind !== "user") return [record];
          if (record.state === "removing") return [];
          return [isActive(record) ? Object.freeze({ ...record, state: "stopped" as const }) : record];
        });
        return { write: next, value: new Set(next.flatMap((record) => (record.node?.nodeId ? [record.node.nodeId] : []))) };
      });
      for (const peer of await this.deps.peers.list()) {
        if (peer.computer && !keptNodes.has(peer.nodeId)) await this.deps.peers.remove(peer.nodeId).catch(() => undefined);
      }
    } catch (error) {
      logger.warn(`The computer start sweep did not finish: ${String(error)}`);
    }
  }

  /** Stops the idle sweep (server shutdown); the computers themselves are swept at the next start. */
  close(): void {
    if (this.idleSweep) clearInterval(this.idleSweep);
    this.idleSweep = null;
  }

  private async itemOf(computerId: string): Promise<ComputerListItem> {
    const item = (await this.list()).computers.find((computer) => computer.computerId === computerId);
    if (!item) throw new ComputerRefusal("COMPUTER_NOT_FOUND", `There is no computer ${computerId} on this node.`);
    return item;
  }

  /** In a step that ended a running state: the engine stops when no computer is `starting | ready | stopping`. */
  private engineIdle(records: readonly ComputerRecord[]): void {
    if (!records.some(isActive) && this.deps.engine.isRunning()) void this.deps.engine.stop();
  }

  /** `lastUsedAt` now for a computer still listed and not being removed: at most once a minute unless `force`. */
  private async recordUse(computerId: string, options: Readonly<{ force?: boolean }> = {}): Promise<void> {
    const now = this.now();
    const last = this.useNotedAt.get(computerId);
    if (!options.force && last !== undefined && now - last < USE_THROTTLE_MS) return;
    this.useNotedAt.set(computerId, now);
    await this.steps.update(computerId, (current) => (current && current.state !== "removing"
      ? { ...current, lastUsedAt: new Date(now).toISOString() } : null))
      .catch((error) => logger.warn(`The use of computer ${computerId} could not be recorded: ${String(error)}`));
  }

  /** The computer a run may use (DS-013): its own temporary one, or a kept one unless an application's binding owns the run. */
  private async requireUsable(caller: ComputerCaller, selector: ComputerSelector): Promise<ComputerRecord> {
    const records = (await this.steps.read()).filter((record) => record.state !== "removing");
    const record = "computerId" in selector
      ? records.find((entry) => entry.computerId === selector.computerId)
      : records.find((entry) => entry.owner.kind === "user" && entry.owner.name.toLowerCase() === selector.computerName.trim().toLowerCase());
    if (!record) throw this.noComputer("computerId" in selector ? selector.computerId : selector.computerName);
    if (record.owner.kind === "run" && record.owner.runId !== caller.runId) {
      throw new ComputerRefusal("COMPUTER_NOT_YOURS", `Computer ${record.computerId} was created by another run.`);
    }
    if (record.owner.kind === "user" && this.deps.isApplicationRun(caller.runId)) {
      throw new ComputerRefusal("COMPUTER_NOT_YOURS", `${record.owner.name} is the user's computer: an application's agents do not use it.`);
    }
    return record;
  }

  /** Counts a command for the computer while `body` runs; counted before anything `body` waits for. */
  private async asCommand<T>(computerId: string, body: () => Promise<T>): Promise<T> {
    this.commands.set(computerId, (this.commands.get(computerId) ?? 0) + 1);
    try {
      return await body();
    } finally {
      const left = this.commands.get(computerId)! - 1;
      if (left > 0) this.commands.set(computerId, left);
      else this.commands.delete(computerId);
    }
  }

  private noComputer(named: string): ComputerRefusal {
    return new ComputerRefusal("COMPUTER_NOT_FOUND", `There is no computer ${named} on this node (list_computers lists the ones you may `
      + `use; a temporary computer unused for ${this.deps.idleMinutes ?? COMPUTER_LIMITS.idleMinutes} minutes is removed).`);
  }

  private now(): number {
    return (this.deps.now ?? Date.now)();
  }
}
