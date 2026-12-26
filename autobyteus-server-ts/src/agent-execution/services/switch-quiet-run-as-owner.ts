import { randomUUID } from "node:crypto";
import { isDeepStrictEqual } from "node:util";
import { keyProblemOfError, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import type { AgentRun } from "../domain/agent-run.js";
import { isAgentRunActivationQuarantineError } from "../errors.js";
import type { AgentRunHistoryCatalogService } from "../../run-history/services/agent-run-history-catalog-service.js";
import type { AgentRunMetadataService } from "../../run-history/services/agent-run-metadata-service.js";
import type { AgentRunMetadata } from "../../run-history/store/agent-run-metadata-types.js";
import type { AgentRunManager } from "./agent-run-manager.js";
import type {
  InPlaceRuntimeSwitchInput,
  InPlaceRuntimeSwitchResult,
  StandaloneInPlaceRuntimeSwitch,
} from "./standalone-in-place-runtime-switch.js";

/** The switch of a bound run that must not end (autobyteus-98): `switched` once its new runtime has started. */
export type QuietRunSwitchResult =
  | Readonly<{ kind: "switched" }>
  | Readonly<{ kind: "not_quiet" }>
  | Exclude<InPlaceRuntimeSwitchResult, { kind: "switched" }>
  /** Nothing is switched: the run could not be stopped, or its new runtime did not start. */
  | Readonly<{ kind: "refused"; code: "stop_failed" | "start_failed"; reason: string; keyProblem?: KeyProblem }>;

export type QuietRunSwitchDependencies = Readonly<{
  agentRunManager: Pick<AgentRunManager, "getActiveRun" | "tryPrepareAgentRunTerminationIfQuiescent" | "terminateAgentRun">;
  metadataService: Pick<AgentRunMetadataService, "readMetadata">;
  historyCatalogService: Pick<AgentRunHistoryCatalogService, "commitRunRuntimeSwitch" | "recordRunTerminated">;
  inPlaceSwitch: Pick<StandaloneInPlaceRuntimeSwitch, "commit">;
  /** Why the run can't be started before a restart of AutoByteus, or `null`. */
  quarantineOf(): Error | null;
  /** Makes the run live from its stored launch, inside this lane turn. */
  start(): Promise<unknown>;
}>;

const errorText = (error: unknown): string => error instanceof Error ? error.message : String(error);

const startFailed = (error: unknown): QuietRunSwitchResult => {
  const keyProblem = keyProblemOfError(error);
  return { kind: "refused", code: "start_failed", reason: errorText(error), ...(keyProblem ? { keyProblem } : {}) };
};

const isSameLaunch = (left: AgentRunMetadata, right: AgentRunMetadata): boolean =>
  left.runtimeKind === right.runtimeKind && left.llmModelIdentifier === right.llmModelIdentifier
  && isDeepStrictEqual(left.llmConfig ?? null, right.llmConfig ?? null);

/**
 * The steps of `StandaloneAgentRunLifecycleService.switchQuietRunAsOwner`, all in one turn of the run's transition
 * lane, so that nobody sees the run ended and a message that arrives meanwhile is answered by the runtime the turn
 * ends with: stop the quiet run (a run that is not live needs none) → commit the switch → start. When the new runtime
 * does not start, the launch the run had is stored again and started.
 */
export const switchQuietRunAsOwner = async (
  input: InPlaceRuntimeSwitchInput,
  deps: QuietRunSwitchDependencies,
): Promise<QuietRunSwitchResult> => {
  const runId = input.agentRunId;
  const quarantine = deps.quarantineOf();
  if (quarantine) return startFailed(quarantine);
  const before = await deps.metadataService.readMetadata(runId);
  if (!before) return { kind: "refused", code: "run_missing", reason: "the run's record was not found" };
  const active = deps.agentRunManager.getActiveRun(runId);
  if (active) {
    const notStopped = await stopQuietRun(active, deps);
    if (notStopped) return notStopped;
  }

  let committed: InPlaceRuntimeSwitchResult;
  try {
    committed = await deps.inPlaceSwitch.commit(input);
  } catch (error) {
    committed = { kind: "refused", code: "save_failed", reason: errorText(error) };
  }
  if (committed.kind !== "switched") {
    if (active) await startAgain(runId, deps);
    return committed;
  }

  try {
    await deps.start();
    return { kind: "switched" };
  } catch (error) {
    // A quarantined run may not be written or started again before a restart.
    if (!isAgentRunActivationQuarantineError(error)) await goBack(before, committed.metadata, deps);
    return startFailed(error);
  }
};

/** `null` once the run is stopped; the result to answer when it is working or could not be stopped. */
const stopQuietRun = async (active: AgentRun, deps: QuietRunSwitchDependencies): Promise<QuietRunSwitchResult | null> => {
  const { runId } = active;
  const prepared = await deps.agentRunManager.tryPrepareAgentRunTerminationIfQuiescent(active);
  if (!prepared) return { kind: "not_quiet" };
  const accepted = await prepared.commit().finish().then((result) => result.accepted, () => false);
  if (!accepted) {
    await deps.agentRunManager.terminateAgentRun(runId).catch(() => false);
    if (deps.agentRunManager.getActiveRun(runId)) {
      return { kind: "refused", code: "stop_failed", reason: "its run could not be stopped" };
    }
  }
  await deps.historyCatalogService.recordRunTerminated({ runId }).catch((error: unknown) =>
    console.warn("RUNTIME_SWITCH_STOP_NOT_RECORDED", { runId, reason: errorText(error) }));
  return null;
};

const startAgain = async (runId: string, deps: QuietRunSwitchDependencies): Promise<void> => {
  await deps.start().catch((error: unknown) =>
    console.warn("RUNTIME_SWITCH_RESTART_FAILED", { runId, reason: errorText(error) }));
};

/**
 * Stores the launch the run had, as a `same_session` save: it undoes a switch still pending (another runtime) and a
 * model edit on the same session alike. It is not validated again: nothing of the new launch was used. Only while the
 * stored launch is still the one this switch committed.
 */
const goBack = async (before: AgentRunMetadata, committed: AgentRunMetadata, deps: QuietRunSwitchDependencies): Promise<void> => {
  const { runId } = before;
  try {
    const stored = await deps.metadataService.readMetadata(runId);
    if (!stored || !isSameLaunch(stored, committed)) return;
    const reverted = await deps.historyCatalogService.commitRunRuntimeSwitch({
      runId,
      selection: {
        runtimeKind: before.runtimeKind,
        llmModelIdentifier: before.llmModelIdentifier,
        llmConfig: before.llmConfig ?? null,
        continuation: "same_session",
      },
      switchId: randomUUID(),
      ...(before.launchSource ? { launchSource: before.launchSource } : {}),
    });
    if (reverted.kind !== "committed") {
      console.warn("RUNTIME_SWITCH_NOT_UNDONE", { runId, reason: reverted.kind });
      return;
    }
  } catch (error) {
    console.warn("RUNTIME_SWITCH_NOT_UNDONE", { runId, reason: errorText(error) });
    return;
  }
  await startAgain(runId, deps);
};
