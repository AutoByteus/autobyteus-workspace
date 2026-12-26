import type { AgentRunActivationCandidate } from "./agent-run-activation-candidate.js";
import { AgentRunActivationError } from "../errors.js";
import { isExternalProviderRuntimeKind, type RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";

/**
 * The checks of a standalone run's prepared activation candidate, and its abort, for
 * `StandaloneAgentRunLifecycleService`: before the durable commit, or after one that did not land.
 */
export const candidateIdentityError = (
  candidate: AgentRunActivationCandidate,
  runtimeKind: RuntimeKind,
  runId: string,
): Error | null => candidate.runId !== runId || candidate.runtimeKind !== runtimeKind
  ? new Error("AgentRun activation candidate identity does not match its metadata.")
  : isExternalProviderRuntimeKind(runtimeKind) &&
      (!candidate.platformAgentRunId || candidate.platformAgentRunId === runId)
    ? new AgentRunActivationError(
        "PLATFORM_AGENT_RUN_BINDING_INVALID",
        "The external runtime did not provide a valid provider conversation identity.",
      )
    : null;

/** Aborts a candidate so that sending again is safe; a cleanup that cannot be confirmed fails the activation. */
export const abortForRetry = async (candidate: AgentRunActivationCandidate): Promise<void> => {
  const cleanup = await candidate.abort();
  if (cleanup.kind === "quarantined") {
    throw new AgentRunActivationError(
      "AGENT_RUN_ACTIVATION_CLEANUP_FAILED",
      `Agent run '${candidate.runId}' cleanup could not be confirmed.`,
      { cause: cleanup.error },
    );
  }
};

export const abortForIndeterminateCommit = async (
  candidate: AgentRunActivationCandidate,
  runId: string,
): Promise<AgentRunActivationError> => {
  const cleanup = await candidate.abort();
  const cause = cleanup.kind === "quarantined" ? cleanup.error : undefined;
  return new AgentRunActivationError(
    "STANDALONE_AGENT_RUN_ACTIVATION_COMMIT_INDETERMINATE",
    `Run '${runId}' activation commit is indeterminate and is quarantined until restart.`,
    { cause },
  );
};

export const validateCandidateOrAbort = async (
  candidate: AgentRunActivationCandidate,
  runtimeKind: RuntimeKind,
  runId: string,
): Promise<void> => {
  const error = candidateIdentityError(candidate, runtimeKind, runId);
  if (!error) return;
  await abortForRetry(candidate);
  throw error;
};
