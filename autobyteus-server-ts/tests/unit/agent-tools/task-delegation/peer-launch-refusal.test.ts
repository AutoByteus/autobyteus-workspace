import { describe, expect, it, vi } from "vitest";
import {
  createAgentRootExecutionIdentity, createCollaborationMemberExecutionIdentity,
} from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { RemoteRunChannel } from "../../../../src/agent-collaboration/execution/remote/remote-run-channel.js";
import { parseDelegateTaskInput } from "../../../../src/agent-tools/task-delegation/task-delegation-tool-input-parsers.js";
import { TaskDelegationToolService } from "../../../../src/agent-tools/task-delegation/task-delegation-tool-service.js";
import { InMemoryTaskExecutionResources } from "../../../fixtures/task-execution-resource-fixtures.js";
import { testTaskSide } from "../../../helpers/task-side-binding.js";

/** Only the channel is a peer double: exercise the tool parser, Task delegation and serialized result together. */
const refusingPeer = () => {
  const root = createAgentRootExecutionIdentity("sender");
  const sender = createCollaborationMemberExecutionIdentity({ root, memberAddress: "/sender", agentRunId: "sender" });
  const commands = {
    root, ownedTaskOf: () => null,
    delegationSource: async () => ({ sender, senderRun: root, resolvePlacement: vi.fn() }),
  };
  const channel: Pick<RemoteRunChannel, "findPeer" | "startDelegatedRun"> = {
    findPeer: async name => ({ nodeId: "node-b", name }),
    startDelegatedRun: async () => ({
      accepted: false, code: "NO_DEFAULT_RUNTIME",
      message: 'There is no default runtime configured for Partial Crew, and Model Routing is off on node "beta".',
      needsLaunch: [
        { name: "Copy Editor", address: "/editor", why: "no_usable_default", detail: "", suggestion: null },
        { name: "Technical Writer", address: "/writer", why: "no_usable_default", detail: "", suggestion: null },
      ],
    }),
  };
  const side = testTaskSide(new InMemoryTaskExecutionResources(), () => channel as RemoteRunChannel);
  const tool = new TaskDelegationToolService(side);
  return {
    pending: () => side.pendingStarts.forDelegatingAgent("sender"),
    delegate: (args: Record<string, unknown>) => tool.delegateTask({ identity: sender, commands }, parseDelegateTaskInput({
      node: "beta", recipient_address: "/partial_crew", description: "Check the release note.", ...args,
    })),
  };
};

describe("delegate_task: peer needs a launch", () => {
  it("DEC-021: tells the delegator which choices to complete without creating a pending start", async () => {
    const peer = refusingPeer();
    const result = await peer.delegate({ runtime_model: { members: [{ name: "lead", runtime: "antigravity_cli", model: "gemini" }] } });
    expect(result.delegated).toBe(false);
    expect(result).not.toHaveProperty("pending_start_id");
    expect(peer.pending()).toHaveLength(0);
    if (result.delegated) throw new Error("Expected a refusal");
    expect(result.message).toContain("Copy Editor (/editor)");
    expect(result.message).toContain("Technical Writer (/writer)");
    expect(result.message).toContain('list_available_agent_runtimes({node: "beta"})');
    expect(result.message).toContain("runtime_model.members");
    expect(result.message).toContain("delegate again");
    expect(result.message).toContain("Your explicit runtime_model bypasses Model Routing for this delegation");
    expect(result.message).not.toContain("Model Routing is off");
  });

  it("UC-007: without an explicit choice the same refusal still opens a card", async () => {
    const peer = refusingPeer();
    const result = await peer.delegate({});
    expect(peer.pending()).toHaveLength(1);
    expect(result).toMatchObject({ delegated: false, node: "beta", pending_start_id: peer.pending()[0]!.id });
  });
});
