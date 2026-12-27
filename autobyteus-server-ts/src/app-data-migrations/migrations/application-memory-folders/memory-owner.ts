import fs from "node:fs";
import path from "node:path";
import {
  APPLICATION_DEFINITION_FOLDER_PREFIXES,
  releasedApplicationIdOfDefinition,
} from "../../frozen/application-folders/released-definition-identity.js";
import { releasedDefinitionFolderName } from "../../frozen/application-folders/released-definition-folder-name.js";

/** Whose memory a run folder or a definition folder is, as the stored data says it. Nothing is guessed. */

export type RunFamily = "agents" | "agent_teams";

const RECORD_FILES: Readonly<Record<RunFamily, string>> = Object.freeze({
  agents: "run_metadata.json",
  agent_teams: "team_run_execution_tree.json",
});

export type RunRecord =
  | Readonly<{ kind: "missing" }>
  | Readonly<{ kind: "unreadable"; reason: string }>
  /** `definitionIds`: every Agent and Team definition the record names, Team members included. */
  | Readonly<{ kind: "read"; applicationId: string | null; definitionIds: readonly string[] }>;

const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;
const object = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;

const collectDefinitionIds = (value: unknown, found: Set<string>): Set<string> => {
  if (Array.isArray(value)) {
    for (const item of value) collectDefinitionIds(item, found);
    return found;
  }
  for (const [key, field] of Object.entries(object(value) ?? {})) {
    const id = key === "agentDefinitionId" || key === "teamDefinitionId" ? text(field) : null;
    if (id) found.add(id);
    else collectDefinitionIds(field, found);
  }
  return found;
};

/**
 * A root run's record: the application that started it (the agent run's application context, the team run's
 * application binding), else the application its definition belongs to, else none.
 */
export const readRunRecord = (runFolder: string, family: RunFamily): RunRecord => {
  let parsed: unknown;
  try {
    parsed = JSON.parse(fs.readFileSync(path.join(runFolder, RECORD_FILES[family]), "utf-8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { kind: "missing" };
    return { kind: "unreadable", reason: error instanceof Error ? error.message : String(error) };
  }
  const record = object(parsed);
  if (!record) return { kind: "unreadable", reason: `${RECORD_FILES[family]} is not a JSON object` };
  const startedBy = text(object(record[family === "agents" ? "applicationExecutionContext" : "applicationBinding"])?.applicationId);
  const definitionId = text(family === "agents" ? record.agentDefinitionId : object(record.rootTeam)?.teamDefinitionId);
  if (!startedBy && !definitionId) return { kind: "unreadable", reason: `${RECORD_FILES[family]} names no definition` };
  return {
    kind: "read",
    applicationId: startedBy ?? releasedApplicationIdOfDefinition(definitionId!),
    definitionIds: [...collectDefinitionIds(record, new Set())],
  };
};

const folderNameOf = (definitionId: string): string | null => {
  try {
    return releasedDefinitionFolderName(definitionId);
  } catch {
    return null;
  }
};

const decoded = (folderName: string): string | null => {
  try {
    return decodeURIComponent(folderName);
  } catch {
    return null;
  }
};

export type DefinitionFolderOwner =
  | Readonly<{ kind: "application"; applicationId: string }>
  /** Not an application's memory: it stays. */
  | Readonly<{ kind: "platform" }>
  /** A shortened name that begins like an application's definition and that no known definition explains. */
  | Readonly<{ kind: "unexplained" }>;

/**
 * Whose a folder under `semantic/` or `episodic/` is. A full name says its definition ID. A shortened name keeps only
 * the start of the ID, so it is explained only by a known definition ID whose folder name is equal.
 */
export const definitionFolderOwners = (knownDefinitionIds: Iterable<string>): ((folderName: string) => DefinitionFolderOwner) => {
  const byFolderName = new Map<string, string>();
  for (const id of knownDefinitionIds) {
    const folderName = folderNameOf(id);
    if (folderName) byFolderName.set(folderName, id);
  }
  return (folderName) => {
    const shortened = folderName.includes("#");
    const fullId = shortened ? null : decoded(folderName);
    const definitionId = shortened ? byFolderName.get(folderName) : fullId && folderNameOf(fullId) === folderName ? fullId : null;
    if (!definitionId) {
      return shortened && APPLICATION_DEFINITION_FOLDER_PREFIXES.some((prefix) => folderName.startsWith(prefix))
        ? { kind: "unexplained" } : { kind: "platform" };
    }
    const applicationId = releasedApplicationIdOfDefinition(definitionId);
    return applicationId ? { kind: "application", applicationId } : { kind: "platform" };
  };
};
