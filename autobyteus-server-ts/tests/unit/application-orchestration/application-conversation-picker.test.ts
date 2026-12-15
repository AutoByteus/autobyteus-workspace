import { expect, it, vi } from "vitest";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { buildReplayTurnGroupId } from "../../../src/run-history/projection/historical-replay-event-identity.js";
import { RunTraceFixture } from "../../helpers/turn-failure-fakes.js";

it.each([
  { run: { agentRunId: "app-agent" }, root: { kind: "agent", runId: "app-agent" }, agentRunId: "app-agent" },
  { run: { teamRunId: "app-team", memberRunId: "writer" }, root: { kind: "agent_team", runId: "app-team" }, agentRunId: "writer" },
])("reads the proposal for the authorized app run $agentRunId and its raw turn, not the replay group", async ({ run, root, agentRunId }) => {
  const failed = { runtimeKind: "autobyteus", llmModelIdentifier: "failed" };
  const traces = new RunTraceFixture().user("t:1").failure("t:1", failed);
  try {
    const read = vi.fn();
    const service = new ApplicationOrchestrationHostService({
      agentTargetAuthorizationService: { authorizeConversation: async () => ({ run }) },
      conversationRuns: { factsOf: async () => ({ agentDefinitionId: "def", memoryDir: traces.dir }) },
      switchOptions: { read },
    } as never);
    const address = { bindingId: "b", memberAddress: "memberRunId" in run ? "/writer" as const : null };
    await service.readSwitchOptions("app", address, buildReplayTurnGroupId("t:1", "event"));
    expect(read).toHaveBeenCalledWith({ root, agentRunId, turnId: "t:1", agentDefinitionId: "def", failed });
    await service.readSwitchOptions("app", address, null);
    expect(read).toHaveBeenLastCalledWith({ failed: null });
  } finally { traces.cleanup(); }
});
