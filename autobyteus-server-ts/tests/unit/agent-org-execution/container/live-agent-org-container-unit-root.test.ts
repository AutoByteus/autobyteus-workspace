import { describe, expect, it, vi } from "vitest";
import { LiveAgentOrgContainer } from "../../../../src/agent-org-execution/container/live-agent-org-container.js";

/**
 * autobyteus-83 SR-014: the Org container is the one owner of "the root of the unit that holds this agent, restored when asked".
 * A command (a message restores a unit that is not live, DEC-006; an interrupt or an approval does not), an `@` mention and the
 * user's Continue on a failed turn all take the unit's root from `unitRootOf`; nothing else looks the unit up.
 */
const ORG = "org_1";
const agentUnit = { run: { rootSubjectKind: "agent" as const, rootRunId: "concierge_1" }, orgAddress: "/concierge" };
const teamUnit = { run: { rootSubjectKind: "agent_team" as const, rootRunId: "team_1" }, orgAddress: "/team" };

const containerOver = (units: Readonly<Record<string, typeof agentUnit | typeof teamUnit>>, live: Readonly<{ agent?: unknown; team?: unknown }> = {}) => {
  const agentRoot = live.agent ?? { agentRunId: "concierge_1", activeAgentRun: () => null, postAgentUserMessage: vi.fn() };
  const teamRoot = live.team ?? { executeAgentCommand: vi.fn(async () => ({ accepted: true })), resolveCollaboratorMentions: vi.fn() };
  const restored = new Set<string>();
  const roots = {
    agent: vi.fn(async (id: string, restore: boolean) => { if (restore) restored.add(id); return restored.has(id) || live.agent ? agentRoot : null; }),
    team: vi.fn(async (id: string, restore: boolean) => { if (restore) restored.add(id); return restored.has(id) || live.team ? teamRoot : null; }),
  };
  const unitOfAgent = vi.fn(async (_orgRunId: string, agentRunId: string) => units[agentRunId] ?? null);
  const container = new LiveAgentOrgContainer({ container: { orgRunId: ORG } as never, composition: {} as never, stream: {} as never,
    directory: { unitOfAgent } as never, roots: roots as never });
  return { container, roots, unitOfAgent, agentRoot, teamRoot };
};

describe("LiveAgentOrgContainer.unitRootOf", () => {
  it("an agent unit's own root and a Team unit's root, each as its kind, from the unit that holds the agent", async () => {
    const { container, agentRoot, teamRoot, unitOfAgent } = containerOver({ concierge_1: agentUnit, member_1: teamUnit }, { agent: {}, team: {} });
    expect(await container.unitRootOf("concierge_1", { restore: false })).toEqual({ kind: "agent", root: agentRoot });
    expect(await container.unitRootOf("member_1", { restore: false })).toEqual({ kind: "agent_team", root: teamRoot });
    expect(unitOfAgent).toHaveBeenCalledWith(ORG, "member_1");
  });

  it("`restore` is the caller's: a stopped unit is restored when asked, and is none when not", async () => {
    const { container, roots, agentRoot } = containerOver({ concierge_1: agentUnit });
    expect(await container.unitRootOf("concierge_1", { restore: false })).toBeNull();
    expect(roots.agent).toHaveBeenLastCalledWith("concierge_1", false);
    expect(await container.unitRootOf("concierge_1", { restore: true })).toEqual({ kind: "agent", root: agentRoot });
    expect(roots.agent).toHaveBeenLastCalledWith("concierge_1", true);
    expect(roots.team).not.toHaveBeenCalled();
  });

  it("a Team unit that cannot be restored, and an agent no unit of the Org holds, are none (no root is asked for the second)", async () => {
    const { container, roots } = containerOver({ member_1: teamUnit });
    roots.team.mockResolvedValue(null as never);
    expect(await container.unitRootOf("member_1", { restore: true })).toBeNull();
    roots.team.mockClear();
    expect(await container.unitRootOf("outsider_1", { restore: true })).toBeNull();
    expect(roots.team).not.toHaveBeenCalled();
    expect(roots.agent).not.toHaveBeenCalled();
  });

  it("a message restores the unit it goes to; an interrupt or an approval does not, and finds no root of a stopped unit", async () => {
    const { container, roots } = containerOver({ member_1: teamUnit });
    expect((await container.executeAgentCommandWithExecutionKind("member_1", { kind: "interrupt" } as never)).result).toMatchObject({ accepted: false, code: "RUN_NOT_ACTIVE" });
    expect(roots.team).toHaveBeenLastCalledWith("team_1", false);
    expect((await container.executeAgentCommandWithExecutionKind("member_1", { kind: "post_message", message: { content: "hi" } } as never)).executionKind).toBe("agent_team");
    expect(roots.team).toHaveBeenLastCalledWith("team_1", true);
  });

  it("autobyteus-729: an Org's own agent refuses a member stop (Orgs: FU-729-05) and its live run is not touched", async () => {
    const run = { isActive: () => true, interrupt: vi.fn() };
    const { container } = containerOver({ concierge_1: agentUnit }, { agent: { agentRunId: "concierge_1", activeAgentRun: () => run, postAgentUserMessage: vi.fn() } });
    expect((await container.executeAgentCommandWithExecutionKind("concierge_1", { kind: "stop" })).result)
      .toEqual({ accepted: false, code: "MEMBER_STOP_UNSUPPORTED", message: "An Org's agent stops with its Org." });
    expect(run.interrupt).not.toHaveBeenCalled();
  });

  it("an `@` mention from a focused agent asks the unit's root, restored; an agent not in the Org is refused", async () => {
    const { container, roots, teamRoot } = containerOver({ member_1: teamUnit });
    (teamRoot as { resolveCollaboratorMentions: ReturnType<typeof vi.fn> }).resolveCollaboratorMentions.mockResolvedValue({ admitted: true, collaborators: [] });
    expect(await container.resolveCollaboratorMentions({ focusedAgentRunId: "member_1", mentions: [] })).toEqual({ admitted: true, collaborators: [] });
    expect(roots.team).toHaveBeenLastCalledWith("team_1", true);
    expect(await container.resolveCollaboratorMentions({ focusedAgentRunId: "outsider_1", mentions: [] })).toMatchObject({ admitted: false, code: "RUN_NOT_FOUND" });
  });
});
