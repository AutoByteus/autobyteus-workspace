import path from "node:path";
import { AgentMemoryLayout } from "../../agent-memory/store/agent-memory-layout.js";

export type AgentRunHistoryIdentity = {
  runId: string;
  runDirPath: string;
  metadataPath: string;
};

const hasUnsafeRunIdShape = (value: string): boolean => {
  if (!value) {
    return true;
  }
  if (path.isAbsolute(value) || path.posix.isAbsolute(value) || path.win32.isAbsolute(value)) {
    return true;
  }
  if (/[\\/]/.test(value)) {
    return true;
  }
  return value === "." || value === "..";
};

export class AgentRunHistoryIdentityResolver {
  private readonly layout: AgentMemoryLayout;

  constructor(memoryDir: string) {
    this.layout = new AgentMemoryLayout(memoryDir);
  }

  resolve(rawRunId: string, options: { rejectDraftIds?: boolean } = {}): AgentRunHistoryIdentity | null {
    const runId = rawRunId.trim();
    if (hasUnsafeRunIdShape(runId)) {
      return null;
    }
    if (options.rejectDraftIds === true && runId.startsWith("temp-")) {
      return null;
    }

    // The run's folder in the memory home it lies in; an ID of this shape is one path segment there.
    const runDirPath = this.layout.getStandaloneRunDirPath(runId);
    return {
      runId,
      runDirPath,
      metadataPath: path.join(runDirPath, "run_metadata.json"),
    };
  }
}
