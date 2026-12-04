import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { AgentRunMetadata } from "../store/agent-run-metadata-types.js";
import type { HistoryPageAt, HistoryRead, HistorySubject } from "./history-window.js";

export type RunProjectionActivityType =
  | "tool_call"
  | "write_file"
  | "terminal_command"
  | "edit_file";

export type RunProjectionActivityStatus =
  | "parsing"
  | "parsed"
  | "awaiting-approval"
  | "approved"
  | "executing"
  | "success"
  | "error"
  | "denied"
  | "interrupted";

export type RunProjectionCompactionPhase =
  | "requested"
  | "started"
  | "completed"
  | "failed";

export type RunProjectionSourceDetailLevel = "full" | "source_limited";

export interface RunProjectionSourceDescriptor {
  runId: string;
  runtimeKind: RuntimeKind;
  workspaceRootPath: string | null;
  memoryDir: string | null;
  platformRunId: string | null;
  metadata: AgentRunMetadata | null;
}

export interface RunProjectionProviderInput {
  source: RunProjectionSourceDescriptor;
}

/**
 * A run's stored history, read by whole turns (autobyteus-688 C-4, C-5): its window when `page` is absent, else the
 * whole turns before the page's turn. `subject` names whose history it is (an agent run, with its Team or Org when it is a
 * member), which the cursor binds.
 */
export interface RunHistoryProvider {
  readHistory(input: RunProjectionProviderInput & { subject: HistorySubject; page?: HistoryPageAt | null }): Promise<HistoryRead>;
}
