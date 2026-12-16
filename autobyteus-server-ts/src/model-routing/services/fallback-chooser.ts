import type { NodeRuntimesReading } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import type { UsageLimitReachedData } from "../../run-events/run-event-types.js";
import { FAILURE_CODES, type RouterFailure } from "../domain/router-request.js";
import type { RuntimeRequest, RuntimeRequestOutcome } from "../domain/runtime-request.js";
import type { AgentLaunchHistoryEntry, ProposedBy, ProposedLaunch, SwitchLaunch, UsableRuntime } from "../domain/runtime-switch-types.js";

/** The history safety net's reason (C-2 `reason`). */
export const HISTORY_CHOICE_REASON = "most used by this agent in the last 30 days";
/** The node fallback's reasons (R-17): its usable history, else its runtime list's order. */
export const NODE_HISTORY_CHOICE_REASON = "most used on this node in the last 30 days";
export const NODE_FIRST_USABLE_CHOICE_REASON = "the first usable runtime on this node";

/** A proposed launch and who proposed it (C-2 `chosenBy` when applied, R-19's launch origin). */
export type ChosenLaunch = Readonly<{ launch: ProposedLaunch; chosenBy: ProposedBy; reason: string }>;

/** A history or node pick: a runtime and model, with no settings of its own (the model's defaults). */
const withDefaultSettings = (launch: SwitchLaunch): ProposedLaunch => Object.freeze({ ...launch, llmConfig: Object.freeze({}) });

type BlockedModel = SwitchLaunch & { until: string | null };

const modelsOf = (entry: NodeRuntimesReading["report"]["agentRuntimes"][number]) =>
  "providers" in entry
    ? entry.providers.flatMap(provider => typeof provider.models === "string" ? [] : provider.models)
    : typeof entry.models === "string" ? [] : entry.models;

const blockedModels = (facts: NodeRuntimesReading): BlockedModel[] =>
  facts.report.agentRuntimes.flatMap(entry => modelsOf(entry).flatMap(model => model.blocked
    ? [{ runtimeKind: entry.runtime, llmModelIdentifier: model.id, until: model.blocked.until }] : []));

export type FallbackChoice =
  | Readonly<{ kind: "chosen"; launch: ProposedLaunch; chosenBy: ProposedBy; reason: string; routerFailure: RouterFailure | null }>
  | Readonly<{ kind: "no_fallback"; blockedNow: readonly BlockedModel[]; routerFailure: RouterFailure | null }>;

export type FallbackRequest = Readonly<{
  agentDefinitionId: string;
  agentName: string;
  agentDescription: string | null;
  why: UsageLimitReachedData;
  stillNeeded?(): Promise<boolean>;
  /** The failed run's workspace, where the router's settings are checked (AR-008). */
  workspaceRootPath: string;
}>;

/** The usable runtimes without one launch: that model is dropped, and a runtime left with no model is too. */
export const withoutLaunch = (usable: readonly UsableRuntime[], excluded: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>): readonly UsableRuntime[] =>
  Object.freeze(usable.flatMap((runtime) => {
    const models = runtime.runtimeKind === excluded.runtimeKind ? runtime.models.filter((model) => model !== excluded.llmModelIdentifier) : runtime.models;
    return models.length ? [Object.freeze({ runtimeKind: runtime.runtimeKind, models: Object.freeze([...models]) })] : [];
  }));

/**
 * The runtimes and models usable now (C-7, REQ-004): in the node's report (so installed and signed in), not blocked by
 * a used-up limit. A runtime without a usable model is left out.
 */
export const usableRuntimesNow = (facts: NodeRuntimesReading): readonly UsableRuntime[] =>
  Object.freeze(facts.report.agentRuntimes.flatMap((entry) => {
    const models = modelsOf(entry);
    const usable = [...new Set(models.filter((model) => !model.blocked)
      .map((model) => model.id))];
    return usable.length ? [Object.freeze({ runtimeKind: entry.runtime, models: Object.freeze(usable) })] : [];
  }));

/**
 * The history safety net (C-8): of this agent's launches that are usable now, the runtime with the most runs (ties: the
 * most recently used), with the model it last used there. Null when none of its launches is usable now.
 */
export const historyPick = (history: readonly AgentLaunchHistoryEntry[], usable: readonly UsableRuntime[]): SwitchLaunch | null => {
  const runtimes = new Map<string, { runs: number; lastUsedAt: string; model: string; modelUsedAt: string }>();
  for (const entry of history) {
    if (!usable.some((runtime) => runtime.runtimeKind === entry.runtimeKind && runtime.models.includes(entry.llmModelIdentifier))) continue;
    const known = runtimes.get(entry.runtimeKind);
    if (!known) {
      runtimes.set(entry.runtimeKind, { runs: entry.runs, lastUsedAt: entry.lastUsedAt, model: entry.llmModelIdentifier, modelUsedAt: entry.lastUsedAt });
      continue;
    }
    known.runs += entry.runs;
    if (entry.lastUsedAt > known.lastUsedAt) known.lastUsedAt = entry.lastUsedAt;
    if (entry.lastUsedAt > known.modelUsedAt) { known.model = entry.llmModelIdentifier; known.modelUsedAt = entry.lastUsedAt; }
  }
  const best = [...runtimes.entries()].sort(([, left], [, right]) => right.runs - left.runs || right.lastUsedAt.localeCompare(left.lastUsedAt))[0];
  return best ? Object.freeze({ runtimeKind: best[0], llmModelIdentifier: best[1].model }) : null;
};

/**
 * The node fallback (R-17): of the node's launches across all agents that are usable now, the runtime and model with the
 * most runs (ties: the most recently used); when none is usable, the first usable runtime in the node's runtime list
 * (the report's order) with its first usable model. Deterministic, never random. Null when nothing is usable.
 */
export const nodeFallbackPick = (nodeHistory: readonly AgentLaunchHistoryEntry[], usable: readonly UsableRuntime[]): ChosenLaunch | null => {
  const used = nodeHistory.find((entry) => usable.some((runtime) => runtime.runtimeKind === entry.runtimeKind && runtime.models.includes(entry.llmModelIdentifier)));
  if (used) return { launch: withDefaultSettings({ runtimeKind: used.runtimeKind, llmModelIdentifier: used.llmModelIdentifier }), chosenBy: "node_fallback", reason: NODE_HISTORY_CHOICE_REASON };
  const first = usable.find((runtime) => runtime.models.length);
  return first ? { launch: withDefaultSettings({ runtimeKind: first.runtimeKind, llmModelIdentifier: first.models[0]! }), chosenBy: "node_fallback", reason: NODE_FIRST_USABLE_CHOICE_REASON } : null;
};

/**
 * The one owner of the proposal at a usage limit (contract § 4, AR-005): the Model Router while Model Routing is
 * effectively on (a runtime request due at `deadlineAt`; its launch with
 * settings); then this agent's history (C-8); then the node fallback; otherwise nothing is usable and there is no
 * fallback. History and node picks carry no settings (`{}`: the model's defaults). Also the delegation's layers after an
 * unusable launch due to a live block (R-2, R-17) and the card's history pick. It never switches anything.
 */
export class FallbackChooser {
  constructor(private readonly dependencies: Readonly<{
    readNodeRuntimes(): Promise<NodeRuntimesReading>;
    history: Readonly<{
      launchesOf(agentDefinitionId: string): Promise<readonly AgentLaunchHistoryEntry[]>;
      launchesOfNode(): Promise<readonly AgentLaunchHistoryEntry[]>;
    }>;
    router: Readonly<{ requestRuntimeChoices(request: RuntimeRequest, facts: NodeRuntimesReading): Promise<RuntimeRequestOutcome> }>;
  }>) {}

  /** `deadlineAt` (epoch ms): when the router's answer is due (contract § 6: five seconds before the card window ends). */
  async choose(request: FallbackRequest, deadlineAt: number): Promise<FallbackChoice> {
    const facts = await this.readFacts();
    if (!facts) return { kind: "no_fallback", blockedNow: [], routerFailure: null };
    const failed = { runtimeKind: request.why.runtimeKind, llmModelIdentifier: request.why.llmModelIdentifier };
    const usable = withoutLaunch(usableRuntimesNow(facts), failed);
    if (!usable.length) return { kind: "no_fallback", blockedNow: blockedModels(facts), routerFailure: null };
    const routed = await this.dependencies.router.requestRuntimeChoices({
      subject: { kind: "usage_limit", from: failed },
      agents: [{ address: request.agentName, agentDefinitionId: request.agentDefinitionId, name: request.agentName, role: null,
        description: request.agentDescription, why: { kind: "usage_limit", data: request.why }, mustStayOn: null }],
      covered: [], delegation: null, usable,
      launchContext: { kind: "switch", workspaceRootPath: request.workspaceRootPath, failed },
      stillNeeded: request.stillNeeded, deadlineAt,
    }, facts);
    if (routed.kind === "chosen") {
      const [choice] = routed.choices;
      return { kind: "chosen", launch: Object.freeze({ runtimeKind: choice!.runtimeKind, llmModelIdentifier: choice!.llmModelIdentifier, llmConfig: choice!.llmConfig }),
        chosenBy: "model_router", reason: choice!.reason, routerFailure: null };
    }
    const history = await this.dependencies.history.launchesOf(request.agentDefinitionId).catch((error: unknown) => {
      console.warn(`Runtime fallback: the launch history of '${request.agentDefinitionId}' could not be read (${String(error)}).`);
      return [] as const;
    });
    const fromHistory = historyPick(history, usable);
    const picked: ChosenLaunch | null = fromHistory
      ? { launch: withDefaultSettings(fromHistory), chosenBy: "agent_history", reason: HISTORY_CHOICE_REASON }
      : nodeFallbackPick(await this.nodeHistory(), usable);
    // Something is usable, so the node fallback always finds one; no_fallback is only "nothing is usable" (R-18).
    const code = FAILURE_CODES.find(code => code === routed.code);
    const routerFailure = code ? { code, detail: routed.detail } : null;
    return picked ? { kind: "chosen", ...picked, routerFailure } : { kind: "no_fallback", blockedNow: blockedModels(facts), routerFailure };
  }

  /**
   * The delegation's layers after a blocked skip (R-2, R-17): this agent's history pick among what is usable now,
   * then (only when `withNodeFallback`, the inherited launch can't run either) the node fallback; null when none.
   * `exclude`: a launch that just failed, which is never the answer (the failed-turn picker's suggestion, autobyteus-83
   * REQ-010: a failure that is not a usage limit leaves that model usable, but it is not where to go).
   */
  async fallbackLaunch(agentDefinitionId: string, withNodeFallback: boolean, exclude?: Readonly<{ runtimeKind: string; llmModelIdentifier: string }>): Promise<ChosenLaunch | null> {
    const facts = await this.readFacts();
    if (!facts) return null;
    const allUsable = usableRuntimesNow(facts);
    const usable = exclude ? withoutLaunch(allUsable, exclude) : allUsable;
    const history = await this.dependencies.history.launchesOf(agentDefinitionId).catch(() => []);
    const picked = historyPick(history, usable);
    if (picked) return { launch: withDefaultSettings(picked), chosenBy: "agent_history", reason: HISTORY_CHOICE_REASON };
    return withNodeFallback ? nodeFallbackPick(await this.nodeHistory(), usable) : null;
  }

  private nodeHistory(): Promise<readonly AgentLaunchHistoryEntry[]> {
    return this.dependencies.history.launchesOfNode().catch((error: unknown) => {
      console.warn(`Runtime fallback: this node's launch history could not be read (${String(error)}).`);
      return [] as const;
    });
  }

  private async readFacts(): Promise<NodeRuntimesReading | null> {
    return this.dependencies.readNodeRuntimes().catch((error: unknown) => {
      console.warn(`Runtime fallback: this node's runtimes could not be read (${String(error)}).`);
      return null;
    });
  }

}
