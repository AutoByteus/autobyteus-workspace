import fs from "node:fs";
import path from "node:path";
import { writeAtomicTextSync } from "../../persistence/file/atomic-text-sync.js";
import type { AgentRuntimeInstallEntry } from "./agent-runtime-install-catalog.js";

/** What a shim runs: the program and its leading arguments, and the copy it names. Null: no copy. */
export type ShimTarget = Readonly<{ argv: readonly string[]; source: "image" | "store"; version: string | null }>;

const quote = (value: string): string => `'${value.replaceAll("'", `'\\''`)}'`;

/** The shim's text (C-4): the self-update switch, then `exec` of the active copy; without a copy, exit 127. */
export const shimText = (entry: AgentRuntimeInstallEntry, target: ShimTarget | null): string => {
  const copy = !target ? "not installed"
    : `${[entry.command, target.version].filter(Boolean).join(" ")} (${target.source})`;
  const lines = ["#!/bin/sh", `# AutoByteus node installs: ${copy}. Rewritten by the node; do not edit.`];
  if (!target) {
    lines.push(`echo ${quote(`${entry.command} is not installed on this node yet.`)} >&2`, "exit 127");
  } else {
    if (entry.selfUpdateSwitch) lines.push(`export ${entry.selfUpdateSwitch.name}=${quote(entry.selfUpdateSwitch.value)}`);
    lines.push(`exec ${target.argv.map(quote).join(" ")} "$@"`);
  }
  return `${lines.join("\n")}\n`;
};

/** Writes the shim atomically (mode 0755) when its text changed. */
export const writeShim = (file: string, text: string): void => {
  try {
    if (fs.readFileSync(file, "utf8") === text && (fs.statSync(file).mode & 0o777) === 0o755) return;
  } catch {
    // Missing: written below.
  }
  writeAtomicTextSync(file, text, 0o755);
};

/**
 * The first executable file named `command` on `searchPath`, never in `excludedDir` (the store's own `bin`, so a shim
 * is never taken for an image copy), as an absolute path; null when there is none.
 */
export const findCommandOnPath = (command: string, searchPath: string, excludedDir: string): string | null => {
  const excluded = path.resolve(excludedDir);
  for (const folder of searchPath.split(path.delimiter)) {
    if (!folder || !path.isAbsolute(folder) || path.resolve(folder) === excluded) continue;
    const candidate = path.join(folder, command);
    try {
      if (!fs.statSync(candidate).isFile()) continue;
      fs.accessSync(candidate, fs.constants.X_OK);
      return candidate;
    } catch {
      continue;
    }
  }
  return null;
};
