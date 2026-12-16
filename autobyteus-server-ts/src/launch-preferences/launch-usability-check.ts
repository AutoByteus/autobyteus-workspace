import type { AgentLaunchConfiguration } from "../agent-team-execution/domain/team-run-config.js";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import type { LaunchUnusableReason } from "./launch-unusable-reason.js";
import type {
  AvailableModel,
  NodeRuntimesReading,
} from "../available-agent-runtimes/available-agent-runtimes-report.js";
import type {
  RunModelSelectionValidationResult,
  RunModelSelectionValidator,
} from "../llm-management/services/run-model-selection-service.js";
import type { RunModelSelection } from "../llm-management/domain/run-model-selection.js";
import { isUnavailableModelSelection, runModelSelectionRefusal } from "../llm-management/services/run-model-selection-refusal.js";
import type { RuntimeAvailabilityService } from "../runtime-management/runtime-availability-service.js";
import type { RuntimeKind } from "../runtime-management/runtime-kind-enum.js";
import type { DefaultLaunchConfig } from "./default-launch-config.js";
import type { RuntimeExhaustionPort } from "./launch-fallback-ports.js";

/**
 * The launch check's detail for a signed-out runtime, before a run exists (SR-004, DEC-010). One sentence ending with
 * its period: the frames that embed it (delegation refusals, collaborator add, launch fallback notes) strip the period
 * and may append text, so the hint sits in parentheses.
 */
const runtimeSignedOutDetail = (runtimeKind: RuntimeKind): string => {
  const name = agentRuntimeName(runtimeKind);
  return `${name} isn't signed in on the node the agent would run on (sign in to ${name} in Settings → Agent Runtimes for that node).`;
};

/** Where a candidate takes its workspace and auto-approve from. */
export type LaunchUsabilityContext = Readonly<{ workspaceRootPath: string | null; autoExecuteTools: boolean }>;

/**
 * A candidate's verdict: its complete launch; or, with the node's facts given, a runtime-only default whose runtime is
 * usable (the Model Router then chooses a model on it, supplement § 3.2); or why it cannot be used.
 * A usable launch carries the validated (canonical) model selection, never the candidate's raw settings.
 */
export type LaunchVerdict =
  | Readonly<{ usable: true; launch: AgentLaunchConfiguration }>
  | Readonly<{ usable: "runtime_only"; runtimeKind: string }>
  | Readonly<{ usable: false; reason: LaunchUnusableReason; detail: string; exhausted?: true }>;

/**
 * The inherited launch's model check: usable with its canonical launch, or the reason it is not; `modelNoLongerOffered`
 * when its runtime's list no longer has the model (the refusal says so in its own words, autobyteus-500 SR-015 R3).
 */
export type InheritedLaunchVerdict =
  | Readonly<{ usable: true; launch: AgentLaunchConfiguration }>
  | Readonly<{ usable: false; modelNoLongerOffered: boolean; detail: string; exhausted?: true }>;

type LaunchUsabilityResult = Readonly<{
  /** One per candidate, in order. */
  verdicts: readonly LaunchVerdict[];
  /** The inherited launch's verdict; null when there is no inherited launch. */
  inherited: InheritedLaunchVerdict | null;
}>;

/** An exact error a batch check raises when the model check itself could not run. */
export class LaunchModelCheckError extends Error {
  constructor(readonly reason: string) {
    super(reason);
    this.name = "LaunchModelCheckError";
  }
}

/** An unavailable runtime: its reason, and whether it is unavailable because it is not signed in. */
type UnavailableRuntime = Readonly<{ reason: string; signedOut: boolean }>;

const messageOf = (error: unknown): string => error instanceof Error ? error.message : String(error);

const incompleteDetail = (value: DefaultLaunchConfig): string => !value.runtimeKind && !value.llmModelIdentifier
  ? "It names neither a runtime nor a model."
  : !value.runtimeKind ? "It names no runtime." : "It names no model.";

/** The launch with its validated model selection: only settings the selected model declares. */
const canonicalLaunch = (launch: AgentLaunchConfiguration, selection: RunModelSelection): AgentLaunchConfiguration =>
  Object.freeze({ ...launch, llmModelIdentifier: selection.llmModelIdentifier, llmConfig: selection.llmConfig });

/** The runnability wording for a model check that did not pass (the same for the inherited layer); unavailable kinds use the one refusal wording. */
const invalidModelMessage = (launch: AgentLaunchConfiguration, result: RunModelSelectionValidationResult | undefined): string =>
  !result ? "Its model could not be checked."
    // FU-030 (DLP-003 ... DLP-005): a configured model its runtime dropped is said as it is; the note or the refusal adds
    // what runs instead and what to do.
    : result.kind === "model_unavailable" ? `'${launch.llmModelIdentifier}' is no longer offered by ${agentRuntimeName(launch.runtimeKind)}.`
    : isUnavailableModelSelection(result)
      ? runModelSelectionRefusal({ result, llmModelIdentifier: launch.llmModelIdentifier, runtimeKind: launch.runtimeKind,
        savedSettingsUnchanged: false }).message
      : result.kind === "invalid" ? `Its model settings are invalid: ${result.errors.map((error) => error.message).join("; ")}`
        : "";

/** autobyteus-646 R-2's wording: "<model> is exhausted until <time>." (persisted with the reason `blocked`). */
export const exhaustedDetail = (model: string, until: string): string => `${model} is exhausted until ${formatBlockTime(until)}.`;

/** "2026-10-30 20:57 UTC" for an ISO time; the text itself when it is not one. */
export const formatBlockTime = (iso: string): string => {
  const time = Date.parse(iso);
  return Number.isFinite(time) ? `${new Date(time).toISOString().slice(0, 16).replace("T", " ")} UTC` : iso;
};

/** U4b's wording: "<model> is blocked until <time> (<limit>)." */
export const blockedDetail = (model: string, blocked: NonNullable<AvailableModel["blocked"]>): string =>
  blocked.until ? `${model} is blocked until ${formatBlockTime(blocked.until)} (${blocked.by}).` : `${model} is blocked (${blocked.by}).`;

/** The model `llmModelIdentifier` of `runtimeKind` in the node's report, when it lists it. */
export const reportedModel = (facts: NodeRuntimesReading, runtimeKind: string, llmModelIdentifier: string): AvailableModel | null => {
  for (const entry of facts.report.agentRuntimes) {
    if (entry.runtime !== runtimeKind) continue;
    const models = "providers" in entry
      ? entry.providers.flatMap((provider) => typeof provider.models === "string" ? [] : provider.models)
      : typeof entry.models === "string" ? [] : entry.models;
    return models.find((model) => model.id === llmModelIdentifier) ?? null;
  }
  return null;
};

/** Until when the launch's model is exhausted (C-3); null when it is not, or nothing is checked. */
const exhaustedUntil = (exhaustion: RuntimeExhaustionPort | null, launch: AgentLaunchConfiguration): string | null =>
  exhaustion?.isExhausted(launch.runtimeKind, launch.llmModelIdentifier)?.until ?? null;

/**
 * The one owner of "is this runtime/model usable on this node now" for delegated launches (supplement § 2): U1
 * complete, U2 available (each distinct runtime checked once, concurrently), U3 signed in, U4 offered and U5 settings
 * valid (one `validateMany` over the inherited launch and every remaining candidate, which shares the catalog
 * evidence, QR-001), U4b not blocked by a used-up limit. U3 comes from the runtime's availability (a runtime that says
 * it is signed out, autobyteus-22 SR-004) and from the node's runtime facts; U4b only from the facts. The facts apply
 * only when they are given (Model Routing on, DEC-022). The inherited launch keeps
 * today's model check only. Every usable launch it returns (a candidate's, the inherited one) carries the validated,
 * canonical model selection, so a launched copy never takes a setting its model does not declare.
 */
export class LaunchUsabilityCheck {
  constructor(private readonly dependencies: Readonly<{
    availability: Pick<RuntimeAvailabilityService, "getRuntimeAvailability">;
    validator: RunModelSelectionValidator;
  }>) {}

  /** Throws `LaunchModelCheckError` when the model check could not run at all. */
  async check(input: Readonly<{
    candidates: readonly DefaultLaunchConfig[];
    context: LaunchUsabilityContext;
    inherited: AgentLaunchConfiguration | null;
    facts: NodeRuntimesReading | null;
    /**
     * autobyteus-646 R-2: exhausted models (C-3), checked for every launch, the inherited one included, whether or not
     * the node's facts are given. Given only while Model Routing is on (autobyteus-675 W5); null: nothing is exhausted.
     */
    exhaustion: RuntimeExhaustionPort | null;
  }>): Promise<LaunchUsabilityResult> {
    const verdicts: (LaunchVerdict | null)[] = input.candidates.map(() => null);
    const launches = new Map<number, AgentLaunchConfiguration>();
    const runtimeOnly = new Map<number, string>();
    input.candidates.forEach((value, index) => {
      const { runtimeKind, llmModelIdentifier, llmConfig } = value;
      if (runtimeKind && !llmModelIdentifier && input.facts) {
        runtimeOnly.set(index, runtimeKind);
        return;
      }
      if (!runtimeKind || !llmModelIdentifier) {
        verdicts[index] = Object.freeze({ usable: false, reason: "incomplete", detail: incompleteDetail(value) });
        return;
      }
      launches.set(index, Object.freeze({
        runtimeKind: runtimeKind as RuntimeKind,
        llmModelIdentifier,
        llmConfig: llmConfig ? structuredClone(llmConfig) : null,
        autoExecuteTools: input.context.autoExecuteTools,
        workspaceRootPath: input.context.workspaceRootPath,
      }));
    });
    const unavailable = await this.unavailableRuntimes([
      ...new Set([...[...launches.values()].map((launch) => launch.runtimeKind), ...runtimeOnly.values()]),
    ] as RuntimeKind[]);
    for (const [index, runtimeKind] of runtimeOnly) {
      verdicts[index] = this.runtimeVerdict(runtimeKind, unavailable, input.facts) ?? Object.freeze({ usable: "runtime_only", runtimeKind });
    }
    const checked: number[] = [];
    for (const [index, launch] of launches) {
      const refused = this.runtimeVerdict(launch.runtimeKind, unavailable, input.facts);
      if (refused) verdicts[index] = refused;
      else checked.push(index);
    }
    const offset = input.inherited ? 1 : 0;
    const toValidate = [...(input.inherited ? [input.inherited] : []), ...checked.map((index) => launches.get(index)!)];
    if (toValidate.length === 0) return Object.freeze({ verdicts: Object.freeze(verdicts as LaunchVerdict[]), inherited: null });
    let results: RunModelSelectionValidationResult[];
    try {
      results = await this.dependencies.validator.validateMany(toValidate.map((launch) => ({
        context: {
          runtimeKind: launch.runtimeKind,
          currentModelIdentifier: launch.llmModelIdentifier,
          workspaceRootPath: launch.workspaceRootPath ?? process.cwd(),
          // A launch usability check has no session yet to continue (AR-002, autobyteus-53).
          handOver: "no_session",
        },
        selection: { llmModelIdentifier: launch.llmModelIdentifier, llmConfig: launch.llmConfig },
      })));
    } catch (error) {
      throw new LaunchModelCheckError(`Its model could not be checked: ${messageOf(error)}`);
    }
    checked.forEach((index, position) => {
      const result = results[position + offset];
      const launch = launches.get(index)!;
      if (result?.kind !== "valid") {
        verdicts[index] = Object.freeze({
          usable: false,
          // An unreadable list keeps the stored reason `model_unavailable` (the persisted vocabulary is unchanged);
          // `detail` tells the user which of the two it was.
          reason: result?.kind === "model_unavailable" || result?.kind === "model_list_unavailable" ? "model_unavailable" : "model_settings_invalid",
          detail: invalidModelMessage(launch, result),
        });
        return;
      }
      const blocked = input.facts ? reportedModel(input.facts, launch.runtimeKind, launch.llmModelIdentifier)?.blocked : undefined;
      const exhausted = exhaustedUntil(input.exhaustion, launch);
      verdicts[index] = blocked
        ? Object.freeze({ usable: false, reason: "blocked", detail: blockedDetail(launch.llmModelIdentifier, blocked) })
        : exhausted
          ? Object.freeze({ usable: false, reason: "blocked", detail: exhaustedDetail(launch.llmModelIdentifier, exhausted), exhausted: true })
          : Object.freeze({ usable: true, launch: canonicalLaunch(launch, result.selection) });
    });
    const inheritedResult = results[0];
    const inheritedExhausted = input.inherited ? exhaustedUntil(input.exhaustion, input.inherited) : null;
    const inherited: InheritedLaunchVerdict | null = !input.inherited ? null
      : inheritedResult?.kind === "valid" && inheritedExhausted
        ? Object.freeze({ usable: false, modelNoLongerOffered: false, detail: exhaustedDetail(input.inherited.llmModelIdentifier, inheritedExhausted), exhausted: true })
      : inheritedResult?.kind === "valid"
        ? Object.freeze({ usable: true, launch: canonicalLaunch(input.inherited, inheritedResult.selection) })
        : Object.freeze({ usable: false, modelNoLongerOffered: inheritedResult?.kind === "model_unavailable",
          detail: invalidModelMessage(input.inherited, inheritedResult) });
    return Object.freeze({ verdicts: Object.freeze(verdicts as LaunchVerdict[]), inherited });
  }

  /**
   * U3 signed in, then U2 available: why the runtime cannot be used, or null. Signed out comes first, from the runtime's
   * availability or from the node's facts (Model Routing on), so a signed-out runtime is never "unavailable" (SR-004).
   */
  private runtimeVerdict(runtimeKind: string, unavailable: ReadonlyMap<string, UnavailableRuntime>, facts: NodeRuntimesReading | null): LaunchVerdict | null {
    const availability = unavailable.get(runtimeKind);
    if (availability?.signedOut || facts?.signedOutRuntimes.has(runtimeKind)) {
      return Object.freeze({ usable: false, reason: "signed_out", detail: runtimeSignedOutDetail(runtimeKind as RuntimeKind) });
    }
    if (availability) return Object.freeze({ usable: false, reason: "runtime_unavailable", detail: availability.reason });
    return null;
  }

  /** Each distinct runtime's availability once, concurrently: the unavailable ones with their reason and whether they are signed out. */
  private async unavailableRuntimes(runtimes: readonly RuntimeKind[]): Promise<Map<RuntimeKind, UnavailableRuntime>> {
    const checked = await Promise.all(runtimes.map(async (runtimeKind): Promise<readonly [RuntimeKind, UnavailableRuntime | null]> => {
      try {
        const result = await this.dependencies.availability.getRuntimeAvailability(runtimeKind);
        return [runtimeKind, result.enabled ? null : Object.freeze({
          reason: result.reason ?? `${agentRuntimeName(runtimeKind)} is not available.`,
          signedOut: result.signedOut === true,
        })];
      } catch (error) {
        return [runtimeKind, Object.freeze({ reason: `${agentRuntimeName(runtimeKind)} could not be checked: ${messageOf(error)}`, signedOut: false })];
      }
    }));
    return new Map(checked.filter((entry): entry is readonly [RuntimeKind, UnavailableRuntime] => entry[1] !== null));
  }
}
