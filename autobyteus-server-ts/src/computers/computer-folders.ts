import { mkdir, realpath } from "node:fs/promises";
import path from "node:path";

/** Where a shared folder appears inside a computer (DEC-113), under its name in the computer. */
export const SHARED_FOLDER_ROOT_IN_COMPUTER = "/home/autobyteus/shared";
/** A computer's node's data folder (a volume: anonymous for a temporary computer, named for a kept one). */
export const DATA_IN_COMPUTER = "/home/autobyteus/data";
/**
 * The computer's workspace (its commands and its node's delegated runs work here) and its node's memory folder, both
 * mapped to host folders (data-contract §3.2).
 */
export const WORKSPACE_IN_COMPUTER = "/home/autobyteus/workspace";
export const MEMORY_IN_COMPUTER = `${DATA_IN_COMPUTER}/memory`;

/** The folder every computer may use, always shared (REQ-017, DEC-006), and its name in a computer. */
export const SHARED_ROOT_NAME = "AutoByteus-Shared";
export const SHARED_ROOT_NAME_IN_COMPUTER = "autobyteus-shared";

/** Where the virtual machine sees host folders: the access is part of the place (C-C). */
const VM_READ_PREFIX = "/host/r";
const VM_WRITE_PREFIX = "/host/w";

/**
 * A folder of this computer that the Computer Engine's virtual machine shares (C-2): its real path, whether the VM may
 * write it (host-enforced), and its mount point in the VM (`vmPathOf`).
 */
export type HostFolder = Readonly<{ path: string; writable: boolean; mountPoint: string }>;

/** One folder as a computer's container got it (C-B `applied.folders`): its name in the computer, its VM path, its access. */
export type AppliedFolder = Readonly<{ name: string; vmPath: string; writable: boolean }>;

/** A host folder's place in the VM (C-C): the access in the path, so an access change is a new mount point. */
export const vmPathOf = (hostPath: string, writable: boolean): string => `${writable ? VM_WRITE_PREFIX : VM_READ_PREFIX}${hostPath}`;

/** A folder shared with the VM at `vmPathOf` (the computers folder and AutoByteus-Shared are always writable). */
export const hostFolderOf = (hostPath: string, writable: boolean): HostFolder =>
  Object.freeze({ path: hostPath, writable, mountPoint: vmPathOf(hostPath, writable) });

const FOLDER_NAME_CHARS = /^[\p{L}\p{N} -]+$/u;
const HAS_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const NAME_MAX = 40;

/** A Shared folders entry's name (DEC-007): 1–40 characters, letters of any language, digits, spaces and `-`. */
export const isFolderName = (name: unknown): name is string => typeof name === "string" && name.trim() === name
  && name.length >= 1 && name.length <= NAME_MAX && FOLDER_NAME_CHARS.test(name) && HAS_LETTER_OR_DIGIT.test(name);

/** A folder's name in a computer (DEC-007): lower-case, spaces as `-`. Entry names are unique by it. */
export const nameInComputer = (name: string): string => name.trim().toLowerCase().replace(/ +/g, "-");

/** A picked folder's own name made valid (DEC-014): other characters become spaces; `null` when nothing is left. */
export const cleanFolderName = (name: string): string | null => {
  const cleaned = name.replace(/[^\p{L}\p{N} -]+/gu, " ").replace(/ +/g, " ").trim().slice(0, NAME_MAX).trim();
  return isFolderName(cleaned) ? cleaned : null;
};

/** The path of AutoByteus-Shared in a home folder. */
export const sharedRootPath = (home: string): string => path.join(home, SHARED_ROOT_NAME);

/**
 * This node's computers folder (`<app data>/computers`, the computers' workspaces), created, as its real path: the
 * engine's virtual machine sees real paths only (`/var` and `/tmp` are links on macOS, P-3 finding 3), and Lima would
 * create a missing one (finding 2).
 */
export const computersFolder = async (appDataDir: string): Promise<string> => {
  const folder = path.join(appDataDir, "computers");
  await mkdir(folder, { recursive: true });
  return realpath(folder);
};

/** The folder of the node's computer lists (records, Shared folders), outside every folder the VM can write (A-03). */
export const computerListsFolder = (appDataDir: string): string => path.join(appDataDir, "computer-lists");
