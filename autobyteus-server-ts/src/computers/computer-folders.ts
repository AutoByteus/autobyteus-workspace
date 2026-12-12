import { mkdir, realpath, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/** Where a shared folder appears inside a computer (read-only, DEC-113). */
export const SHARED_FOLDER_ROOT_IN_COMPUTER = "/home/autobyteus/shared";
/** A computer's node's data folder (a fresh anonymous volume, removed with the container). */
export const DATA_IN_COMPUTER = "/home/autobyteus/data";
/**
 * The computer's workspace (its commands and its node's delegated runs work here) and its node's memory folder, both
 * mapped to host folders (data-contract §3.2).
 */
export const WORKSPACE_IN_COMPUTER = "/home/autobyteus/workspace";
export const MEMORY_IN_COMPUTER = `${DATA_IN_COMPUTER}/memory`;

const SHARED_NAME = /^[a-z0-9][a-z0-9-]{0,39}$/;

/** The user's credential and app-data folders a computer may never receive (R-G); `.autobyteus*` matched by prefix. */
const PROTECTED_HOME_ENTRIES = [".ssh", ".claude", ".codex", ".grok", ".config", ".aws", ".gnupg", ".docker", ".kube", ".netrc", "Library"];

const within = (child: string, parent: string): boolean =>
  child === parent || child.startsWith(parent.endsWith(path.sep) ? parent : `${parent}${path.sep}`);

/** A folder given to a computer, refused with the reason. */
export class ComputerFolderError extends Error {}

/**
 * A folder an agent gives a computer (a shared folder or an agent package): absolute, an existing directory, symbolic
 * links resolved, and neither the user's home folder (or a parent of it) nor in or around one of their credential or
 * app-data folders, the node's data folder or the test vault. Returns the resolved path.
 */
export const resolveGivenFolder = async (
  given: unknown,
  protectedFolders: Readonly<{ appDataDir: string; testVault: string | null; home?: string }>,
): Promise<string> => {
  if (typeof given !== "string" || !path.isAbsolute(given)) throw new ComputerFolderError("the path must be absolute.");
  let resolved: string;
  try {
    resolved = await realpath(given);
    if (!(await stat(resolved)).isDirectory()) throw new ComputerFolderError("it is not a folder.");
  } catch (error) {
    if (error instanceof ComputerFolderError) throw error;
    throw new ComputerFolderError("it does not exist.");
  }
  const home = await realpath(protectedFolders.home ?? os.homedir()).catch(() => protectedFolders.home ?? os.homedir());
  if (within(home, resolved)) throw new ComputerFolderError("it is your home folder, or contains it.");
  const relative = path.relative(home, resolved);
  const first = relative.startsWith("..") || path.isAbsolute(relative) ? null : relative.split(path.sep)[0] ?? null;
  if (first && (PROTECTED_HOME_ENTRIES.includes(first) || first.startsWith(".autobyteus"))) {
    throw new ComputerFolderError(`it is in ~/${first}, which holds credentials or app data.`);
  }
  for (const folder of [protectedFolders.appDataDir, protectedFolders.testVault]) {
    if (!folder) continue;
    const real = await realpath(folder).catch(() => path.resolve(folder));
    if (within(resolved, real) || within(real, resolved)) throw new ComputerFolderError("it is in or contains AutoByteus data or the test vault.");
  }
  for (const entry of PROTECTED_HOME_ENTRIES) {
    if (within(path.join(home, entry), resolved)) throw new ComputerFolderError(`it contains ~/${entry}, which holds credentials or app data.`);
  }
  return resolved;
};

/** A folder of this computer that the Computer Engine's virtual machine sees at the same path (autobyteus-770 C-2). */
export type HostFolder = Readonly<{ path: string; writable: boolean }>;

/**
 * The folders of this computer the engine's virtual machine shares read-only, per OS (autobyteus-770 C-2): a computer's
 * shared folder must be inside one. macOS: Docker Desktop's default file sharing. Linux comes with T-2.
 */
export const SHARED_FOLDER_ROOTS: Readonly<Partial<Record<NodeJS.Platform, readonly string[]>>> = Object.freeze({
  darwin: Object.freeze(["/Users", "/Volumes", "/private"]),
});

export const sharedFolderRoots = (platform: NodeJS.Platform = process.platform): readonly string[] => SHARED_FOLDER_ROOTS[platform] ?? [];

/** Whether a resolved folder is inside one of the shared-folder roots, so the engine's virtual machine sees it. */
export const withinSharedRoots = (folder: string, platform: NodeJS.Platform = process.platform): boolean =>
  sharedFolderRoots(platform).some((root) => within(folder, root));

/**
 * This node's computers folder (`<app data>/computers`), created, as its real path: the engine's virtual machine sees
 * real paths only (`/var` and `/tmp` are links on macOS, P-3 finding 3), and Lima would create a missing one (finding 2).
 */
export const computersFolder = async (appDataDir: string): Promise<string> => {
  const folder = path.join(appDataDir, "computers");
  await mkdir(folder, { recursive: true });
  return realpath(folder);
};

/** What the engine's virtual machine shares (`start`'s `hostFolders`): the roots read-only, the computers folder writable. */
export const engineHostFolders = async (appDataDir: string, platform: NodeJS.Platform = process.platform): Promise<readonly HostFolder[]> =>
  Object.freeze([
    ...sharedFolderRoots(platform).map((root) => Object.freeze({ path: root, writable: false })),
    Object.freeze({ path: await computersFolder(appDataDir), writable: true }),
  ]);

/** A shared folder's name inside the computer: lower-case letters, digits and `-`, 1 to 40 characters. */
export const isSharedFolderName = (name: unknown): name is string => typeof name === "string" && SHARED_NAME.test(name);
