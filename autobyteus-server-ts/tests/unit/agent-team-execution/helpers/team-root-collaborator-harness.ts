import { NO_MODEL_ROUTING } from "../../../../src/model-routing/domain/model-routing-types.js";
import type { DelegatedFrom } from "../../../../src/run-history/store/agent-run-metadata-types.js";
import { TeamChangeNoticeSource } from "../../../../src/agent-team-execution/membership/team-change-notice-source.js";
import { testViewStreams } from "../../../helpers/view-streams.js";
import { NOT_DELEGATED } from "../../../helpers/run-collaboration.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { vi } from "vitest";
import { AgentDefinition } from "../../../../src/agent-definition/domain/models.js";
import { AgentTeamDefinition, TeamMember } from "../../../../src/agent-team-definition/domain/agent-team-definition.js";
import { createCollaboratorAdmission } from "../../../../src/agent-collaboration/collaborators/collaborator-definition-catalog.js";
import { createCollaborationMemberExecutionIdentity, createTeamRootExecutionIdentity } from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { RunModelSelectionValidator } from "../../../../src/llm-management/services/run-model-selection-service.js";
import { AgentMemoryLayout } from "../../../../src/agent-memory/store/agent-memory-layout.js";
import { FlatTeamExecutionFactory } from "../../../../src/agent-team-execution/local/flat-team-execution-factory.js";
import { buildDeliveryEndpointForParticipant } from "../../../../src/agent-team-execution/domain/inter-agent-message-delivery.js";
import { buildInitialTeamRunExecutionTree } from "../../../../src/agent-team-execution/services/team-run-execution-tree-builder.js";
import { MemberExecutionContextBuilder } from "../../../../src/agent-team-execution/services/member-team-context-builder.js";
import { materializeTeamRoot } from "../../../../src/agent-team-execution/services/team-root-materializer.js";
import { buildTeamRunConfigFromExecutionTree } from "../../../../src/agent-team-execution/services/team-run-execution-tree-builder.js";
import { TeamRunExecutionTreeStore } from "../../../../src/run-history/store/team-run-execution-tree-store.js";
import { TeamCommunicationStore } from "../../../../src/services/team-communication/team-communication-store.js";
import { TokenUsageCapability } from "../../../../src/token-usage/providers/token-usage-capability.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import { testAgentNode, testTeamRunConfig } from "../../../fixtures/current-team-run-fixtures.js";
import { observeConfiguredHandles } from "../../agent-org-execution/helpers/task-publication-handles.js";
import { InMemoryTaskExecutionResources } from "../../../fixtures/task-execution-resource-fixtures.js";
import { testTaskSide } from "../../../helpers/task-side-binding.js";
import { NO_FILES_RECEIVED, NO_PEER_CHANNEL, OFFERED_MODEL_EXECUTION_FACTORY } from "../../../helpers/explicit-host-collaborators.js";
import { AgentRunMemoryLocator } from "../../../../src/agent-collaboration/execution/services/agent-run-memory-locator.js";
import { ACCEPTING_MODEL_SELECTION_VALIDATOR } from "../../../helpers/runtime-switch-fakes.js";

/** A Team root (`/coordinator`) with a shared catalog of Code Reviewer, Lead, Designer and Product Team. */
export const ROOT = "team-root-collaborators";
export const directories: string[] = [];
export const cleanupDirectories = () => Promise.all(directories.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })));
export const agents = [
  new AgentDefinition({ id: "code-reviewer", name: "Code Reviewer", description: "Reviews", instructions: "x" }),
  new AgentDefinition({ id: "lead", name: "Lead", description: "Leads", instructions: "x" }),
  new AgentDefinition({ id: "designer", name: "Designer", description: "Designs", instructions: "x" }),
];
export const teams = [new AgentTeamDefinition({
  id: "product-team", name: "Product Team", description: "Product", instructions: "Ship the product UI.",
  nodes: [new TeamMember({ memberName: "lead", ref: "lead", refScope: "shared" }), new TeamMember({ memberName: "designer", ref: "designer", refScope: "shared" })],
  coordinatorMemberName: "lead",
  handoffs: [{ from: "/lead", to: "/designer", rules: ["When UI work is needed."] }],
})];
export const admission = (runnable = true) => createCollaboratorAdmission({
  listAgentDefinitions: async () => agents,
  isAgentHidden: () => false,
  listTeamDefinitions: async () => teams,
  getAgentDefinition: async (id) => agents.find((agent) => agent.id === id) ?? null,
  getTeamDefinition: async (id) => teams.find((team) => team.id === id) ?? null,
}, {
  validate: vi.fn(),
  // A valid check returns the canonical selection; these launches declare every key, so it equals the input.
  validateMany: async (inputs: readonly unknown[]) => inputs.map((input) => runnable
    ? { kind: "valid" as const, selection: (input as { selection: { llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> | null } }).selection }
    : { kind: "model_unavailable" as const }),
} as unknown as RunModelSelectionValidator, { getRuntimeAvailability: async (runtimeKind) => ({ runtimeKind, enabled: true, reason: null }) }, NO_MODEL_ROUTING, { read: async () => null });

export const harness = async (options: { runnable?: boolean; withTeammate?: boolean; teammateDefinitionId?: string; delegatedFrom?: DelegatedFrom } = {}) => {
  vi.spyOn(TokenUsageCapability.prototype, "assertCurrentSchemaReady").mockImplementation(() => undefined);
  const handles = observeConfiguredHandles();
  const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "team-root-collaborators-")); directories.push(memoryDir);
  const teamMemoryDir = new AgentMemoryLayout(memoryDir).getTeamDirPath({ rootTeamRunId: ROOT, ancestorTeamRunIds: [] });
  let allocation = 0;
  // The root's Task side also answers which delegated runs are in its tree (autobyteus-469 D-1).
  const taskExecutionResources = new InMemoryTaskExecutionResources();
  // The node's Task side: the delegation tree over these records, and the delegation the tool path runs (SR-049).
  const taskSide = testTaskSide(taskExecutionResources);
  const dependencies = {
    factory: new FlatTeamExecutionFactory({ executionFactory: OFFERED_MODEL_EXECUTION_FACTORY }),
    memberExecutionContextBuilder: new MemberExecutionContextBuilder({
      getDefinitionById: async (id: string) => (id === "product-team" ? { instructions: "Ship the product UI." } : { instructions: "Root team rules." }),
    } as never, NOT_DELEGATED),
    executionTreeStore: new TeamRunExecutionTreeStore(),
    communicationStore: new TeamCommunicationStore(),
    collaboratorAdmission: admission(options.runnable ?? true),
    // Production always passes the Task side; every delegated copy belongs to a Task.
    taskRecords: taskExecutionResources,
    delegationIndex: taskSide.tree, viewStreams: testViewStreams(),
    onTerminated: vi.fn(),
    modelSelectionValidator: ACCEPTING_MODEL_SELECTION_VALIDATOR,
  };
  const config = testTeamRunConfig({
    rootTeamRunId: ROOT, rootTeamDefinitionId: "se-team", coordinatorAddress: "/coordinator",
    children: [
      testAgentNode("/coordinator", { agentRunId: "run-coordinator", runtimeKind: RuntimeKind.CODEX_APP_SERVER }),
      ...(options.withTeammate ? [testAgentNode("/worker", { agentRunId: "run-worker", runtimeKind: RuntimeKind.CODEX_APP_SERVER, ...(options.teammateDefinitionId ? { agentDefinitionId: options.teammateDefinitionId } : {}) })] : []),
    ],
  });
  const root = await materializeTeamRoot({ changeNotices: new TeamChangeNoticeSource(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, memoryLocator: new AgentRunMemoryLocator({ memoryDir }), 
    config,
    tree: { ...buildInitialTeamRunExecutionTree({ config, teamDefinitionName: "SE Team" }), ...(options.delegatedFrom ? { delegatedFrom: options.delegatedFrom } : {}) },
    messages: Object.freeze({ schemaVersion: 1 as const, rootTeamRunId: ROOT, messages: Object.freeze([]) }),
    teamMemoryDir, mode: "fresh", persistInitialPackage: true, ...dependencies,
  });
  const reopen = async () => {
    const tree = (await dependencies.executionTreeStore.read(teamMemoryDir, ROOT))!;
    const messages = (await dependencies.communicationStore.readLog(teamMemoryDir, ROOT))!;
    return materializeTeamRoot({ changeNotices: new TeamChangeNoticeSource(), remoteChannel: NO_PEER_CHANNEL, receivedFiles: NO_FILES_RECEIVED, memoryLocator: new AgentRunMemoryLocator({ memoryDir }), 
      config: buildTeamRunConfigFromExecutionTree(tree), tree, messages,
      teamMemoryDir, mode: "restore", persistInitialPackage: false, ...dependencies,
    });
  };
  const identity = (memberAddress: string, agentRunId: string) =>
    createCollaborationMemberExecutionIdentity({ root: createTeamRootExecutionIdentity(ROOT), memberAddress, agentRunId });
  const message = (sender: ReturnType<typeof identity>, recipientAddress: string, content: string, target = root) => target.deliverInterAgentMessage({
    rootTeamRunId: ROOT,
    sender: buildDeliveryEndpointForParticipant({ kind: "agent", identity: sender, displayName: sender.memberAddress.split("/").at(-1)! }),
    recipientAddress, content,
  });
  return { root, handles, reopen, identity, message, dependencies, taskSide, memoryDir, teamMemoryDir };
};

/** `@` of both catalog definitions by the coordinator: resolves their addresses, adds nothing. */
export const mentionBoth = (root: Awaited<ReturnType<typeof harness>>["root"]) => root.resolveCollaboratorMentions({
  focusedAgentRunId: "run-coordinator",
  mentions: [{ kind: "agent", definitionId: "code-reviewer" }, { kind: "agent_team", definitionId: "product-team" }],
});
