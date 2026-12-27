import fs from "node:fs";
import path from "node:path";
import type { DelegationIndex } from "../../agent-collaboration/delegation/delegation-index.js";
import type { TaskExecutionReference } from "../../agent-collaboration/execution/task/task-execution-reference.js";
import { AgentMemoryLayout } from "../../agent-memory/store/agent-memory-layout.js";

/**
 * Where a run shows in the run list (design DS-11): a run a Task entry names, delegated from a run that is still stored,
 * is not a top-level row (it is a child row of that run while its entry is open, and on its Task's page afterwards);
 * every other run is a top-level row: a run no Task names, and a run whose delegating run was deleted (TC-3).
 */
export const createTopLevelRunRule = (
  memoryDir: () => string,
  tree: Pick<DelegationIndex, "parentOf">,
) => (run: TaskExecutionReference): boolean => {
  const parent = tree.parentOf(run);
  if (!parent) return true;
  const { rootSubjectKind, rootRunId } = parent.delegatingRun;
  return !new AgentMemoryLayout(memoryDir()).runRootDirPaths(rootSubjectKind)
    .some((root) => fs.existsSync(path.join(root, rootRunId)));
};
