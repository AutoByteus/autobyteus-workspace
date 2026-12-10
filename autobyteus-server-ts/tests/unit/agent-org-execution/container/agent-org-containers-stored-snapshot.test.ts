import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RunViewStream } from "../../../../src/agent-collaboration/delegation/run-view-stream.js";
import type { AgentOrgRunEvent } from "../../../../src/agent-org-execution/domain/agent-org-run-event.js";
import { AgentOrgContainers } from "../../../../src/agent-org-execution/container/agent-org-containers.js";
import { projectAgentOrgExecutionSnapshot } from "../../../../src/services/agent-streaming/agent-org-execution-view-projector.js";
import { validateAgentOrgContainerPayload } from "../../../../src/run-history/store/agent-org-container-file-schema.js";
import { validateTeamRunExecutionTreePayload } from "../../../../src/run-history/store/team-run-execution-tree-schema.js";
import type { AgentRunMetadata } from "../../../../src/run-history/store/agent-run-metadata-types.js";

/**
 * autobyteus-654 L9 (the phone probe's MSP-17, -58, -65, -82, -87): a stopped Org's inspection is its stored container
 * composed with its units' stored files. Its view must carry no statuses (the view contract allows them for a live Org's
 * own agents only), else the server's own parse refuses it ("AgentOrg status identity mismatch.") and no window can open
 * a stopped Org. The Org of the storage contract fixtures: two Team units and a direct agent, none live.
 */
const fixture = (name: string) => JSON.parse(fs.readFileSync(path.resolve(__dirname, "../../../fixtures/org-container-contract", name), "utf8"));
const file = validateAgentOrgContainerPayload(fixture("container-file.json"), "sdd_org_1");
const setTree = validateTeamRunExecutionTreePayload(fixture("team-unit-tree.json"), "set_team_1");
const raw = fixture("team-unit-tree.json");
const pdpTree = validateTeamRunExecutionTreePayload({ ...raw, handoffs: [], containedIn: { orgRunId: "sdd_org_1", address: "/product_design_prototyping_team" },
  rootTeam: { ...raw.rootTeam, teamRunId: "pdp_team_1", teamDefinitionId: "product-design-prototyping-team", coordinatorAddress: "/product_prototyper",
    members: [{ ...raw.rootTeam.members[0], address: "/product_prototyper", agentRunId: "product_prototyper_1" }] } }, "pdp_team_1");
const concierge = fixture("agent-unit-metadata.json") as AgentRunMetadata;

describe("AgentOrgContainers.storedSnapshot", () => {
  it("a stopped Org's view: its tree with its agents, no statuses; it projects and parses as the inspection does", async () => {
    const containers = new AgentOrgContainers({
      manager: { readStored: async () => file, getLive: () => null } as never,
      streams: { streamOf: () => new RunViewStream<AgentOrgRunEvent>({ isMessageEvent: (event) => event.kind === "communication" }) } as never,
      unitViews: {
        live: () => null,
        stored: async (unit) => unit.kind === "agent" ? { kind: "agent", metadata: concierge }
          : { kind: "agent_team", tree: unit.runId === "pdp_team_1" ? pdpTree : setTree },
        // No run directory: these cases read no failed turn (autobyteus-83).
        memoryDirOf: (unit, agentRunId) => `/no-such-run-directory/${unit.runId}/${agentRunId}`,
        onLivenessChanged: () => () => undefined,
      },
      roots: {} as never,
      directory: { bindLiveContainers: () => undefined } as never,
    });
    const snapshot = await containers.storedSnapshot("sdd_org_1");
    expect(snapshot!.tree.rootOrg.members.length).toBeGreaterThan(0);
    expect(snapshot!.statuses).toEqual([]);
    const view = projectAgentOrgExecutionSnapshot({ orgRunId: "sdd_org_1", isActive: false, snapshot: snapshot!, baseChangeSequence: 0,
      liveSequenceId: null, lastMessageChangeSequence: null });
    if (view.root_subject_kind !== "agent_org") throw new Error("expected an Org view");
    expect(view.root_org.is_active).toBe(false);
    expect(view.root_org.agent_statuses).toEqual([]);
  });
});
