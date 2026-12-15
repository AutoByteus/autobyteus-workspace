import { randomBytes } from "node:crypto";
import type { NodeRuntimesReading } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import { blockedDetail, exhaustedDetail, reportedModel } from "../../launch-preferences/launch-usability-check.js";
import type { RunModelSelectionValidator } from "../../llm-management/services/run-model-selection-service.js";
import type { RuntimeKind } from "../../runtime-management/runtime-kind-enum.js";
import type { RunModelValidationContext } from "../../llm-management/domain/run-model-selection.js";
import type { RouterChoice } from "../domain/router-choice.js";
import type { RuntimeRequest, RuntimeRequestOutcome } from "../domain/runtime-request.js";

/** A task kind is a short label (REQ-011, D7). */
export const TASK_KIND_MAX_LENGTH = 40;

/** One choice as `propose_runtime_and_model` received it. */
export type SubmittedRouterChoice = Readonly<{
  agent?: unknown;
  runtime?: unknown;
  model?: unknown;
  settings?: unknown;
  taskKind?: unknown;
  reason?: unknown;
}>;

/** The answer `propose_runtime_and_model` gives the router. */
export type SubmitResult = Readonly<{ accepted: true; message: string }> | Readonly<{ accepted: false; message: string }>;

/** An open runtime request, as its opener holds it. */
export type OpenSession = Readonly<{
  requestId: string;
  /** The carrying turn now owns the failure reason if this run goes offline. */
  markPosted(): void;
  /** Settles once: with the first valid answer, or the first failure. */
  outcome: Promise<RuntimeRequestOutcome>;
  /** Ends the session as a failure (time-out, the carrying turn ended); no effect once settled. */
  fail(reason: string): void;
}>;

type Session = {
  request: RuntimeRequest;
  facts: NodeRuntimesReading;
  phase: "waiting" | "posted" | "awaiting_terminal";
  settle(outcome: RuntimeRequestOutcome): void;
};

const text = (value: unknown): string | null => typeof value === "string" && value.trim() ? value.trim() : null;
const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/** Where one chosen launch is checked (AR-008): a fresh start, or the failed run's next launch. */
const validationContext = (request: RuntimeRequest, runtimeKind: string): RunModelValidationContext => {
  const context = request.launchContext;
  return context.kind === "start"
    ? { runtimeKind: runtimeKind as RuntimeKind, currentModelIdentifier: null, workspaceRootPath: context.workspaceRootPath, handOver: "no_session" }
    : { runtimeKind: runtimeKind as RuntimeKind, workspaceRootPath: context.workspaceRootPath, handOver: "available",
      currentModelIdentifier: context.failed.runtimeKind === runtimeKind ? context.failed.llmModelIdentifier : null };
};

type Candidate = Readonly<{ address: string; runtimeKind: string; llmModelIdentifier: string; settings: Record<string, unknown>; taskKind: string; reason: string }>;

/** Explain a rejected choice from the existing reading, without another runtime probe. */
const unavailableReason = (facts: NodeRuntimesReading, runtime: string, model: string): string => {
  if (facts.signedOutRuntimes.has(runtime)) return `${runtime} is signed out.`;
  const reported = reportedModel(facts, runtime, model);
  const launch = `${runtime} / ${model}`;
  if (reported?.blocked) return blockedDetail(launch, reported.blocked);
  if (reported?.exhausted) return exhaustedDetail(launch, reported.exhausted.until);
  return `${launch} is not usable now. Check list_available_agent_runtimes and choose another model.`;
};

const closedText = (requestId: string): string => `Runtime request ${requestId} is no longer open (answered or timed out); nothing was changed.`;

/**
 * The open runtime requests by `requestId` (contract § 6, DS-004): each holds its request. `submit` checks an answer (every
 * listed agent once; a runtime and model from the request's usable list, on a required runtime; `settings` present and
 * valid for the model, checked like any launch; a task kind of 1–40 characters; a reason) and settles the session, or
 * returns the reasons so the router corrects them within the time left. A closed or unknown request changes nothing.
 */
export class ModelRoutingSessions {
  private readonly open = new Map<string, Session>();
  private readonly newRequestId: () => string;

  constructor(private readonly dependencies: Readonly<{
    /** The check every launch passes (model offered, settings valid for it). */
    validator: Pick<RunModelSelectionValidator, "validate">;
    newRequestId?: () => string;
  }>) {
    this.newRequestId = dependencies.newRequestId ?? (() => `rq_${randomBytes(4).toString("hex")}`);
  }

  openSession(request: RuntimeRequest, facts: NodeRuntimesReading): OpenSession {
    const requestId = this.newRequestId();
    let settle!: (outcome: RuntimeRequestOutcome) => void;
    const outcome = new Promise<RuntimeRequestOutcome>((resolve) => { settle = resolve; });
    const session: Session = { request, facts, phase: "waiting", settle: (result) => {
      if (this.open.get(requestId) !== session) return;
      this.open.delete(requestId);
      settle(result);
    } };
    this.open.set(requestId, session);
    return Object.freeze({ requestId, outcome, markPosted: () => { session.phase = "posted"; },
      fail: (reason: string) => session.settle({ kind: "failed", reason }) });
  }

  /** Offline can precede the input's terminal fact. Close the posted request to answers, not to that fact or its deadline. */
  runStopped(): void {
    for (const session of this.open.values()) {
      if (session.phase === "waiting") session.settle({ kind: "failed", reason: "the Model Router agent stopped" });
      else session.phase = "awaiting_terminal";
    }
  }

  /** Disable, replacement or interruption ends every outstanding request on the current activation. */
  failAll(reason: string): void {
    for (const session of this.open.values()) {
      if (session.phase !== "awaiting_terminal") session.settle({ kind: "failed", reason });
    }
  }

  isOpen(requestId: string): boolean {
    const session = this.open.get(requestId);
    return !!session && session.phase !== "awaiting_terminal";
  }

  async submit(requestId: string, submitted: readonly SubmittedRouterChoice[]): Promise<SubmitResult> {
    const session = this.open.get(requestId);
    if (!session || !this.isOpen(requestId)) return { accepted: false, message: closedText(requestId) };
    const { request } = session;
    const errors: string[] = [];
    const candidates: Candidate[] = [];
    const asked = new Map(request.agents.map((agent) => [agent.address, agent]));
    const seen = new Set<string>();
    submitted.forEach((entry, index) => {
      if (!isPlainObject(entry)) { errors.push(`choice ${index + 1}: expected an object.`); return; }
      const address = text(entry.agent);
      if (!address) { errors.push(`choice ${index + 1}: agent is missing.`); return; }
      const agent = asked.get(address);
      if (!agent) { errors.push(`${address}: this request does not list that agent.`); return; }
      if (seen.has(address)) { errors.push(`${address}: answered twice.`); return; }
      seen.add(address);
      const runtime = text(entry.runtime);
      const model = text(entry.model);
      const taskKind = text(entry.taskKind);
      const reason = text(entry.reason);
      const before = errors.length;
      if (!runtime || !model) errors.push(`${address}: a runtime and a model are required.`);
      else {
        const usable = request.usable.find((candidate) => candidate.runtimeKind === runtime);
        if (!usable?.models.includes(model)) errors.push(`${address}: ${unavailableReason(session.facts, runtime, model)}`);
        if (agent.mustStayOn && runtime !== agent.mustStayOn) errors.push(`${address}: it must stay on ${agent.mustStayOn} (its own default names that runtime).`);
      }
      if (!isPlainObject(entry.settings)) errors.push(`${address}: settings is required: an object, {} when the model has none.`);
      if (!taskKind || taskKind.length > TASK_KIND_MAX_LENGTH) errors.push(`${address}: taskKind must be 1-${TASK_KIND_MAX_LENGTH} characters.`);
      if (!reason) errors.push(`${address}: a one-sentence reason is required.`);
      if (errors.length === before) {
        candidates.push({ address, runtimeKind: runtime!, llmModelIdentifier: model!, settings: entry.settings as Record<string, unknown>, taskKind: taskKind!, reason: reason! });
      }
    });
    for (const address of asked.keys()) if (!seen.has(address)) errors.push(`${address}: no choice was given.`);
    // Settings are checked like any launch's, once the choices are otherwise well formed.
    const choices: RouterChoice[] = [];
    if (!errors.length) {
      const checked = await Promise.all(candidates.map((candidate) => this.check(request, candidate)));
      checked.forEach((result) => typeof result === "string" ? errors.push(result) : choices.push(result));
    }
    if (errors.length) {
      return { accepted: false, message: `Not accepted; nothing was changed. Correct these and answer again for runtime request ${requestId}:\n- ${errors.join("\n- ")}` };
    }
    // The check awaited the model catalogs: the request may have closed meanwhile.
    if (!this.isOpen(requestId)) return { accepted: false, message: closedText(requestId) };
    session.settle({ kind: "chosen", choices: Object.freeze(choices) });
    return { accepted: true, message: `Accepted: ${choices.length} choice${choices.length === 1 ? "" : "s"} for runtime request ${requestId}.` };
  }

  /** One choice's model and settings, checked like any launch: the checked choice, or what to correct. */
  private async check(request: RuntimeRequest, candidate: Candidate): Promise<RouterChoice | string> {
    const at = candidate.address;
    let result;
    try {
      result = await this.dependencies.validator.validate({ context: validationContext(request, candidate.runtimeKind),
        selection: { llmModelIdentifier: candidate.llmModelIdentifier, llmConfig: candidate.settings } });
    } catch (error) {
      return `${at}: ${candidate.llmModelIdentifier} could not be checked (${error instanceof Error ? error.message : String(error)}).`;
    }
    if (result.kind === "valid") {
      return Object.freeze({ address: at, runtimeKind: candidate.runtimeKind, llmModelIdentifier: result.selection.llmModelIdentifier,
        llmConfig: Object.freeze({ ...(result.selection.llmConfig ?? {}) }), taskKind: candidate.taskKind, reason: candidate.reason });
    }
    if (result.kind === "invalid") {
      return `${at}: ${candidate.llmModelIdentifier} does not accept these settings: ${result.errors.map((error) => `${error.path}: ${error.message}`).join("; ")}.`;
    }
    return `${at}: ${candidate.llmModelIdentifier} cannot be used on ${candidate.runtimeKind} now (${result.kind.replace(/_/g, " ")}).`;
  }
}
