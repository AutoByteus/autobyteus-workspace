/**
 * autobyteus-696 (SR-080 under CM-3): a delegated run's row is listed in the view of its tree's top, and a top that is an Org's
 * unit run is listed in that Org's view. The delegation index's `topOf` is kept as it is; only the listed top maps a unit.
 */
import { describe, expect, it, vi } from "vitest";
import { listedTopRunOf } from "../../../../src/agent-collaboration/delegation/listed-top-run.js";
import {
  createAgentOrgRootExecutionIdentity, createAgentRootExecutionIdentity, createTeamRootExecutionIdentity, type RootExecutionIdentity,
} from "../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { assertAgentTeamAddress } from "../../../../src/agent-collaboration/domain/agent-team-address.js";

const key = (run: RootExecutionIdentity) => `${run.rootSubjectKind}:${run.rootRunId}`;
/** A delegation tree (run → its top) and the Org units (unit run → its Org run). */
const listedTop = (tops: Record<string, RootExecutionIdentity>, units: Record<string, string>) => {
  const containedInOf = vi.fn(async (run: RootExecutionIdentity) => {
    if (run.rootSubjectKind === "agent_org") return null;
    const orgRunId = units[key(run)];
    return orgRunId ? { orgRunId, address: assertAgentTeamAddress("/unit") } : null;
  });
  return { resolve: listedTopRunOf({ topOf: (run) => tops[key(run)] ?? run }, { containedInOf }), containedInOf };
};

const managerUnit = createAgentRootExecutionIdentity("manager-unit");
const crewUnit = createTeamRootExecutionIdentity("crew-unit");
const worker = createAgentRootExecutionIdentity("worker");
const teamWorker = createTeamRootExecutionIdentity("team-worker");
const deepWorker = createAgentRootExecutionIdentity("deep-worker");
const org = createAgentOrgRootExecutionIdentity("org-1");

describe("listedTopRunOf (autobyteus-696)", () => {
  it("a worker an Org's agent unit delegated is listed in the Org's view", async () => {
    const { resolve } = listedTop({ [key(worker)]: managerUnit }, { [key(managerUnit)]: "org-1" });
    expect(await resolve(worker)).toEqual(org);
  });

  it("so is one its Team unit delegated, and one at any depth below a unit", async () => {
    const { resolve } = listedTop({ [key(teamWorker)]: crewUnit, [key(deepWorker)]: crewUnit }, { [key(crewUnit)]: "org-1" });
    expect(await resolve(teamWorker)).toEqual(org);
    expect(await resolve(deepWorker)).toEqual(org);
  });

  it("an Agent or Team delegator's top is unchanged", async () => {
    const agentTop = createAgentRootExecutionIdentity("standalone");
    const teamTop = createTeamRootExecutionIdentity("team-root");
    const { resolve } = listedTop({ [key(worker)]: agentTop, [key(teamWorker)]: teamTop }, {});
    expect(await resolve(worker)).toEqual(agentTop);
    expect(await resolve(teamWorker)).toEqual(teamTop);
  });

  it("an Org run's own top stays the Org run", async () => {
    const { resolve } = listedTop({}, {});
    expect(await resolve(org)).toEqual(org);
  });
});
