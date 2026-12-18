import { outcomeOf, type RouterRequestEndCode } from "../domain/router-request.js";
import type { RouterRequestLog } from "../stores/router-request-log.js";
import { randomBytes, randomUUID } from "node:crypto";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { platformInputPrefaceMetadata } from "autobyteus-ts/agent/message/platform-input-preface-metadata.js";
import { SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY } from "autobyteus-ts/agent/message/system-task-notification-metadata.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import type { AgentRun } from "../../agent-execution/domain/agent-run.js";
import { MODEL_ROUTER_REQUEST_SENDER_ID } from "../../agent-execution/domain/system-task-notification-senders.js";
import { readTurnFailedPayload } from "../../agent-execution/domain/turn-failure-payload.js";
import type { AgentRunInputLifecycle } from "../../agent-execution/input/agent-run-input-contract.js";
import type { NodeRuntimesReading } from "../../available-agent-runtimes/available-agent-runtimes-report.js";
import { agentRuntimeName } from "@autobyteus/agent-presentation-contracts";
import { formatBlockTime, reportedModel } from "../../launch-preferences/launch-usability-check.js";
import { failedRequest, type RequestFailure, type RuntimeRequest, type RuntimeRequestOutcome } from "../domain/runtime-request.js";
import { startRoutingMs } from "../domain/start-window.js";
import type {
  DelegationRouting,
  ModelRouterPort,
  ModelRoutingOutcome,
  RoutingRequest,
} from "../domain/model-routing-types.js";
import { readAutoApprove, readModelRouterLaunch, readModelRoutingMode, readRoutingState, sameRouterLaunch, type ModelRouterLaunch } from "../model-routing-settings.js";
import { usableRuntimesNow } from "./fallback-chooser.js";
import type { ModelRouterAgent } from "./model-router-agent.js";
import type { ModelRoutingSessions, OpenSession } from "./model-routing-sessions.js";
import { RoutingRequestQueue } from "./routing-request-queue.js";
import { buildRuntimeRequestText } from "./runtime-request-text.js";

/** The Settings status read is not a request for a proposal. */
const STATUS_READ_MS = 40_000;

/** Why the router is or is not active (D6); the page translates by code, the delegation note uses the English text. */
export type ModelRoutingReasonCode =
  | "OFF" | "ROUTER_NOT_SET" | "RUNTIME_UNAVAILABLE" | "SIGNED_OUT" | "MODEL_NOT_OFFERED" | "MODEL_BLOCKED" | "REPORT_UNREADABLE";

export type ModelRoutingStatus = Readonly<{
  /** Effectively on (contract § 3): the setting is not `false` and the router's runtime and model are set. */
  enabled: boolean;
  /** The saved setting; it applies only while `enabled`. */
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
  lastFailedRequest: { requestId: string; at: string; code: RouterRequestEndCode; detail: string | null } | null;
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
  subject: { kind: "start" as const, taskTitle: request.work.task.title, taskKey: request.work.task.taskKey, target: request.target.name },
  covered: request.covered,
  delegation: { work: request.work, target: request.target },
  usable,
  launchContext: { kind: "start" as const, workspaceRootPath: request.workspaceRootPath },
  deadlineAt,
});

const turnFailed = (message: string): RequestFailure =>
  failedRequest("TURN_FAILED", `the Model Router's turn failed (${message})`, message);

/** The reason a carrying turn that ended without a decision gives. */
const turnEndedReason = (fact: AgentRunInputLifecycle): RequestFailure | null => {
  switch (fact.kind) {
    case "completed": return failedRequest("NO_ANSWER", "the Model Router's turn ended without a decision");
    case "interrupted": return failedRequest("STOPPED", "the Model Router's turn was interrupted");
    case "failed": return turnFailed(fact.message);
    case "cancelled": return failedRequest("STOPPED", "the Model Router agent stopped");
    default: return null;
  }
};

const errorText = (error: unknown) => error instanceof Error ? error.message : String(error);

export type ModelRouterDependencies = Readonly<{
  agent: ModelRouterAgent;
  sessions: ModelRoutingSessions;
  /** The node's runtimes and sign-in facts (the 303 report, single-flight). */
  readNodeRuntimes(): Promise<NodeRuntimesReading>;
  requests: Pick<RouterRequestLog, "append" | "latestCounting">;
  newRequestId?: () => string;
  now?: () => number;
}>;

/**
 * The one owner of asking the node's Model Router (contract § 6, DS-003): whether it is active, opening a delegation's
 * routing (its runtime facts and budget), and one runtime request at a time to the node's Model Router agent through
 * its queue (SR-016), for a start and for a usage limit alike. It sends only the need
 * (the usable models are for validation) and never decides layer order (the resolver does) or what is done with the answer.
 */
export class ModelRouter implements ModelRouterPort {
  private readonly queue: RoutingRequestQueue;
  private readonly now: () => number;

  constructor(private readonly dependencies: ModelRouterDependencies) {
    this.now = dependencies.now ?? Date.now;
    this.queue = new RoutingRequestQueue(dependencies.agent, this.now);
  }

  /** Release the stopped activation's queue. The posted input still gets its own terminal reason. */
  agentStopped(): void {
    this.dependencies.sessions.runStopped();
    this.queue.reset();
  }

  /** Disable or replacement ends pending calls, but changing the time limit does not. */
  cancelRequests(code: "TURNED_OFF" | "ROUTER_CHANGED" | "STOPPED", reason: string): void {
    this.dependencies.sessions.failAll(failedRequest(code, reason));
    this.queue.reset();
  }

  /** The page's status line (D6): the mode, the router's launch, and whether it is active or why not. */
  async status(): Promise<ModelRoutingStatus> {
    const mode = readModelRoutingMode();
    const autoApprove = readAutoApprove();
    const timeLimitMinutes = mode.timeLimitMs / 60_000;
    const routerLaunch = readModelRouterLaunch();
    const agentRunId = await this.dependencies.agent.storedRunId();
    if (mode.reason) {
      return Object.freeze({ enabled: false, autoApprove, timeLimitMinutes, routerLaunch, active: false, reasonCode: mode.reason, reasonParams: {},
        reasonText: mode.reason === "OFF" ? "Model Routing is off" : "the router has no runtime/model", agentRunId, lastFailedRequest: null });
    }
    const facts = await this.readFacts(this.now() + STATUS_READ_MS);
    const inactive = inactiveReason(routerLaunch, facts);
    const last = inactive ? null : await this.dependencies.requests.latestCounting().catch((error: unknown) => {
      console.warn("Model Routing: request log unavailable", error);
      return null;
    });
    const lastFailedRequest = last?.outcome === "failed" && last.outcomeReason
      && last.routerLaunch.runtimeKind === routerLaunch?.runtimeKind
      && last.routerLaunch.llmModelIdentifier === routerLaunch.llmModelIdentifier
      ? { requestId: last.requestId, at: last.endedAt, ...last.outcomeReason } : null;
    return Object.freeze({
      enabled: true, autoApprove, timeLimitMinutes, routerLaunch, active: !inactive,
      reasonCode: inactive?.code ?? null, reasonParams: inactive?.params ?? {}, reasonText: inactive?.text ?? null, agentRunId, lastFailedRequest,
    });
  }

  /**
   * Effectively on: reads the node's facts once and starts this delegation's budget; its `route` asks the router for
   * the uncovered agents (a start request). Effectively off (not configured included): null, with nothing read (DEC-012).
   */
  async openDelegation(answerWithinMs?: number): Promise<DelegationRouting | null> {
    const mode = readModelRoutingMode();
    if (!mode.enabled) return null;
    const launch = readModelRouterLaunch()!;
    const budget = startRoutingMs(mode.timeLimitMs, answerWithinMs);
    const deadlineAt = this.now() + budget;
    const facts = budget ? await this.readFacts(deadlineAt) : null;
    const short = "not enough time for Model Routing before the delegation must start";
    return Object.freeze({
      facts,
      notActiveReason: budget ? inactiveReason(launch, facts)?.text ?? null : short,
      autoApprove: mode.autoApprove,
      route: async (request: RoutingRequest): Promise<ModelRoutingOutcome> => {
        const input = startRequest(request, facts ? usableRuntimesNow(facts) : [], deadlineAt);
        const outcome = await this.ask(launch, input, facts, budget ? null : failedRequest("TIME_LIMIT", short, "before asking"));
        if (outcome.kind === "chosen") return outcome;
        return { kind: outcome.code === "NOT_ACTIVE" ? "not_active" : "failed", reason: outcome.reason };
      },
    });
  }

  /** A switch uses the same live facts as the chooser. */
  async requestRuntimeChoices(request: RuntimeRequest, facts: NodeRuntimesReading): Promise<RuntimeRequestOutcome> {
    if (!readRoutingState().enabled) return failedRequest("TURNED_OFF", "Model Routing is off");
    return this.ask(readModelRouterLaunch()!, request, facts, null);
  }

  /** One identity and one finish point, including refusals before a run could carry the request. */
  private async ask(launch: ModelRouterLaunch, request: RuntimeRequest, facts: NodeRuntimesReading | null,
    refusal: RequestFailure | null): Promise<RuntimeRequestOutcome> {
    const requestId = this.dependencies.newRequestId?.() ?? `rq_${randomBytes(4).toString("hex")}`;
    const openedAt = new Date(this.now()).toISOString();
    let routerRunId: string | null = null;
    let result: RuntimeRequestOutcome;
    try {
      const current = readModelRouterLaunch();
      const inactive = inactiveReason(launch, facts);
      if (!current || !readRoutingState().enabled) result = failedRequest("TURNED_OFF", "Model Routing was turned off");
      else if (!sameRouterLaunch(current, launch)) result = failedRequest("ROUTER_CHANGED", "the Model Router was replaced");
      else if (refusal) result = refusal;
      else if (!facts || inactive) {
        const detail = inactive?.text ?? "the router is not active";
        result = failedRequest("NOT_ACTIVE", detail, detail);
      } else {
        const session = this.dependencies.sessions.openSession(requestId, request, facts);
        result = await this.carry(launch, request, session, id => { routerRunId = id; });
      }
    } catch (error) {
      result = failedRequest("REQUEST_ERROR", `the runtime request failed (${errorText(error)})`, errorText(error));
    }
    try {
      await this.dependencies.requests.append({
        requestId, openedAt, endedAt: new Date(this.now()).toISOString(), routerRunId,
        routerLaunch: { runtimeKind: launch.runtimeKind, llmModelIdentifier: launch.llmModelIdentifier },
        agents: request.agents.map(({ address: agent, agentDefinitionId }) => ({ agent, agentDefinitionId })),
        kind: request.subject.kind, subject: request.subject,
        outcome: result.kind === "chosen" ? "answered" : outcomeOf(result.code),
        outcomeReason: result.kind === "chosen" ? null : { code: result.code, detail: result.detail },
        choices: result.kind === "chosen" ? result.choices.map(({ address: agent, runtimeKind, llmModelIdentifier, llmConfig, reason }) =>
          ({ agent, runtimeKind, llmModelIdentifier, llmConfig, reason })) : [],
      });
    } catch (error) {
      console.warn(`Model Routing: could not record request ${requestId}`, error);
    }
    return result;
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
  private async carry(launch: ModelRouterLaunch, request: RuntimeRequest, session: OpenSession, posted: (id: string) => void): Promise<RuntimeRequestOutcome> {
    const { deadlineAt } = request;
    const startupTimeout = failedRequest("TIME_LIMIT", "the Model Router agent did not start in time", "starting");
    let timeoutReason = startupTimeout;
    const expire = () => session.fail(timeoutReason);
    const budget = setTimeout(expire, Math.max(0, deadlineAt - this.now()));
    budget.unref?.();
    const ended = session.outcome.then(() => null);
    const open = () => {
      // A startup or failed-turn read can finish after the deadline but before the timer callback runs.
      if (this.now() >= deadlineAt) expire();
      return this.dependencies.sessions.isOpen(session.requestId);
    };
    const ensure = async () => {
      if (!open()) return null;
      timeoutReason = startupTimeout;
      try {
        return await Promise.race([this.dependencies.agent.ensureRun(launch), ended]);
      } catch (error) {
        session.fail(failedRequest("START_FAILED", `the Model Router agent could not start (${errorText(error)})`, errorText(error)));
        return null;
      }
    };
    try {
      const started = await ensure();
      if (!started || !open()) return await session.outcome;
      timeoutReason = failedRequest("BUSY", "the Model Router was busy");
      this.queue.enqueue({
        deadlineAt, expire,
        send: async () => {
          try {
            // No turn to wait for if the session closes before posting. Once posted, the queue must
            // still wait for the real turn to finish, even if its answer times out.
            const skipped = { turnEnded: Promise.resolve() };
            const run = await ensure();
            if (!run || !open()) return skipped;
            timeoutReason = failedRequest("TIME_LIMIT", "the Model Router request could not be prepared in time", "waiting");
            if (request.stillNeeded && !await Promise.race([request.stillNeeded(), ended])) {
              session.fail(failedRequest("NO_LONGER_NEEDED", "the failed turn is no longer open"));
              return skipped;
            }
            if (!open()) return skipped;
            timeoutReason = failedRequest("TIME_LIMIT", request.launchContext.kind === "start"
              ? "no valid answer by the delegation deadline"
              : "no valid answer by the usage-limit deadline", "answering");
            const text = buildRuntimeRequestText({ requestId: session.requestId, request, remainingMs: deadlineAt - this.now() });
            posted(run.runId);
            return await this.send(run, text, session);
          } catch (error) {
            session.fail(failedRequest("REQUEST_ERROR", `the runtime request failed (${errorText(error)})`, errorText(error)));
            return { turnEnded: Promise.resolve() };
          }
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
    // A native failed turn still completes its input. Settle from the run's earlier TURN_FAILED
    // synchronously, but leave queue release to the input's terminal fact.
    let carryingTurnId: string | null = null;
    const unsubscribe = run.subscribeToEvents(event => {
      const failure = readTurnFailedPayload(event);
      if (failure && failure.turn_id === carryingTurnId) session.fail(turnFailed(failure.message));
    });
    void session.outcome.then(unsubscribe);
    session.markPosted();
    const result = await run.postUserMessage(new AgentInputUserMessage(text, SenderType.SYSTEM, null, {
      sender_id: MODEL_ROUTER_REQUEST_SENDER_ID,
      [SYSTEM_TASK_NOTIFICATION_SUPPRESSION_METADATA_KEY]: true,
      ...platformInputPrefaceMetadata({ content: text, senderId: MODEL_ROUTER_REQUEST_SENDER_ID, originalContent: null, noticeId }),
    }), {
      lifecycleObserver: (fact) => {
        if (fact.kind === "forwarded" || fact.kind === "turn_associated") {
          carryingTurnId = fact.turnId;
          return;
        }
        const reason = turnEndedReason(fact);
        if (!reason) return;
        // After offline this turn belongs to the old activation: never cancel requests on its successor.
        if ((fact.kind === "interrupted" || fact.kind === "cancelled") && this.dependencies.sessions.isOpen(session.requestId)) {
          this.cancelRequests("STOPPED", reason.reason);
        } else {
          session.fail(reason);
        }
        ended();
      },
    });
    if (!result.accepted) {
      const detail = result.message ?? result.code ?? "not accepted";
      session.fail(failedRequest("NOT_TAKEN", `the Model Router agent did not take the request (${detail})`, detail));
      ended();
    }
    return { turnEnded };
  }
}
