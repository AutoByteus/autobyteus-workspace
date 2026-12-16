import type { AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import { turnFailedEvent } from "../../../src/agent-execution/domain/turn-failure-payload.js";
import { expect } from "vitest";
import { ModelRoutingSessions } from "../../../src/model-routing/services/model-routing-sessions.js";
import type { RuntimeRequest } from "../../../src/model-routing/domain/runtime-request.js";
import type { ModelRouterDependencies } from "../../../src/model-routing/services/model-router.js";
import type { NodeRuntimesReading } from "../../../src/available-agent-runtimes/available-agent-runtimes-report.js";
import type { RoutingRequest } from "../../../src/model-routing/domain/model-routing-types.js";

/**
 * A synthesized node (autobyteus-32 tests): Codex with an unblocked and a blocked model, Claude with one model,
 * AutoByteus with one provider; Antigravity installed but signed out. No real runtime is read.
 */
export const nodeFacts = (overrides: Partial<{ signedOut: string[]; codexBlocked: boolean }> = {}): NodeRuntimesReading => ({
  report: {
    checkedAt: "2026-10-26T09:00:00.000Z",
    agentRuntimes: [
      {
        runtime: "codex_app_server", name: "Codex", limits: "not reported",
        models: [
          { id: "gpt-sol", name: "GPT Sol", ...(overrides.codexBlocked ? { blocked: { until: "2026-10-30T20:57:00.000Z", by: "weekly" } } : {}) },
          { id: "gpt-mini", name: "GPT Mini", blocked: { until: "2026-10-27T04:00:00.000Z", by: "5-hour" } },
        ],
      },
      { runtime: "claude_agent_sdk", name: "Claude", limits: "not reported", models: [{ id: "sonnet", name: "Sonnet" }] },
      { runtime: "autobyteus", name: "AutoByteus", providers: [{ provider: "DeepSeek", models: [{ id: "deepseek-chat", name: "DeepSeek Chat" }] }] },
    ],
  },
  signedOutRuntimes: new Set(overrides.signedOut ?? ["antigravity_cli"]),
});

/** A routing request for two agents of a Team, one of which must stay on Codex. */
export const routingRequest = (): RoutingRequest => ({
  workspaceRootPath: "/work",
  work: { text: "Build the agent runtimes tool.", task: { taskId: "task-303", taskKey: "autobyteus-303", projectId: "project-1", title: "Agent runtimes tool" } },
  target: { kind: "agent_team", name: "Software Engineering Team", description: "Builds software." },
  agents: [
    { address: "/set/implementation_engineer", agentDefinitionId: "ie", name: "implementation engineer", description: "Implements the design.", role: "Engineer",
      skipped: [], requiredRuntime: "codex_app_server" },
    { address: "/set/code_reviewer", agentDefinitionId: "cr", name: "code reviewer", description: "Reviews the code.", role: null, skipped: [], requiredRuntime: null },
  ],
  covered: [{ address: "/set/solution_designer", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", source: "agent_default" }],
});

/** Valid choices for `routingRequest()`. */
export const validChoices = () => [
  { agent: "/set/implementation_engineer", settings: { effort: "high" }, runtime: "codex_app_server", model: "gpt-sol", reason: "Codex is strongest at code here." },
  { agent: "/set/code_reviewer", settings: {}, runtime: "claude_agent_sdk", model: "sonnet", reason: "Sonnet reviews with a long context." },
];

export const startRequest = (): RuntimeRequest => {
  const { work, target, agents, covered, workspaceRootPath } = routingRequest();
  return {
    subject: { kind: "start", taskKey: work.task!.taskKey, taskTitle: work.task!.title, target: target.name },
    agents: agents.map(({ skipped, requiredRuntime, ...agent }) => ({
      ...agent, mustStayOn: requiredRuntime, why: { kind: "no_usable_default", skipped },
    })),
    covered, delegation: { work, target }, launchContext: { kind: "start", workspaceRootPath },
    usable: [{ runtimeKind: "codex_app_server", models: ["gpt-sol"] }, { runtimeKind: "claude_agent_sdk", models: ["sonnet"] }],
    deadlineAt: Date.now() + 40_000,
  };
};

export const testSessions = () => {
  return new ModelRoutingSessions({
    validator: { validate: async ({ selection }) => ({ kind: "valid", selection: { ...selection, llmConfig: selection.llmConfig as Record<string, unknown> }, continuation: "hand_over" }) },
  });
};

/** CR-012/013: neither notice may give the model a shortcut past learning or the focused settings read. */
export const expectRequestProcedure = (notice: string) => {
  const lead = notice.split("\n")[0]!;
  expect(lead).toContain("Use your answer-runtime-request skill. First read your saved routing knowledge");
  expect(lead).toMatch(/First read your saved routing knowledge.*file is missing, empty or has no lesson for a listed agent or this kind of work.*must call search_memory next and read the matching journal lines\./);
  expect(lead).toContain("journal lines. Then you must write what you learned (or that nothing was found) to your saved knowledge with your file tool before calling list_available_agent_runtimes.");
  expect(lead).toContain("Then call list_available_agent_runtimes for this node");
  expect(lead).toMatch(/without arguments.*full list omits settings.*must call list_available_agent_runtimes with runtime.*before giving settings/);
  expect(lead).toMatch(/Use \{\} only if the focused report shows no settings.*propose_runtime_and_model.*Answer within .*\.$/);
};

export const requestFacts = {
  get newRequestId() {
    let n = 0;
    return () => `req_${++n}`;
  },
  requests: { append: async () => {}, latestCounting: async () => null },
} satisfies Pick<ModelRouterDependencies, "requests" | "newRequestId">;

/** Events from the synthetic router run, independent of the posted input's lifecycle. */
export const routerEvents = () => {
  const listeners = new Set<(event: AgentRunEvent) => void>();
  return {
    subscribeToEvents(listener: (event: AgentRunEvent) => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    failTurn(turnId: string, message: string) {
      const event = turnFailedEvent("router_run_1", {
        turn_id: turnId, code: "PROVIDER_ERROR", message, error_kind: null,
        runtime_kind: "autobyteus", llm_model_identifier: "deepseek-chat",
      });
      listeners.forEach(listener => listener(event));
    },
    subscribers: () => listeners.size,
  };
};
