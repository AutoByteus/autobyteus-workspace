import { NO_MODEL_ROUTING } from "../../../../src/model-routing/domain/model-routing-types.js";
import { NOTHING_REACHED } from "../../../../src/agent-collaboration/collaborators/collaborator-root-port.js";
import { describe, expect, it, vi } from "vitest";
import { AgentDefinition } from "../../../../src/agent-definition/domain/models.js";
import { AgentTeamDefinition, TeamMember } from "../../../../src/agent-team-definition/domain/agent-team-definition.js";
import { createCollaboratorAdmission } from "../../../../src/agent-collaboration/collaborators/collaborator-definition-catalog.js";
import type { CollaboratorDefinitionCatalog } from "../../../../src/agent-collaboration/collaborators/collaborator-candidate-policy.js";
import { standaloneRootCollaboratorPortFor } from "../../../../src/standalone-agent-run-root/services/standalone-root-collaborators.js";
import type { StandaloneRunAgent } from "../../../../src/standalone-agent-run-root/domain/standalone-run-agent.js";
import type { RunModelSelectionValidator } from "../../../../src/llm-management/services/run-model-selection-service.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

const agent = (id: string, name: string) => new AgentDefinition({ id, name, description: `${name} description`, instructions: "x" });
const agents = [agent("pm", "Project Task Manager"), agent("reviewer", "Code Reviewer"), agent("lead", "Lead"), agent("designer", "Designer")];
const teams = [new AgentTeamDefinition({
  id: "product", name: "Product Team", description: "Product Team description", instructions: "x",
  nodes: [new TeamMember({ memberName: "lead", ref: "lead", refScope: "shared" }), new TeamMember({ memberName: "designer", ref: "designer", refScope: "shared" })],
  coordinatorMemberName: "lead",
  handoffs: [],
})];
const catalog: CollaboratorDefinitionCatalog = {
  listAgentDefinitions: async () => agents,
  isAgentHidden: () => false,
  listTeamDefinitions: async () => teams,
  getAgentDefinition: async (id) => agents.find((item) => item.id === id) ?? null,
  getTeamDefinition: async (id) => teams.find((item) => item.id === id) ?? null,
};
const runnable = {
  validate: vi.fn(),
  validateMany: async (inputs: readonly unknown[]) => inputs.map((input) => ({ kind: "valid" as const, selection: (input as { selection: { llmModelIdentifier: string; llmConfig: Readonly<Record<string, unknown>> | null } }).selection })),
} as unknown as RunModelSelectionValidator;
const launch = { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "gpt", llmConfig: null, autoExecuteTools: false, workspaceRootPath: "/work" };

const HOST = "pm-run";
const CHILD = "reviewer-copy-run";

const treeOf = (host: { address: string; agentDefinitionId: string }): StandaloneRunAgent =>
  ({ address: host.address as never, agentRunId: HOST, agentDefinitionId: host.agentDefinitionId });
const pmTree = () => treeOf({ address: "/project_task_manager", agentDefinitionId: "pm" });

describe("Agent-root catalog port per viewer (REQ-001..REQ-003)", () => {
  const admission = createCollaboratorAdmission(catalog, runnable, { getRuntimeAvailability: async runtimeKind => ({ runtimeKind, enabled: true, reason: null }) }, NO_MODEL_ROUTING, { read: async () => null });
  const policy = admission.policy;

  it("the host never offers, resolves or lists itself (preserved host view)", async () => {
    const hostView = standaloneRootCollaboratorPortFor(pmTree(), launch, HOST, NOTHING_REACHED);
    expect(hostView.ownDefinition()).toEqual({ kind: "agent", definitionId: "pm" });
    expect((await policy.listCandidates(hostView)).candidates.map((candidate) => candidate.definitionId))
      .toEqual(["reviewer", "lead", "designer", "product"]);
    await expect(admission.resolveMentions(hostView, [{ kind: "agent", definitionId: "pm" }], { relation: () => "other", ownTeam: null }))
      .resolves.toMatchObject({ admitted: false, collaboratorName: "Project Task Manager", message: "Project Task Manager is this run's own definition." });
    expect((await policy.listEligible(hostView)).map((entry) => entry.address))
      .toEqual(["/code_reviewer", "/lead", "/designer", "/product_team"]);
  });

  it("every other agent of the run is offered the host, resolves it as the run agent at its host address and lists it", async () => {
    const childView = standaloneRootCollaboratorPortFor(pmTree(), launch, CHILD, NOTHING_REACHED);
    expect(childView.ownDefinition()).toBeNull();
    expect((await policy.listCandidates(childView)).candidates.map((candidate) => candidate.definitionId))
      .toEqual(["pm", "reviewer", "lead", "designer", "product"]);
    await expect(admission.resolveMentions(childView, [{ kind: "agent", definitionId: "pm" }, { kind: "agent_team", definitionId: "product" }], { relation: () => "other", ownTeam: null }))
      .resolves.toEqual({ admitted: true, launchNotes: [], collaborators: [
        { name: "Project Task Manager", kind: "agent", address: "/project_task_manager", presence: "run_agent" },
        { name: "Product Team", kind: "agent_team", address: "/product_team", presence: "not_in_run" },
      ] });
    expect(await policy.listEligible(childView)).toEqual([
      { name: "Project Task Manager", kind: "agent", address: "/project_task_manager", description: "Project Task Manager description" },
      { name: "Code Reviewer", kind: "agent", address: "/code_reviewer", description: "Code Reviewer description" },
      { name: "Lead", kind: "agent", address: "/lead", description: "Lead description" },
      { name: "Designer", kind: "agent", address: "/designer", description: "Designer description" },
      { name: "Product Team", kind: "agent_team", address: "/product_team", description: "Product Team description" },
    ]);
  });

  it("the host is never a second instance: not admissible, not a catalog address, so catalog copies refuse it (AC-009)", async () => {
    const childView = standaloneRootCollaboratorPortFor(pmTree(), launch, CHILD, NOTHING_REACHED);
    await expect(policy.requireAdmissible(childView, { kind: "agent", definitionId: "pm" }))
      .rejects.toMatchObject({ code: "COLLABORATOR_MENTION_UNAVAILABLE", message: "Project Task Manager is already in this run." });
    await expect(admission.catalogDefinitionAt(childView, "/project_task_manager")).resolves.toBeNull();
    await expect(admission.catalogTaskSource(childView, { choice: null, work: { text: "work", task: { taskId: null, taskKey: null, projectId: null, title: "work" } }, address: "/project_task_manager", senderRunId: CHILD })).resolves.toBeNull();
  });

  it("catalog addresses of every other definition are the same for the host and for other agents (A-03, AR-001 normal case)", async () => {
    // Normal case: the host address segment is the slug of the host definition's name.
    const hostMap = await policy.catalogAddressMap(standaloneRootCollaboratorPortFor(pmTree(), launch, HOST, NOTHING_REACHED));
    const childMap = await policy.catalogAddressMap(standaloneRootCollaboratorPortFor(pmTree(), launch, CHILD, NOTHING_REACHED));
    for (const ref of [
      { kind: "agent" as const, definitionId: "reviewer" }, { kind: "agent" as const, definitionId: "lead" },
      { kind: "agent" as const, definitionId: "designer" }, { kind: "agent_team" as const, definitionId: "product" },
    ]) expect(childMap.addressFor(ref)).toBe(hostMap.addressFor(ref));
    expect(childMap.definitionFor("/code_reviewer")).toEqual(hostMap.definitionFor("/code_reviewer"));
  });

  it("the run agent is the only in-run placement of its definition for every other viewer", async () => {
    const run = createCollaboratorAdmission(catalog, runnable, { getRuntimeAvailability: async runtimeKind => ({ runtimeKind, enabled: true, reason: null }) }, NO_MODEL_ROUTING, { read: async () => null });
    const childView = standaloneRootCollaboratorPortFor(treeOf({ address: "/lead", agentDefinitionId: "lead" }), launch, "designer-run-3", NOTHING_REACHED);
    await expect(run.resolveMentions(childView, [{ kind: "agent", definitionId: "lead" }, { kind: "agent_team", definitionId: "product" }], { relation: () => "other", ownTeam: null }))
      .resolves.toEqual({ admitted: true, launchNotes: [], collaborators: [
        { name: "Lead", kind: "agent", address: "/lead", presence: "run_agent" },
        { name: "Product Team", kind: "agent_team", address: "/product_team", presence: "not_in_run" },
      ] });
  });
});
