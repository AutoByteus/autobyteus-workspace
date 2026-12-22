import fs from "node:fs";
import { writeAtomicJsonSync } from "../../persistence/file/atomic-json-sync.js";
import type { RuntimeSkippedVersion } from "../agent-runtimes/agent-runtime-types.js";
import { extractRuntimeVersion } from "../agent-runtimes/runtime-version.js";
import { NODE_INSTALL_COMMANDS, type NodeInstallCommand } from "./agent-runtime-install-catalog.js";

/** A copy of one command: the image's (on the start `PATH`) or the store's (`<command>/<version>/`). */
export type CopyRef = Readonly<{ source: "image" | "store"; version: string }>;

export type CommandState = Readonly<{ active?: CopyRef; skipped?: RuntimeSkippedVersion }>;

/** `state.json` (C-2); a command without copies has no entry. */
export type NodeInstallsState = Readonly<Partial<Record<NodeInstallCommand, CommandState>>>;

type Unknown = Record<string, unknown>;

const isObject = (value: unknown): value is Unknown => typeof value === "object" && value !== null && !Array.isArray(value);

const isVersion = (value: unknown): value is string => typeof value === "string" && extractRuntimeVersion(value) === value;

const readCopy = (value: unknown): CopyRef | undefined =>
  isObject(value) && (value.source === "image" || value.source === "store") && isVersion(value.version)
    ? { source: value.source, version: value.version }
    : undefined;

const readSkipped = (value: unknown): RuntimeSkippedVersion | undefined =>
  isObject(value) && value.reason === "failedCheck" && isVersion(value.version)
    ? { version: value.version }
    : undefined;

export const commandState = ({ active, skipped }: CommandState): CommandState => ({
  ...(active ? { active: { source: active.source, version: active.version } } : {}),
  ...(skipped ? { skipped: { version: skipped.version } } : {}),
});

/**
 * Tolerant: only the five known commands and their known fields are read; an invalid field reads as absent,
 * and a missing or unreadable file as empty state.
 */
export const readNodeInstallsState = (file: string): NodeInstallsState => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return {};
  }
  const runtimes = isObject(parsed) && isObject(parsed.runtimes) ? parsed.runtimes : {};
  const state: Partial<Record<NodeInstallCommand, CommandState>> = {};
  for (const command of NODE_INSTALL_COMMANDS) {
    const entry = runtimes[command];
    if (!isObject(entry)) continue;
    const read = commandState({
      active: readCopy(entry.active),
      skipped: readSkipped(entry.skipped),
    });
    if (Object.keys(read).length) state[command] = read;
  }
  return state;
};

/** Only failed checks persist. The disk tag distinguishes them from unrelated reasons in older files. */
export const writeNodeInstallsState = (file: string, state: NodeInstallsState): void => {
  type StoredCommand = { active?: CopyRef; skipped?: { version: string; reason: "failedCheck" } };
  const runtimes: Partial<Record<NodeInstallCommand, StoredCommand>> = {};
  for (const command of NODE_INSTALL_COMMANDS) {
    const entry = state[command];
    if (!entry?.active && !entry?.skipped) continue;
    const { active, skipped } = commandState(entry);
    runtimes[command] = { active, skipped: skipped && { ...skipped, reason: "failedCheck" } };
  }
  writeAtomicJsonSync(file, { runtimes });
};
