import type { FolderRequest } from "./shared-folders.js";

/*
 * What the computer tools pass to `ComputerManager` and get back (data-contract §1, §2): who asks, what a new computer
 * needs, and the answers of create, run and list (stop answers as list does).
 */

/** Who asks through the tools: the run of an agent that has them (the user acts over the owner routes). */
export type ComputerCaller = Readonly<{ kind: "run"; runId: string }>;

export type CreateComputerInput = Readonly<{
  /** Folders from the Shared folders list (C-F): `{name}` or `{path, name}`; only `{name}` with a computer's name. */
  sharedFolders: readonly FolderRequest[];
}> & (
  /** A temporary computer; with `autobyteus`, one with AutoByteus, its node given these agent packages. */
  | Readonly<{ name: null; autobyteus: Readonly<{ agentPackages: readonly string[] }> | null }>
  /** A computer that stays (autobyteus-910): a plain one, in the user's list under this name. */
  | Readonly<{ name: string; autobyteus: null }>
);

export type CollaboratorAddress = Readonly<{ name: string; address: string }>;

/** data-contract §1.1. */
export type CreatedComputer = Readonly<{
  computerId: string;
  /** The name it is used by later; `null` for a temporary one. */
  name: string | null;
  workspaceFolder: string;
  sharedFolders: readonly Readonly<{ name: string; pathInComputer: string; access: "read" | "read, write" }>[];
  node: Readonly<{
    peerName: string;
    runMemoryFolder: string;
    agents: readonly CollaboratorAddress[];
    teams: readonly CollaboratorAddress[];
  }> | null;
}>;

/** data-contract §1.2: `timedOut` means the command was stopped inside the computer at its limit. */
export type ComputerCommandResult = Readonly<{
  exitCode: number | null;
  timedOut: boolean;
  stdout: string;
  stderr: string;
  truncated: boolean;
}>;

/** Which computer an agent means (C-F `run_in_computer`): exactly one of its ID or a kept computer's name. */
export type ComputerSelector = Readonly<{ computerId: string }> | Readonly<{ computerName: string }>;

/** The kept computer the user makes (C-E `POST /rest/computers`). */
export type KeptComputerInput = Readonly<{ name: unknown; kind: unknown; folders: unknown }>;

/** A change to a kept computer (C-E `PATCH /rest/computers/:id`). */
export type KeptComputerChange = Readonly<{ name?: unknown; folders?: unknown }>;
