import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";
import "reflect-metadata";
import { buildSchema, Query, Resolver } from "type-graphql";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mockTeamRunService = vi.hoisted(() => ({
  createTeamRun: vi.fn(),
  terminateTeamRun: vi.fn(),
  stopTeamRunMember: vi.fn(),
}));
const mockRunModelConfigService = vi.hoisted(() => ({
  updateTeamRunSelections: vi.fn(),
}));

vi.mock(
  "../../../../../../src/api/graphql/studio-application-api-services.js",
  () => ({
    getStudioTeamRunService: () => mockTeamRunService,
    getStudioRunModelConfigService: () => mockRunModelConfigService,
  }),
);

import { AgentTeamRunResolver } from "../../../../../../src/api/graphql/types/agent-team-run.js";
import { RunOwnedByApplicationError } from "../../../../../../src/runtime-management/domain/application-owned-run.js";

@Resolver()
class TestQueryResolver {
  @Query(() => Boolean)
  testQuery(): boolean { return true; }
}

describe("AgentTeamRunResolver", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockTeamRunService.createTeamRun.mockReset();
    mockTeamRunService.terminateTeamRun.mockReset();
    mockTeamRunService.stopTeamRunMember.mockReset();
    mockRunModelConfigService.updateTeamRunSelections.mockReset();
  });

  it("routes live or stopped model-config updates through the owner-aware Studio service", async () => {
    mockRunModelConfigService.updateTeamRunSelections.mockResolvedValue({
      success: false,
      outcome: "RUN_ACTIVE",
      message: "locked",
      isActive: true,
      editability: { editable: false, reason: "RUN_ACTIVE" },
      canonical: null,
      fieldErrors: [],
    });
    const resolver = new AgentTeamRunResolver();
    const input = {
      teamRunId: "team-run-1",
      selectionPatches: [{ scopeKind: "CONFIGURED_TEAM" as const, scopeAddress: "/", runtimeKind: RuntimeKind.AUTOBYTEUS, llmModelIdentifier: "model", llmConfig: null }],
    };

    await expect(resolver.updateTeamRunSelections(input))
      .resolves.toMatchObject({ outcome: "RUN_ACTIVE", canonicalExecutionTree: null });
    expect(mockRunModelConfigService.updateTeamRunSelections).toHaveBeenCalledWith({ ...input, mayStop: "none", launchSource: { origin: "settings", fallbacks: [] } });
  });

  it("autobyteus-729 REQ-002: stopTeamRunMember gives the node's answer: stopped, its refusal with code, an application's run refused", async () => {
    const resolver = new AgentTeamRunResolver();
    mockTeamRunService.stopTeamRunMember.mockResolvedValueOnce({ accepted: true });
    await expect(resolver.stopTeamRunMember("team-run-1", "member-1")).resolves.toEqual({ success: true, message: "Stopped.", code: null });
    expect(mockTeamRunService.stopTeamRunMember).toHaveBeenCalledWith("team-run-1", "member-1");
    mockTeamRunService.stopTeamRunMember.mockResolvedValueOnce({ accepted: false, code: "RUN_NOT_ACTIVE", message: "its team is not running" });
    await expect(resolver.stopTeamRunMember("team-run-1", "member-1"))
      .resolves.toEqual({ success: false, message: "its team is not running", code: "RUN_NOT_ACTIVE" });
    mockTeamRunService.stopTeamRunMember.mockRejectedValueOnce(new RunOwnedByApplicationError("team-run-1", "it belongs to an application's team"));
    await expect(resolver.stopTeamRunMember("team-run-1", "member-1"))
      .resolves.toEqual({ success: false, message: "it belongs to an application's team", code: "RUN_OWNED_BY_APPLICATION" });
  });

  it("requires runtimeKind on every full-hierarchy Team and Agent input", async () => {
    const schema = await buildSchema({
      resolvers: [AgentTeamRunResolver, TestQueryResolver],
      validate: false,
    });

    for (const inputTypeName of ["TeamScopeLaunchConfigInput", "TeamMemberConfigInput"]) {
      const inputType = schema.getType(inputTypeName);
      expect(inputType && "getFields" in inputType
        ? inputType.getFields().runtimeKind?.type.toString()
        : null).toBe("String!");
    }
  });
});
