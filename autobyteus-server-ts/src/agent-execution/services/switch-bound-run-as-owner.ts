import { keyProblemOfError, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { AgentRun } from "../domain/agent-run.js";
import type { AgentRunHistoryCatalogService } from "../../run-history/services/agent-run-history-catalog-service.js";
import type { AgentRunMetadataService } from "../../run-history/services/agent-run-metadata-service.js";
import type { AgentRunManager } from "./agent-run-manager.js";
import type {
  InPlaceRuntimeSwitchInput,
  InPlaceRuntimeSwitchResult,
  StandaloneInPlaceRuntimeSwitch,
} from "./standalone-in-place-runtime-switch.js";

/** Which run a switch may stop: only a quiet one, or one at work too, which is then told to go on (autobyteus-98). */
export type BoundRunMayStop = "idle" | "all";

/** Why a run that the switch stopped, or was to start, did not start. */
export type NotStarted = Readonly<{ reason: string; keyProblem?: KeyProblem }>;

/** The switch of a bound run that must not end (autobyteus-98), answered when its start is known. */
export type BoundRunSwitchResult =
  | Readonly<{ kind: "not_quiet" }>
  | (Readonly<{
    /** The run was live and this switch stopped it, whatever came of the switch. */
    stopped: boolean;
    /** It was in a turn when that stop began. */
    interrupted: boolean;
    /** The run is down for this reason: on the new launch when `switched`, else on the one it had. `null` otherwise. */
    notStarted: NotStarted | null;
  }> & (
    | Readonly<{ kind: "switched" }>
    | Exclude<InPlaceRuntimeSwitchResult, { kind: "switched" }>
    /** Nothing was saved: the run could not be stopped, or can't be written before a restart of AutoByteus. */
    | Readonly<{ kind: "refused"; code: "stop_failed" | "quarantined"; reason: string; keyProblem?: KeyProblem }>
  ));

export type BoundRunSwitchDependencies = Readonly<{
  agentRunManager: Pick<AgentRunManager,
    "getActiveRun" | "tryPrepareAgentRunTerminationIfQuiescent" | "terminateAgentRun" | "interruptAndRelease">;
  metadataService: Pick<AgentRunMetadataService, "readMetadata">;
  historyCatalogService: Pick<AgentRunHistoryCatalogService, "recordRunTerminated">;
  inPlaceSwitch: Pick<StandaloneInPlaceRuntimeSwitch, "commit">;
  /** Why the run can't be started before a restart of AutoByteus, or `null`. */
  quarantineOf(): Error | null;
  /** Makes the run live from its stored launch, inside this lane turn. */
  start(): Promise<unknown>;
}>;

const errorText = (error: unknown): string => error instanceof Error ? error.message : String(error);

type Stop = Readonly<{ stopped: boolean; interrupted: boolean }>;

const NOT_STOPPED: Stop = { stopped: false, interrupted: false };
/** What the answer of a run that was not touched says of it. */
const UNTOUCHED = { ...NOT_STOPPED, notStarted: null } as const;

const failureOf = (error: unknown): NotStarted => {
  const keyProblem = keyProblemOfError(error);
  return { reason: errorText(error), ...(keyProblem ? { keyProblem } : {}) };
};

/**
 * The steps of `StandaloneAgentRunLifecycleService.switchBoundRunAsOwner`, all in one turn of the run's transition
 * lane, so that nobody sees the run ended and a message that arrives meanwhile is answered by the runtime the turn
 * ends with: stop the run (one that is not live needs none) → commit the switch → start. With `idle` only a quiet run
 * is stopped; with `all` one at work is interrupted first, for at most the manager's limit. When the new runtime does
 * not start, the run stays on the new launch and is not live; its next message tries again.
 */
export const switchBoundRunAsOwner = async (
  input: InPlaceRuntimeSwitchInput,
  mayStop: BoundRunMayStop,
  deps: BoundRunSwitchDependencies,
): Promise<BoundRunSwitchResult> => {
  const runId = input.agentRunId;
  const quarantine = deps.quarantineOf();
  if (quarantine) return { kind: "refused", code: "quarantined", ...failureOf(quarantine), ...UNTOUCHED };
  if (!await deps.metadataService.readMetadata(runId)) return { kind: "refused", code: "run_missing", reason: "the run's record was not found", ...UNTOUCHED };
  const active = deps.agentRunManager.getActiveRun(runId);
  let stop = NOT_STOPPED;
  if (active) {
    // Read as the stop begins: a stopped run says nothing.
    const { status } = active.getStatusSnapshot();
    const interrupted = mayStop === "all" && (status === "initializing" || status === "running");
    const answer = mayStop === "idle" ? await stopQuietRun(active, deps) : await stopRunAtWork(active, deps);
    if (answer === "not_quiet") return { kind: "not_quiet" };
    if (answer === "not_stopped") {
      return { kind: "refused", code: "stop_failed", reason: "its run could not be stopped", stopped: false, interrupted, notStarted: null };
    }
    stop = { stopped: true, interrupted };
    await deps.historyCatalogService.recordRunTerminated({ runId }).catch((error: unknown) =>
      console.warn("RUNTIME_SWITCH_STOP_NOT_RECORDED", { runId, reason: errorText(error) }));
  }

  let committed: InPlaceRuntimeSwitchResult;
  try {
    committed = await deps.inPlaceSwitch.commit(input);
  } catch (error) {
    committed = { kind: "refused", code: "save_failed", reason: errorText(error) };
  }
  if (committed.kind !== "switched") {
    // Nothing was saved: a run that was stopped is started again on the launch it still has.
    const notStarted = stop.stopped ? await startFailureOf(deps) : null;
    if (notStarted) console.warn("RUNTIME_SWITCH_RESTART_FAILED", { runId, reason: notStarted.reason });
    return { ...committed, ...stop, notStarted };
  }
  return { kind: "switched", ...stop, notStarted: await startFailureOf(deps) };
};

type StopAnswer = "stopped" | "not_quiet" | "not_stopped";

/** Stops the run only while it is quiet. */
const stopQuietRun = async (active: AgentRun, deps: BoundRunSwitchDependencies): Promise<StopAnswer> => {
  const { runId } = active;
  const prepared = await deps.agentRunManager.tryPrepareAgentRunTerminationIfQuiescent(active);
  if (!prepared) return "not_quiet";
  const accepted = await prepared.commit().finish().then((result) => result.accepted, () => false);
  if (accepted) return "stopped";
  await deps.agentRunManager.terminateAgentRun(runId).catch(() => false);
  return deps.agentRunManager.getActiveRun(runId) ? "not_stopped" : "stopped";
};

/** Stops the run at work, as after an account change: its turn is interrupted, then its runtime released. */
const stopRunAtWork = async (active: AgentRun, deps: BoundRunSwitchDependencies): Promise<StopAnswer> => {
  const released = await deps.agentRunManager.interruptAndRelease(active).catch((error: unknown) => {
    console.warn("RUNTIME_SWITCH_STOP_FAILED", { runId: active.runId, reason: errorText(error) });
    return false;
  });
  return released || !deps.agentRunManager.getActiveRun(active.runId) ? "stopped" : "not_stopped";
};

/** Starts the run from its stored launch: why it did not, or `null`. */
const startFailureOf = async (deps: BoundRunSwitchDependencies): Promise<NotStarted | null> => {
  try {
    await deps.start();
    return null;
  } catch (error) {
    return failureOf(error);
  }
};
