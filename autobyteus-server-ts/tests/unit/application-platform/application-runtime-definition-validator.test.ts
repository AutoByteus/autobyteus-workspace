import { describe, expect, it, vi } from "vitest";
import { AgentDefinition } from "../../../src/agent-definition/domain/models.js";
import { AgentTeamDefinition, TeamMember } from "../../../src/agent-team-definition/domain/agent-team-definition.js";
import { ApplicationRuntimeDefinitionValidator } from "../../../src/application-platform/runtime/application-runtime-definition-validator.js";

/** autobyteus-965: an application's Team may name only tools that are registered or that the application declares. */
const validate = async (teamToolNames: string[]) => {
  const team = new AgentTeamDefinition({
    id: "team-1", name: "Team", description: "d", instructions: "i", coordinatorMemberName: "lead", toolNames: teamToolNames,
    nodes: [new TeamMember({ memberName: "lead", ref: "agent-1", refScope: "shared" })],
  });
  const validator = new ApplicationRuntimeDefinitionValidator({
    agentDefinitionService: {
      getAgentDefinitionById: vi.fn(async () => new AgentDefinition({ id: "agent-1", name: "Lead", description: "d", instructions: "i" })),
    } as never,
    agentTeamDefinitionService: { getDefinitionById: vi.fn(async () => team) } as never,
    skillService: { resolveConfiguredSkillsForAgent: () => [] },
    toolRegistry: { getToolDefinition: (name: string) => (name === "read_file" ? {} as never : undefined) },
    applicationAgentToolCatalog: {
      getDeclarationSnapshot: (applicationId: string, name: string) => (applicationId === "app-a" && name === "read_application_state" ? {} : null),
    } as never,
  });
  const diagnostics: string[] = [];
  await validator.validateResource("app-a", "AGENT_TEAM", "team-1", "app-a/slot", diagnostics);
  return diagnostics;
};

describe("ApplicationRuntimeDefinitionValidator: a Team's tools", () => {
  it("accepts registered tools and the application's own tools", async () => {
    await expect(validate(["read_file", "read_application_state"])).resolves.toEqual([]);
  });

  it("reports a Team tool that is neither, once, against the Team", async () => {
    await expect(validate(["read_file", "removed_tool"])).resolves.toEqual(["app-a/slot: tool 'removed_tool' is not registered"]);
  });
});
