import type { RuntimeChoiceCheck } from "../runtime-choice/runtime-choice-check.js";
import type { RuntimeChoice } from "../runtime-choice/runtime-choice.js";
import { choiceTargetOfPlan, matchRuntimeChoice } from "../runtime-choice/runtime-choice-matching.js";
import { chosenAgent, chosenMember, chosenTeamLevel, type ChosenLaunch } from "../runtime-choice/chosen-launch-records.js";
import type { AgentLaunchConfiguration } from "../../agent-team-execution/domain/team-run-config.js";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import type { DefaultLaunchConfig } from "../../launch-preferences/default-launch-config.js";
import {
  LaunchModelCheckError,
  type InheritedLaunchVerdict,
  type LaunchUsabilityCheck,
  type LaunchVerdict,
} from "../../launch-preferences/launch-usability-check.js";
import type { FallbackLaunchPort, RuntimeExhaustionPort } from "../../launch-preferences/launch-fallback-ports.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { RouterChoice } from "../../model-routing/domain/router-choice.js";
import type {
  DelegationRouting,
  DelegationWork,
  ModelRouterPort,
  ModelRoutingOutcome,
  RoutingAgentToChoose,
  RoutingCoveredAgent,
} from "../../model-routing/domain/model-routing-types.js";
import type {
  ConfiguredLaunchLayer,
  LaunchConfigurationFallback,
  LaunchConfigurationSource,
} from "../domain/launch-configuration-source.js";
import type { AgentTeamAddress } from "../domain/agent-team-address.js";
import type {
  CollaboratorDefinitionPlan,
  CollaboratorEntryPlan,
  CollaboratorEntryPlanMember,
} from "./collaborator-entry-builder.js";
import {
  CollaboratorAddError,
  CollaboratorNeedsLaunchError,
  CollaboratorNoDefaultLaunchError,
  CollaboratorRouterFailedError,
  type DelegatedRunRouterState,
  type LaunchSuggestion,
  type UnlaunchedAgent,
  withUnlaunched,
} from "./collaborator-errors.js";
import type { CollaboratorLaunchBase } from "./collaborator-root-port.js";

/** A configured layer's verdict: its launch, a runtime-only default the router may complete, or why it was skipped. */
type LayerVerdict =
  | Readonly<{ usable: true; launch: AgentLaunchConfiguration }>
  | Readonly<{ usable: "runtime_only"; runtimeKind: string; fallback: LaunchConfigurationFallback }>
  | Readonly<{ usable: false; fallback: LaunchConfigurationFallback }>;

/** One agent of a plan (an Agent, or a Team member) on its way through the order. */
type AgentSlot = Readonly<{ key: object; address: AgentTeamAddress; name: string; description: string; role: string | null; agentDefinitionId: string }>;

/**
 * Where an agent's launch comes from after steps 1–2: a configured layer, or the Model Router (with the layers skipped
 * before it and the runtime it must stay on), or nothing configured covers it and no router is asked.
 */
type SlotPlan =
  | Readonly<{ kind: "chosen"; choice: ChosenLaunch }>
  | Readonly<{ kind: "covered"; layer: ConfiguredLaunchLayer; launch: AgentLaunchConfiguration; fallbacks: readonly LaunchConfigurationFallback[] }>
  | Readonly<{ kind: "uncovered"; fallbacks: readonly LaunchConfigurationFallback[]; requiredRuntime: string | null }>;

/** What launch resolution answers. */
export type ResolvedCopies = Readonly<{ plans: CollaboratorEntryPlan[]; modelRoutingOn: boolean; launchNotes: readonly string[] }>;

/** The final launch of one agent. */
type Resolved = Readonly<{ launch: AgentLaunchConfiguration; source: LaunchConfigurationSource }>;

const cloneLaunch = (value: AgentLaunchConfiguration): AgentLaunchConfiguration => Object.freeze({
  runtimeKind: value.runtimeKind,
  llmModelIdentifier: value.llmModelIdentifier,
  llmConfig: value.llmConfig === null ? null : structuredClone(value.llmConfig),
  autoExecuteTools: value.autoExecuteTools,
  workspaceRootPath: value.workspaceRootPath,
});

const source = (origin: "agent_default" | "team_default" | "agent_history" | "node_fallback" | "inherited", fallbacks: readonly LaunchConfigurationFallback[] = []): LaunchConfigurationSource =>
  Object.freeze({ origin, fallbacks: Object.freeze([...fallbacks]) });

const routedSource = (choice: RouterChoice, fallbacks: readonly LaunchConfigurationFallback[]): LaunchConfigurationSource => Object.freeze({
  origin: "model_router", fallbacks: Object.freeze([...fallbacks]), choiceReason: choice.reason, taskKind: choice.taskKind,
});

const configuredFallback = (layer: ConfiguredLaunchLayer, value: DefaultLaunchConfig, verdict: Extract<LaunchVerdict, { usable: false }>): LaunchConfigurationFallback =>
  Object.freeze({ layer, runtimeKind: value.runtimeKind, llmModelIdentifier: value.llmModelIdentifier, reason: verdict.reason, detail: verdict.detail });

const routerFallback = (reason: "router_not_active" | "router_failed", detail: string): LaunchConfigurationFallback =>
  Object.freeze({ layer: "model_router", runtimeKind: null, llmModelIdentifier: null, reason, detail });

/** A layer that was configured but could not be used now, with its note fallback; null when none was configured. */
const skippedOf = (verdict: LayerVerdict | null, routerActive: boolean): LaunchConfigurationFallback | null =>
  !verdict || verdict.usable === true || (verdict.usable === "runtime_only" && routerActive) ? null : verdict.fallback;

/**
 * Turns new catalog delegation definition plans into entry plans (DS-001, supplement §§ 3–5). For each agent the first usable
 * layer wins, as one unit: its agent default, then (Team members) its Team's default, then the node's Model Router
 * (while Model Routing is on and the router is active), then (this node only) the run root's launch. With the
 * `defaults_only` base (a run started for a peer node) there is no run root's launch: an agent nothing covers refuses
 * the delegated run, with the router's state for the delegating node's wording (§ 6). Usability is `LaunchUsabilityCheck`'s:
 * U3, U4b and exhaustion (autobyteus-646 R-2) only while Model Routing is on (DEC-022, autobyteus-675). Skipped layers
 * are recorded as fallbacks (REQ-003). One routing request covers every agent of the delegation that steps 1–2 did not
 * cover.
 */
export class CollaboratorLaunchResolver {
  constructor(private readonly dependencies: Readonly<{
    usability: Pick<LaunchUsabilityCheck, "check">;
    router: ModelRouterPort;
    choiceCheck: RuntimeChoiceCheck;
    /**
     * autobyteus-646 R-2: exhausted models (C-3), checked only while Model Routing is on for the delegation (autobyteus-675
     * W5: off is as before 646); without it nothing counts as exhausted.
     */
    exhaustion?: RuntimeExhaustionPort;
    /** autobyteus-646 R-2, R-17: the layers after an exhausted skip (agent history, node fallback); without it there are none. */
    fallback?: FallbackLaunchPort;
  }>) {}

  /** The entry plans, and whether Model Routing was on for this resolution (its decisions are then recorded, REQ-012). */
  async resolve(plans: readonly CollaboratorDefinitionPlan[], base: CollaboratorLaunchBase, work: DelegationWork,
    choice: RuntimeChoice | null): Promise<ResolvedCopies> {
    if (plans.length === 0) return { plans: [], modelRoutingOn: false, launchNotes: [] };
    const routing = choice ? null : await this.dependencies.router.openDelegation(work.answerWithinMs);
    const context = launchContextOf(base);
    const { launches, launchNotes } = choice ? await this.dependencies.choiceCheck.check({
      chooser: choice.chooser,
      requests: plans.flatMap(plan => matchRuntimeChoice(choiceTargetOfPlan(plan), choice)).map(item => ({ ...item, context })),
    }) : { launches: new Map<object, ChosenLaunch>(), launchNotes: [] };
    return { plans: await this.resolveWith(plans, base, work, routing, launches), modelRoutingOn: routing !== null, launchNotes };
  }

  private async resolveWith(
    plans: readonly CollaboratorDefinitionPlan[],
    base: CollaboratorLaunchBase,
    work: DelegationWork,
    routing: DelegationRouting | null,
    chosen: ReadonlyMap<object, ChosenLaunch>,
  ): Promise<CollaboratorEntryPlan[]> {
    const routerActive = routing !== null && routing.notActiveReason === null;
    const delegatorLaunch = base.kind === "inherited" ? cloneLaunch(base.launch) : null;
    const verdicts = await this.checkConfigured(plans, base, delegatorLaunch, routing, chosen);
    // The inherited layer launches the checked, canonical copy of the delegator's launch. When that check failed the
    // raw copy stays (as before): every member that would take it is refused with the check's reason.
    const inherited = verdicts.inherited?.usable === true ? verdicts.inherited.launch : delegatorLaunch;
    const verdictOf = (key: object): LayerVerdict | null => verdicts.layers.get(key) ?? null;

    // Steps 1–2 for every agent of every plan.
    const slots = new Map<object, SlotPlan>();
    for (const plan of plans) {
      if (plan.kind === "agent") { slots.set(plan, planSlot(verdictOf(plan), null, routerActive, chosen.get(plan))); continue; }
      for (const member of plan.members) slots.set(member, planSlot(verdictOf(member), verdictOf(plan), routerActive, chosen.get(member)));
    }

    // Step 3: one routing request for every uncovered agent, while Model Routing is on.
    const uncovered = agentSlots(plans).filter((slot) => slots.get(slot.key)?.kind === "uncovered");
    const choices = new Map<string, RouterChoice>();
    let routerFailure: LaunchConfigurationFallback | null = null;
    if (uncovered.length && routing) {
      const outcome = await routing.route({
        work,
        target: { kind: plans[0]!.kind, name: plans[0]!.name, description: plans[0]!.description },
        agents: uncovered.map((slot): RoutingAgentToChoose => {
          const planned = slots.get(slot.key) as Extract<SlotPlan, { kind: "uncovered" }>;
          return {
            address: slot.address, agentDefinitionId: slot.agentDefinitionId, name: slot.name, description: slot.description, role: slot.role,
            skipped: planned.fallbacks.flatMap((fallback) => fallback.layer === "model_router" ? [] : [{
              layer: fallback.layer, runtimeKind: fallback.runtimeKind, llmModelIdentifier: fallback.llmModelIdentifier, detail: fallback.detail,
            }]),
            requiredRuntime: planned.requiredRuntime,
          };
        }),
        covered: agentSlots(plans).flatMap((slot): RoutingCoveredAgent[] => {
          const planned = slots.get(slot.key);
          return planned?.kind === "covered" ? [{ address: slot.address, runtimeKind: planned.launch.runtimeKind,
            llmModelIdentifier: planned.launch.llmModelIdentifier, source: planned.layer }] : [];
        }),
        delegatingLaunch: inherited ? { runtimeKind: inherited.runtimeKind, llmModelIdentifier: inherited.llmModelIdentifier } : null,
        // A launch usability check without a workspace reads the catalog in the process's folder (as `LaunchUsabilityCheck`).
        workspaceRootPath: launchContextOf(base).workspaceRootPath ?? process.cwd(),
      });
      // DEC-019 (SR-016): a start for a peer node with auto-approve off here only proposes; the delegating node's card decides.
      if (base.kind === "defaults_only" && !routing.autoApprove) throw await this.needsLaunch(plans[0]!.name, uncovered, outcome);
      if (outcome.kind === "chosen") outcome.choices.forEach((choice) => choices.set(choice.address, choice));
      else if (outcome.kind === "not_active") routerFailure = routerFallback("router_not_active", outcome.reason);
      else {
        if (base.kind === "defaults_only") {
          throw withUnlaunched(new CollaboratorRouterFailedError(plans[0]!.name, uncovered[0]!.name, outcome.reason), uncovered.map(unlaunchedOf));
        }
        routerFailure = routerFallback("router_failed", outcome.reason);
      }
    }
    const historyLaunches = await this.fallbackLaunches(uncovered.filter((slot) => !choices.has(slot.address)), slots, verdicts,
      inherited !== null && verdicts.inherited?.usable !== false);
    // A `defaults_only` refusal names every agent left without a launch (UC-007: the delegating node's card asks for each).
    const unlaunched = uncovered.filter((slot) => !choices.has(slot.address) && !historyLaunches.has(slot.key)).map(unlaunchedOf);
    const routerState: DelegatedRunRouterState = !routing ? { kind: "off" } : { kind: "not_active", reason: routerFailure?.detail ?? routing.notActiveReason ?? "" };
    // A routed launch takes the workspace and auto-approve every candidate takes (§ 3.3), with the router's checked settings
    // (autobyteus-771 AR-008); a history launch with the model's default settings.
    const context = launchContextOf(base);

    /** Step 3's result, or step 4 / refusal, for one agent no configured layer covers. */
    const finish = (plan: CollaboratorDefinitionPlan, slot: AgentSlot, planned: Extract<SlotPlan, { kind: "uncovered" }>): Resolved => {
      const choice = choices.get(slot.address);
      if (choice) {
        return { launch: Object.freeze({ runtimeKind: choice.runtimeKind as RuntimeKind, llmModelIdentifier: choice.llmModelIdentifier,
          llmConfig: Object.keys(choice.llmConfig).length ? structuredClone(choice.llmConfig) : null, ...context }), source: routedSource(choice, planned.fallbacks) };
      }
      const fallbacks = routerFailure ? [...planned.fallbacks, routerFailure] : planned.fallbacks;
      const fromHistory = historyLaunches.get(slot.key);
      if (fromHistory) {
        return { launch: Object.freeze({ runtimeKind: fromHistory.runtimeKind as RuntimeKind, llmModelIdentifier: fromHistory.llmModelIdentifier,
          llmConfig: null, ...context }), source: source(fromHistory.chosenBy, fallbacks) };
      }
      if (!inherited) return noUsableLayer(plan, planned.fallbacks, routerState, unlaunched);
      if (verdicts.inherited?.usable === false) throw inheritedLayerRefusal(plan, inherited, verdicts.inherited);
      return { launch: inherited, source: source("inherited", fallbacks) };
    };

    return plans.map((plan): CollaboratorEntryPlan => {
      const identity = { name: plan.name, address: plan.address };
      if (plan.kind === "agent") {
        const planned = slots.get(plan)!;
        if (planned.kind === "chosen") return Object.freeze({ kind: "agent", ...identity,
          agentDefinitionId: plan.agentDefinitionId, ...chosenAgent(planned.choice) });
        const resolved = planned.kind === "covered"
          ? { launch: planned.launch, source: source(planned.layer, planned.fallbacks) }
          : finish(plan, { key: plan, ...identity, description: plan.description, role: plan.role, agentDefinitionId: plan.agentDefinitionId }, planned);
        return Object.freeze({ kind: "agent", ...identity, agentDefinitionId: plan.agentDefinitionId,
          launchConfiguration: resolved.launch, launchSource: resolved.source });
      }
      const team = verdictOf(plan);
      const teamFallback = skippedOf(team, routerActive);
      const members = plan.members.map((member): CollaboratorEntryPlanMember => {
        const planned = slots.get(member)!;
        const layout = { address: member.address, agentDefinitionId: member.agentDefinitionId };
        if (planned.kind === "chosen") return Object.freeze({ ...layout, ...chosenMember(planned.choice) });
        if (planned.kind === "covered" && planned.layer === "agent_default") {
          return Object.freeze({ ...layout, launchConfiguration: planned.launch, followsTeam: false, launchSource: source("agent_default") });
        }
        if (planned.kind === "covered") {
          // Follows its Team's default: a source only when its own default was skipped (as before).
          const follower = { ...layout, launchConfiguration: planned.launch, followsTeam: true };
          return Object.freeze(planned.fallbacks.length ? { ...follower, launchSource: source("team_default", planned.fallbacks) } : follower);
        }
        const resolved = finish(plan, { key: member, address: member.address, name: member.name, description: member.description, role: member.role,
          agentDefinitionId: member.agentDefinitionId }, planned);
        if (resolved.source.origin === "model_router" || resolved.source.origin === "agent_history" || resolved.source.origin === "node_fallback") {
          return Object.freeze({ ...layout, launchConfiguration: resolved.launch, followsTeam: false, launchSource: resolved.source });
        }
        // The run root's launch: it follows the Team's launch, which is that launch (the Team default is not usable).
        const follower = { ...layout, launchConfiguration: resolved.launch, followsTeam: true };
        const ownNotes = resolved.source.fallbacks.filter((fallback) => fallback !== teamFallback);
        return Object.freeze(ownNotes.length ? { ...follower, launchSource: source("inherited", ownNotes) } : follower);
      });
      const whole = chosen.get(plan);
      const teamLevel = whole ? chosenTeamLevel(whole) : this.teamLevel(plan, team, teamFallback, members, inherited);
      return Object.freeze({
        kind: "agent_team", ...identity,
        teamDefinitionId: plan.teamDefinitionId,
        coordinatorAddress: plan.coordinatorAddress,
        members: Object.freeze(members),
        handoffs: plan.handoffs,
        ...teamLevel,
      });
    });
  }

  /**
   * A Team's own launch, which its followers take: its default when usable; else the run root's (this node; unused by
   * every member when that failed, as before), or, on a peer node, its coordinator's.
   */
  private teamLevel(
    plan: Extract<CollaboratorDefinitionPlan, { kind: "agent_team" }>,
    team: LayerVerdict | null,
    teamFallback: LaunchConfigurationFallback | null,
    members: readonly CollaboratorEntryPlanMember[],
    inherited: AgentLaunchConfiguration | null,
  ) {
    if (team?.usable === true) return { defaultLaunchConfiguration: team.launch, defaultLaunchSource: source("team_default") };
    // A skipped Team default is noted at Team level unless every member without its own default was routed (each
    // routed member's note already names it).
    const ownLaunch = (member: CollaboratorEntryPlanMember) => ["model_router", "agent_history", "node_fallback", "delegator"].includes(member.launchSource?.origin ?? "");
    const routedOnly = members.some(ownLaunch) && !members.some((member) => member.followsTeam);
    const fallbacks = teamFallback && !routedOnly ? [teamFallback] : [];
    if (inherited) return { defaultLaunchConfiguration: inherited, defaultLaunchSource: source("inherited", fallbacks) };
    // Without a usable Team default every member runs on its own launch; the coordinator's stands in as the Team's
    // recorded default (autobyteus-247 decides Teams).
    const coordinator = members.find((member) => member.address === plan.coordinatorAddress) ?? members[0]!;
    const coordinatorSource = coordinator.launchSource;
    return {
      defaultLaunchConfiguration: coordinator.launchConfiguration,
      defaultLaunchSource: coordinatorSource?.origin === "model_router" || coordinatorSource?.origin === "agent_history" || coordinatorSource?.origin === "node_fallback"
        ? Object.freeze({ ...coordinatorSource, fallbacks: Object.freeze(fallbacks) })
        : source("agent_default", fallbacks),
    };
  }

  /**
   * The proposal-only outcome of step 3 (autobyteus-771 SR-016): per uncovered agent the router's choice, or, when the
   * router could not choose, its history pick with the router's failure. Nothing is applied and no decision is recorded.
   */
  private async needsLaunch(collaboratorName: string, uncovered: readonly AgentSlot[], outcome: ModelRoutingOutcome): Promise<CollaboratorNeedsLaunchError> {
    const routerFailure = outcome.kind === "chosen" ? null : outcome.reason;
    const needs = await Promise.all(uncovered.map(async (slot) => {
      const choice = outcome.kind === "chosen" ? outcome.choices.find((candidate) => candidate.address === slot.address) : undefined;
      const picked = choice ? null : await this.dependencies.fallback?.fallbackLaunch(slot.agentDefinitionId, true).catch(() => null);
      const suggestion: LaunchSuggestion | null = choice
        ? { runtimeKind: choice.runtimeKind, llmModelIdentifier: choice.llmModelIdentifier,
          llmConfig: Object.keys(choice.llmConfig).length ? structuredClone(choice.llmConfig) : null, proposedBy: "model_router", reason: choice.reason }
        : picked ? { runtimeKind: picked.runtimeKind, llmModelIdentifier: picked.llmModelIdentifier, llmConfig: null, proposedBy: picked.chosenBy, reason: null }
          : null;
      return Object.freeze({ address: slot.address, name: slot.name, suggestion, routerFailure });
    }));
    return new CollaboratorNeedsLaunchError(collaboratorName, needs);
  }

  /**
   * The layers after an exhausted skip (autobyteus-646 R-2, R-17): for each agent nothing covered and the router did not
   * choose for, when one of its layers was skipped as exhausted (its own or Team default, or the inherited launch), this
   * agent's history pick among what is usable now; when the inherited launch can't run either, then the node fallback,
   * before a refusal. A skip for any other reason keeps the order as before.
   */
  private async fallbackLaunches(
    slots: readonly AgentSlot[],
    plans: ReadonlyMap<object, SlotPlan>,
    verdicts: Readonly<{ exhausted: ReadonlySet<LaunchConfigurationFallback>; inherited: InheritedLaunchVerdict | null }>,
    inheritedCanRun: boolean,
  ): Promise<ReadonlyMap<object, Readonly<{ runtimeKind: string; llmModelIdentifier: string; chosenBy: "agent_history" | "node_fallback" }>>> {
    const fallback = this.dependencies.fallback;
    const picks = new Map<object, Readonly<{ runtimeKind: string; llmModelIdentifier: string; chosenBy: "agent_history" | "node_fallback" }>>();
    if (!fallback) return picks;
    const inheritedExhausted = verdicts.inherited?.usable === false && verdicts.inherited.exhausted === true;
    for (const slot of slots) {
      const planned = plans.get(slot.key);
      if (planned?.kind !== "uncovered") continue;
      if (!inheritedExhausted && !planned.fallbacks.some((skipped) => verdicts.exhausted.has(skipped))) continue;
      const pick = await fallback.fallbackLaunch(slot.agentDefinitionId, !inheritedCanRun).catch((error: unknown) => {
        console.warn(`Delegation: the fallback launch of '${slot.agentDefinitionId}' could not be read (${String(error)}).`);
        return null;
      });
      if (pick) picks.set(slot.key, pick);
    }
    return picks;
  }

  /**
   * Every configured candidate's verdict and the inherited layer's verdict, in one batch: the node's facts (U3, U4b)
   * only while Model Routing is on.
   */
  private async checkConfigured(
    plans: readonly CollaboratorDefinitionPlan[],
    base: CollaboratorLaunchBase,
    inherited: AgentLaunchConfiguration | null,
    routing: DelegationRouting | null,
    chosen: ReadonlyMap<object, ChosenLaunch>,
  ): Promise<Readonly<{ layers: ReadonlyMap<object, LayerVerdict>; inherited: InheritedLaunchVerdict | null;
    exhausted: ReadonlySet<LaunchConfigurationFallback> }>> {
    const candidates: { key: object; layer: ConfiguredLaunchLayer; value: DefaultLaunchConfig }[] = [];
    const consider = (key: object, layer: ConfiguredLaunchLayer, value: DefaultLaunchConfig | null) => {
      if (value && !chosen.has(key)) candidates.push({ key, layer, value });
    };
    for (const plan of plans) {
      if (plan.kind === "agent") { consider(plan, "agent_default", plan.agentDefault); continue; }
      consider(plan, "team_default", plan.teamDefault);
      plan.members.forEach((member) => consider(member, "agent_default", member.agentDefault));
    }
    if (plans.every(plan => chosen.has(plan))) {
      return { layers: new Map(), inherited: null, exhausted: new Set() };
    }
    let result;
    try {
      result = await this.dependencies.usability.check({
        candidates: candidates.map((candidate) => candidate.value),
        context: launchContextOf(base),
        inherited,
        facts: routing?.facts ?? null,
        // autobyteus-675: the delegation's one switch reading is `routing` (null while Model Routing is off).
        exhaustion: routing ? this.dependencies.exhaustion ?? null : null,
      });
    } catch (error) {
      if (error instanceof LaunchModelCheckError) throw new CollaboratorAddError(plans[0]!.name, error.reason);
      throw error;
    }
    const layers = new Map<object, LayerVerdict>();
    // The fallbacks of layers skipped as exhausted (in memory only; persisted as `blocked` with their detail).
    const exhausted = new Set<LaunchConfigurationFallback>();
    candidates.forEach((candidate, index) => {
      const verdict = result.verdicts[index]!;
      if (verdict.usable === false) {
        const fallback = configuredFallback(candidate.layer, candidate.value, verdict);
        if (verdict.exhausted) exhausted.add(fallback);
        layers.set(candidate.key, Object.freeze({ usable: false, fallback }));
        return;
      }
      layers.set(candidate.key, verdict.usable === true ? verdict
        : Object.freeze({ usable: "runtime_only", runtimeKind: verdict.runtimeKind, fallback: configuredFallback(candidate.layer, candidate.value,
          { usable: false, reason: "incomplete", detail: "It names no model." }) }));
    });
    return { layers, inherited: result.inherited, exhausted };
  }
}

/**
 * Steps 1–2 for one agent (supplement §§ 3.1–3.2): its own default; a usable runtime-only own default goes to the router
 * on that runtime while it is active; then (a Team member) the Team's default, likewise; else uncovered.
 */
const planSlot = (own: LayerVerdict | null, team: LayerVerdict | null, routerActive: boolean, choice?: ChosenLaunch): SlotPlan => {
  if (choice) return { kind: "chosen", choice };
  if (own?.usable === true) return { kind: "covered", layer: "agent_default", launch: own.launch, fallbacks: [] };
  const ownSkipped = skippedOf(own, routerActive);
  const skipped = ownSkipped ? [ownSkipped] : [];
  if (own?.usable === "runtime_only" && routerActive) return { kind: "uncovered", fallbacks: [], requiredRuntime: own.runtimeKind };
  if (team?.usable === true) return { kind: "covered", layer: "team_default", launch: team.launch, fallbacks: skipped };
  if (team?.usable === "runtime_only" && routerActive) return { kind: "uncovered", fallbacks: skipped, requiredRuntime: team.runtimeKind };
  const teamSkipped = skippedOf(team, routerActive);
  return { kind: "uncovered", fallbacks: teamSkipped ? [...skipped, teamSkipped] : skipped, requiredRuntime: null };
};

const launchContextOf = (base: CollaboratorLaunchBase): Readonly<{ workspaceRootPath: string | null; autoExecuteTools: boolean }> =>
  base.kind === "inherited"
    ? { workspaceRootPath: base.launch.workspaceRootPath, autoExecuteTools: base.launch.autoExecuteTools }
    : { workspaceRootPath: base.workspaceRootPath, autoExecuteTools: base.autoExecuteTools };

/** Every agent of the plans, in order: an Agent, or each Team member. */
const agentSlots = (plans: readonly CollaboratorDefinitionPlan[]): AgentSlot[] => plans.flatMap((plan): AgentSlot[] => plan.kind === "agent"
  ? [{ key: plan, address: plan.address, name: plan.name, description: plan.description, role: plan.role, agentDefinitionId: plan.agentDefinitionId }]
  : plan.members.map((member) => ({ key: member, address: member.address, name: member.name, description: member.description, role: member.role,
    agentDefinitionId: member.agentDefinitionId })));

/**
 * FU-030 / SR-015 R3 (DLP-005): an agent that would use its delegating run's model, which can't be used. What happened
 * and why, then what to do: a model of its own, or another model for the delegating run.
 */
const inheritedLayerRefusal = (plan: CollaboratorDefinitionPlan, launch: AgentLaunchConfiguration,
  verdict: Extract<InheritedLaunchVerdict, { usable: false }>): CollaboratorAddError => new CollaboratorAddError(plan.name,
  verdict.modelNoLongerOffered
    ? `it would use this run's model '${launch.llmModelIdentifier}', which ${agentRuntimeName(launch.runtimeKind)} no longer offers`
    : verdict.detail,
  undefined, `Set a model for ${plan.name} in its settings, or change this run's model, then delegate again.`);

/**
 * No layer covers an agent of `plan` (`defaults_only`): a complete configured layer that could not be used gives its
 * reason; nothing complete configured is "no default runtime". Both carry why the Model Router did not choose.
 */
const noUsableLayer = (plan: CollaboratorDefinitionPlan, fallbacks: readonly LaunchConfigurationFallback[], routerState: DelegatedRunRouterState,
  unlaunched: readonly UnlaunchedAgent[]): never => {
  for (const fallback of fallbacks) {
    if (fallback.reason === "model_unavailable") {
      // FU-030 (DLP-005): what happened and why (the model check's own words), then what to do.
      throw withUnlaunched(new CollaboratorAddError(plan.name, `its default model cannot be used: ${fallback.detail.replace(/\.$/, "")}`, routerState,
        `Choose another model for ${plan.name} in its settings, or delegate to another agent.`), unlaunched);
    }
    if (fallback.reason !== "incomplete") throw withUnlaunched(new CollaboratorAddError(plan.name, fallback.detail, routerState), unlaunched);
  }
  throw withUnlaunched(new CollaboratorNoDefaultLaunchError(plan.name, plan.kind, routerState), unlaunched);
};

const unlaunchedOf = (slot: AgentSlot): UnlaunchedAgent => Object.freeze({ address: slot.address, name: slot.name, agentDefinitionId: slot.agentDefinitionId });
