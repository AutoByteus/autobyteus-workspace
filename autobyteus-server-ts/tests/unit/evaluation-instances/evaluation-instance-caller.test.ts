import { describe, expect, it } from "vitest";
import {
  createAgentOrgRootExecutionIdentity, createTeamRootExecutionIdentity,
} from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { EvaluationInstanceCaller, type InstanceCallerSources } from "../../../src/evaluation-instances/evaluation-instance-caller.js";

/** Which conversation an evaluation instance belongs to, and when it has ended. */

const team = createTeamRootExecutionIdentity("team-1");
const org = createAgentOrgRootExecutionIdentity("org-1");

const caller = (overrides: Partial<InstanceCallerSources> = {}) => new EvaluationInstanceCaller({
  liveRootOf: () => team,
  isApplicationAgent: () => false,
  orgHolding: async () => null,
  isPresent: async () => true,
  ...overrides,
});

describe("the conversation of an evaluation instance", () => {
  it("is the run or Team the calling agent runs in", async () => {
    expect(await caller().rootOf("member")).toEqual(team);
  });

  it("is the Org around it for a unit of an Org", async () => {
    expect(await caller({ orgHolding: async () => org }).rootOf("member")).toEqual(org);
  });

  it("is none for an application's agent, or an agent no live root runs", async () => {
    expect(await caller({ isApplicationAgent: () => true }).rootOf("member")).toBeNull();
    expect(await caller({ liveRootOf: () => null }).rootOf("member")).toBeNull();
  });

  it("has ended when the run history no longer has it as present", async () => {
    expect(await caller().hasEnded(team)).toBe(false);
    expect(await caller({ isPresent: async () => false }).hasEnded(team)).toBe(true);
  });
});
