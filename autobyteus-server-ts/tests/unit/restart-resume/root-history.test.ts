/**
 * The runs as the history has them (autobyteus-448 REQ-005, autobyteus-959 REQ-005): a root's stored state from its
 * history list, and the Agent and Team runs that are present, loaded or not, with the units of each present Org from its
 * file. The three history lists and the Org containers are doubles.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { RootHistory } from "../../../src/restart-resume/root-history.js";
import type { RootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";

type Row = Readonly<{ terminatedAt?: string | null; archivedAt?: string | null }>;

const STOPPED: Row = { terminatedAt: "2026-12-01T00:00:00.000Z" };
const ARCHIVED: Row = { archivedAt: "2026-12-01T00:00:00.000Z" };
const keyOf = (root: RootExecutionIdentity) => `${root.rootSubjectKind}:${root.rootRunId}`;
const agentRoot = (rootRunId: string): RootExecutionIdentity => ({ rootSubjectKind: "agent", rootRunId });
const teamRoot = (rootRunId: string): RootExecutionIdentity => ({ rootSubjectKind: "agent_team", rootRunId });
const orgRoot = (rootRunId: string): RootExecutionIdentity => ({ rootSubjectKind: "agent_org", rootRunId });

/** A deleted run has no row. `units`: per Org, the placements its file has; `unreadable`: Orgs whose file cannot be read. */
const historyOf = (input: {
  agents?: Record<string, Row>; teams?: Record<string, Row>; orgs?: Record<string, Row>;
  units?: Record<string, RootExecutionIdentity[]>; unreadable?: string[];
}) => {
  const catalog = (rows: Record<string, Row> = {}, idField: string) => ({
    listCatalogRows: async () => Object.entries(rows).map(([id, row]) => ({ [idField]: id, ...row })) as never,
    getCatalogRow: async (id: string) => (rows[id] ? { [idField]: id, ...rows[id] } : null) as never,
  });
  const agents = catalog(input.agents, "runId");
  const teams = catalog(input.teams, "teamRunId");
  const placementsOf = vi.fn(async (orgRunId: string) => {
    if (input.unreadable?.includes(orgRunId)) throw new Error("container file unreadable");
    return (input.units?.[orgRunId] ?? []).map((run) => ({ run })) as never;
  });
  const history = new RootHistory({ agents: () => agents, teams: () => teams, orgs: catalog(input.orgs, "orgRunId"), containers: { placementsOf } });
  return { history, placementsOf };
};

afterEach(() => { vi.restoreAllMocks(); });

describe("RootHistory", () => {
  it("answers each kind of root from its own list: present, stopped, archived, or gone when it has no row", async () => {
    const { history } = historyOf({
      agents: { solo: {}, "stopped-agent": STOPPED },
      teams: { crew: {}, "archived-team": ARCHIVED },
      orgs: { org: {}, "stopped-org": { ...STOPPED, ...ARCHIVED } },
    });

    await expect(Promise.all([agentRoot("solo"), agentRoot("stopped-agent"), teamRoot("crew"), teamRoot("archived-team"),
      orgRoot("org"), orgRoot("stopped-org"), agentRoot("deleted"), teamRoot("solo")].map((root) => history.stateOf(root))))
      .resolves.toEqual(["present", "terminated", "present", "archived", "present", "terminated", "gone", "gone"]);
  });

  it("lists the present Agent and Team runs and the units of present Orgs, each once, and no Org itself", async () => {
    const { history, placementsOf } = historyOf({
      agents: { solo: {}, "stopped-agent": STOPPED, "archived-agent": ARCHIVED },
      teams: { crew: {}, "stopped-team": STOPPED },
      orgs: { org: {}, "stopped-org": STOPPED, "archived-org": ARCHIVED },
      // A Team unit answers several addresses: its coordinator's and each member's.
      units: { org: [agentRoot("unit-agent"), teamRoot("unit-team"), teamRoot("unit-team")], "stopped-org": [agentRoot("of-a-stopped-org")] },
    });

    expect((await history.present()).map(keyOf))
      .toEqual(["agent:solo", "agent_team:crew", "agent:unit-agent", "agent_team:unit-team"]);
    expect(placementsOf.mock.calls).toEqual([["org"]]);
  });

  it("logs an Org whose file cannot be read and leaves its units out; the others stay", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const { history } = historyOf({
      agents: { solo: {} }, orgs: { broken: {}, org: {} }, units: { org: [agentRoot("unit-agent")] }, unreadable: ["broken"],
    });

    expect((await history.present()).map(keyOf)).toEqual(["agent:solo", "agent:unit-agent"]);
    expect(warn).toHaveBeenCalledExactlyOnceWith("Run history: the units of agent_org 'broken' could not be read: Error: container file unreadable");
  });
});
