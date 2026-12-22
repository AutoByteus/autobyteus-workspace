import { lstat, mkdir, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { createServerLogger } from "../logging/server-app-logger.js";
import type { ComputerEngine } from "./computer-engine.js";
import {
  canBeWritable, checkShareable, FolderRefusal, isWithin, realHome,
  type FolderIdentity, type FolderRefusalReason, type ProtectedPlaces,
} from "./computer-folder-refusals.js";
import {
  cleanFolderName, computersFolder, hostFolderOf, isFolderName, nameInComputer, sharedRootPath, SHARED_ROOT_NAME,
  SHARED_ROOT_NAME_IN_COMPUTER, vmPathOf, type AppliedFolder, type HostFolder,
} from "./computer-folders.js";
import { ComputerRefusal, type ComputerRefusalCode } from "./computer-refusal.js";
import type { AddedFolder, SharedFoldersList, SharedFoldersStore } from "./shared-folders-store.js";

const logger = createServerLogger("computers.shared-folders");

/** At most this many added folders (REQ-008). */
export const MAX_ADDED_FOLDERS = 10;

/** The Shared folders routes' refusals (C-E): `status` is the HTTP answer. */
export type SharedFolderRefusalCode =
  | "SHARED_FOLDER_REFUSED" | "SHARED_FOLDER_NAME_TAKEN" | "SHARED_FOLDER_NAME_INVALID" | "SHARED_FOLDER_LIMIT"
  | "SHARED_FOLDER_NOT_WRITABLE_HERE" | "SHARED_FOLDER_NOT_FOUND" | "SHARED_FOLDERS_INVALID_REQUEST";

export class SharedFolderRefusal extends Error {
  constructor(
    readonly code: SharedFolderRefusalCode,
    message: string,
    readonly details: Readonly<{ reason?: FolderRefusalReason; entry?: string | null; suggestedName?: string | null }> = {},
  ) {
    super(message);
    this.name = "SharedFolderRefusal";
  }

  get status(): number {
    if (this.code === "SHARED_FOLDER_NOT_FOUND") return 404;
    return this.code === "SHARED_FOLDER_LIMIT" || this.code === "SHARED_FOLDER_NAME_TAKEN" ? 409 : 400;
  }
}

/** What waits for the Computer Engine's restart: an added folder the running VM does not have, or has with the other access. */
export type FolderWaiting = "add" | "access" | null;

type SharedRootState = Readonly<{ path: string; missing: boolean }>;

/** DS-B3a: a directory alone is not evidence that Windows shared it. Field five
 * of mountinfo is the mount point in this process's namespace, octal-escaped. */
async function hasHostMount(root: string): Promise<boolean> {
  try {
    if (!(await lstat(root)).isDirectory()) return false;
    const mounts = await readFile("/proc/self/mountinfo", "utf8");
    return mounts.split("\n").some((line) => {
      const field = line.split(" ", 5)[4];
      return field?.replace(/\\([0-7]{3})/g, (_, octal: string) => String.fromCharCode(parseInt(octal, 8))) === root;
    });
  } catch {
    return false;
  }
}

/** The list as the app shows it (C-E `GET /rest/shared-folders`). */
export type SharedFoldersView = Readonly<{
  sharedRoot: SharedRootState & Readonly<{ writable: boolean; canBeWritable: boolean }>;
  added: readonly Readonly<{ name: string; path: string; writable: boolean; canBeWritable: boolean; missing: boolean; waiting: FolderWaiting }>[];
  maxAdded: number;
}>;

/** A folder an agent asks for (C-F): a listed name, or a path inside a listed folder with its name in the computer. */
export type FolderRequest = Readonly<{ name: string; path?: undefined }> | Readonly<{ path: string; name: string }>;

/** A kept computer's folders at a start: the ones it gets, and the listed names it starts without (missing or waiting). */
export type KeptFolders = Readonly<{ folders: readonly AppliedFolder[]; leftOut: readonly string[] }>;

/** Called after an added folder left the list (DS-004); must return at once and never throw. */
export type SharedFolderRemovedListener = (name: string) => void;

const refusal = (code: ComputerRefusalCode, message: string) => new ComputerRefusal(code, message);
/** A folder's name in a computer: one path segment. */
const MOUNT_NAME = /^[\p{L}\p{N}][\p{L}\p{N}._-]{0,39}$/u;
const NOT_LISTED_HINT = "Ask the user to add it in Settings → Extensions → Computer Engine → Shared folders.";
const notListed = (given: string) => refusal("COMPUTER_SHARED_FOLDER_NOT_LISTED", `No shared folder is named '${given}'. ${NOT_LISTED_HINT}`);
const PENDING_HINT = "The user added it or changed its access; it is usable after the Computer Engine restarts "
  + "(Restart now in the Computer Engine's settings, or when the running computers close).";

/** The part of `folder` below `entry` (one of the folders above it, under any name), as a relative path. */
const below = (folder: FolderIdentity, entry: FolderIdentity): string => {
  let base = folder.path;
  for (let step = folder.chain.indexOf(entry.id); step > 0; step -= 1) base = path.dirname(base);
  return path.relative(base, folder.path);
};
const inVm = (mountPoint: string, relative: string): string => (relative ? path.posix.join(mountPoint, ...relative.split(path.sep)) : mountPoint);

/**
 * The Shared folders list (C-A; DS-003, DS-004, DS-018): AutoByteus-Shared, and up to 10 folders the user
 * added, each with one access. Its only writer; its mutations are serialized (the limit, unique names and nesting are
 * read-modify-write rules over one file). It decides which folders the engine's virtual machine gets at a start
 * (`hostFolders`, each re-checked then) and how a computer's folder request resolves (`resolveForComputer`,
 * `listNamesFor`, `resolveKept`), against what the running VM applied (`waiting`, `COMPUTER_SHARED_FOLDER_PENDING`).
 */
export class SharedFolders {
  private tail: Promise<unknown> = Promise.resolve();
  private readonly removedListeners: SharedFolderRemovedListener[] = [];

  constructor(private readonly deps: Readonly<{
    store: Pick<SharedFoldersStore, "read" | "write">;
    engine: Pick<ComputerEngine, "applied">;
    places: ProtectedPlaces;
    sharedRootFromHost?: boolean;
  }>) {}

  /** The list for the app; only non-host roots are made by core (DS-018, DS-B3a). */
  async view(): Promise<SharedFoldersView> {
    const list = await this.deps.store.read();
    const root = await this.ensureSharedRoot();
    const home = await realHome(this.deps.places);
    const applied = this.deps.engine.applied();
    const added = await Promise.all(list.added.map(async (entry) => {
      const present = await this.presentPath(entry);
      const waiting: FolderWaiting = !present || !applied ? null : this.waitingOf(entry, applied);
      return Object.freeze({
        name: entry.name, path: entry.path, writable: entry.writable,
        canBeWritable: canBeWritable(present ?? entry.path, home, this.platform), missing: present === null, waiting,
      });
    }));
    return Object.freeze({
      sharedRoot: Object.freeze({ ...root, writable: list.sharedRoot.writable, canBeWritable: true }),
      added: Object.freeze(added),
      maxAdded: MAX_ADDED_FOLDERS,
    });
  }

  /** Adds a folder (DS-003), "Read"; refused with its reason, a taken or invalid name (with a suggestion), or the limit. */
  add(input: Readonly<{ path: unknown; name?: unknown }>): Promise<SharedFoldersView["added"][number]> {
    return this.serialized(async () => {
      const list = await this.deps.store.read();
      if (list.added.length >= MAX_ADDED_FOLDERS) {
        throw new SharedFolderRefusal("SHARED_FOLDER_LIMIT", `At most ${MAX_ADDED_FOLDERS} folders can be added: remove one, or put the files in ${SHARED_ROOT_NAME}.`);
      }
      const folder = await this.checked(input.path);
      await this.refuseNested(folder, list);
      const name = this.nameFor(input.name, folder.path, list);
      const entry: AddedFolder = Object.freeze({ name, path: folder.path, writable: false });
      await this.deps.store.write({ ...list, added: [...list.added, entry] });
      return (await this.view()).added.find((item) => item.name === name)!;
    });
  }

  /** Sets an added folder's access (DS-004); "Read, write" only where `canBeWritable` (REQ-014). */
  setAccess(name: string, writable: boolean): Promise<SharedFoldersView["added"][number]> {
    return this.serialized(async () => {
      const list = await this.deps.store.read();
      const entry = this.entryNamed(list, name);
      if (writable && !canBeWritable(entry.path, await realHome(this.deps.places), this.platform)) {
        throw new SharedFolderRefusal("SHARED_FOLDER_NOT_WRITABLE_HERE", `${entry.name} holds programs or settings, or is outside the home and other disks: it can only be "Read".`);
      }
      await this.deps.store.write({ ...list, added: list.added.map((item) => (item === entry ? Object.freeze({ ...item, writable }) : item)) });
      return (await this.view()).added.find((item) => item.name === entry.name)!;
    });
  }

  /** Sets AutoByteus-Shared's access: it applies to computers made from now on (the VM always has it writable). */
  setSharedRootAccess(writable: boolean): Promise<SharedFoldersView["sharedRoot"]> {
    return this.serialized(async () => {
      const list = await this.deps.store.read();
      await this.deps.store.write({ ...list, sharedRoot: Object.freeze({ writable }) });
      return (await this.view()).sharedRoot;
    });
  }

  /** Removes an added folder from the list (its files stay); then tells the listeners (kept computers forget it). */
  async remove(name: string): Promise<void> {
    const removed = await this.serialized(async () => {
      const list = await this.deps.store.read();
      const entry = this.entryNamed(list, name);
      await this.deps.store.write({ ...list, added: list.added.filter((item) => item !== entry) });
      return entry.name;
    });
    for (const listener of this.removedListeners) {
      try {
        listener(removed);
      } catch (error) {
        logger.warn(`A shared folder removal listener failed for ${removed}: ${String(error)}`);
      }
    }
  }

  onRemoved(listener: SharedFolderRemovedListener): () => void {
    this.removedListeners.push(listener);
    return () => {
      const index = this.removedListeners.indexOf(listener);
      if (index >= 0) this.removedListeners.splice(index, 1);
    };
  }

  /**
   * The folders the engine's virtual machine gets at a start (DS-002): AutoByteus-Shared (when present) and the
   * computers folder, both writable, and each added folder that passes its check now, with its access. A folder that
   * fails it is left out (shown missing).
   */
  async hostFolders(): Promise<readonly HostFolder[]> {
    const list = await this.deps.store.read();
    const folders: HostFolder[] = [];
    const root = await this.presentSharedRoot();
    if (root) folders.push(hostFolderOf(root, true));
    else logger.warn(`${SHARED_ROOT_NAME} cannot be shared now; the Computer Engine starts without it.`);
    for (const entry of list.added) {
      const present = await this.presentPath(entry);
      if (present) folders.push(hostFolderOf(present, entry.writable));
      else logger.warn(`Shared folder ${entry.name} is missing or refused now; the Computer Engine starts without it.`);
    }
    folders.push(hostFolderOf(await computersFolder(this.deps.places.appDataDir), true));
    return Object.freeze(folders);
  }

  /**
   * An agent's folders for a new computer (DS-001, C-F), each re-checked now: `{name}` (an added folder, `autobyteus-shared`,
   * or a folder directly in AutoByteus-Shared; two matches are ambiguous) or `{path, name}` inside a listed folder. Each
   * has its entry's access; an added folder the running VM (`applied`) does not have as listed is pending.
   */
  async resolveForComputer(requests: readonly FolderRequest[], applied: readonly HostFolder[] | null): Promise<readonly AppliedFolder[]> {
    const list = await this.deps.store.read();
    const root = await this.ensureSharedRoot();
    const resolved: AppliedFolder[] = [];
    for (const request of requests) {
      const folder = request.path === undefined
        ? await this.byName(request.name, list, root, applied)
        : await this.byPath(request.path, request.name, list, root, applied);
      if (resolved.some((other) => other.name === folder.name)) {
        throw refusal("COMPUTER_SHARED_FOLDER_INVALID", `The name '${folder.name}' is used twice in sharedFolders.`);
      }
      resolved.push(folder);
    }
    return Object.freeze(resolved);
  }

  /**
   * The list names a computer that stays is created with (autobyteus-910): each request names one whole list entry, which
   * must be usable now as it would be for a temporary computer (waiting, missing and doubled ones are refused the same).
   */
  async listNamesFor(requests: readonly FolderRequest[], applied: readonly HostFolder[] | null): Promise<readonly string[]> {
    const list = await this.deps.store.read();
    const root = await this.ensureSharedRoot();
    const matched: FolderRequest[] = [];
    for (const request of requests) {
      if (request.path !== undefined) {
        throw refusal("COMPUTER_SHARED_FOLDER_INVALID", "A computer that stays gets whole listed folders by {name}, without path. For a "
          + "folder inside a listed one, give the listed folder's name for all of it, or leave out the computer's name for a temporary computer.");
      }
      const wanted = nameInComputer(request.name);
      const added = list.added.find((entry) => nameInComputer(entry.name) === wanted);
      if (added) matched.push({ path: added.path, name: added.name });
      else if (wanted === SHARED_ROOT_NAME_IN_COMPUTER) matched.push({ name: SHARED_ROOT_NAME });
      else if (await this.folderInRoot(wanted, root)) {
        throw refusal("COMPUTER_SHARED_FOLDER_INVALID", `'${request.name}' is a folder inside ${SHARED_ROOT_NAME}, and a computer that `
          + `stays gets whole listed folders only: give {name: "${SHARED_ROOT_NAME_IN_COMPUTER}"} for all of it, or leave out the `
          + "computer's name for a temporary computer.");
      } else throw notListed(request.name);
    }
    await this.resolveForComputer(matched, applied);
    return Object.freeze(matched.map((request) => request.name));
  }

  /**
   * A kept computer's folders at its start (DS-008): its listed names (added folders and `AutoByteus-Shared`) as they are
   * now; a name no longer listed, a missing or refused folder, or one the running VM does not have as listed is left out.
   */
  async resolveKept(names: readonly string[], applied: readonly HostFolder[] | null): Promise<KeptFolders> {
    const list = await this.deps.store.read();
    const folders: AppliedFolder[] = [];
    const leftOut: string[] = [];
    for (const name of names) {
      if (name === SHARED_ROOT_NAME) {
        const root = await this.presentSharedRoot();
        if (root) folders.push(Object.freeze({ name: SHARED_ROOT_NAME_IN_COMPUTER, vmPath: vmPathOf(root, true), writable: list.sharedRoot.writable }));
        else leftOut.push(name);
        continue;
      }
      const entry = list.added.find((item) => item.name === name);
      const present = entry ? await this.presentPath(entry) : null;
      if (!entry || !present || (applied && this.waitingOf(entry, applied))) {
        leftOut.push(name);
        continue;
      }
      folders.push(Object.freeze({ name: nameInComputer(entry.name), vmPath: vmPathOf(present, entry.writable), writable: entry.writable }));
    }
    return Object.freeze({ folders: Object.freeze(folders), leftOut: Object.freeze(leftOut) });
  }

  /** The names a kept computer may list: the added folders' and `AutoByteus-Shared`. */
  async listedNames(): Promise<readonly string[]> {
    return [SHARED_ROOT_NAME, ...(await this.deps.store.read()).added.map((entry) => entry.name)];
  }

  private async byName(given: string, list: SharedFoldersList, root: SharedRootState, applied: readonly HostFolder[] | null): Promise<AppliedFolder> {
    const wanted = nameInComputer(given);
    const added = list.added.find((entry) => nameInComputer(entry.name) === wanted);
    const inside = await this.folderInRoot(wanted, root);
    if (added && inside) {
      throw refusal("COMPUTER_SHARED_FOLDER_AMBIGUOUS", `'${given}' names the listed folder ${added.name} (${added.path}) and `
        + `the folder ${path.join(root.path, inside)} in ${SHARED_ROOT_NAME}: give {path, name} for the one you mean.`);
    }
    if (added) return this.byPath(added.path, added.name, list, root, applied);
    if (wanted === SHARED_ROOT_NAME_IN_COMPUTER) return this.byPath(root.path, SHARED_ROOT_NAME, list, root, applied);
    if (inside) return this.byPath(path.join(root.path, inside), inside, list, root, applied);
    throw notListed(given);
  }

  /** The folder directly inside AutoByteus-Shared that a name in a computer means, or `null`. */
  private async folderInRoot(wanted: string, root: SharedRootState): Promise<string | null> {
    if (root.missing || wanted === SHARED_ROOT_NAME_IN_COMPUTER) return null;
    const entries = await readdir(root.path, { withFileTypes: true }).catch(() => []);
    return entries.find((entry) => (entry.isDirectory() || entry.isSymbolicLink()) && nameInComputer(entry.name) === wanted)?.name ?? null;
  }

  private async byPath(given: string, name: string, list: SharedFoldersList, root: SharedRootState, applied: readonly HostFolder[] | null): Promise<AppliedFolder> {
    const mountName = nameInComputer(name);
    if (!MOUNT_NAME.test(mountName)) {
      throw refusal("COMPUTER_SHARED_FOLDER_INVALID", `The shared folder name '${name}' must be 1 to 40 letters, digits, spaces or '-'.`);
    }
    if (root.missing && typeof given === "string") {
      const requested = path.resolve(given);
      if (requested === root.path || requested.startsWith(root.path + path.sep)) {
        throw refusal("COMPUTER_SHARED_FOLDER_INVALID", "AutoByteus-Shared is missing or cannot be shared now.");
      }
    }
    let folder: FolderIdentity;
    try {
      folder = await checkShareable(given, this.deps.places);
    } catch (error) {
      if (!(error instanceof FolderRefusal)) throw error;
      throw refusal("COMPUTER_SHARED_FOLDER_INVALID", `The shared folder ${given} cannot be used: ${error.message}`);
    }
    const rootFolder = root.missing ? null : await checkShareable(root.path, this.deps.places).catch(() => null);
    if (rootFolder && isWithin(folder, rootFolder)) {
      return Object.freeze({ name: mountName, vmPath: inVm(vmPathOf(rootFolder.path, true), below(folder, rootFolder)), writable: list.sharedRoot.writable });
    }
    for (const entry of list.added) {
      const entryFolder = await checkShareable(entry.path, this.deps.places).catch(() => null);
      if (!entryFolder || entryFolder.path !== entry.path) {
        if (folder.path === entry.path || folder.path.startsWith(`${entry.path}${path.sep}`)) {
          throw refusal("COMPUTER_SHARED_FOLDER_INVALID", `The shared folder ${entry.name} is missing or cannot be shared now.`);
        }
        continue;
      }
      if (!isWithin(folder, entryFolder)) continue;
      if (applied && this.waitingOf(entry, applied)) {
        throw refusal("COMPUTER_SHARED_FOLDER_PENDING", `The shared folder ${entry.name} is not usable yet. ${PENDING_HINT}`);
      }
      return Object.freeze({ name: mountName, vmPath: inVm(vmPathOf(entry.path, entry.writable), below(folder, entryFolder)), writable: entry.writable });
    }
    throw refusal("COMPUTER_SHARED_FOLDER_NOT_LISTED", `The folder ${given} is not in the Shared folders list. ${NOT_LISTED_HINT}`);
  }

  private waitingOf(entry: AddedFolder, applied: readonly HostFolder[]): FolderWaiting {
    const inVmNow = applied.find((folder) => folder.path === entry.path);
    if (!inVmNow) return "add";
    return inVmNow.writable === entry.writable ? null : "access";
  }

  /** The entry's folder when it passes its check now at the same real path; `null`: missing or refused (left out). */
  private async presentPath(entry: Readonly<{ path: string }>): Promise<string | null> {
    const folder = await checkShareable(entry.path, this.deps.places).catch(() => null);
    return folder && folder.path === entry.path ? folder.path : null;
  }

  private async presentSharedRoot(): Promise<string | null> {
    const root = await this.ensureSharedRoot();
    return root.missing ? null : this.presentPath(root);
  }

  private async ensureSharedRoot(): Promise<SharedRootState> {
    const root = sharedRootPath(await realHome(this.deps.places));
    if (this.deps.sharedRootFromHost) return { path: root, missing: !(await hasHostMount(root)) };
    await mkdir(root, { recursive: true }).catch((error: unknown) => logger.warn(`${SHARED_ROOT_NAME} cannot be made: ${String(error)}`));
    return { path: root, missing: false };
  }

  private async checked(given: unknown): Promise<FolderIdentity> {
    try {
      return await checkShareable(given, this.deps.places);
    } catch (error) {
      if (!(error instanceof FolderRefusal)) throw error;
      throw new SharedFolderRefusal("SHARED_FOLDER_REFUSED", `${error.folder} cannot be shared: ${error.message}`, { reason: error.reason });
    }
  }

  /** DEC-033: one access per folder; nothing inside AutoByteus-Shared or an added folder, nor containing an added folder. */
  private async refuseNested(folder: FolderIdentity, list: SharedFoldersList): Promise<void> {
    const nested = (reason: FolderRefusalReason, entry: string | null) => {
      const refused = new FolderRefusal(reason, folder.path, entry);
      return new SharedFolderRefusal("SHARED_FOLDER_REFUSED", `${folder.path} cannot be added: ${refused.message}`, { reason, entry });
    };
    const state = await this.ensureSharedRoot();
    // Reserve the implicit location even if the host mount is absent. Never
    // use a planted link's destination to decide nesting.
    if (state.missing && (folder.path === state.path || folder.path.startsWith(state.path + path.sep))) {
      throw nested("insideShared", SHARED_ROOT_NAME);
    }
    const root = state.missing ? null : await checkShareable(state.path, this.deps.places).catch(() => null);
    if (root && (isWithin(folder, root) || isWithin(root, folder))) throw nested("insideShared", SHARED_ROOT_NAME);
    for (const entry of list.added) {
      const entryFolder = await checkShareable(entry.path, this.deps.places).catch(() => null);
      if (entry.path === folder.path || (entryFolder && entryFolder.id === folder.id)) throw nested("listed", entry.name);
      if (entryFolder && isWithin(folder, entryFolder)) throw nested("insideAdded", entry.name);
      if (entryFolder ? isWithin(entryFolder, folder) : entry.path.startsWith(`${folder.path}${path.sep}`)) throw nested("containsAdded", entry.name);
    }
  }

  /** The given name, else the folder's own; valid (DEC-007) and free (by its name in a computer), else refused with a suggestion. */
  private nameFor(given: unknown, folderPath: string, list: SharedFoldersList): string {
    const own = given === undefined || given === null || given === "";
    const name = own ? path.basename(folderPath) : given;
    if (!isFolderName(name)) {
      const suggestion = cleanFolderName(typeof name === "string" ? name : "");
      throw new SharedFolderRefusal("SHARED_FOLDER_NAME_INVALID", "A shared folder's name has 1 to 40 letters, digits, spaces or '-'.", { suggestedName: suggestion });
    }
    const taken = (candidate: string) => nameInComputer(candidate) === SHARED_ROOT_NAME_IN_COMPUTER
      || list.added.some((entry) => nameInComputer(entry.name) === nameInComputer(candidate));
    if (!taken(name)) return name;
    let suggestion: string | null = null;
    for (let number = 2; number < 100 && !suggestion; number += 1) {
      const candidate = `${name.slice(0, 40 - ` ${number}`.length).trim()} ${number}`;
      if (!taken(candidate)) suggestion = candidate;
    }
    throw new SharedFolderRefusal("SHARED_FOLDER_NAME_TAKEN", `${name} is already in the list.`, { suggestedName: suggestion });
  }

  private entryNamed(list: SharedFoldersList, name: string): AddedFolder {
    const entry = list.added.find((item) => item.name === name);
    if (!entry) throw new SharedFolderRefusal("SHARED_FOLDER_NOT_FOUND", `No added folder is named ${name}.`);
    return entry;
  }

  private get platform(): NodeJS.Platform {
    return this.deps.places.platform ?? process.platform;
  }

  private serialized<T>(operation: () => Promise<T>): Promise<T> {
    const next = this.tail.then(operation, operation);
    this.tail = next.catch(() => undefined);
    return next;
  }
}
