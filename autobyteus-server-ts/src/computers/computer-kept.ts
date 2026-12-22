import { randomBytes } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { createServerLogger } from "../logging/server-app-logger.js";
import { formatAccessCode } from "../node-access/domain/access-code.js";
import type { PeerDirectory } from "../remote-collaboration/settings/peer-directory.js";
import { closeBrowser } from "./computer-browser-close.js";
import type { CreatedComputer, KeptComputerChange, KeptComputerInput } from "./computer-calls.js";
import { containerSpecOf, environmentOf, keptVolumesOf, matchesDesired, type DesiredSpec } from "./computer-container-spec.js";
import type { ComputerDocker } from "./computer-docker.js";
import type { ComputerEngine } from "./computer-engine.js";
import { computersFolder } from "./computer-folders.js";
import type { ComputerImagePulls } from "./computer-image-pulls.js";
import { ComputerPairingError, type ComputerPairing } from "./computer-pairing.js";
import type { ComputerReadiness } from "./computer-readiness.js";
import { isActive, keptIds, type ComputerRecordSteps } from "./computer-record-steps.js";
import type { ComputerRecord } from "./computer-records-store.js";
import { ComputerRefusal, runningFullForCreation } from "./computer-refusal.js";
import { COMPUTER_LIMITS } from "./computer-settings.js";
import { createdComputerOf, releaseOf, type ComputerNote, type CurrentImages } from "./computer-views.js";
import type { SharedFolders } from "./shared-folders.js";

const logger = createServerLogger("computers");

/** How long a kept computer's node may take to answer, and an access code's setup code to be handed out. */
const NODE_START_DEADLINE_MS = 180_000;
const SETUP_CODE_DEADLINE_MS = 30_000;
const NAME_CHARS = /^[\p{L}\p{N} '’-]+$/u;

/** Why a kept computer's start generation ended (C-B): the engine stopped or restarted, the user stopped or deleted it. */
export type StartEnd = "engine" | "user";

type KeptStart = { generation: number; controller: AbortController; settled: Promise<void> };

const notFound = (computerId: unknown) => new ComputerRefusal("COMPUTER_NOT_FOUND", `There is no computer ${String(computerId)} in the user's list on this node.`);
const nameInUse = (name: string) => new ComputerRefusal("COMPUTER_NAME_TAKEN", `A computer named ${name} already exists: use that one, or choose another name.`);
const interrupted = (name: string, end: unknown) => new ComputerRefusal("COMPUTER_START_INTERRUPTED", end === "engine"
  ? `The Computer Engine stopped while ${name} was starting: start it again.`
  : `${name} was stopped or deleted while it was starting.`);

/** A kept computer's name (REQ-019): 1–40 characters, letters of any language, digits, spaces, `'` and `-`. */
const keptName = (value: unknown): string => {
  const name = typeof value === "string" ? value.trim() : "";
  if (!name || name.length > 40 || !NAME_CHARS.test(name)) {
    throw new ComputerRefusal("COMPUTER_NAME_INVALID", "A computer's name has 1 to 40 letters, digits, spaces, ' or -.");
  }
  return name;
};

const nameTaken = (records: readonly ComputerRecord[], name: string, except: string | null): boolean =>
  records.some((record) => record.owner.kind === "user" && record.computerId !== except && record.owner.name.toLowerCase() === name.toLowerCase());

/**
 * The kept computers' lifecycle (autobyteus-808 DS-007…DS-012, DS-L1): the user's named computers, made in Settings or by
 * a run (`create_computer { name }`, autobyteus-910), made stopped, started by `docker start` when their container matches what they should have, else rebuilt with their named volumes, stopped
 * (never removed) by Stop and idleness, changed, deleted, and given an access code. Every state change is a step of
 * `ComputerManager`'s records tail. Each start holds a generation (C-B): Stop, Delete and the engine's stops end it; the
 * sequence then writes nothing, stops what it started, and answers `COMPUTER_START_INTERRUPTED`; the next start or Delete
 * of that computer waits until it settled. Only `ComputerManager` uses it.
 */
export class KeptComputers {
  private readonly starts = new Map<string, KeptStart>();
  private readonly notes = new Map<string, ComputerNote>();
  private generation = 0;

  constructor(private readonly deps: Readonly<{
    steps: ComputerRecordSteps;
    engine: Pick<ComputerEngine, "availability" | "ensureRunning" | "whenRunning" | "applied" | "isRunning">;
    docker: Pick<ComputerDocker, "containerExists" | "exec" | "start" | "stop" | "remove" | "removeVolume" | "startContainer">;
    pulls: Pick<ComputerImagePulls, "prepare">;
    readiness: Pick<ComputerReadiness, "waitForBrowser">;
    pairing: Pick<ComputerPairing, "connect" | "pair" | "readSetupCode" | "waitUntilAnswering">;
    peers: Pick<PeerDirectory, "list" | "remove" | "changeAddress" | "rename">;
    sharedFolders: Pick<SharedFolders, "resolveKept" | "listedNames">;
    images: Readonly<{ plain: () => string | null; node: () => string | null }>;
    hostNodeId: () => Promise<string>;
    relayOffer: () => Promise<Readonly<Record<string, string>>>;
    appDataDir: string;
    freePort: () => Promise<number>;
    portFree: (port: number) => Promise<boolean>;
    now: () => number;
    /** Called in a step that ended a running state: stops the engine when no record is active. */
    engineIdle: (records: readonly ComputerRecord[]) => void;
  }>) {}

  /** What each kept computer's last start or creation left to say. */
  notesOf(): ReadonlyMap<string, ComputerNote> {
    return this.notes;
  }

  currentImages(): CurrentImages {
    return Object.freeze({ plain: this.deps.images.plain(), node: this.deps.images.node() });
  }

  /** New computer (DS-007): a `stopped` record, then a start unless 4 computers run (`note: createdStopped`). */
  async create(input: KeptComputerInput): Promise<ComputerRecord> {
    const { record, startNow } = await this.add(input, () => undefined);
    if (!startNow) {
      this.notes.set(record.computerId, Object.freeze({ code: "createdStopped" }));
      return record;
    }
    return this.start(record.computerId).catch((error: unknown) => {
      if (!(error instanceof ComputerRefusal && error.code === "COMPUTER_LIMIT_REACHED")) throw error;
      this.notes.set(record.computerId, Object.freeze({ code: "createdStopped" }));
      return record;
    });
  }

  /**
   * A run's computer that stays (autobyteus-910 DS-001): a plain one in the user's list, answered once it is ready. A
   * refused or failed creation leaves nothing; a start that something else ended leaves what that left, and says so.
   */
  async createForRun(input: Readonly<{ name: string; folders: readonly string[] }>, run: Readonly<{ isRunActive: () => boolean }>): Promise<CreatedComputer> {
    const { record } = await this.add({ ...input, kind: "plain" }, (records) => {
      if (!run.isRunActive()) throw new ComputerRefusal("COMPUTER_RUN_ENDED", "The run that asked for this computer has ended.");
      if (records.filter(isActive).length >= COMPUTER_LIMITS.maxRunning) throw runningFullForCreation();
    });
    try {
      await this.start(record.computerId, { wait: true });
    } catch (error) {
      if (!(error instanceof ComputerRefusal && error.code === "COMPUTER_START_INTERRUPTED")) {
        await this.takeBack(record);
        // Another computer can take the last running place between the creation's step and the start's.
        throw error instanceof ComputerRefusal && error.code === "COMPUTER_LIMIT_REACHED" ? runningFullForCreation() : error;
      }
      const left = await this.remaining(record.computerId);
      throw new ComputerRefusal(error.code, `${error.message} ${left
        ? "It stays in the user's list, stopped: run_in_computer starts it when it is needed." : "It no longer exists."}`);
    }
    const made = await this.remaining(record.computerId);
    if (!made) throw notFound(record.computerId);
    return createdComputerOf(made, null);
  }

  /** A computer as it is after a wait, for an answer: `null` when there is none or it is being deleted. */
  async remaining(computerId: string): Promise<ComputerRecord | null> {
    const record = (await this.deps.steps.read()).find((entry) => entry.computerId === computerId);
    return record && record.state !== "removing" ? record : null;
  }

  /**
   * A new computer's `stopped` record, then its folders. The step that writes it refuses a ninth computer, a taken name
   * and what `admit` refuses; nothing is on disk before it.
   */
  private async add(input: KeptComputerInput, admit: (records: readonly ComputerRecord[]) => void): Promise<Readonly<{ record: ComputerRecord; startNow: boolean }>> {
    const name = keptName(input.name);
    if (input.kind !== "plain" && input.kind !== "autobyteus") throw new ComputerRefusal("COMPUTER_ARGUMENT_INVALID", "kind must be plain or autobyteus.");
    const folders = await this.listedFolders(input.folders);
    const refusal = await this.deps.engine.availability();
    if (refusal) throw refusal;
    const image = input.kind === "autobyteus" ? this.deps.images.node() : this.deps.images.plain();
    if (!image) throw new ComputerRefusal("COMPUTER_IMAGE_UNKNOWN", "This node's release does not name the image of this kind of computer.");
    const computerId = `cmp_${randomBytes(5).toString("hex")}`;
    const folderRoot = path.join(await computersFolder(this.deps.appDataDir), computerId);
    const createdAt = new Date(this.deps.now()).toISOString();
    const record: ComputerRecord = Object.freeze({
      computerId,
      owner: Object.freeze({ kind: "user", name, folders }),
      image,
      workspaceFolder: path.join(folderRoot, "workspace"),
      screenPort: await this.deps.freePort(),
      node: input.kind === "autobyteus"
        ? Object.freeze({ port: await this.deps.freePort(), nodeId: null, runMemoryFolder: path.join(folderRoot, "run-memory") })
        : null,
      applied: null,
      createdAt,
      lastUsedAt: createdAt,
      state: "stopped",
    });
    const startNow = await this.deps.steps.step((records) => {
      if (records.filter((entry) => entry.owner.kind === "user").length >= COMPUTER_LIMITS.maxKept) {
        throw new ComputerRefusal("COMPUTER_KEPT_LIMIT_REACHED", `${COMPUTER_LIMITS.maxKept} computers stay on this node, the most there `
          + "can be: one must be deleted first, in Settings → Extensions → Computer Engine.");
      }
      if (nameTaken(records, name, null)) throw nameInUse(name);
      admit(records);
      return { write: [...records, record], value: records.filter(isActive).length < COMPUTER_LIMITS.maxRunning };
    });
    try {
      await mkdir(record.workspaceFolder, { recursive: true });
      if (record.node) await mkdir(record.node.runMemoryFolder, { recursive: true });
    } catch (error) {
      await this.takeBack(record);
      throw error;
    }
    return { record, startNow };
  }

  /** The one cleanup of a creation that came to nothing: the computer (a start of it ends), then the folder made for it. */
  private async takeBack(record: ComputerRecord): Promise<void> {
    await this.delete(record.computerId)
      .then(() => rm(path.dirname(record.workspaceFolder), { recursive: true, force: true }))
      .catch((error: unknown) => logger.error(`Computer ${record.computerId} could not be removed after its failed creation: ${String(error)}`));
  }

  /**
   * Start (DS-008): `stopped → starting` with a new generation in one step, then the start sequence. Answers the record
   * once it is `starting` (the app follows the list); `wait` answers when it is `ready` (an agent's command), or the
   * sequence's refusal. A computer already starting, running or stopping is answered as it is.
   */
  async start(computerId: string, options: Readonly<{ wait?: boolean }> = {}): Promise<ComputerRecord> {
    const refusal = await this.deps.engine.availability();
    if (refusal) throw refusal;
    const previous = this.starts.get(computerId)?.settled ?? Promise.resolve();
    let settle!: () => void;
    type Begun = { record: ComputerRecord; start: { start: KeptStart; engineReady: Promise<unknown> } | null };
    const begun = await this.deps.steps.step<Begun>((records) => {
      const current = records.find((record) => record.computerId === computerId);
      if (!current || current.owner.kind !== "user" || current.state === "removing") throw notFound(computerId);
      if (current.state !== "stopped") return { value: { record: current, start: null } };
      if (records.filter(isActive).length >= COMPUTER_LIMITS.maxRunning) {
        throw new ComputerRefusal("COMPUTER_LIMIT_REACHED", `${COMPUTER_LIMITS.maxRunning} computers are running, the most at a time: stop one first.`);
      }
      const start: KeptStart = { generation: ++this.generation, controller: new AbortController(), settled: new Promise((resolve) => { settle = resolve; }) };
      this.starts.set(computerId, start);
      this.notes.delete(computerId);
      // Enqueued in this step (autobyteus-770 DS-002), so the engine sees starts and stops in the order the records changed.
      const engineReady = this.deps.engine.ensureRunning(keptIds(records)).then(() => null, (error: unknown) => error);
      const changed: ComputerRecord = Object.freeze({ ...current, state: "starting" });
      return { write: records.map((record) => (record === current ? changed : record)), value: { record: changed, start: { start, engineReady } } };
    });
    if (!begun.start) {
      if (options.wait && begun.record.state === "starting") return this.afterStart(computerId);
      return begun.record;
    }
    const { start, engineReady } = begun.start;
    const sequence = this.sequence(computerId, start, previous, engineReady).finally(() => {
      if (this.starts.get(computerId) === start) this.starts.delete(computerId);
      settle();
    });
    if (options.wait) return sequence;
    sequence.catch(() => undefined);
    return begun.record;
  }

  /**
   * Stop (DS-009): `starting | ready → stopping`, its start ended and settled, the browser of one that was running
   * closed (autobyteus-910 DS-006), its container stopped, then `stopped`. `admit` may refuse it inside the step that
   * would claim the computer (an agent's stop).
   */
  async stop(computerId: string, reason: "user" | "idle" | "agent", admit?: (record: ComputerRecord) => void): Promise<void> {
    const claimed = await this.deps.steps.update(computerId, (record) => {
      if (record?.owner.kind !== "user" || (record.state !== "starting" && record.state !== "ready")) return null;
      admit?.(record);
      return { ...record, state: "stopping" };
    });
    if (!claimed) {
      const record = (await this.deps.steps.read()).find((entry) => entry.computerId === computerId);
      if (!record || record.owner.kind !== "user" || record.state === "removing") throw notFound(computerId);
      return;
    }
    logger.info(`Computer ${claimed.owner.kind === "user" ? claimed.owner.name : computerId} stops (${reason}).`);
    this.endStart(computerId, "user");
    await this.starts.get(computerId)?.settled;
    await this.deps.engine.whenRunning(async () => {
      // A computer that was starting has no login to keep yet.
      if (claimed.state === "ready") {
        await closeBrowser(this.deps.docker, computerId)
          .catch((error: unknown) => logger.warn(`The browser of computer ${computerId} was not closed before its stop: ${String(error)}`));
      }
      await this.deps.docker.stop(computerId);
    }).catch((error: unknown) => logger.warn(`Computer ${computerId} did not stop cleanly: ${String(error)}`));
    await this.deps.steps.update(computerId, (record) => (record?.state === "stopping" ? { ...record, state: "stopped" } : null), this.deps.engineIdle);
  }

  /** Restart it now (DS-010): Stop, then Start. */
  async restart(computerId: string): Promise<ComputerRecord> {
    await this.stop(computerId, "user");
    return this.start(computerId);
  }

  /** Edit (DS-010): its name and folders; a running one keeps running and gets the folders at its next start. */
  async edit(computerId: string, change: KeptComputerChange): Promise<ComputerRecord> {
    const name = change.name === undefined ? null : keptName(change.name);
    const folders = change.folders === undefined ? null : await this.listedFolders(change.folders);
    const before = await this.deps.steps.update(computerId, (record, records) => {
      if (!record || record.owner.kind !== "user" || record.state === "removing") throw notFound(computerId);
      if (name && nameTaken(records, name, computerId)) throw nameInUse(name);
      return { ...record, owner: Object.freeze({ kind: "user", name: name ?? record.owner.name, folders: folders ?? record.owner.folders }) };
    });
    const nodeId = before?.node?.nodeId;
    if (name && nodeId && before?.owner.kind === "user" && before.owner.name !== name) {
      await this.deps.peers.rename(nodeId, name).catch((error: unknown) => logger.warn(`The peer of computer ${computerId} was not renamed: ${String(error)}`));
    }
    const record = (await this.deps.steps.read()).find((entry) => entry.computerId === computerId);
    if (!record) throw notFound(computerId);
    return record;
  }

  /**
   * Delete (DS-011), from any state; one already gone is deleted. A start in flight ends and settles first. With the
   * engine running, its container and volumes go now ("not found" is gone); else at the engine's next start
   * (`removeLeftovers(keep)`). Then its peer and its record; its workspace folder stays.
   */
  async delete(computerId: string): Promise<void> {
    const claimed = await this.deps.steps.update(computerId, (record) => (record?.owner.kind === "user" && record.state !== "removing"
      ? { ...record, state: "removing" } : null));
    if (!claimed) return;
    this.endStart(computerId, "user");
    await this.starts.get(computerId)?.settled;
    if (this.deps.engine.isRunning()) {
      await this.deps.engine.whenRunning(async () => {
        await this.deps.docker.remove(computerId);
        for (const volume of keptVolumesOf(claimed)) await this.deps.docker.removeVolume(volume.name);
      }).catch((error: unknown) => logger.warn(`Computer ${computerId}'s container or volumes were not removed; the engine's next start removes them: ${String(error)}`));
    }
    if (claimed.node?.nodeId) {
      await this.deps.peers.remove(claimed.node.nodeId)
        .catch((error: unknown) => logger.warn(`The peer of computer ${computerId} was not removed; the next node start removes it: ${String(error)}`));
    }
    await this.deps.steps.update(computerId, (record) => (record?.state === "removing" ? "delete" : null), this.deps.engineIdle);
    this.notes.delete(computerId);
  }

  /** An access code of a running kept computer With AutoByteus (DS-012): its node at `127.0.0.1:<port>`, one use. */
  async accessCode(computerId: string): Promise<string> {
    const record = (await this.deps.steps.read()).find((entry) => entry.computerId === computerId);
    if (!record || record.owner.kind !== "user" || !record.node) throw notFound(computerId);
    if (record.state !== "ready" || !record.node.nodeId) throw new ComputerRefusal("COMPUTER_NOT_READY", `${record.owner.name} is not running.`);
    const code = await this.deps.pairing.readSetupCode(computerId, this.deps.now() + SETUP_CODE_DEADLINE_MS);
    return formatAccessCode({ nodeId: record.node.nodeId, address: `127.0.0.1:${record.node.port}`, ...code });
  }

  /** Ends a kept computer's start generation (in the step that changes its record): its sequence stops what it started. */
  endStart(computerId: string, end: StartEnd): void {
    const start = this.starts.get(computerId);
    if (start && !start.controller.signal.aborted) start.controller.abort(end);
  }

  /** Forgets what is in memory about a computer that is gone. */
  forget(computerId: string): void {
    this.endStart(computerId, "engine");
    this.notes.delete(computerId);
  }

  /** Waits for a computer's start in flight and answers it ready, or refuses. */
  private async afterStart(computerId: string): Promise<ComputerRecord> {
    await this.starts.get(computerId)?.settled;
    const record = (await this.deps.steps.read()).find((entry) => entry.computerId === computerId);
    if (record?.state === "ready") return record;
    throw new ComputerRefusal("COMPUTER_NOT_READY", `Computer ${computerId} did not start.`);
  }

  private async listedFolders(value: unknown): Promise<readonly string[]> {
    if (!Array.isArray(value) || value.some((entry) => typeof entry !== "string")) {
      throw new ComputerRefusal("COMPUTER_ARGUMENT_INVALID", "folders must be a list of Shared folders names.");
    }
    const listed = await this.deps.sharedFolders.listedNames();
    const unknown = value.find((name) => !listed.includes(name as string));
    if (unknown !== undefined) {
      throw new ComputerRefusal("COMPUTER_SHARED_FOLDER_NOT_LISTED", `${String(unknown)} is not in the Shared folders list.`);
    }
    return Object.freeze([...new Set(value as string[])]);
  }

  /** The start sequence (DS-008); every step checks its generation, every Docker call is checked before and after. */
  private async sequence(computerId: string, start: KeptStart, previous: Promise<void>, engineReady: Promise<unknown>): Promise<ComputerRecord> {
    const signal = start.controller.signal;
    const check = () => signal.throwIfAborted();
    let containerMade = false;
    let name = computerId;
    try {
      await previous;
      check();
      const engineFailure = await engineReady;
      if (engineFailure) throw engineFailure;
      check();
      let record = await this.current(computerId, signal);
      if (record.owner.kind === "user") name = record.owner.name;
      const hostNodeId = await this.deps.hostNodeId();
      let { desired, leftOut } = await this.desired(record, hostNodeId);
      const exists = await this.deps.docker.containerExists(computerId);
      check();
      const portsFree = await this.portsFree(record);
      if (exists && portsFree && matchesDesired(record, desired)) {
        containerMade = true;
        const started = await this.deps.docker.start(computerId);
        check();
        if (started.exitCode !== 0) throw new ComputerRefusal("COMPUTER_START_FAILED", `Docker could not start ${name}: ${started.stderr.trim().slice(0, 300)}`);
      } else {
        const shownAs = record.node
          ? (record.image !== desired.image ? { what: "release" as const, version: releaseOf(desired.image) } : { what: "autobyteus" as const, version: null })
          : { what: "desktop" as const, version: null };
        await this.deps.pulls.prepare(computerId, desired.image, shownAs, signal);
        check();
        record = await this.write(computerId, signal, (current) => ({ ...current, applied: null }));
        await this.deps.docker.remove(computerId);
        check();
        const moved = portsFree ? null : await this.newPorts(record);
        if (moved) desired = { ...desired, environment: environmentOf({ owner: record.owner, ...moved }, hostNodeId, record.node ? await this.deps.relayOffer() : {}) };
        record = await this.write(computerId, signal, (current) => ({
          ...current, ...(moved ?? {}), image: desired.image, applied: Object.freeze({ folders: desired.folders, environment: desired.environment }),
        }));
        await mkdir(record.workspaceFolder, { recursive: true });
        containerMade = true;
        const started = await this.deps.docker.startContainer(containerSpecOf(record, hostNodeId, desired));
        check();
        if (started.exitCode !== 0) throw new ComputerRefusal("COMPUTER_START_FAILED", `Docker could not start ${name}: ${started.stderr.trim().slice(0, 300)}`);
        if (moved && record.node?.nodeId) await this.followAddress(record.node.nodeId, record.node.port, signal);
      }
      if (record.node && record.node.nodeId === null) {
        const session = await this.deps.pairing.connect(computerId, `http://127.0.0.1:${record.node.port}`, this.deps.now() + NODE_START_DEADLINE_MS, signal);
        const nodeId = await this.deps.pairing.pair(session, name, signal);
        check();
        record = await this.write(computerId, signal, (current) => ({ ...current, node: current.node ? Object.freeze({ ...current.node, nodeId }) : null }));
      }
      await this.deps.readiness.waitForBrowser(computerId, undefined, signal);
      check();
      record = await this.write(computerId, signal, (current) => ({ ...current, state: "ready", lastUsedAt: new Date(this.deps.now()).toISOString() }));
      if (leftOut.length > 0) this.notes.set(computerId, Object.freeze({ code: "foldersLeftOut", names: Object.freeze([...leftOut]) }));
      return record;
    } catch (error) {
      if (containerMade) {
        await this.deps.engine.whenRunning(() => this.deps.docker.stop(computerId))
          .catch((stopError: unknown) => logger.warn(`Computer ${computerId} was not stopped after its start ended: ${String(stopError)}`));
      }
      if (signal.aborted) throw interrupted(name, signal.reason);
      const refusal = error instanceof ComputerRefusal ? error
        : error instanceof ComputerPairingError ? new ComputerRefusal(error.code, error.message)
          : new ComputerRefusal("COMPUTER_START_FAILED", `${name} could not start: ${error instanceof Error ? error.message : String(error)}`);
      const failed = await this.deps.steps.update(computerId, (current) => (current?.state === "starting" && !signal.aborted
        ? { ...current, state: "stopped" } : null), this.deps.engineIdle);
      if (!failed) throw interrupted(name, signal.reason);
      this.notes.set(computerId, Object.freeze({ code: "startFailed", message: refusal.message }));
      throw refusal;
    }
  }

  private async current(computerId: string, signal: AbortSignal): Promise<ComputerRecord> {
    const record = (await this.deps.steps.read()).find((entry) => entry.computerId === computerId);
    signal.throwIfAborted();
    if (record?.state !== "starting") throw new ComputerRefusal("COMPUTER_START_INTERRUPTED", `Computer ${computerId} is no longer starting.`);
    return record;
  }

  /** A start's own write: a compare-and-set on `starting` and its generation; an ended generation writes nothing. */
  private async write(computerId: string, signal: AbortSignal, change: (record: ComputerRecord) => ComputerRecord): Promise<ComputerRecord> {
    let written: ComputerRecord | null = null;
    await this.deps.steps.update(computerId, (record) => {
      if (record?.state !== "starting" || signal.aborted) return null;
      written = Object.freeze(change(record));
      return written;
    });
    signal.throwIfAborted();
    if (!written) throw new ComputerRefusal("COMPUTER_START_INTERRUPTED", `Computer ${computerId} is no longer starting.`);
    return written;
  }

  /** What the computer should have now: the current image of its kind, its listed folders as they resolve, its environment. */
  private async desired(record: ComputerRecord, hostNodeId: string): Promise<Readonly<{ desired: DesiredSpec; leftOut: readonly string[] }>> {
    const image = record.node ? this.deps.images.node() : this.deps.images.plain();
    if (!image) throw new ComputerRefusal("COMPUTER_IMAGE_UNKNOWN", "This node's release does not name the image of this kind of computer.");
    const resolved = await this.deps.sharedFolders.resolveKept(record.owner.kind === "user" ? record.owner.folders : [], this.deps.engine.applied());
    const environment = environmentOf(record, hostNodeId, record.node ? await this.deps.relayOffer() : {});
    return Object.freeze({ desired: Object.freeze({ image, folders: resolved.folders, environment }), leftOut: resolved.leftOut });
  }

  private async portsFree(record: ComputerRecord): Promise<boolean> {
    return (await this.deps.portFree(record.screenPort)) && (!record.node || await this.deps.portFree(record.node.port));
  }

  /** New loopback ports for a rebuild whose old ones are taken (REQ-025). */
  private async newPorts(record: ComputerRecord): Promise<Pick<ComputerRecord, "screenPort" | "node">> {
    return Object.freeze({
      screenPort: await this.deps.freePort(),
      node: record.node ? Object.freeze({ ...record.node, port: await this.deps.freePort() }) : null,
    });
  }

  /** A paired node rebuilt on a new port: its peer follows once it answers there (A-08); a failure is logged. */
  private async followAddress(nodeId: string, port: number, signal: AbortSignal): Promise<void> {
    const address = `http://127.0.0.1:${port}`;
    await this.deps.pairing.waitUntilAnswering(address, this.deps.now() + NODE_START_DEADLINE_MS, signal);
    await this.deps.peers.changeAddress(nodeId, address)
      .catch((error: unknown) => logger.warn(`The peer of a computer did not follow its new address: ${String(error)}`));
  }
}
