import type { RootSubjectKind } from "../../agent-collaboration/execution/domain/root-execution-identity.js";
import { isApplicationMemoryReady } from "../application-memory-capability.js";
import type { MemoryHome, MemoryHomes } from "../store/memory-homes.js";

/** A root run that is being created. */
export type NewRun = Readonly<{
  kind: RootSubjectKind;
  runId: string;
  /** The application that started the run, or null when none did. */
  applicationId: string | null;
  /** The run's Agent or Team definition. */
  definitionId: string;
}>;

export type MemoryHomeRuleDependencies = Readonly<{
  /** The application's folder name, allocated when it has none yet (record A). */
  folderOfApplication(applicationId: string): string;
  /** The application a definition belongs to, or null. */
  applicationOfDefinition(definitionId: string): string | null;
}>;

/**
 * Which memory home a new run gets, and which home a definition's memory is in: the application that started the run,
 * else the application the definition belongs to, else the platform. While the `application_memory` capability is off
 * it is the platform's for all, and no folder is asked for. Where an existing run is, `MemoryHomes` says.
 */
export class MemoryHomeRule {
  /** An application's folder name never changes, so it is asked for once. */
  private readonly folders = new Map<string, string>();

  constructor(private readonly dependencies: MemoryHomeRuleDependencies) {}

  /** A new run's home. The run is placed there, so its folder's path is known before the folder exists. */
  placeNewRun(homes: MemoryHomes, run: NewRun): MemoryHome {
    const home = this.homeOf(homes, run.applicationId ?? this.dependencies.applicationOfDefinition(run.definitionId));
    homes.placeRun(run.kind, run.runId, home);
    return home;
  }

  /** The home of a definition's own memory, outside any run: its application's, else the platform's. */
  homeOfDefinition(homes: MemoryHomes, definitionId: string): MemoryHome {
    return this.homeOf(homes, this.dependencies.applicationOfDefinition(definitionId));
  }

  private homeOf(homes: MemoryHomes, applicationId: string | null): MemoryHome {
    if (applicationId === null || !isApplicationMemoryReady()) return homes.platform;
    let folderName = this.folders.get(applicationId);
    if (folderName === undefined) {
      folderName = this.dependencies.folderOfApplication(applicationId);
      this.folders.set(applicationId, folderName);
    }
    return homes.ofApplication(folderName);
  }
}

let processRule: MemoryHomeRule | null = null;

/** Each host gives its process the rule before it serves. */
export const bindMemoryHomeRule = (rule: MemoryHomeRule | null): void => {
  processRule = rule;
};

/** For the run creators and semantic memory. There is no default: a run is never placed by a guess. */
export const memoryHomeRule = (): MemoryHomeRule => {
  if (!processRule) throw new Error("The memory home rule is not bound.");
  return processRule;
};
