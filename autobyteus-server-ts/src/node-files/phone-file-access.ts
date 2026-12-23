import fs from "node:fs";
import path from "node:path";
import { appConfigProvider } from "../config/app-config-provider.js";

/**
 * Which files a paired phone may read (node access model NA-7, NAS-96, NAS-97). The node's data folder holds the
 * owner's content beside AutoByteus's own secrets and state, so inside it only the content folders are open: a file
 * added anywhere else in it is closed until its folder is listed. Outside the data folder a phone reads as the owner
 * does (autobyteus-436). Every route that gives a file's content or lists a folder asks here for a phone.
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
/** An application's storage (`applications/<folder>`) is the node's own; its `workspace` holds the owner's content. */
const APPLICATIONS_FOLDER = "applications";
const APPLICATION_WORKSPACE_FOLDER = "workspace";

/** A folder or file as the file system knows it, so another spelling, letter case or mount path is the same one. */
const identityOf = (absolutePath: string): string => {
  const stat = fs.statSync(absolutePath, { bigint: true });
  return `${stat.dev}:${stat.ino}`;
};

const isContent = (below: readonly string[]): boolean => {
  const [first, , third] = below;
  if (first === undefined) return false;
  return CONTENT_FOLDERS.has(first) || (first === APPLICATIONS_FOLDER && third === APPLICATION_WORKSPACE_FOLDER);
};

/**
 * Whether `absolutePath` is closed to a phone. The path is followed to what it really names (links, `..`), and its
 * folders are compared with the data folder and the default workspace by file-system identity, not by their text.
 * A path that names nothing is not closed (the caller answers that it does not exist); one that cannot be followed is.
 */
export const isClosedToPhone = (absolutePath: string): boolean => {
  try {
    let current = fs.realpathSync.native(absolutePath);
    const dataFolder = identityOf(appConfigProvider.config.getAppDataDir());
    const defaultWorkspace = identityOf(appConfigProvider.config.getTempWorkspaceDir());
    /** The names from the folder being looked at down to the path: `["db", "node.db"]` when it is the data folder. */
    const below: string[] = [];
    for (;;) {
      const here = identityOf(current);
      if (here === defaultWorkspace) return false;
      if (here === dataFolder) return !isContent(below);
      const parent = path.dirname(current);
      if (parent === current) return false;
      below.unshift(path.basename(current));
      current = parent;
    }
  } catch (error) {
    const code = (error as NodeJS.ErrnoException | null)?.code;
    return code !== "ENOENT" && code !== "ENOTDIR";
  }
};
