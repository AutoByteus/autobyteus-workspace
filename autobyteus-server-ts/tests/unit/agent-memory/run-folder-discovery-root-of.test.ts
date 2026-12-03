import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RunFolderDiscovery } from "../../../src/agent-memory/services/run-folder-discovery.js";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { AgentRunMetadataStore } from "../../../src/run-history/store/agent-run-metadata-store.js";
import { TeamRunExecutionTreeStore } from "../../../src/run-history/store/team-run-execution-tree-store.js";
import { TeamCommunicationStore } from "../../../src/services/team-communication/team-communication-store.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { testAgentNode, testExecutionTree } from "../../fixtures/current-team-run-fixtures.js";
import { writeStoredOrgContainer } from "../../helpers/stored-org-container.js";

/**
 * autobyteus-703 REQ-004 / AC-006: discovery reports a run folder the same way whether the catalog finds it by the full
 * pass (`findRuns()`) or by a refresh of the root its journal change maps to (`findRunsOfRoot(rootOf(folder))`). Real
 * stores on a test memory folder: an agent run, a delegated run, a Team member, an Org's direct-agent unit and Team
 * unit's member (Org active and archived), an Org whose container is damaged, and an Org that is not admitted.
 */

const TRACE = `${JSON.stringify({ id: "rt_1", trace_type: "user", content: "hello" })}\n`;

let memoryDir: string;
beforeEach(async () => {
  memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "discovery-root-of-"));
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(async () => {
  vi.restoreAllMocks();
  await fs.rm(memoryDir, { recursive: true, force: true });
});

const trace = async (folder: string): Promise<string> => {
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, "raw_traces_active.jsonl"), TRACE);
  return path.resolve(folder);
};

const agentRun = async (runId: string, extra: Record<string, unknown> = {}): Promise<string> => {
  const layout = new AgentMemoryLayout(memoryDir);
  await new AgentRunMetadataStore(memoryDir).writeMetadata(runId, { runId, agentDefinitionId: `${runId}-def`, workspaceRootPath: "/workspace",
    memoryDir: layout.getStandaloneRunDirPath(runId), llmModelIdentifier: "test-model", llmConfig: null, autoExecuteTools: true,
    runtimeKind: RuntimeKind.AUTOBYTEUS, platformAgentRunId: null, ...extra } as never);
  return trace(layout.getStandaloneRunDirPath(runId));
};

const team = async (teamRunId: string, memberRunId: string): Promise<string> => {
  const dir = new AgentMemoryLayout(memoryDir).getTeamDirPath({ rootTeamRunId: teamRunId, ancestorTeamRunIds: [] });
  await fs.mkdir(dir, { recursive: true });
  await new TeamRunExecutionTreeStore().write(dir, testExecutionTree({ rootTeamRunId: teamRunId, coordinatorAddress: "/lead",
    children: [testAgentNode("/lead", { agentRunId: memberRunId })] }));
  await new TeamCommunicationStore().write(dir, { schemaVersion: 1, rootTeamRunId: teamRunId, messages: [] });
  return trace(path.join(dir, memberRunId));
};

/** An Org container with a direct agent unit and a Team unit (one member); returns both run folders. */
const org = async (orgRunId: string): Promise<{ direct: string; teamMember: string; container: string }> => {
  await writeStoredOrgContainer(memoryDir, { orgRunId, units: [
    { kind: "agent", address: "/analyst", runId: `${orgRunId}-analyst` },
    { kind: "agent_team", address: "/crew", runId: `${orgRunId}-crew`, coordinatorAddress: "/lead", members: [{ address: "/lead", agentRunId: `${orgRunId}-lead` }] },
  ] });
  const layout = new AgentMemoryLayout(memoryDir);
  return {
    direct: await trace(layout.getStandaloneRunDirPath(`${orgRunId}-analyst`)),
    teamMember: await trace(path.join(layout.getTeamDirPath({ rootTeamRunId: `${orgRunId}-crew`, ancestorTeamRunIds: [] }), `${orgRunId}-lead`)),
    container: path.join(layout.getOrgDirPath(orgRunId), "agent_org_run_execution_tree.json"),
  };
};

describe("RunFolderDiscovery.rootOf (autobyteus-703 REQ-004)", () => {
  it("a refresh of the root a folder's journal change maps to reports that folder exactly as the full pass does", async () => {
    const folders: Record<string, string> = {
      "an agent run": await agentRun("plain_run"),
      "a delegated run": await agentRun("delegated_run", { delegatedFrom: { delegatingRun: { kind: "agent", runId: "plain_run" }, delegatorAgentRunId: "plain_run" } }),
      "a Team member": await team("team_run", "team_member"),
    };
    const active = await org("org_active");
    folders["an active Org's direct-agent unit"] = active.direct;
    folders["an active Org's Team unit member"] = active.teamMember;
    const archived = await org("org_archived");
    const container = JSON.parse(await fs.readFile(archived.container, "utf8"));
    await fs.writeFile(archived.container, JSON.stringify({ ...container, archivedAt: "2026-11-30T00:00:00.000Z" }));
    folders["an archived Org's direct-agent unit"] = archived.direct;
    folders["an archived Org's Team unit member"] = archived.teamMember;
    const damaged = await org("org_damaged");
    const damagedText = await fs.readFile(damaged.container, "utf8");
    await fs.writeFile(damaged.container, damagedText.slice(0, Math.floor(damagedText.length / 2)));
    folders["a damaged Org's direct-agent unit"] = damaged.direct;
    folders["a damaged Org's Team unit member"] = damaged.teamMember;
    const unadmitted = await org("org_unadmitted");
    // Retired Team authority inside the Org's folder: the readiness index does not admit the Org (its container is readable).
    await fs.writeFile(path.join(path.dirname(unadmitted.container), "team_run_execution_tree.json"), "{}");
    folders["an unadmitted Org's direct-agent unit"] = unadmitted.direct;
    folders["an unadmitted Org's Team unit member"] = unadmitted.teamMember;

    const full = await new RunFolderDiscovery(memoryDir).findRuns();
    const fullOf = (folder: string) => full.find((run) => run.memoryDir === folder);
    // The admitted Orgs' units are their Org's members in the full pass (Org members first); the others are not.
    expect(fullOf(active.direct)).toMatchObject({ agentName: "analyst", subject: { kind: "ORG_MEMBER", orgRunId: "org_active" } });
    expect(fullOf(archived.teamMember)).toMatchObject({ subject: { kind: "ORG_MEMBER", orgRunId: "org_archived" } });
    expect(fullOf(damaged.direct)).toMatchObject({ subject: { kind: "AGENT" }, root: { rootSubjectKind: "agent" } });

    for (const [label, folder] of Object.entries(folders)) {
      const discovery = new RunFolderDiscovery(memoryDir);
      const root = await discovery.rootOf(folder);
      expect(root, label).not.toBeNull();
      const scoped = (await discovery.findRunsOfRoot(root!)).find((run) => run.memoryDir === folder);
      expect(scoped, `${label}: the refresh of ${root!.rootSubjectKind}:${root!.rootRunId} finds the folder`).toBeDefined();
      expect(scoped, `${label}: the same record as the full pass`).toEqual(fullOf(folder));
    }
  });

  it("leaves a folder to its family root when a record it reads for the Org fails, as the full pass's guarded sources do", async () => {
    const folder = await trace(new AgentMemoryLayout(memoryDir).getStandaloneRunDirPath("unit_run"));
    const discovery = new RunFolderDiscovery(memoryDir, {
      agentMetadata: { readMetadataState: async () => ({ kind: "present", metadata: { containedIn: { orgRunId: "org_x", address: "/a" } } }) as never },
      orgLocations: { listAgents: async () => { throw new Error("the Org's tree cannot be read"); } },
    });
    expect(await discovery.rootOf(folder)).toEqual({ rootSubjectKind: "agent", rootRunId: "unit_run" });
  });
});
