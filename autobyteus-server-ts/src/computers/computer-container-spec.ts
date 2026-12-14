import { PROVIDER_RELAY_PEER_SETTING } from "../credential-proxy/provider-relays/provider-relay-settings.js";
import type { ComputerContainerSpec } from "./computer-docker.js";
import {
  DATA_IN_COMPUTER, MEMORY_IN_COMPUTER, SHARED_FOLDER_ROOT_IN_COMPUTER, vmPathOf, WORKSPACE_IN_COMPUTER, type AppliedFolder,
} from "./computer-folders.js";
import type { AppliedSpec, ComputerRecord } from "./computer-records-store.js";
import { COMPUTER_LIMITS } from "./computer-settings.js";

/** The base image's switch that starts Chromium without its own sandbox (DEC-003). */
const CHROMIUM_NO_SANDBOX_SWITCH = { CHROMIUM_NO_SANDBOX: "1" } as const;
/** A temporary computer's node installs no agent runtimes (autobyteus-344 C-8). */
const TEMPORARY_COMPUTER_SWITCH = { AUTOBYTEUS_TEMPORARY_COMPUTER: "1" } as const;
/** The desktop image's user's home: a kept computer keeps it in a named volume (C-I). */
const DESKTOP_HOME = "/home/vncuser";
/** A node's folders a kept computer With AutoByteus keeps, as the shipped Docker node does (A-11). */
const NODE_KEPT_FOLDERS: readonly Readonly<{ part: string; containerPath: string }>[] = Object.freeze([
  { part: "data", containerPath: DATA_IN_COMPUTER },
  { part: "root", containerPath: "/root" },
  { part: "server-packages", containerPath: "/home/autobyteus/server-packages" },
]);

/** What a computer's container should be made with now: compared with its record (`image`, `applied`) at a kept start. */
export type DesiredSpec = Readonly<{ image: string; folders: readonly AppliedFolder[]; environment: Readonly<Record<string, string>> }>;

/**
 * A computer's environment (data-contract §3.2 of 739): the Chromium switch; for a node, the host's relay offer and the
 * node's settings, and for a temporary computer's node the flag that keeps it on its image's agent runtimes
 * (autobyteus-344 C-8; a kept computer's environment is unchanged). Never a key, token or credential. Part of a kept
 * computer's applied spec (DEC-032).
 */
export const environmentOf = (
  record: Pick<ComputerRecord, "node" | "owner">,
  hostNodeId: string,
  relayOffer: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> => Object.freeze(record.node
  ? {
    ...CHROMIUM_NO_SANDBOX_SWITCH,
    [PROVIDER_RELAY_PEER_SETTING]: hostNodeId,
    ...relayOffer,
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: WORKSPACE_IN_COMPUTER,
    AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${record.node.port}`,
    ...(record.owner.kind === "run" ? TEMPORARY_COMPUTER_SWITCH : {}),
  }
  : { ...CHROMIUM_NO_SANDBOX_SWITCH });

/** A kept computer's named volumes (C-I): its home, and for a computer With AutoByteus its node's data, `/root` and packages. */
export const keptVolumesOf = (record: Pick<ComputerRecord, "computerId" | "node">): readonly Readonly<{ name: string; containerPath: string }>[] =>
  Object.freeze([
    { name: `autobyteus-${record.computerId}-home`, containerPath: DESKTOP_HOME },
    ...(record.node ? NODE_KEPT_FOLDERS.map(({ part, containerPath }) => ({ name: `autobyteus-${record.computerId}-${part}`, containerPath })) : []),
  ].map((volume) => Object.freeze(volume)));

/**
 * A computer's container (C-I): its workspace and run memory bound from the computers folder as the VM sees it, its
 * folders at their VM paths (read-only unless "Read, write"), named volumes for a kept computer, anonymous ones for a
 * temporary computer's node, and its environment.
 */
export const containerSpecOf = (
  record: Pick<ComputerRecord, "computerId" | "owner" | "workspaceFolder" | "screenPort" | "node">,
  hostNodeId: string,
  desired: DesiredSpec,
): ComputerContainerSpec => {
  const kept = record.owner.kind === "user";
  return Object.freeze({
    computerId: record.computerId,
    hostNodeId,
    image: desired.image,
    screenPort: record.screenPort,
    nodePort: record.node?.port ?? null,
    memory: COMPUTER_LIMITS.memory,
    cpus: COMPUTER_LIMITS.cpus,
    mounts: Object.freeze([
      { vmPath: vmPathOf(record.workspaceFolder, true), containerPath: WORKSPACE_IN_COMPUTER, readOnly: false },
      // The node's own memory folder (inside its data volume): the server always keeps memory at <data>/memory.
      ...(record.node ? [{ vmPath: vmPathOf(record.node.runMemoryFolder, true), containerPath: MEMORY_IN_COMPUTER, readOnly: false }] : []),
      ...desired.folders.map((folder) => ({ vmPath: folder.vmPath, containerPath: pathInComputerOf(folder), readOnly: !folder.writable })),
    ]),
    volumes: kept ? keptVolumesOf(record) : Object.freeze([]),
    anonymousVolumes: !kept && record.node ? Object.freeze([DATA_IN_COMPUTER, "/root", "/home/autobyteus/server-packages"]) : Object.freeze([]),
    environment: desired.environment,
  });
};

/** Where a folder appears inside the computer. */
export const pathInComputerOf = (folder: Pick<AppliedFolder, "name">): string => `${SHARED_FOLDER_ROOT_IN_COMPUTER}/${folder.name}`;

const sameFolders = (a: readonly AppliedFolder[], b: readonly AppliedFolder[]): boolean => {
  const key = (folders: readonly AppliedFolder[]) => folders.map((folder) => `${folder.name}\u0000${folder.vmPath}\u0000${folder.writable}`).sort().join("\u0001");
  return key(a) === key(b);
};

const sameEnvironment = (a: Readonly<Record<string, string>>, b: Readonly<Record<string, string>>): boolean => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => b[key] === a[key]);
};

/** Whether a kept computer's container matches what it should have (DS-008): its image, folders and environment. */
export const matchesDesired = (record: Pick<ComputerRecord, "image"> & { applied: AppliedSpec | null }, desired: DesiredSpec): boolean =>
  record.applied !== null && record.image === desired.image
  && sameFolders(record.applied.folders, desired.folders) && sameEnvironment(record.applied.environment, desired.environment);
