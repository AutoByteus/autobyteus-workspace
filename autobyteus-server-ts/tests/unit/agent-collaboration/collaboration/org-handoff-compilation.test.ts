import { describe, expect, it } from "vitest";
import { CollaborationHandoffCompiler } from "../../../../src/agent-collaboration/definition/collaboration-handoff-compiler.js";
import type { ResolvedAgentOrgDefinition } from "../../../../src/agent-collaboration/definition/resolved-collaboration-topology.js";
import { AgentOrgDefinition } from "../../../../src/agent-org-definition/domain/agent-org-definition.js";

const orgWithRules = (rules: readonly string[]): ResolvedAgentOrgDefinition => {
  const definition = new AgentOrgDefinition({
    id: "delivery",
    name: "Delivery",
    description: "",
    instructions: "",
    members: [
      { memberName: "designer", ref: "designer-def", refType: "agent", refScope: "shared" },
      { memberName: "engineer", ref: "engineer-def", refType: "agent", refScope: "shared" },
    ],
    handoffs: [{ from: "/designer", to: "/engineer", rules }],
  });
  return {
    definition,
    definitionId: "delivery",
    members: definition.members.map(({ memberName, ref }) => ({
      kind: "agent",
      memberName,
      agentDefinitionId: ref,
      absolutePath: [memberName],
    })),
  };
};

describe("CollaborationHandoffCompiler.compileOrg", () => {
  it("compiles an Org handoff between two agents", () => {
    const org = orgWithRules(["When the design is done."]);

    expect(new CollaborationHandoffCompiler().compileOrg(org)).toEqual([
      { from: "/designer", to: "/engineer", rules: ["When the design is done."] },
    ]);
  });

  it("names the Org and the handoff when its rules are empty", () => {
    const org = orgWithRules([]);

    expect(() => new CollaborationHandoffCompiler().compileOrg(org)).toThrow(
      expect.objectContaining({
        code: "COLLABORATION_HANDOFF_RULE_INVALID",
        message: "AgentOrg 'Delivery' handoffs[0].rules must be non-empty.",
      }),
    );
  });
});
