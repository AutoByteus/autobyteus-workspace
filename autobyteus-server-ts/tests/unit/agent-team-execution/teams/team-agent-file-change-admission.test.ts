import { createTeamRootExecutionIdentity } from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../src/agent-execution/domain/agent-run-context.js";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { FileChangePayloadBuilder } from "../../../../src/agent-execution/events/processors/file-change/file-change-payload-builder.js";
import { createTeamAgentExecutionBinding } from "../../../../src/agent-team-execution/domain/team-agent-execution-binding.js";
import { TeamAgentEventAdapter } from "../../../../src/agent-team-execution/services/team-agent-event-adapter.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { projectTeamAgentEventMessage } from "../../../../src/services/agent-streaming/team-agent-event-websocket-projector.js";

const runId = "file-writer-run";
const execution = createTeamAgentExecutionBinding({
  root: createTeamRootExecutionIdentity("root-team-run"),
  memberAddress: "/FileWriter",
  agentRunId: runId,
});

describe("Team FILE_CHANGE admission", () => {
  it("maps one builder-derived internal payload through strict Team wire projection", () => {
    const workspaceManager = {
      getWorkspaceById: vi.fn().mockReturnValue({ getBasePath: () => "/tmp/workspace" }),
    } as any;
    const runContext = new AgentRunContext({
      runId,
      config: new AgentRunConfig({
        agentDefinitionId: "file-writer-definition",
        llmModelIdentifier: "test-model",
        autoExecuteTools: true,
        workspaceId: "workspace-1",
        runtimeKind: RuntimeKind.AUTOBYTEUS,
      }),
      runtimeContext: null,
    });
    const payload = new FileChangePayloadBuilder(workspaceManager).build({
      runContext,
      path: "/tmp/workspace/src/report.txt",
      status: "available",
      sourceTool: "write_file",
      sourceInvocationId: "write-1",
      content: "hello\n",
    });
    if (!payload) throw new Error("Expected a builder-derived FILE_CHANGE payload.");
    const event: AgentRunEvent = {
      eventType: AgentRunEventType.FILE_CHANGE,
      runId,
      payload: { ...payload },
      statusHint: null, occurredAt: 1795452909697,
    };

    const admitted = new TeamAgentEventAdapter(() => execution).adapt(event);
    expect(admitted.kind).toBe("publish");
    if (admitted.kind !== "publish") throw new Error(`Unexpected admission result: ${JSON.stringify(admitted)}`);
    expect(admitted.event).toEqual({
      eventType: "FILE_CHANGE",
      details: {
        fileChangeId: `${runId}:src/report.txt`,
        path: "src/report.txt",
        fileType: "file",
        status: "available",
        sourceTool: "write_file",
        sourceInvocationId: "write-1",
        content: "hello\n",
        createdAt: payload.createdAt,
        updatedAt: payload.updatedAt,
      },
      statusHint: null, occurredAt: 1795452909697,
    });

    // The Team's view does not show it: the member's own stream does (autobyteus-688 C-6).
    expect(() => projectTeamAgentEventMessage(execution, admitted.event, 7)).toThrow("not a Team view frame");
  });
});
