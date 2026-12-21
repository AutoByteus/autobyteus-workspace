import fs from "node:fs";
import { writeAtomicJsonSync } from "../../persistence/file/atomic-json-sync.js";
import type { RuntimeSkippedVersion } from "../agent-runtimes/agent-runtime-types.js";
import { extractRuntimeVersion } from "../agent-runtimes/runtime-version.js";
import { NODE_INSTALL_COMMANDS, type NodeInstallCommand } from "./agent-runtime-install-catalog.js";

/** A copy of one command: the image's (on the start `PATH`) or the store's (`<command>/<version>/`). */
export type CopyRef = Readonly<{ source: "image" | "store"; version: string }>;

export type CommandState = Readonly<{ active?: CopyRef; previous?: CopyRef; skipped?: RuntimeSkippedVersion; seenImage?: string }>;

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
  isObject(value) && (value.reason === "failedCheck" || value.reason === "wentBack") && isVersion(value.version)
    ? { version: value.version, reason: value.reason }
    : undefined;

/** Only the fields a command has; absent ones are left out (the writer is exact). */
export const commandState = (input: Readonly<{ active?: CopyRef | null; previous?: CopyRef | null; skipped?: RuntimeSkippedVersion | null; seenImage?: string | null }>): CommandState => ({
  ...(input.active ? { active: { source: input.active.source, version: input.active.version } } : {}),
  ...(input.previous ? { previous: { source: input.previous.source, version: input.previous.version } } : {}),
  ...(input.skipped ? { skipped: { version: input.skipped.version, reason: input.skipped.reason } } : {}),
  ...(input.seenImage ? { seenImage: input.seenImage } : {}),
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
      active: readCopy(entry.active), previous: readCopy(entry.previous), skipped: readSkipped(entry.skipped),
      seenImage: isVersion(entry.seenImage) ? entry.seenImage : null,
    });
    if (Object.keys(read).length) state[command] = read;
  }
  return state;
};

/** Exact: `{ "runtimes": { <command>: { active?, previous?, skipped?, seenImage? } } }` and nothing else. */
export const writeNodeInstallsState = (file: string, state: NodeInstallsState): void => {
  const runtimes: Partial<Record<NodeInstallCommand, CommandState>> = {};
  for (const command of NODE_INSTALL_COMMANDS) {
    const entry = state[command] ? commandState(state[command]) : null;
    if (entry && Object.keys(entry).length) runtimes[command] = entry;
  }
  writeAtomicJsonSync(file, { runtimes });
};
