import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { openTurnFailureOf } from "./turn-failure-records.js";

/** A run a person can stop, as the memory lookups name it. */
export type StoppedRoot = Readonly<{ kind: "agent" | "agent_team" | "agent_org"; runId: string }>;

/** In the agent's own memory folder: the failed turn that was its last when somebody stopped it. */
const FILE_NAME = "stopped_turn_failure.json";

/**
 * Which failed turn a person's Stop ended (autobyteus-959), so that the run is not continued by itself after a change of
 * account, also when its Team or Org is used again. One small file per agent names the turn whose failure was open when
 * the Stop was accepted. It holds only while that failure stays the open one: any later turn makes it meaningless, and a
 * later Stop replaces it, so nothing deletes it. The person's message and Continue do not ask it.
 */
export class TurnFailureStops {
  constructor(private readonly dependencies: Readonly<{
    /** Resolves once the agent's records so far are written. */
    whenPersisted: (agentRunId: string) => Promise<void>;
    /** The agents of a root and each one's memory folder. */
    agentFoldersOf: (root: StoppedRoot) => Promise<ReadonlyMap<string, string>>;
  }>) {}

  /** Called after an accepted Stop of the root, or of one of its agents, and awaited. Logs a failure; never throws. */
  async record(root: StoppedRoot, agentRunId?: string): Promise<void> {
    try {
      const folders = [...await this.dependencies.agentFoldersOf(root)];
      await Promise.all(folders.filter(([id]) => !agentRunId || id === agentRunId).map(([id, folder]) => this.recordAgent(id, folder)));
    } catch (error) {
      console.warn(`Stop of ${root.kind} '${root.runId}': the failed turns it ended could not be noted: ${String(error)}`);
    }
  }

  private async recordAgent(agentRunId: string, memoryDir: string): Promise<void> {
    try {
      await this.dependencies.whenPersisted(agentRunId);
      const failure = openTurnFailureOf(memoryDir);
      if (failure) writeStop(memoryDir, failure.turnId);
    } catch (error) {
      console.warn(`Stop of agent run '${agentRunId}': the failed turn it ended could not be noted: ${String(error)}`);
    }
  }
}

/** Written whole, by a rename. */
const writeStop = (memoryDir: string, turnId: string): void => {
  const temporary = path.join(memoryDir, `${FILE_NAME}.${randomUUID()}.tmp`);
  try {
    fs.writeFileSync(temporary, JSON.stringify({ turnId }));
    fs.renameSync(temporary, path.join(memoryDir, FILE_NAME));
  } catch (error) {
    fs.rmSync(temporary, { force: true });
    throw error;
  }
};

/** Whether somebody stopped the agent while this failed turn was its last. A missing or unreadable file: not stopped. */
export const isTurnFailureStopped = (memoryDir: string, turnId: string): boolean => {
  try {
    return (JSON.parse(fs.readFileSync(path.join(memoryDir, FILE_NAME), "utf8")) as { turnId?: unknown }).turnId === turnId;
  } catch { return false; }
};
