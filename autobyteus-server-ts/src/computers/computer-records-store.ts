import path from "node:path";
import { readJsonFile, writeJsonFile } from "../persistence/file/store-utils.js";
import { createServerLogger } from "../logging/server-app-logger.js";

const logger = createServerLogger("computers.records");

export type ComputerState = "starting" | "ready" | "removing";

/** A computer with AutoByteus: its node's published port, its node ID (`null` until paired) and its run memory. */
export type ComputerNodeRecord = Readonly<{ port: number; nodeId: string | null; runMemoryFolder: string }>;

/** data-contract §3.1: one computer this node created and has not removed yet. */
export type ComputerRecord = Readonly<{
  computerId: string;
  image: string;
  workspaceFolder: string;
  /** The loopback port published for the computer's screen (5900 inside). */
  screenPort: number;
  /** `null` for a plain computer. */
  node: ComputerNodeRecord | null;
  createdAt: string;
  /** Its last use; it is removed when this is `COMPUTER_LIMITS.idleMinutes` old (DEC-011). */
  lastUsedAt: string;
  /** The run that created it: only it may use or remove it. */
  createdByRunId: string;
  state: ComputerState;
}>;

const STATES: readonly ComputerState[] = ["starting", "ready", "removing"];
const isString = (value: unknown): value is string => typeof value === "string" && value.length > 0;
const isPort = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) < 65536;

const parseNode = (value: unknown): ComputerNodeRecord | null | undefined => {
  if (value === null) return null;
  if (!value || typeof value !== "object") return undefined;
  const node = value as Record<string, unknown>;
  if (!isPort(node.port) || !(node.nodeId === null || isString(node.nodeId)) || !isString(node.runMemoryFolder)) return undefined;
  return Object.freeze({ port: node.port, nodeId: node.nodeId as string | null, runMemoryFolder: node.runMemoryFolder });
};

const parseRecord = (value: unknown): ComputerRecord | null => {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const node = parseNode(row.node);
  if (!isString(row.computerId) || !isString(row.image) || !isString(row.workspaceFolder) || !isPort(row.screenPort)
    || node === undefined || !isString(row.createdAt) || !isString(row.lastUsedAt) || !isString(row.createdByRunId)
    || !STATES.includes(row.state as ComputerState)) return null;
  return Object.freeze({
    computerId: row.computerId, image: row.image, workspaceFolder: row.workspaceFolder, screenPort: row.screenPort, node,
    createdAt: row.createdAt, lastUsedAt: row.lastUsedAt, createdByRunId: row.createdByRunId, state: row.state as ComputerState,
  });
};

/**
 * `<appDataDir>/computers/computers.json` (`{ "computers": [...] }`, data-contract §3.1). A missing file is empty. An
 * unreadable entry is logged and left out (DESIGN rule 7); the start sweep still finds its container by label. Only
 * `ComputerManager` uses it, one change at a time.
 */
export class ComputerRecordsStore {
  private readonly filePath: string;

  constructor(appDataDir: string) {
    this.filePath = path.join(appDataDir, "computers", "computers.json");
  }

  async read(): Promise<readonly ComputerRecord[]> {
    const raw = await readJsonFile<{ computers?: unknown }>(this.filePath, { computers: [] });
    const rows = Array.isArray(raw?.computers) ? raw.computers : [];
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
