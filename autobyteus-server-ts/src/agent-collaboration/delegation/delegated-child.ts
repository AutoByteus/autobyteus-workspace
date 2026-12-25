import type { TaskExecutionReference } from "../execution/task/task-execution-reference.js";
import type { PeerRunMember } from "../execution/task/task-execution-resource-port.js";

/** A run that a run delegated to, whose Task work is open (one hop, DS-8). */
export type DelegatedChild = Readonly<{
  run: TaskExecutionReference;
  /** Its newest open Task. */
  taskId: string;
  delegatorAgentRunId: string;
  entryAgentRunId: string;
  started: boolean;
  linkedAt: string;
  /** Its name under this run: the address it was delegated to. */
  recipientAddress: string;
  nodeId?: string;
  members?: readonly PeerRunMember[];
}>;
