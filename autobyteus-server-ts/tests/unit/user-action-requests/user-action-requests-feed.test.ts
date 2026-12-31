// autobyteus-1016 DS-002: the list the windows get, over the real delegation tree and Org container directory. A request is
// left out while the Task above it is closed or its agent is taken out, and comes back with it. Invented content only.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DelegationIndex } from "../../../src/agent-collaboration/delegation/delegation-index.js";
import {
  createAgentOrgRootExecutionIdentity,
  createAgentRootExecutionIdentity,
  createTeamRootExecutionIdentity,
  type RootExecutionIdentity,
} from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { TaskRunEntry } from "../../../src/agent-collaboration/execution/task/task-execution-resource-port.js";
import { AgentOrgRunService } from "../../../src/agent-org-execution/services/agent-org-run-service.js";
import { ClosedDelegations } from "../../../src/remote-collaboration/inbound/closed-delegations.js";
import { AgentRunHistoryService } from "../../../src/run-history/services/agent-run-history-service.js";
import { DelegatedWorkGuard } from "../../../src/run-history/services/delegated-work-guard.js";
import { TeamRunHistoryService } from "../../../src/run-history/services/team-run-history-service.js";
import { NO_APPLICATION_RUN_VISIBILITY, NO_PEER_RUNS } from "../../helpers/run-routing-fakes.js";
import { OrgContainerDirectory } from "../../../src/agent-org-execution/container/org-container-directory.js";
import { UserActionRequestsFeed, type UserActionRequestsMessage } from "../../../src/user-action-requests/user-action-requests-feed.js";
import { UserActionRequests } from "../../../src/user-action-requests/user-action-requests.js";
import { readerOfAgents } from "../../helpers/run-agents-reader.js";
import { liveAgentRun, settle } from "./live-agent-run.js";

const ORG = createAgentOrgRootExecutionIdentity("org_1");
const ENG = createTeamRootExecutionIdentity("eng_team");
const OWN_TEAM = createTeamRootExecutionIdentity("own_team");
const writer = createAgentRootExecutionIdentity("writer");

/** One node: an Org with an agent unit and a Team unit, a Team of its own, and a Task the Team unit gave `writer`. */
const node = async (dataDir: string) => {
  const entries: TaskRunEntry[] = [{ taskId: "task_1", role: "assigned", delegatedFrom: { delegatingRun: ENG, delegatorAgentRunId: "lead" },
    run: { agentRunId: "writer" }, entryAgentRunId: "writer", open: true, start: "started", linkedAt: "2026-12-01T00:00:00.000Z", recipientAddress: "/writer" }];
  const members: Record<string, string[]> = { eng_team: ["lead", "tester"], own_team: ["lead_2", "tester_2"] };
  let units = [
    { kind: "agent", address: "/concierge", runId: "concierge", definitionId: "concierge" },
    { kind: "agent_team", address: "/eng", runId: "eng_team", definitionId: "eng" },
  ];
  const containedIn = { orgRunId: "org_1", address: "/eng" };
  const engTree = () => ({ containedIn, rootTeam: { coordinatorAddress: "/lead", formerMembers: [],
    members: members.eng_team!.map((agentRunId) => ({ address: `/${agentRunId}`, agentRunId, agentDefinitionId: agentRunId })) } });
  const containers = new OrgContainerDirectory({
    storedContainer: async () => null,
    teamTree: async (teamRunId) => teamRunId === "eng_team" ? engTree() as never : {} as never,
    agentMetadata: async (runId) => (runId === "concierge" ? { containedIn: { orgRunId: "org_1", address: "/concierge" } } : {}) as never,
  });
  containers.bindLiveContainers((orgRunId) => orgRunId === "org_1" ? { rootOrg: { units, formerUnits: [] } } as never : null);
  containers.bindLiveTeams((teamRunId) => teamRunId === "eng_team" ? engTree() as never : null);
  const tree = new DelegationIndex(() => ({
    taskIdsWithEntries: () => entries.map(entry => entry.taskId),
    entriesOf: taskId => entries.filter(entry => entry.taskId === taskId),
  }),
    readerOfAgents(async (run) => members[run.rootRunId]?.map((agentRunId) => ({ agentRunId, address: `/${agentRunId}`, agentDefinitionId: null })) ?? []), containers);
  tree.build();
  const requests = await UserActionRequests.load(dataDir);
  const closedDelegations = ClosedDelegations.inAppDataDir(dataDir);
  await closedDelegations.load();
  const feed = new UserActionRequestsFeed({ requests, tree, containers, closedDelegations });
  const messages: UserActionRequestsMessage[] = [];
  await feed.start();
  feed.subscribe((message) => messages.push(message));
  const agents = new Map<string, ReturnType<typeof liveAgentRun>>();
  const ask = async (agentRunId: string, root: RootExecutionIdentity | null) => {
    const agent = liveAgentRun(agentRunId, root);
    agents.set(agentRunId, agent);
    requests.runPublished(agent.run);
    await settle();
    await requests.ask(agentRunId, { action: "other", action_name: "Review" });
  };
  /** Who is listed now, and the runs each marks. */
  const listed = () => Object.fromEntries((messages.at(-1)?.payload.requests ?? []).map((request) =>
    [request.agentRunId, [...request.runIds].sort()]));
  const eventually = (expected: Record<string, string[]>) => vi.waitFor(() => expect(listed()).toEqual(expected));
  return { requests, feed, tree, containers, closedDelegations, messages, ask, agents, listed, eventually, members,
    delegate: (parent: string, child: string) => {
      const taskId = `task_${child}`;
      entries.push({ ...entries[0]!, taskId, run: { agentRunId: child }, entryAgentRunId: child, recipientAddress: `/${child}`,
        delegatedFrom: { delegatingRun: createAgentRootExecutionIdentity(parent), delegatorAgentRunId: parent } });
      tree.entriesChanged(taskId);
    },
    setTaskOpen: (open: boolean) => { entries[0] = { ...entries[0]!, open }; tree.entriesChanged("task_1"); },
    takeOutOfOrg: (runId: string) => { const gone = units.find((unit) => unit.runId === runId)!; units = units.filter((unit) => unit !== gone); tree.runPartsChanged(ORG); return () => { units = [...units, gone]; tree.runPartsChanged(ORG); }; },
    partsChanged: (team: RootExecutionIdentity) => tree.runPartsChanged(team) };
};

const ALL = {
  writer: ["eng_team", "lead", "org_1", "writer"],
  lead: ["eng_team", "lead", "org_1"],
  concierge: ["concierge", "org_1"],
};

describe("UserActionRequestsFeed", () => {
  let dataDir: string;
  beforeEach(async () => { dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "user-action-feed-")); });
  afterEach(async () => { vi.restoreAllMocks(); await settle(); await fs.rm(dataDir, { recursive: true, force: true }); });

  const askAll = async (it: Awaited<ReturnType<typeof node>>) => {
    await it.ask("writer", null);
    await it.ask("lead", ENG);
    await it.ask("concierge", null);
    await it.eventually(ALL);
  };

  // DS-008: real services and guard. Only the catalogs and the live run lookup are doubles.
  const history = (n: Awaited<ReturnType<typeof node>>, group: string[] = [], working?: string) => {
    const runsPutAway = vi.fn((runs: readonly RootExecutionIdentity[]) => n.requests.runsPutAway(runs));
    const workGuard = new DelegatedWorkGuard({
      tree: n.tree, runsPutAway, peerRunOf: NO_PEER_RUNS, receivedFiles: { sweep: async () => {} },
      statusOf: run => "agentRunId" in run && run.agentRunId === working ? "running" : "offline",
    });
    const archive = vi.fn(async (_id: string) => ({ success: true, message: "Archived." }));
    const common = { workGuard, tree: n.tree, episodicCatalog: { runDeleted: vi.fn() }, applicationRunVisibility: NO_APPLICATION_RUN_VISIBILITY };
    const agent = new AgentRunHistoryService(dataDir, {
      ...common, waitingRuns: n.feed, agentRunManager: {} as never, metadataStore: {} as never,
      statusProjectionService: { getCatalogListStatusProjection: () => ({ isActive: false }) } as never,
      visibility: { hiddenDefinitionIds: async () => new Set<string>() },
      catalogService: { archiveRun: archive, deleteRun: async () => ({ success: true, message: "Deleted." }),
        listCatalogRows: async () => group.map(runId => ({ runId, workspaceRootPath: dataDir, agentDefinitionId: "manager" })),
      } as never,
    });
    const team = new TeamRunHistoryService(dataDir, {
      ...common, teamRunManager: {} as never, liveProjectionService: {} as never,
      catalogService: { archiveTeamRun: archive } as never, adHocTasks: { deleteAdHocTasksDelegatedFrom: async () => undefined },
    });
    const org = new AgentOrgRunService({
      workGuard, manager: { unitRunsOf: async () => [ENG, createAgentRootExecutionIdentity("concierge")] },
      history: { archiveStored: archive },
    } as never);
    return { agent, team, org, archive, runsPutAway };
  };

  it("keeps a stopped agent's request but removes it from both subscribed windows and disk on archive", async () => {
    const n = await node(dataDir);
    const phone: UserActionRequestsMessage[] = [];
    n.feed.subscribe(message => phone.push(message));
    await n.ask("solo", null);
    await n.eventually({ solo: ["solo"] });
    n.requests.runReleased(n.agents.get("solo")!.run);
    expect(phone.at(-1)?.payload.requests).toHaveLength(1);
    expect(n.requests.openRequestOf("solo")).not.toBeNull();
    await expect(history(n).agent.archiveStoredRun("solo")).resolves.toMatchObject({ success: true });
    await n.eventually({});
    expect(phone.at(-1)?.payload.requests).toEqual([]);
    expect(n.requests.openRequestOf("solo")).toBeNull();
    expect((await UserActionRequests.load(dataDir)).open()).toEqual([]);
  });

  it("archives the stopped runs and their whole subtree but keeps the refused run with its request and reason", async () => {
    const n = await node(dataDir);
    n.delegate("manager", "busy");
    n.delegate("quiet", "helper");
    n.delegate("helper", "reader");
    for (const id of ["manager", "quiet", "reader"]) {
      await n.ask(id, null);
      n.requests.runReleased(n.agents.get(id)!.run);
    }
    await n.eventually({ manager: ["manager"], quiet: ["quiet"], reader: ["helper", "quiet", "reader"] });
    const h = history(n, ["manager", "quiet"], "busy");
    await expect(h.agent.archiveStoredAgentRunGroup({ workspaceRootPath: dataDir, agentDefinitionId: "manager" })).resolves.toEqual({
      archivedRunIds: ["quiet"], activeRunIds: [], failedRunIds: ["manager"], failureReasons: [expect.stringContaining("/busy")],
    });
    expect(h.archive).toHaveBeenCalledExactlyOnceWith("quiet");
    expect(h.runsPutAway).toHaveBeenCalledExactlyOnceWith(["quiet", "helper", "reader"].map(id => createAgentRootExecutionIdentity(id)));
    await n.eventually({ manager: ["manager"] });
    expect((await UserActionRequests.load(dataDir)).open().map(r => r.agentRunId)).toEqual(["manager"]);
  });

  it("deletes the agent but not its stopped delegate's request, now listed on its own", async () => {
    const n = await node(dataDir);
    n.delegate("manager", "helper");
    await n.ask("manager", null);
    await n.ask("helper", null);
    await n.eventually({ manager: ["manager"], helper: ["helper", "manager"] });
    await expect(history(n).agent.deleteStoredRun("manager")).resolves.toMatchObject({ success: true });
    await n.eventually({ helper: ["helper"] });
    expect(n.requests.open().map(r => r.agentRunId)).toEqual(["helper"]);
  });

  it("ends the requests of every member of an archived Team", async () => {
    const n = await node(dataDir);
    await n.ask("lead_2", OWN_TEAM);
    await n.ask("tester_2", OWN_TEAM);
    await n.eventually({ lead_2: ["lead_2", "own_team"], tester_2: ["own_team", "tester_2"] });
    await expect(history(n).team.archiveStoredTeamRun("own_team")).resolves.toMatchObject({ success: true });
    await n.eventually({});
    expect(n.requests.open()).toEqual([]);
  });

  it("archives an Org, both units and the waiting agent delegated by a unit", async () => {
    const n = await node(dataDir);
    await askAll(n);
    n.requests.runReleased(n.agents.get("writer")!.run);
    await expect(history(n).org.archiveStoredRun("org_1")).resolves.toMatchObject({ success: true });
    await n.eventually({});
    expect((await UserActionRequests.load(dataDir)).open()).toEqual([]);
  });

  it("marks the run the agent is in, every run above it and the Org of each, and drops the answered one", async () => {
    const it = await node(dataDir);
    expect(it.messages.at(-1)!.payload.requests).toEqual([]);
    await askAll(it);
    expect(["writer", "eng_team", "org_1", "concierge"].every((runId) => it.feed.has(runId))).toBe(true);
    expect(it.messages.at(-1)!.payload.requests[0]).toMatchObject({ requestId: expect.stringMatching(/^ua_/) });
    await it.agents.get("writer")!.say(new AgentInputUserMessage("Done."));
    await it.eventually({ lead: ALL.lead, concierge: ALL.concierge });
    expect(it.feed.has("writer")).toBe(false);
  });

  it("leaves a request out while its Task is closed and lists it again when the Task is reopened", async () => {
    const it = await node(dataDir);
    await askAll(it);
    it.setTaskOpen(false);
    await it.eventually({ lead: ALL.lead, concierge: ALL.concierge });
    expect(it.requests.open()).toHaveLength(3);
    it.setTaskOpen(true);
    await it.eventually(ALL);
  });

  it("hides requests at and below a run closed by its delegating node, and lists the same requests when reopened", async () => {
    const n = await node(dataDir);
    n.delegate("manager", "helper");
    await n.ask("manager", null);
    await n.ask("helper", null);
    await n.ask("other", null);
    const all = { manager: ["manager"], helper: ["helper", "manager"], other: ["other"] };
    await n.eventually(all);
    const original = n.requests.open();
    const run = { kind: "agent" as const, runId: "manager" };
    await n.closedDelegations.close(run, "peer");
    await n.eventually({ other: ["other"] });
    expect(n.requests.open()).toEqual(original);
    await n.closedDelegations.openedBy(run, "peer");
    await n.eventually(all);
    expect(n.requests.open()).toEqual(original);
  });

  it("leaves a request out while its member is taken out of the Team, also while it still works, and lists it again", async () => {
    const it = await node(dataDir);
    await it.ask("tester_2", OWN_TEAM);
    await it.eventually({ tester_2: ["own_team", "tester_2"] });
    it.members.own_team = ["lead_2"];
    it.partsChanged(OWN_TEAM);
    await it.eventually({});
    // Still working, it asks again: stored, not listed.
    await it.requests.ask("tester_2", { action: "other", action_name: "Sign in" });
    await settle();
    expect(it.listed()).toEqual({});
    expect(it.requests.open()).toHaveLength(1);
    it.members.own_team = ["lead_2", "tester_2"];
    it.partsChanged(OWN_TEAM);
    await it.eventually({ tester_2: ["own_team", "tester_2"] });
  });

  it("leaves out the requests of a unit taken out of the Org, and of the runs below it, and lists them again when it is back", async () => {
    const it = await node(dataDir);
    await askAll(it);
    const putBack = it.takeOutOfOrg("eng_team");
    await it.eventually({ concierge: ALL.concierge });
    putBack();
    await it.eventually(ALL);
    const putConciergeBack = it.takeOutOfOrg("concierge");
    await it.eventually({ writer: ALL.writer, lead: ALL.lead });
    putConciergeBack();
    await it.eventually(ALL);
  });

  it("sends the right list after two changes in quick succession", async () => {
    const it = await node(dataDir);
    await askAll(it);
    it.setTaskOpen(false);
    it.setTaskOpen(true);
    it.setTaskOpen(false);
    await it.eventually({ lead: ALL.lead, concierge: ALL.concierge });
    await settle();
    expect(Object.keys(it.listed()).sort()).toEqual(["concierge", "lead"]);
  });

  it("keeps the last list when it cannot compute one, and the next change computes again", async () => {
    const it = await node(dataDir);
    await askAll(it);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const containedInOf = vi.spyOn(it.containers, "containedInOf").mockRejectedValueOnce(new Error("unreadable"));
    it.partsChanged(OWN_TEAM);
    await vi.waitFor(() => expect(warn).toHaveBeenCalledTimes(1));
    expect(it.listed()).toEqual(ALL);
    containedInOf.mockRestore();
    it.setTaskOpen(false);
    await it.eventually({ lead: ALL.lead, concierge: ALL.concierge });
  });

  it("computes nothing while no request is open", async () => {
    const it = await node(dataDir);
    const currentTaskOf = vi.spyOn(it.tree, "currentTaskOf");
    it.partsChanged(OWN_TEAM);
    await settle();
    expect(currentTaskOf).not.toHaveBeenCalled();
    expect(it.messages).toHaveLength(1);
  });
});
