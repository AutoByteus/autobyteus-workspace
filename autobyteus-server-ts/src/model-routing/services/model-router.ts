import { randomUUID } from "node:crypto";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { platformInputPrefaceMetadata } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import { MODEL_ROUTER_REQUEST_SENDER_ID } from "../../agent-execution/domain/system-task-notification-senders.js";
import type { AgentRunInputLifecycle } from "../../agent-execution/input/agent-run-input-contract.js";
import type { NodeRuntimesReading } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import { formatBlockTime, reportedModel } from "../../launch-preferences/launch-usability-check.js";
import type { RuntimeRequest, RuntimeRequestOutcome } from "../domain/runtime-request.js";
import { startRoutingMs } from "../domain/start-window.js";
import type {
  DelegationRouting,
  ModelRouterPort,
  ModelRoutingOutcome,
  RoutingRequest,
} from "../domain/model-routing-types.js";
import { readModelRouterLaunch, readModelRoutingMode, readRoutingState, sameRouterLaunch, type ModelRouterLaunch } from "../model-routing-settings.js";
import { usableRuntimesNow, type ExhaustionReading } from "./fallback-chooser.js";
import type { ModelRouterAgent } from "./model-router-agent.js";
import type { ModelRoutingSessions, OpenSession } from "./model-routing-sessions.js";
import { RoutingRequestQueue } from "./routing-request-queue.js";
import { buildRuntimeRequestText, type ModelSettingView } from "./runtime-request-text.js";

/** The Settings status read is not a request for a proposal. */
const STATUS_READ_MS = 40_000;

/** Why the router is or is not active (D6); the page translates by code, the delegation note uses the English text. */
export type ModelRoutingReasonCode =
  | "OFF" | "ROUTER_NOT_SET" | "RUNTIME_UNAVAILABLE" | "SIGNED_OUT" | "MODEL_NOT_OFFERED" | "MODEL_BLOCKED" | "REPORT_UNREADABLE";

export type ModelRoutingStatus = Readonly<{
  /** Effectively on (contract § 3): the setting is not `false` and the router's runtime and model are set. */
  enabled: boolean;
  /** Auto-approve, while effectively on. */
  autoApprove: boolean;
  timeLimitMinutes: number;
  routerLaunch: ModelRouterLaunch | null;
  active: boolean;
  /** Null when active. */
  reasonCode: ModelRoutingReasonCode | null;
  /** `MODEL_BLOCKED`: `{ until, limit }`; other codes: their subject (runtime, model). */
  reasonParams: Readonly<Record<string, string | null>>;
  /** English fallback (and the delegation note's clause). */
  reasonText: string | null;
  /** The Model Router agent's run, once it exists. */
  agentRunId: string | null;
}>;

type Inactive = Readonly<{ code: ModelRoutingReasonCode; params: Readonly<Record<string, string | null>>; text: string }>;

/** Is the router's launch usable in the node's facts (supplement § 4)? Null when it is. */
const inactiveReason = (launch: ModelRouterLaunch | null, facts: NodeRuntimesReading | null): Inactive | null => {
  if (!launch) return { code: "ROUTER_NOT_SET", params: {}, text: "the router has no runtime/model" };
  const runtime = agentRuntimeName(launch.runtimeKind);
  const subject = { runtime: launch.runtimeKind, model: launch.llmModelIdentifier };
  if (!facts) return { code: "REPORT_UNREADABLE", params: subject, text: "this node's runtimes could not be read" };
  if (facts.signedOutRuntimes.has(launch.runtimeKind)) return { code: "SIGNED_OUT", params: subject, text: `${runtime} is signed out` };
  if (!facts.report.agentRuntimes.some((entry) => entry.runtime === launch.runtimeKind)) {
    return { code: "RUNTIME_UNAVAILABLE", params: subject, text: `${runtime} is not available on this node` };
  }
  const model = reportedModel(facts, launch.runtimeKind, launch.llmModelIdentifier);
  if (!model) return { code: "MODEL_NOT_OFFERED", params: subject, text: `${runtime} does not offer ${launch.llmModelIdentifier}` };
  if (model.blocked) {
    const until = model.blocked.until;
    return {
      code: "MODEL_BLOCKED",
      params: { ...subject, until, limit: model.blocked.by },
      text: `${runtime} · ${launch.llmModelIdentifier} is blocked${until ? ` until ${formatBlockTime(until)}` : ""} (${model.blocked.by})`,
    };
  }
  return null;
};

/** A delegation's routing as a start request: its uncovered agents, the node's usable models, the copy's workspace. */
const startRequest = (request: RoutingRequest, usable: RuntimeRequest["usable"], deadlineAt: number): RuntimeRequest => Object.freeze({
  agents: request.agents.map((agent) => Object.freeze({ address: agent.address, agentDefinitionId: agent.agentDefinitionId, name: agent.name,
    role: agent.role, description: agent.description, why: { kind: "no_usable_default" as const, skipped: agent.skipped }, mustStayOn: agent.requiredRuntime })),
  covered: request.covered,
  delegation: { work: request.work, target: request.target },
  delegatingLaunch: request.delegatingLaunch,
  usable,
  launchContext: { kind: "start" as const, workspaceRootPath: request.workspaceRootPath },
  deadlineAt,
});

/** The reason a carrying turn that ended without a decision gives. */
const turnEndedReason = (fact: AgentRunInputLifecycle): string | null => {
  switch (fact.kind) {
    case "completed": return "the Model Router's turn ended without a decision";
    case "interrupted": return "the Model Router's turn was interrupted";
    case "failed": return `the Model Router's turn failed (${fact.message})`;
    case "cancelled": return "the Model Router agent stopped";
    default: return null;
  }
};

export type ModelRouterDependencies = Readonly<{
  agent: ModelRouterAgent;
  sessions: ModelRoutingSessions;
  /** The node's runtimes and sign-in facts (the 303 report, single-flight). */
  readNodeRuntimes(): Promise<NodeRuntimesReading>;
  /** Exhausted models (C-3): not usable at a start either while Model Routing is on (contract § 1). */
  exhaustion: ExhaustionReading;
  /** The settings of a runtime's models, by model ID (the model catalog's schema, `modelSettingsView`). */
  modelSettings(runtimeKind: string, workspaceRootPath: string): Promise<ReadonlyMap<string, readonly ModelSettingView[]>>;
  now?: () => number;
}>;

/**
 * The one owner of asking the node's Model Router (contract § 6, DS-003): whether it is active, opening a delegation's
 * routing (its runtime facts and budget), and one runtime request at a time to the node's Model Router agent through
 * its queue (SR-016), for a start and for a usage limit alike. It builds the request's text (the usable
 * models with their settings) and never decides layer order (the resolver does) or what is done with the answer.
 */
export class ModelRouter implements ModelRouterPort {
  private readonly queue: RoutingRequestQueue;
  private readonly now: () => number;

  constructor(private readonly dependencies: ModelRouterDependencies) {
    this.now = dependencies.now ?? Date.now;
    this.queue = new RoutingRequestQueue(dependencies.agent, this.now);
  }

  /** Stop, disable or replace ends pending calls, but changing the time limit does not. */
  cancelRequests(reason: string): void {
    this.dependencies.sessions.failAll(reason);
    this.queue.reset();
  }

  /** The page's status line (D6): the mode, the router's launch, and whether it is active or why not. */
  async status(): Promise<ModelRoutingStatus> {
    const mode = readModelRoutingMode();
    const timeLimitMinutes = mode.timeLimitMs / 60_000;
    const routerLaunch = readModelRouterLaunch();
    const agentRunId = await this.dependencies.agent.storedRunId();
    if (mode.reason) {
      return Object.freeze({ enabled: false, autoApprove: false, timeLimitMinutes, routerLaunch, active: false, reasonCode: mode.reason, reasonParams: {},
        reasonText: mode.reason === "OFF" ? "Model Routing is off" : "the router has no runtime/model", agentRunId });
    }
    const facts = await this.readFacts(this.now() + STATUS_READ_MS);
    const inactive = inactiveReason(routerLaunch, facts);
    return Object.freeze({
      enabled: true, autoApprove: mode.autoApprove, timeLimitMinutes, routerLaunch, active: !inactive,
      reasonCode: inactive?.code ?? null, reasonParams: inactive?.params ?? {}, reasonText: inactive?.text ?? null, agentRunId,
    });
  }

  /**
   * Effectively on: reads the node's facts once and starts this delegation's budget; its `route` asks the router for
   * the uncovered agents (a start request). Effectively off (not configured included): null, with nothing read (DEC-012).
   */
  async openDelegation(answerWithinMs?: number): Promise<DelegationRouting | null> {
    const mode = readModelRoutingMode();
    if (!mode.enabled) return null;
    const budget = startRoutingMs(mode.timeLimitMs, answerWithinMs);
    if (!budget) {
      const reason = "not enough time for Model Routing before the delegation must start";
      return { facts: null, notActiveReason: reason, autoApprove: mode.autoApprove,
        route: async () => ({ kind: "failed" as const, reason }) };
    }
    const deadlineAt = this.now() + budget;
    const facts = await this.readFacts(deadlineAt);
    const launch = readModelRouterLaunch();
    const inactive = inactiveReason(launch, facts);
    return Object.freeze({
      facts,
      notActiveReason: inactive?.text ?? null,
      autoApprove: mode.autoApprove,
      route: async (request: RoutingRequest): Promise<ModelRoutingOutcome> => {
        if (inactive || !facts || !launch) return { kind: "not_active", reason: inactive?.text ?? "the router is not active" };
        const outcome = await this.ask(launch, startRequest(request, usableRuntimesNow(facts, this.dependencies.exhaustion), deadlineAt));
        return outcome.kind === "chosen" ? outcome : { kind: "failed", reason: outcome.reason };
      },
    });
  }

  /**
   * One runtime request (contract § 6): while Model Routing is effectively on and the router active, the router chooses a
   * launch for every listed agent through the one-at-a-time queue; its budget ends at `request.deadlineAt`. The answer
   * comes through `propose_runtime_and_model`, checked against the request.
   */
  async requestRuntimeChoices(request: RuntimeRequest): Promise<RuntimeRequestOutcome> {
    if (!readRoutingState().enabled) return { kind: "failed", reason: "Model Routing is off" };
    const launch = readModelRouterLaunch();
    const inactive = inactiveReason(launch, await this.readFacts(request.deadlineAt));
    if (inactive || !launch) return { kind: "failed", reason: `the Model Router is not active (${inactive?.text ?? "the router has no runtime/model"})` };
    return this.ask(launch, request);
  }

  private ask(launch: ModelRouterLaunch, request: RuntimeRequest): Promise<RuntimeRequestOutcome> {
    const current = readModelRouterLaunch();
    if (!current || !readRoutingState().enabled || !sameRouterLaunch(current, launch)) {
      return Promise.resolve({ kind: "failed", reason: "Model Routing was turned off or the Model Router was replaced" });
    }
    const session = this.dependencies.sessions.openSession(request);
    return this.carry(launch, request, session);
  }

  /** Only the usable models need enrichment. The router learns from its own sources. */
  private async requestText(requestId: string, request: RuntimeRequest): Promise<string> {
    const settings = new Map(await Promise.all(request.usable.map(async runtime => [
      runtime.runtimeKind,
      await this.dependencies.modelSettings(runtime.runtimeKind, request.launchContext.workspaceRootPath).catch(() => new Map()),
    ] as const)));
    return buildRuntimeRequestText({ requestId, request, remainingMs: request.deadlineAt - this.now(),
      settingsOf: (runtime, model) => settings.get(runtime)?.get(model) ?? [] });
  }

  /** The node's facts within the budget; null when they could not be read in time. */
  private async readFacts(deadlineAt: number): Promise<NodeRuntimesReading | null> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        this.dependencies.readNodeRuntimes(),
        new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), Math.max(0, deadlineAt - this.now())); }),
      ]);
    } catch (error) {
      console.warn(`Model Routing: this node's runtimes could not be read (${error instanceof Error ? error.message : String(error)}).`);
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  /**
   * Startup, waiting and answering share the request's absolute deadline. The agent's start itself is shared:
   * stop waiting for it when this session ends, without cancelling it for other requests.
   */
  private async carry(launch: ModelRouterLaunch, request: RuntimeRequest, session: OpenSession): Promise<RuntimeRequestOutcome> {
    const { deadlineAt } = request;
    const startupTimeout = "the Model Router agent did not start in time";
    let timeoutReason = startupTimeout;
    const expire = () => session.fail(timeoutReason);
    const budget = setTimeout(expire, Math.max(0, deadlineAt - this.now()));
    budget.unref?.();
    const ended = session.outcome.then(() => null);
    const open = () => {
      // A startup or catalog read can finish after the deadline but before the timer callback runs.
      if (this.now() >= deadlineAt) expire();
      return this.dependencies.sessions.isOpen(session.requestId);
    };
    const ensure = async () => {
      if (!open()) return null;
      timeoutReason = startupTimeout;
      try {
        return await Promise.race([this.dependencies.agent.ensureRun(launch), ended]);
      } catch (error) {
        session.fail(`the Model Router agent could not start (${error instanceof Error ? error.message : String(error)})`);
        return null;
      }
    };
    try {
      const started = await ensure();
      if (!started || !open()) return await session.outcome;
      timeoutReason = "the Model Router was busy";
      this.queue.enqueue({
        deadlineAt, expire,
        send: async () => {
          // No turn to wait for if the session closes before posting. Once posted, the queue must
          // still wait for the real turn to finish, even if its answer times out.
          const skipped = { turnEnded: Promise.resolve() };
          const run = await ensure();
          if (!run || !open()) return skipped;
          timeoutReason = "the Model Router request could not be prepared in time";
          const text = await Promise.race([this.requestText(session.requestId, request), ended]);
          if (text === null || !open()) return skipped;
          if (request.stillNeeded && !await Promise.race([request.stillNeeded(), ended])) {
            session.fail("the failed turn is no longer open");
            return skipped;
          }
          if (!open()) return skipped;
          timeoutReason = request.launchContext.kind === "start"
            ? "no valid answer by the delegation deadline"
            : "no valid answer by the usage-limit deadline";
          return this.send(run, text, session);
        },
      });
      return await session.outcome;
    } finally {
      clearTimeout(budget);
    }
  }

  /** Posts the request as a system notice; resolves with when the turn carrying it ends. */
  private async send(run: AgentRun, text: string, session: OpenSession): Promise<Readonly<{ turnEnded: Promise<void> }>> {
    let ended!: () => void;
    const turnEnded = new Promise<void>((resolve) => { ended = resolve; });
    // The request's one notice id: on its message, its stored trace and its published notice (autobyteus-526).
    const noticeId = randomUUID();
    const result = await run.postUserMessage(new AgentInputUserMessage(text, SenderType.SYSTEM, null, {
      sender_id: MODEL_ROUTER_REQUEST_SENDER_ID,
      [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
      ...platformInputPrefaceMetadata({ content: text, senderId: MODEL_ROUTER_REQUEST_SENDER_ID, originalContent: null, noticeId }),
    }), {
      lifecycleObserver: (fact) => {
        // The run shows the request's notice in the turn it enters (its row step, autobyteus-688 C-3).
        if (fact.kind === "forwarded") return;
        const reason = turnEndedReason(fact);
        if (!reason) return;
        // The session is already settled when the router answered in this turn; then this changes nothing.
        if (this.dependencies.sessions.isOpen(session.requestId)) {
          if (fact.kind === "interrupted" || fact.kind === "cancelled") this.cancelRequests(reason);
          else session.fail(reason);
        }
        ended();
      },
    });
    if (!result.accepted) {
      session.fail(`the Model Router agent did not take the request (${result.message ?? result.code ?? "not accepted"})`);
      ended();
    }
    return { turnEnded };
  }
}
