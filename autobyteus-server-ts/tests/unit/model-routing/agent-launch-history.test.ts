import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentLaunchHistory } from "../../../src/run-history/services/agent-launch-history.js";
describe("AgentLaunchHistory (C-8)", () => {
  it("counts one agent's Agent runs and Team members of the last 30 days per runtime and model, most runs first", async () => {
    const history = new AgentLaunchHistory({
      now: () => new Date("2026-11-27T00:00:00.000Z"),
      agentRows: async () => [
        { runId: "a1", agentDefinitionId: "operator", createdAt: "2026-11-20T00:00:00.000Z" },
        { runId: "a2", agentDefinitionId: "operator", createdAt: "2026-11-21T00:00:00.000Z" },
        { runId: "a3", agentDefinitionId: "operator", createdAt: "2026-09-01T00:00:00.000Z" },
        { runId: "a4", agentDefinitionId: "writer", createdAt: "2026-11-21T00:00:00.000Z" },
        { runId: "a5", agentDefinitionId: "operator", createdAt: "2026-11-22T00:00:00.000Z" },
      ],
      agentLaunch: async (runId) => runId === "a5" ? Promise.reject(new Error("unreadable"))
        : { runtimeKind: runId === "a2" ? "claude_agent_sdk" : "codex_app_server", llmModelIdentifier: runId === "a2" ? "opus" : "gpt-sol" },
      teamRows: async () => [{ teamRunId: "t1", createdAt: "2026-11-24T00:00:00.000Z" }, { teamRunId: "t0", createdAt: "2026-10-01T00:00:00.000Z" }],
      teamMembers: async () => [
        { agentDefinitionId: "operator", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus" },
        { agentDefinitionId: "writer", runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol" },
      ],
    });
    await expect(history.launchesOf("operator")).resolves.toEqual([
      { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", runs: 2, lastUsedAt: "2026-11-24T00:00:00.000Z" },
      { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", runs: 1, lastUsedAt: "2026-11-20T00:00:00.000Z" },
    ]);
    // R-17: the node's launches across every agent (the writer's Agent run and Team member count too).
    await expect(history.launchesOfNode()).resolves.toEqual([
      { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", runs: 3, lastUsedAt: "2026-11-24T00:00:00.000Z" },
      { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "opus", runs: 2, lastUsedAt: "2026-11-24T00:00:00.000Z" },
    ]);
  });
});
