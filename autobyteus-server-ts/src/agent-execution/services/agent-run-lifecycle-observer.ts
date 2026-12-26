import { applicationErrorText } from "autobyteus-ts/secrets/key-problem.js";
import type { AgentRun } from "../domain/agent-run.js";
import { AgentRunEventType, isAgentRunEvent } from "../domain/agent-run-event.js";
import type { AgentStatusPayload } from "../domain/agent-status-payload.js";
import { AgentRunCanonicalFailureObserver } from "../events/agent-run-canonical-failure-observer.js";
import type { ObservedRunLifecycleEvent, ObservedRunLifecyclePhase } from "../../runtime-management/domain/observed-run-lifecycle-event.js";

const END_CHECK_MS = 1_000;

/**
 * Reports one run's lifecycle by its run id, across an account move, which replaces its `AgentRun`: the new one is followed
 * from its publication. The run has ended when its `AgentRun` is inactive and no transition of the run brings another.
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
  let current = initial;
  let offEvents: (() => void) | undefined;
  let working = false;
  let done = false;
  let checkingEnd = false;

  const emit = (phase: ObservedRunLifecyclePhase, errorMessage?: string | null): void =>
    listener({
      runtimeSubject: "AGENT_RUN", runId, phase, occurredAt: new Date().toISOString(),
      ...(errorMessage === undefined ? {} : { errorMessage }),
    });

  const setWorking = (next: boolean): void => {
    if (next === working) return;
    working = next;
    emit(working ? "WORKING" : "WAITING");
  };

  const follow = (run: AgentRun): void => {
    if (done) return;
    offEvents?.();
    current = run;
    const failures = new AgentRunCanonicalFailureObserver();
    offEvents = run.subscribeToEvents((event) => {
      if (done || current !== run || !isAgentRunEvent(event)) return;
      if (event.eventType === AgentRunEventType.AGENT_STATUS) {
        setWorking((event.payload as AgentStatusPayload).status === "running");
      }
      const failure = failures.observe(event);
      if (!failure) return;
      close();
      emit("FAILED", applicationErrorText(failure.message, failure.keyProblem));
    });
    setWorking(run.getStatusSnapshot().status === "running");
  };

  const checkEnd = async (): Promise<void> => {
    const observed = current;
    if (done || checkingEnd || observed.isActive()) return;
    checkingEnd = true;
    try {
      await sources.whenSettled(runId);
      if (done || current !== observed || observed.isActive()) return;
      close();
      emit("TERMINATED");
    } finally {
      checkingEnd = false;
    }
  };

  emit("ATTACHED");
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
