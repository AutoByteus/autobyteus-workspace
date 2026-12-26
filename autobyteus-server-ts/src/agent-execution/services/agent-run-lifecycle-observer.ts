import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import type { AgentRun } from "../domain/agent-run.js";
import { AgentRunEventType, isAgentRunEvent } from "../domain/agent-run-event.js";
import type { AgentStatusPayload } from "../domain/agent-status-payload.js";
import { AgentRunCanonicalFailureObserver } from "../events/agent-run-canonical-failure-observer.js";
import type { ObservedRunLifecycleEvent } from "../../runtime-management/domain/observed-run-lifecycle-event.js";
import { ObservedRunLifecycle } from "../../runtime-management/domain/observed-run-lifecycle.js";

const END_CHECK_MS = 1_000;

/**
 * Reports one run's lifecycle by its run id, across an account move or a start after a failure, which replace its
 * `AgentRun`: the new one is followed from its publication. A failure does not end the report. The run has ended when its
 * `AgentRun` is inactive and no transition of the run brings another; a failed run that did not work again has not ended,
 * since its next input starts it.
 */
export const observeRunLifecycle = (
  sources: Readonly<{
    followRun(runId: string, listener: (run: AgentRun) => void): () => void;
    whenSettled(runId: string): Promise<void>;
  }>,
  initial: AgentRun,
  listener: (event: ObservedRunLifecycleEvent) => void,
): (() => void) => {
  const { runId } = initial;
  const lifecycle = new ObservedRunLifecycle("AGENT_RUN", runId, listener);
  let current = initial;
  let offEvents: (() => void) | undefined;
  let done = false;
  let checkingEnd = false;
  // Every `error` status answers a failure. It is a new one if the run worked since the last one told, or left `error`
  // and names why (a new try that failed before its turn began). A run that starts in `error` failed before this report.
  let worked = initial.getStatusSnapshot().status !== "error";
  let leftError = false;

  const noteStatus = (status: string): void => {
    if (status === "running") worked = true;
    if (status !== "error") leftError = true;
    lifecycle.agentStatus(runId, status);
  };
  const noteActivity = ({ status, background_tasks_running }: AgentStatusPayload): void =>
    lifecycle.agentActivity(runId, status, background_tasks_running);

  const follow = (run: AgentRun): void => {
    if (done) return;
    offEvents?.();
    current = run;
    const failures = new AgentRunCanonicalFailureObserver();
    const tellFailure = (failure: ReturnType<AgentRunCanonicalFailureObserver["observe"]>): void => {
      if (!failure) return;
      const errorMessage = applicationErrorText(failure.message, failure.keyProblem);
      if (!worked && !(leftError && errorMessage)) return;
      worked = false;
      leftError = false;
      lifecycle.agentFailed(runId, errorMessage);
    };
    offEvents = run.subscribeToEvents((event) => {
      if (done || current !== run || !isAgentRunEvent(event)) return;
      const status = event.eventType === AgentRunEventType.AGENT_STATUS ? event.payload as AgentStatusPayload : null;
      if (status) noteStatus(status.status);
      tellFailure(failures.observe(event));
      if (status) noteActivity(status);
    });
    const snapshot = run.getStatusSnapshot();
    noteStatus(snapshot.status);
    noteActivity(snapshot);
  };

  const checkEnd = async (): Promise<void> => {
    const observed = current;
    if (done || checkingEnd || lifecycle.failed || observed.isActive()) return;
    checkingEnd = true;
    try {
      await sources.whenSettled(runId);
      if (done || lifecycle.failed || current !== observed || observed.isActive()) return;
      close();
      lifecycle.terminated();
    } finally {
      checkingEnd = false;
    }
  };

  lifecycle.attached();
  const offRun = sources.followRun(runId, follow);
  const timer = setInterval(() => { void checkEnd(); }, END_CHECK_MS);
  timer.unref?.();
  function close(): void {
    if (done) return;
    done = true;
    clearInterval(timer);
    offRun();
    offEvents?.();
  }
  return close;
};
