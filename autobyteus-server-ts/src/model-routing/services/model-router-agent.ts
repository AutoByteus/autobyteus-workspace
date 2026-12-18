import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import fs from "node:fs/promises";
import path from "node:path";
import { PreviousRuntimeReleasePendingError } from "../../agent-execution/errors.js";
import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import { AgentRunEventType, type AgentRunEvent } from "../../agent-execution/domain/agent-run-event.js";
import type { AgentRunService } from "../../agent-execution/services/agent-run-service.js";
import { InternalWorkspaces } from "../../workspaces/internal-workspaces.js";
import { MODEL_ROUTER_AGENT_DEFINITION_ID } from "../../built-in-agents/built-in-agent-registry.js";
import { sameRouterLaunch, type ModelRouterLaunch, type ModelRouterLlmConfig } from "../model-routing-settings.js";

/** Statuses in which the agent's run is busy with a turn (or starting one). */
const BUSY_STATUSES: ReadonlySet<string> = new Set(["running", "initializing"]);

/** `<appData>/model-routing/model-router-agent.json`: the node's Model Router agent run and the last launch applied from settings. */
type StoredAgentRun = Readonly<{ runId: string; runtimeKind: string; llmModelIdentifier: string; llmConfig: ModelRouterLlmConfig | null }>;

/** Whether the agent's run is idle (its turn ended, no other input waiting or running), and when that changes. */
export type ModelRouterRunIdleState = Readonly<{
  isIdle(): boolean;
  onIdleChange(listener: () => void): () => void;
}>;

export type ModelRouterAgentDependencies = Readonly<{
  agentRuns: Pick<AgentRunService, "createAgentRun" | "getAgentRun" | "getRunMetadata" | "resolveCommandReadyAgentRun" | "terminateAgentRunAsOwner" | "switchRuntimeInPlaceAsOwner">;
  internalWorkspaces?: Pick<InternalWorkspaces, "pathFor">;
  /** `<appData>/model-routing/`. */
  stateDir: string;
  onStopped?(): void;
}>;

const isMissing = (error: unknown): boolean => (error as NodeJS.ErrnoException | null)?.code === "ENOENT";

/**
 * The node's one Model Router agent (REQ-004, design § Ownership Map): one long-lived run of the built-in internal
 * agent in its own internal workspace, auto-approved with its runtime's normal tools (SR-018), and marked system-owned
 * (`systemRunOwner`, never a collaboration member). Launch changes re-edit the same run, even before its next input.
 * Only a missing, archived, never-started or unrestorable run is replaced. Temporary failures keep it for a retry.
 * Its knowledge is its own (semantic memory; autobyteus-771 DEC-011). It signals when the run is free for the queue.
 */
export class ModelRouterAgent implements ModelRouterRunIdleState {
  private serial: Promise<void> = Promise.resolve();
  private ensuring: { launch: ModelRouterLaunch; run: Promise<AgentRun> } | null = null;
  private watched: Readonly<{ run: AgentRun; launch: ModelRouterLaunch; unsubscribe: () => void }> | null = null;
  private status: string = "offline";
  private pendingInputs = 0;
  private readonly listeners = new Set<() => void>();
  private readonly internalWorkspaces: Pick<InternalWorkspaces, "pathFor">;

  constructor(private readonly dependencies: ModelRouterAgentDependencies) {
    this.internalWorkspaces = dependencies.internalWorkspaces ?? new InternalWorkspaces();
  }

  /** Model discovery can start a process here before the router has ever run. */
  async ensureWorkspace(): Promise<string> {
    const workspace = this.internalWorkspaces.pathFor(MODEL_ROUTER_AGENT_DEFINITION_ID);
    await fs.mkdir(workspace, { recursive: true });
    return workspace;
  }

  /** The agent's run for `launch`, ready to take input: live, restored, or created (single-flight). */
  ensureRun(launch: ModelRouterLaunch): Promise<AgentRun> {
    if (this.ensuring && sameRouterLaunch(this.ensuring.launch, launch)) return this.ensuring.run;
    const run = this.serialize(() => this.ensureOnce(launch)).finally(() => {
      if (this.ensuring?.run === run) this.ensuring = null;
    });
    this.ensuring = { launch, run };
    return run;
  }

  private serialize<T>(work: () => Promise<T>): Promise<T> {
    const next = this.serial.then(work);
    this.serial = next.then(() => undefined, () => undefined);
    return next;
  }

  /** Settings owns the save; switch without activating the run until the next request. */
  switchStoredRun(launch: ModelRouterLaunch): Promise<void> {
    this.ensuring = null;
    return this.serialize(async () => {
      const stored = await this.readState();
      if (stored && !sameRouterLaunch(stored, launch)) await this.changeLaunch(stored, launch);
    });
  }

  private async changeLaunch(stored: StoredAgentRun, launch: ModelRouterLaunch): Promise<AgentRun | null> {
    // The owner's Stop must not cancel requests that opened after the launch changed.
    this.unwatch();
    const { runId } = stored;
    const runs = this.dependencies.agentRuns;
    const stop = await runs.terminateAgentRunAsOwner(runId);
    if (!stop.success && runs.getAgentRun(runId)?.isActive()) throw new Error(stop.message);
    // The run can also have been edited independently of Model Routing settings.
    const current = await runs.getRunMetadata(runId);
    if (!current) return this.replace(runId, "its record was not found", launch);
    const result = await runs.switchRuntimeInPlaceAsOwner({
      agentRunId: runId, from: { runtimeKind: current.runtimeKind, llmModelIdentifier: current.llmModelIdentifier },
      launch: { ...launch, runtimeKind: launch.runtimeKind as RuntimeKind }, cause: null, pendingSwitch: "re_edit",
    });
    if (result.kind === "already_switched") throw new Error("The Model Router's launch changed during the switch.");
    if (result.kind === "refused") {
      if (result.code === "run_missing" || result.code === "run_archived" || result.code === "not_started") {
        return this.replace(runId, result.reason, launch);
      }
      if (result.code !== "same_launch") throw new Error(result.reason);
    }
    await this.writeState({ runId, ...launch });
    return null;
  }

  /** The stored run's ID when one was recorded (the page opens it); null before the first use. */
  async storedRunId(): Promise<string | null> {
    return (await this.readState())?.runId ?? null;
  }

  /**
   * Free for the next routing request: no input waiting and no turn running. A run whose runtime stopped (a failed turn
   * can leave it so, CR-005) runs nothing either; the next request restores it before it is posted (`ensureRun`).
   */
  isIdle(): boolean {
    if (this.watched === null || this.pendingInputs > 0) return false;
    return !this.watched.run.isActive() || !BUSY_STATUSES.has(this.status);
  }

  onIdleChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  }

  private async ensureOnce(launch: ModelRouterLaunch): Promise<AgentRun> {
    // Restore can publish a final offline on the previous activation, even for the same run ID.
    if (this.watched && (!this.watched.run.isActive() || !sameRouterLaunch(this.watched.launch, launch))) this.unwatch();
    const stored = await this.readState();
    if (stored) {
      if (!sameRouterLaunch(stored, launch)) {
        const created = await this.changeLaunch(stored, launch);
        if (created) return created;
      }
      let restored: AgentRun;
      try {
        restored = await this.dependencies.agentRuns.resolveCommandReadyAgentRun(stored.runId);
      } catch (error) {
        if (error instanceof PreviousRuntimeReleasePendingError) throw error;
        return this.replace(stored.runId, error instanceof Error ? error.message : String(error), launch);
      }
      return this.watch(restored, launch);
    }
    return this.create(launch);
  }

  private replace(runId: string, reason: string, launch: ModelRouterLaunch): Promise<AgentRun> {
    console.warn(`Model Routing: replacing Model Router run ${runId} (${reason}).`);
    return this.create(launch);
  }

  private async create(launch: ModelRouterLaunch): Promise<AgentRun> {
    this.unwatch();
    const workspace = await this.ensureWorkspace();
    const { runId } = await this.dependencies.agentRuns.createAgentRun({
      agentDefinitionId: MODEL_ROUTER_AGENT_DEFINITION_ID,
      workspaceRootPath: workspace,
      llmModelIdentifier: launch.llmModelIdentifier,
      runtimeKind: launch.runtimeKind,
      llmConfig: launch.llmConfig,
      autoExecuteTools: true,
      systemRunOwner: "model_router",
    });
    await this.writeState({ runId, runtimeKind: launch.runtimeKind, llmModelIdentifier: launch.llmModelIdentifier, llmConfig: launch.llmConfig });
    const run = this.dependencies.agentRuns.getAgentRun(runId) ?? await this.dependencies.agentRuns.resolveCommandReadyAgentRun(runId);
    if (!run) throw new Error(`The Model Router agent's run ${runId} did not start.`);
    return this.watch(run, launch);
  }

  private unwatch(): void {
    const watched = this.watched;
    this.watched = null;
    watched?.unsubscribe();
  }

  /** Follows the run's status and input queue (one run at a time); listeners hear every change. */
  private watch(run: AgentRun, launch: ModelRouterLaunch): AgentRun {
    if (this.watched?.run === run) return run;
    this.unwatch();
    this.status = run.getStatusSnapshot().status;
    this.pendingInputs = 0;
    const unsubscribe = run.subscribeToEvents((event: AgentRunEvent) => {
      if (this.watched?.run !== run) return;
      if (event.eventType === AgentRunEventType.AGENT_STATUS && typeof event.payload.status === "string") this.status = event.payload.status;
      else if (event.eventType === AgentRunEventType.AGENT_INPUT_STATE && Array.isArray(event.payload.entries)) this.pendingInputs = event.payload.entries.length;
      else return;
      if (event.eventType === AgentRunEventType.AGENT_STATUS && this.status === "offline") {
        this.unwatch();
        this.dependencies.onStopped?.();
      }
      this.listeners.forEach((listener) => listener());
    });
    this.watched = Object.freeze({ run, launch, unsubscribe });
    return run;
  }

  private get statePath(): string {
    return path.join(this.dependencies.stateDir, "model-router-agent.json");
  }

  /**
   * The stored run, or null when missing or unreadable (a new run starts; DESIGN.md rule 7). A state recorded before
   * model settings were stored has none (REQ-005), so such a run is reused while the router has no model settings.
   */
  private async readState(): Promise<StoredAgentRun | null> {
    try {
      const value = JSON.parse(await fs.readFile(this.statePath, "utf8")) as Partial<Record<keyof StoredAgentRun, unknown>>;
      const llmConfig = typeof value.llmConfig === "object" && value.llmConfig !== null && !Array.isArray(value.llmConfig)
        ? Object.freeze(value.llmConfig as Record<string, unknown>) : null;
      return typeof value.runId === "string" && typeof value.runtimeKind === "string" && typeof value.llmModelIdentifier === "string"
        ? Object.freeze({ runId: value.runId, runtimeKind: value.runtimeKind, llmModelIdentifier: value.llmModelIdentifier, llmConfig })
        : null;
    } catch (error) {
      if (!isMissing(error)) console.warn(`Model Routing: ${this.statePath} could not be read (${String(error)}); a new Model Router agent run starts.`);
      return null;
    }
  }

  private async writeState(state: StoredAgentRun): Promise<void> {
    await fs.mkdir(this.dependencies.stateDir, { recursive: true });
    const temporary = `${this.statePath}.tmp`;
    await fs.writeFile(temporary, `${JSON.stringify(state, null, 2)}\n`, "utf8");
    await fs.rename(temporary, this.statePath);
  }
}
