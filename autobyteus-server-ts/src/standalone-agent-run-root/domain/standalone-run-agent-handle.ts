import type { MemberExecutionContext } from "../../agent-collaboration/execution/domain/member-execution-context.js";
import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import type {
  StandaloneAgentRunActivationResult,
  StandaloneRunAgentActivationInput,
} from "../../agent-execution/services/standalone-agent-run-lifecycle-service.js";
import type { StandaloneRunAgentTerminationResult } from "../../agent-execution/services/standalone-run-ports.js";
import type {
  InPlaceRuntimeSwitchInput,
  InPlaceRuntimeSwitchResult,
} from "../../agent-execution/services/standalone-in-place-runtime-switch.js";

/** The standalone activation mechanics (the lifecycle service, the only writer of `run_metadata.json`). */
export type StandaloneRunAgentActivationBackend = Readonly<{
  getActiveRun(agentRunId: string): AgentRun | null;
  activateRunAgent(agentRunId: string, input: StandaloneRunAgentActivationInput): Promise<StandaloneAgentRunActivationResult>;
  terminateRunAgent(agentRunId: string): Promise<StandaloneRunAgentTerminationResult>;
  /** Stops the live agent when it is on an outdated account; `false` when it could not be stopped. */
  stopForAccountChange(agentRunId: string): Promise<boolean>;
  /** autobyteus-646 R-11: the automatic switch's checks, without writing; null when it would switch. */
  checkInPlaceRuntimeSwitch(input: InPlaceRuntimeSwitchInput): Promise<Exclude<InPlaceRuntimeSwitchResult, { kind: "switched" }> | null>;
  /** autobyteus-646 R-11: the automatic switch of the stopped agent, committed with its pending switch and cause. */
  switchRuntimeInPlace(input: InPlaceRuntimeSwitchInput): Promise<InPlaceRuntimeSwitchResult>;
}>;

export type StandaloneRunAgentReadiness = "offline" | "activating" | "live";

/**
 * The root-owned handle of a standalone run's own agent. Every root path to the agent (user
 * command, child message, stream connect, create and restore) goes through `ensureReady`: a
 * live agent is returned as is; a prepared, stopped or crashed one is activated or restored
 * with the root-built member context in one attempt that concurrent callers join.
 */
export class StandaloneRunAgentHandle {
  private activation: Promise<AgentRun> | null = null;
  /** The stop after a change of account, which inputs wait for. */
  private stopping: Promise<boolean> | null = null;

  constructor(private readonly options: Readonly<{
    agentRunId: string;
    backend: StandaloneRunAgentActivationBackend;
    buildMemberExecutionContext(): Promise<MemberExecutionContext>;
  }>) {}

  get agentRunId(): string { return this.options.agentRunId; }

  getActiveRun(): AgentRun | null { return this.options.backend.getActiveRun(this.agentRunId); }

  get readiness(): StandaloneRunAgentReadiness {
    if (this.getActiveRun()?.isActive()) return "live";
    return this.activation ? "activating" : "offline";
  }

  ensureReady(): Promise<AgentRun> {
    if (this.stopping) return this.stopping.then(() => undefined, () => undefined).then(() => this.ensureReady());
    const live = this.getActiveRun();
    if (live) return Promise.resolve(live);
    if (this.activation) return this.activation;
    const attempt = this.activateOnce();
    this.activation = attempt;
    void attempt.finally(() => { if (this.activation === attempt) this.activation = null; }).catch(() => undefined);
    return attempt;
  }

  /** autobyteus-646 R-11: whether the automatic switch applies (null) or why not, without writing. */
  checkInPlaceRuntimeSwitch(input: Omit<InPlaceRuntimeSwitchInput, "agentRunId">): Promise<Exclude<InPlaceRuntimeSwitchResult, { kind: "switched" }> | null> {
    return this.options.backend.checkInPlaceRuntimeSwitch({ agentRunId: this.agentRunId, ...input });
  }

  /** autobyteus-646 R-11: the stopped agent's automatic switch, after any in-flight activation settles. */
  async switchRuntimeInPlace(input: Omit<InPlaceRuntimeSwitchInput, "agentRunId">): Promise<InPlaceRuntimeSwitchResult> {
    await this.activation?.catch(() => undefined);
    return this.options.backend.switchRuntimeInPlace({ agentRunId: this.agentRunId, ...input });
  }

  /** Stops the agent after any in-flight activation settles (so a starting agent is not left running). */
  async terminate(): Promise<StandaloneRunAgentTerminationResult> {
    await this.activation?.catch(() => undefined);
    return this.options.backend.terminateRunAgent(this.agentRunId);
  }

  /** Stops the agent when it is on an outdated account. An input that comes meanwhile starts it afterwards. */
  stopForAccountChange(): Promise<boolean> {
    const stop = this.options.backend.stopForAccountChange(this.agentRunId)
      .finally(() => { if (this.stopping === stop) this.stopping = null; });
    this.stopping = stop;
    return stop;
  }

  private async activateOnce(): Promise<AgentRun> {
    const memberExecutionContext = await this.options.buildMemberExecutionContext();
    return (await this.options.backend.activateRunAgent(this.agentRunId, { memberExecutionContext })).run;
  }
}
