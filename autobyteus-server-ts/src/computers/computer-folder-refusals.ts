import { readdir, realpath, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

/**
 * Why a folder may not be shared with computers (REQ-002, REQ-004), or added to the Shared folders list (DEC-033:
 * `insideShared`, `insideAdded`, `containsAdded`, `listed`, decided by `SharedFolders` with `isWithin`).
 */
export type FolderRefusalReason =
  | "home" | "containsHome" | "credentials" | "library" | "appData" | "system" | "notAFolder"
  | "insideShared" | "insideAdded" | "containsAdded" | "listed";

/** A refused folder: `reason` for the app (its text by code), `message` for an agent; `entry` names the listed folder. */
export class FolderRefusal extends Error {
  constructor(readonly reason: FolderRefusalReason, readonly folder: string, readonly entry: string | null = null) {
    super(refusalText(reason, entry));
    this.name = "FolderRefusal";
  }
}

const refusalText = (reason: FolderRefusalReason, entry: string | null): string => {
  switch (reason) {
    case "home": return "it is the user's home folder: pick a folder inside it.";
    case "containsHome": return "it contains the user's home folder.";
    case "credentials": return "it holds sign-in keys (it is, is in or contains a credential folder such as .ssh).";
    case "library": return "it is in or contains ~/Library, the apps' data and settings.";
    case "appData": return "it is in or contains AutoByteus's own data or the test credentials directory.";
    case "system": return "it belongs to the operating system.";
    case "notAFolder": return "it does not exist or is not a folder.";
    case "insideShared": return "it is in AutoByteus-Shared, so it is already shared: name it instead.";
    case "insideAdded": return `it is inside ${entry}, which is already shared.`;
    case "containsAdded": return `it contains ${entry}, which is already shared.`;
    case "listed": return `it is already in the list as ${entry}.`;
  }
};

/** The places a refusal protects besides the user's home: the node's data folder and the test credentials directory (TESTING.md). */
export type ProtectedPlaces = Readonly<{ appDataDir: string; testCredentialsDir: string | null; home?: string; platform?: NodeJS.Platform }>;

/** Folders in the home a computer never gets, in or around (REQ-002); `.autobyteus*` matched by prefix. */
const CREDENTIAL_HOME_ENTRIES = [".ssh", ".claude", ".codex", ".grok", ".config", ".aws", ".gnupg", ".docker", ".kube", ".netrc"];
/** Folder names refused wherever they are (REQ-002): a copy of a credential folder on another disk too. */
const CREDENTIAL_NAMES = new Set([".ssh", ".aws", ".gnupg", ".claude", ".codex", ".grok", ".docker", ".kube", ".config"]);
const isAutoByteusData = (name: string): boolean => name.startsWith(".autobyteus");

/** The never-list per OS (REQ-004): these folders and everything under them; on macOS also every hidden top-level folder. */
const NEVER_LISTED: Readonly<Partial<Record<NodeJS.Platform, readonly string[]>>> = Object.freeze({
  darwin: Object.freeze(["/System", "/dev", "/cores", "/home", "/net"]),
  linux: Object.freeze(["/proc", "/sys", "/dev", "/run", "/boot", "/root", "/lost+found", "/cdrom"]),
});
/** Where "Read, write" is allowed outside the home: another disk (REQ-014). */
const OTHER_DISKS: Readonly<Partial<Record<NodeJS.Platform, readonly string[]>>> = Object.freeze({
  darwin: Object.freeze(["/Volumes"]),
  linux: Object.freeze(["/media", "/mnt"]),
});

/** A folder's identity under every name (a link, `..`, a bind mount, macOS's `/System/Volumes/Data/…`): device and inode. */
type Identity = string;
/** A folder's identity and the identities of every folder above it, itself first. */
export type FolderIdentity = Readonly<{ path: string; id: Identity; chain: readonly Identity[] }>;

const identityOf = async (folder: string): Promise<Identity | null> => {
  try {
    const info = await stat(folder, { bigint: true });
    return `${info.dev}:${info.ino}`;
  } catch {
    return null;
  }
};

const ancestorsOf = (folder: string): string[] => {
  const all = [folder];
  for (let current = folder; path.dirname(current) !== current; current = path.dirname(current)) all.push(path.dirname(current));
  return all;
};

/** The identity of an existing real folder and of each folder above it; `null` when it cannot be read. */
export const folderIdentity = async (realFolder: string): Promise<FolderIdentity | null> => {
  const ids = await Promise.all(ancestorsOf(realFolder).map(identityOf));
  if (ids.some((id) => id === null)) return null;
  return Object.freeze({ path: realFolder, id: ids[0] as Identity, chain: Object.freeze(ids as Identity[]) });
};

/** Whether `inner` is `outer` or inside it, under every name of either. */
export const isWithin = (inner: FolderIdentity, outer: FolderIdentity): boolean => inner.chain.includes(outer.id);

const within = (child: string, parent: string): boolean =>
  child === parent || child.startsWith(parent.endsWith(path.sep) ? parent : `${parent}${path.sep}`);

const realOr = async (folder: string): Promise<string> => realpath(folder).catch(() => path.resolve(folder));

/** The user's home folder as a real path. */
export const realHome = (places: Pick<ProtectedPlaces, "home">): Promise<string> => realOr(places.home ?? os.homedir());

/**
 * A folder given for computers (a Shared folders entry, a folder an agent names, an agent package): absolute, an
 * existing folder, symbolic links resolved; refused with its reason when it is, is in or contains a protected place
 * under any of its names (REQ-002), or is on the never-list (REQ-004). Returns its real path and identity.
 */
export const checkShareable = async (given: unknown, places: ProtectedPlaces): Promise<FolderIdentity> => {
  const shown = typeof given === "string" ? given : String(given);
  if (typeof given !== "string" || !path.isAbsolute(given)) throw new FolderRefusal("notAFolder", shown);
  let real: string;
  try {
    real = await realpath(given);
    if (!(await stat(real)).isDirectory()) throw new Error("not a folder");
  } catch {
    throw new FolderRefusal("notAFolder", shown);
  }
  const folder = await folderIdentity(real);
  if (!folder) throw new FolderRefusal("notAFolder", shown);
  const refuse = (reason: FolderRefusalReason) => new FolderRefusal(reason, shown);

  const home = await folderIdentity(await realHome(places));
  if (home) {
    if (folder.id === home.id) throw refuse("home");
    if (home.chain.includes(folder.id)) throw refuse("containsHome");
  }
  const homeEntries = home ? await readdir(home.path).catch(() => [] as string[]) : [];
  const credentialEntries = [...CREDENTIAL_HOME_ENTRIES, ...homeEntries.filter(isAutoByteusData)];
  for (const entry of credentialEntries) {
    const place = home ? await folderIdentity(path.join(home.path, entry)) : null;
    if (place && isWithin(folder, place)) throw refuse(isAutoByteusData(entry) ? "appData" : "credentials");
  }
  const names = real.split(path.sep).filter(Boolean);
  if (names.some((name) => CREDENTIAL_NAMES.has(name))) throw refuse("credentials");
  if (names.some(isAutoByteusData)) throw refuse("appData");
  const library = home ? await folderIdentity(path.join(home.path, "Library")) : null;
  if (library && isWithin(folder, library)) throw refuse("library");
  for (const data of [places.appDataDir, places.testCredentialsDir]) {
    const place = data ? await folderIdentity(await realOr(data)) : null;
    if (place && (isWithin(folder, place) || isWithin(place, folder))) throw refuse("appData");
  }
  const platform = places.platform ?? process.platform;
  if (platform === "darwin" && names[0]?.startsWith(".")) throw refuse("system");
  for (const root of NEVER_LISTED[platform] ?? []) {
    if (within(real, root)) throw refuse("system");
    const place = await folderIdentity(root);
    if (place && isWithin(folder, place)) throw refuse("system");
  }
  return folder;
};

/**
 * Whether a checked folder may be "Read, write" (REQ-014): inside the home or on another disk (macOS `/Volumes/*`,
 * Linux `/media/*`, `/mnt/*`), never in a hidden folder or `~/Applications`.
 */
export const canBeWritable = (realFolder: string, home: string, platform: NodeJS.Platform = process.platform): boolean => {
  if (realFolder.split(path.sep).some((name) => name.startsWith("."))) return false;
  if (within(realFolder, path.join(home, "Applications"))) return false;
  if (realFolder !== home && within(realFolder, home)) return true;
  return (OTHER_DISKS[platform] ?? []).some((disk) => realFolder !== disk && within(realFolder, disk));
};
