import fs from "node:fs";
import path from "node:path";
import { appConfigProvider } from "../config/app-config-provider.js";

/**
 * Which files a paired phone may read (node access model NA-7, NAS-96 to NAS-98). The node's data folder holds the
 * owner's content beside AutoByteus's own secrets and state, so inside it only the content folders are open: a file
 * added anywhere else in it is closed until its folder is listed. Outside it, two places hold AutoByteus's own secrets
 * and are closed whole: the system's process information (a process's start environment among it) and the server
 * packages folder of a Docker or WSL node (an update keeps a copy of the data folder there). Everywhere else a phone
 * reads as the owner does (autobyteus-436). Every route that gives a file's content or lists a folder asks here for a
 * phone.
 */
export const NODE_FILE_CLOSED_TO_PHONE = "NODE_FILE_CLOSED_TO_PHONE";
export const NODE_FILE_CLOSED_TO_PHONE_MESSAGE =
  "This file belongs to AutoByteus itself and cannot be opened on a phone.";

/** The data folder's folders that hold the owner's content; the default workspace is open wherever it lies. */
const CONTENT_FOLDERS: ReadonlySet<string> = new Set([
  "memory",
  "media",
  "download",
  "draft_context_files",
  "received_files",
  "projects",
  "ad-hoc-tasks",
  "skills",
  "skill-sources",
  "agents",
  "agent-teams",
  "agent-orgs",
  "agent-packages",
  "application-packages",
  "internal-workspaces",
  "computers",
]);
/**
 * An application's storage (`applications/<folder>`) is the node's own; its `workspace` and `memory` hold the owner's
 * content.
 */
const APPLICATIONS_FOLDER = "applications";
const APPLICATION_CONTENT_FOLDERS: ReadonlySet<string> = new Set(["workspace", "memory"]);
/** The starter's folder in every Docker and WSL node image (`docker/starter/starter-paths.mjs`, kept equal by a test). */
export const SERVER_PACKAGES_FOLDER = "/home/autobyteus/server-packages";
/** The type `statfs(2)` gives for the kernel's process file system (`/proc` on Linux, wherever it is mounted). */
const PROCESS_FILE_SYSTEM_TYPE = 0x9fa0;

/** A folder or file as the file system knows it, so another spelling, letter case or mount path is the same one. */
const identityOf = (absolutePath: string): string => {
  const stat = fs.statSync(absolutePath, { bigint: true });
  return `${stat.dev}:${stat.ino}`;
};

const isNothingThere = (error: unknown): boolean => {
  const code = (error as NodeJS.ErrnoException | null)?.code;
  return code === "ENOENT" || code === "ENOTDIR";
};

/**
 * Its absence is remembered: the images create the folder before the node starts, so a node without it never gets it.
 * Looking again would not be free: macOS mounts `/home` on demand, and each look for a missing name there takes about
 * 20 ms, in which this synchronous call stops the whole node, on every file a phone asks for.
 */
let hasNoServerPackagesFolder = false;

/** `null` on a node that has no server packages folder: a desktop node. */
const serverPackagesIdentity = (): string | null => {
  if (hasNoServerPackagesFolder) return null;
  try {
    return identityOf(SERVER_PACKAGES_FOLDER);
  } catch (error) {
    if (!isNothingThere(error)) throw error;
    hasNoServerPackagesFolder = true;
    return null;
  }
};

const isContent = (below: readonly string[]): boolean => {
  const [first, , third] = below;
  if (first === undefined) return false;
  return CONTENT_FOLDERS.has(first)
    || (first === APPLICATIONS_FOLDER && third !== undefined && APPLICATION_CONTENT_FOLDERS.has(third));
};

/** Whether the file or folder at this real path lies in a place of AutoByteus's own. */
const isAutoByteusOwn = (realPath: string): boolean => {
  if (fs.statfsSync(realPath).type === PROCESS_FILE_SYSTEM_TYPE) return true;
  const dataFolder = identityOf(appConfigProvider.config.getAppDataDir());
  const defaultWorkspace = identityOf(appConfigProvider.config.getTempWorkspaceDir());
  const serverPackages = serverPackagesIdentity();
  let current = realPath;
  /** The names from the folder being looked at down to the path: `["db", "node.db"]` when it is the data folder. */
  const below: string[] = [];
  for (;;) {
    const here = identityOf(current);
    if (here === serverPackages) return true;
    if (here === defaultWorkspace) return false;
    if (here === dataFolder) return !isContent(below);
    const parent = path.dirname(current);
    if (parent === current) return false;
    below.unshift(path.basename(current));
    current = parent;
  }
};

/**
 * Whether `absolutePath` is closed to a phone. What is judged is the file that opens: the path is followed to what it
 * really names (links, `..`), and its folders are compared with the closed and open places by file-system identity, not
 * by their text. A path that names nothing is not closed (the caller answers that it does not exist). One whose real
 * path is missing or names another file (a `/proc` link to an open or deleted file), or that cannot be judged, is.
 */
export const isClosedToPhone = (absolutePath: string): boolean => {
  let opened: string;
  try {
    opened = identityOf(absolutePath);
  } catch (error) {
    return !isNothingThere(error);
  }
  try {
    const realPath = fs.realpathSync.native(absolutePath);
    return identityOf(realPath) !== opened || isAutoByteusOwn(realPath);
  } catch {
    return true;
  }
};
