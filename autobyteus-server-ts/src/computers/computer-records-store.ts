import { readFile } from "node:fs/promises";
import path from "node:path";
import { writeJsonFile } from "../persistence/file/store-utils.js";
import { createServerLogger } from "../logging/server-app-logger.js";
import { computerListsFolder, type AppliedFolder } from "./computer-folders.js";

const logger = createServerLogger("computers.records");

export type ComputerState = "starting" | "ready" | "stopping" | "stopped" | "removing";

/** Who a computer belongs to (C-B): a run's temporary computer, or the user's kept one with the folders it should get. */
export type ComputerOwner =
  | Readonly<{ kind: "run"; runId: string }>
  | Readonly<{ kind: "user"; name: string; folders: readonly string[] }>;

/** A computer with AutoByteus: its node's published port, its node ID (`null` until paired) and its run memory. */
export type ComputerNodeRecord = Readonly<{ port: number; nodeId: string | null; runMemoryFolder: string }>;

/** What a computer's current container was made with beyond its image and ports (C-B); `null`: no container known to match. */
export type AppliedSpec = Readonly<{ folders: readonly AppliedFolder[]; environment: Readonly<Record<string, string>> }>;

/** C-B: one computer this node created and has not removed yet. */
export type ComputerRecord = Readonly<{
  computerId: string;
  owner: ComputerOwner;
  /** The image its current container was made from. */
  image: string;
  workspaceFolder: string;
  /** The loopback port published for the computer's screen (5900 inside). */
  screenPort: number;
  /** `null` for a plain computer. */
  node: ComputerNodeRecord | null;
  applied: AppliedSpec | null;
  createdAt: string;
  /** Its last use; after `COMPUTER_LIMITS.idleMinutes` a temporary computer is removed and a kept one stopped. */
  lastUsedAt: string;
  /** `stopping` and `stopped` only for a kept computer. */
  state: ComputerState;
}>;

export const isKept = (record: Pick<ComputerRecord, "owner">): boolean => record.owner.kind === "user";

const STATES: readonly ComputerState[] = ["starting", "ready", "stopping", "stopped", "removing"];
const isString = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isPort = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) < 65536;
const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

const parseNode = (value: unknown): ComputerNodeRecord | null | undefined => {
  if (value === null) return null;
  if (!isObject(value)) return undefined;
  if (!isPort(value.port) || !(value.nodeId === null || isString(value.nodeId)) || !isString(value.runMemoryFolder)) return undefined;
  return Object.freeze({ port: value.port, nodeId: value.nodeId as string | null, runMemoryFolder: value.runMemoryFolder });
};

const parseOwner = (value: unknown): ComputerOwner | undefined => {
  if (!isObject(value)) return undefined;
  if (value.kind === "run" && isString(value.runId)) return Object.freeze({ kind: "run", runId: value.runId });
  if (value.kind === "user" && isString(value.name) && Array.isArray(value.folders) && value.folders.every(isString)) {
    return Object.freeze({ kind: "user", name: value.name, folders: Object.freeze([...value.folders as string[]]) });
  }
  return undefined;
};

const parseApplied = (value: unknown): AppliedSpec | null | undefined => {
  if (value === null) return null;
  if (!isObject(value) || !Array.isArray(value.folders) || !isObject(value.environment)) return undefined;
  const folders = value.folders.map((folder) => (isObject(folder) && isString(folder.name) && isString(folder.vmPath) && typeof folder.writable === "boolean"
    ? Object.freeze({ name: folder.name, vmPath: folder.vmPath, writable: folder.writable }) : null));
  const environment = Object.entries(value.environment);
  if (folders.some((folder) => folder === null) || environment.some(([, entry]) => typeof entry !== "string")) return undefined;
  return Object.freeze({ folders: Object.freeze(folders as AppliedFolder[]), environment: Object.freeze(Object.fromEntries(environment) as Record<string, string>) });
};

const parseRecord = (value: unknown): ComputerRecord | null => {
  if (!isObject(value)) return null;
  const node = parseNode(value.node);
  const owner = parseOwner(value.owner);
  const applied = parseApplied(value.applied);
  if (!isString(value.computerId) || !owner || !isString(value.image) || !isString(value.workspaceFolder) || !isPort(value.screenPort)
    || node === undefined || applied === undefined || !isString(value.createdAt) || !isString(value.lastUsedAt)
    || !STATES.includes(value.state as ComputerState)) return null;
  const state = value.state as ComputerState;
  if (owner.kind === "run" && (state === "stopping" || state === "stopped")) return null;
  return Object.freeze({
    computerId: value.computerId, owner, image: value.image, workspaceFolder: value.workspaceFolder, screenPort: value.screenPort,
    node, applied, createdAt: value.createdAt, lastUsedAt: value.lastUsedAt, state,
  });
};

/**
 * `<appDataDir>/computer-lists/computers.json` (`{ "computers": [...] }`, C-B), outside the computers folder the
 * engine's virtual machine can write (A-03); the earlier file in `computers/` is neither read nor deleted (discarded by
 * design). A missing file is empty. An unreadable file is logged and read as empty, and is rewritten only at the next
 * change; an unreadable entry is logged and left out (DESIGN rule 7; the next engine start removes its container and
 * volumes by label). Only `ComputerManager` uses it, one change at a time.
 */
export class ComputerRecordsStore {
  private readonly filePath: string;

  constructor(appDataDir: string) {
    this.filePath = path.join(computerListsFolder(appDataDir), "computers.json");
  }

  async read(): Promise<readonly ComputerRecord[]> {
    let raw: unknown;
    try {
      raw = JSON.parse(await readFile(this.filePath, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") logger.warn(`computers.json cannot be read; no computer is listed: ${String(error)}`);
      return [];
    }
    const rows = isObject(raw) && Array.isArray(raw.computers) ? raw.computers : [];
    const records: ComputerRecord[] = [];
    rows.forEach((row, index) => {
      const record = parseRecord(row);
      if (record) records.push(record);
      else logger.warn(`Computer record ${index} in computers.json cannot be read; it is left out.`);
    });
    return records;
  }

  async write(records: readonly ComputerRecord[]): Promise<void> {
    await writeJsonFile(this.filePath, { computers: records });
  }
}
