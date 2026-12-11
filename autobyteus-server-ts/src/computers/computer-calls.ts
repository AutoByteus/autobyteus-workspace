import type { SharedFolder } from "./computer-inputs.js";

/*
 * What the computer tools pass to `ComputerManager` and get back (data-contract §1, §2): who asks, what a new computer
 * needs, and the answers of create, run and list.
 */

/** Who asks: the run of an agent that has the tools (the only way a computer is created, used or removed). */
export type ComputerCaller = Readonly<{ kind: "run"; runId: string }>;

export type CreateComputerInput = Readonly<{
  sharedFolders: readonly SharedFolder[];
  /** Present: a computer with AutoByteus, with these agent packages imported into its node. */
  autobyteus: Readonly<{ agentPackages: readonly string[] }> | null;
}>;

export type CollaboratorAddress = Readonly<{ name: string; address: string }>;

/** data-contract §1.1. */
export type CreatedComputer = Readonly<{
  computerId: string;
  workspaceFolder: string;
  sharedFolders: readonly Readonly<{ name: string; pathInComputer: string }>[];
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

/** One computer of a run as Studio lists it (data-contract §2). */
export type RunComputer = Readonly<{ computerId: string; state: "starting" | "ready" }>;
