import type { AgentRun } from "../domain/agent-run.js";

type Observation = "running" | "none" | "unknown";
export type BackgroundWorkInspection = ReadonlyMap<AgentRun, Observation>;

export function busyStatusOf(run: AgentRun) {
  const status = run.getStatusSnapshot().status;
  const backgroundTasks = run.hasRunningBackgroundTasks();
  return { status, backgroundTasks, busy: status === "initializing" || status === "running" || backgroundTasks };
}

/** How long a runtime that reports background tasks only on request is asked before a stop. */
const WORK_INSPECTION_BUDGET_MS = 1_000;

/**
 * Whether the run works now, in a turn or in a background task; `null`: it is at rest. Asked before a stop that is to
 * be followed by a notice to go on. `interruptedTurn`: it is in a turn, which the stop will not let finish.
 */
export async function runWorkOf(run: AgentRun): Promise<Readonly<{ interruptedTurn: boolean }> | null> {
  let state = busyStatusOf(run);
  if (!state.busy) {
    const observed = await inspectBackgroundWork([run], WORK_INSPECTION_BUDGET_MS);
    state = busyStatusOf(run);
    if (!state.busy && observed.get(run) !== "running") return null;
  }
  return { interruptedTurn: state.status === "running" || state.status === "initializing" };
}

/** Missing observations (including timeout) are not evidence of idle. Never mutate the returned snapshot later. */
export async function inspectBackgroundWork(runs: readonly AgentRun[], budgetMs: number): Promise<BackgroundWorkInspection> {
  const observed = new Map<AgentRun, Observation>(runs.map(run => [run, "unknown"]));
  if (!runs.length) return observed;
  const inspections = Promise.all(runs.map(async run => {
    try {
      const view = await run.inspectBackgroundTasks();
      // The recorder already sampled event-stream tasks synchronously; only supplement its snapshot-only runtimes.
      if (view.kind !== "snapshot") return;
      observed.set(run, view.tasks.some(task => task.status === "running") ? "running" : "none");
    } catch { observed.set(run, "unknown"); }
  }));
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([inspections, new Promise<void>(done => { timer = setTimeout(done, budgetMs); })]);
    return new Map(observed);
  } finally { clearTimeout(timer); }
}
