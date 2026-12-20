import { describe, expect, it, vi } from "vitest";
import { keyProblemText, type KeyProblem } from "autobyteus-ts/secrets/key-problem.js";
import { createCollaborationMemberExecutionIdentity, createTeamRootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { AgentRunPresentationAdapter } from "../../../src/agent-collaboration/execution/events/collaboration-agent-presentation-adapter.js";
import { projectAgentPresentationMessage } from "../../../src/agent-collaboration/execution/events/agent-presentation-message-projector.js";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunEventType as Type, stampForDelivery, type AgentRunEvent } from "../../../src/agent-execution/domain/agent-run-event.js";
import { AgentTurnLifecycleState } from "../../../src/agent-execution/events/processors/lifecycle-status/agent-turn-lifecycle-state.js";
import { LifecycleStatusEventTransformer } from "../../../src/agent-execution/events/processors/lifecycle-status/lifecycle-status-event-transformer.js";
import { AgentRunService } from "../../../src/agent-execution/services/agent-run-service.js";
import { toMemoryTraceEvent } from "../../../src/agent-memory/services/raw-trace-record-normalizer.js";
import { TeamRunEventSourceType, type TeamRunEvent } from "../../../src/agent-team-execution/domain/team-run-event.js";
import { toTeamAgentEvent } from "../../../src/agent-team-execution/services/team-agent-event-adapter.js";
import { TeamRunService } from "../../../src/agent-team-execution/services/team-run-service.js";
import { ApplicationAgentConversationMapper } from "../../../src/application-agent-communication/services/application-agent-conversation-mapper.js";
import { ApplicationAgentStreamEventProjector } from "../../../src/application-agent-streaming/services/application-agent-stream-event-projector.js";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationBoundRunLifecycleGateway } from "../../../src/application-orchestration/services/application-bound-run-lifecycle-gateway.js";
import { ApplicationRunObserverService } from "../../../src/application-orchestration/services/application-run-observer-service.js";
import { historyRunEvents } from "../../../src/run-history/projection/history-run-events.js";
import { TurnFailureReplayPlacement } from "../../../src/run-history/projection/transformers/turn-failure-replay-placement.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { AgentRunEventMessageMapper } from "../../../src/services/agent-streaming/agent-run-event-message-mapper.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "../../helpers/explicit-host-collaborators.js";
import { NO_ROUTED_RUNS } from "../../helpers/run-routing-fakes.js";

const execution = createCollaborationMemberExecutionIdentity({
  root: createTeamRootExecutionIdentity("team"), memberAddress: "/worker", agentRunId: "agent",
});
const cases: KeyProblem[] = (["NO_KEY_IN_USE", "KEY_REJECTED_BY_PROVIDER"] as const).map((problem) => ({
  problem, keyring: "provider.anthropic.api-key", label: problem === "NO_KEY_IN_USE" ? null : "Private label",
  vault: { name: "Office node", address: "https://office.example" },
}));
const appText = "The Anthropic key can't be used. The owner of this AutoByteus can fix it in Settings → Key Vault.";
const expectPrivate = (value: unknown) =>
  expect(JSON.stringify(value)).not.toMatch(/Private label|Office node|office\.example|key_problem|keyProblem|raw refusal/);

const runEvents = (problem: KeyProblem, diagnostic: boolean): AgentRunEvent[] => {
  const transformer = new LifecycleStatusEventTransformer(() => problem);
  const event = (eventType: Type, payload: Record<string, unknown>): AgentRunEvent =>
    ({ eventType, payload, runId: "agent", statusHint: null });
  const message = problem.problem === "NO_KEY_IN_USE" ? keyProblemText(problem) : "401 raw refusal";
  const config = new AgentRunConfig({
    agentDefinitionId: "def", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "claude",
    autoExecuteTools: false, workspaceId: null, memoryDir: null,
  });
  return transformer.transform({
    runContext: { runId: "agent", config, runtimeContext: null },
    lifecycleState: new AgentTurnLifecycleState(),
    events: [
      event(Type.TURN_STARTED, { turn_id: "t", origin: "input" }),
      event(Type.ERROR, { turn_id: "t", error_scope: "turn", error_effect: diagnostic ? "diagnostic" : "terminal",
        code: "LLM_ERROR", message }),
      ...(diagnostic ? [
        event(Type.ASSISTANT_COMPLETE, { is_error: true, content: message }),
        event(Type.TURN_COMPLETED, { turn_id: "t", reason: "completed" }),
      ] : []),
    ],
  }).map(stampForDelivery);
};

const presentation = (event: AgentRunEvent) => {
  const result = new AgentRunPresentationAdapter(() => execution).adapt(event);
  if (result.kind !== "publish") throw new Error(`Unexpected ${result.kind} for ${event.eventType}`);
  return result.event;
};

// Exercise both failure listeners through the binding observer. Only the runs and persistence are stand-ins.
const observe = async (team: boolean) => {
  let onAgent!: (event: AgentRunEvent) => void;
  let onTeam!: (event: TeamRunEvent) => void;
  const agent = {
    runId: "agent", isActive: () => true, getStatusSnapshot: () => ({ status: "idle" }),
    subscribeToEvents(listener: typeof onAgent) { onAgent = listener; return vi.fn(); },
  };
  const root = {
    teamRunId: "team", getLeafAgentStatusSnapshots: () => [],
    subscribeToEvents(listener: typeof onTeam) { onTeam = listener; return vi.fn(); },
  };
  const agents = new AgentRunService("/tmp/application-key-problem", {
    ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
    agentRunManager: { getActiveRun: () => agent } as never,
    metadataService: {} as never, historyCatalogService: {} as never, workspaceManager: {} as never,
    provisioningService: {} as never, lifecycleService: {} as never,
  });
  const teams = new TeamRunService({
    ...NO_ROUTED_RUNS, agentTeamRunManager: { getActiveTeamRun: () => root, subscribeToLifecycle: () => vi.fn() } as never,
    teamDefinitionService: {} as never, teamRunHistoryCatalogService: {} as never,
    workspaceManager: {} as never, definitionAdmissionService: {} as never,
  });
  const binding: ApplicationAgentBindingRecord = {
    applicationId: "app", bindingId: "binding", launchRequestId: "request", status: "ATTACHED",
    executionResourceRef: { source: "bundle", kind: team ? "AGENT_TEAM" : "AGENT", localId: "local" },
    runtime: team ? { subject: "TEAM_RUN", teamRunId: "team", definitionId: "def", members: [] }
      : { subject: "AGENT_RUN", agentRunId: "agent", definitionId: "def", members: [] },
    createdAt: "", updatedAt: "", terminatedAt: null, lastErrorMessage: null,
  };
  const save = vi.fn();
  const append = vi.fn();
  const observer = new ApplicationRunObserverService({
    lifecycleGateway: new ApplicationBoundRunLifecycleGateway({ agentExecution: agents as never, teamExecution: teams as never }),
    bindingStore: { getBinding: async () => binding, persistBinding: save } as never,
    lookupStore: { replaceBindingLookups: vi.fn() } as never,
    ingressService: { appendBindingLifecycleEvent: append } as never, terminalTransitionService: {} as never,
  });
  expect(await observer.attachBinding(binding, { awaitInitialAttached: true })).toBe(true);
  return {
    emit(event: AgentRunEvent) {
      if (!team) return onAgent(event);
      onTeam({ eventSourceType: TeamRunEventSourceType.AGENT, execution, payload: toTeamAgentEvent(presentation(event), execution) });
    },
    save, append, stop: () => observer.detachBinding(binding.bindingId),
  };
};

describe.each(cases)("C11: $problem", (problem) => {
  it("keeps the owner's messages and gives applications the short text live and on both conversation reads", () => {
    const events = runEvents(problem, true);
    const failed = events.find((e) => e.eventType === Type.TURN_FAILED)!;
    const diagnostic = events.find((e) => e.eventType === Type.ERROR)!;
    const placement = new TurnFailureReplayPlacement();
    placement.see(toMemoryTraceEvent({
      ...failed.payload, trace_type: "turn_failure", content: failed.payload.message, error_code: failed.payload.code, ts: 1797066060,
    }), 0);
    const replay = placement.placeInto([]);
    const reopened = historyRunEvents("agent", replay).find((e) => e.eventType === Type.TURN_FAILED)!;
    const projector = new ApplicationAgentStreamEventProjector();
    for (const event of [diagnostic, failed, reopened]) {
      const expected = { message: keyProblemText(problem), key_problem: problem };
      const member = presentation(event);
      expect(new AgentRunEventMessageMapper().map(event).payload).toMatchObject(expected);
      expect(projectAgentPresentationMessage(member).payload).toMatchObject(expected);
      const projected = event === diagnostic ? null : { type: "ERROR", message: appText };
      expect(projector.project(event)).toEqual(projected);
      expect(projector.projectTeam(toTeamAgentEvent(member, execution))).toEqual(projected);
    }
    const mapper = new ApplicationAgentConversationMapper();
    const read = { replay, earlier: null };
    const current = { working: false, newest: true };
    for (const entries of [mapper.toEntries(read, current), mapper.toEntriesWithSwitching(read, current, { turnId: "t", resetsAt: null })]) {
      expect(entries).toMatchObject([{ kind: "TURN_FAILURE", message: appText }]);
      expectPrivate(entries);
    }
  });

  it.each([[false, true], [true, true], [false, false], [true, false]])(
    "RUN_FAILED and lastErrorMessage are private (team=%s, diagnostic=%s)", async (team, diagnostic) => {
      const observation = await observe(team);
      try {
        for (const event of runEvents(problem, diagnostic)) {
          if (event.eventType === Type.TURN_COMPLETED) await Promise.resolve();
          observation.emit(event);
          if (team && event.eventType === Type.ERROR) break; // team failure does not wait for the error answer
        }
        await vi.waitFor(() => expect(observation.append).toHaveBeenCalledTimes(1));
        expect(observation.save.mock.calls[0]?.[0]).toMatchObject({ status: "FAILED", lastErrorMessage: appText });
        expect(observation.append.mock.calls[0]?.[0]).toMatchObject({ family: "RUN_FAILED", payload: { errorMessage: appText } });
        expectPrivate([observation.save.mock.calls, observation.append.mock.calls]);
      } finally {
        await observation.stop();
      }
    });
});
