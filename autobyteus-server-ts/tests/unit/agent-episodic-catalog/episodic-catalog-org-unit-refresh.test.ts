import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RunFolderDiscovery } from "../../../src/agent-memory/services/run-folder-discovery.js";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { memoryHomesOf } from "../../../src/agent-memory/store/memory-homes.js";
import type { WorkJournalChangeListener } from "../../../src/agent-work-journal/domain/work-journal-models.js";
import { EpisodicCatalog } from "../../../src/agent-episodic-catalog/services/episodic-catalog.js";
import { writeStoredOrgContainer } from "../../helpers/stored-org-container.js";

/**
 * autobyteus-703 REQ-004 / AC-006: a journal change in an Org unit's run folder refreshes the catalog so that the unit's
 * catalog keeps its title and entry exactly as the start pass wrote them, and a delete of the Org then removes its units'
 * entries. Real discovery on a test memory folder (a stored Org container: a direct-agent unit and a Team unit); the
 * journals are reported by a fake (the catalog never renders a journal).
 */

const TRACE = `${JSON.stringify({ id: "rt_1", trace_type: "user", content: "hello" })}\n`;
const ORG = "org_one";
const DIRECT_DEF = `${ORG}-analyst-def`;
const MEMBER_DEF = `${ORG}-lead-def`;

let memoryDir: string;
const catalogs: EpisodicCatalog[] = [];
beforeEach(async () => {
  memoryDir = path.join(await fs.mkdtemp(path.join(os.tmpdir(), "catalog-org-unit-")), "memory");
  await fs.mkdir(memoryDir);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});
afterEach(async () => {
  for (const catalog of catalogs.splice(0)) await catalog.stop();
  vi.restoreAllMocks();
  await fs.rm(path.dirname(memoryDir), { recursive: true, force: true });
});

const trace = async (folder: string): Promise<string> => {
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, "raw_traces_active.jsonl"), TRACE);
  return path.resolve(folder);
};

describe("EpisodicCatalog: an Org unit's journal change (autobyteus-703 REQ-004)", () => {
  it("keeps the unit's catalog as the start pass wrote it, and an Org delete then removes the units' entries", async () => {
    await writeStoredOrgContainer(memoryDir, { orgRunId: ORG, orgDefinitionName: "Studio", units: [
      { kind: "agent", address: "/analyst", runId: `${ORG}-analyst`, agentDefinitionId: DIRECT_DEF },
      { kind: "agent_team", address: "/crew", runId: `${ORG}-crew`, coordinatorAddress: "/lead", members: [{ address: "/lead", agentRunId: `${ORG}-lead`, agentDefinitionId: MEMBER_DEF }] },
    ] });
    const layout = new AgentMemoryLayout(memoryDir);
    const direct = await trace(layout.getStandaloneRunDirPath(`${ORG}-analyst`));
    const member = await trace(path.join(layout.getTeamDirPath({ rootTeamRunId: `${ORG}-crew`, ancestorTeamRunIds: [] }), `${ORG}-lead`));

    const listeners = new Set<WorkJournalChangeListener>();
    const journals = {
      readJournalSpans: async (runDir: string) => ({ kind: "spans", spans: [{ journalFile: "work_journal_active.md",
        path: path.join(runDir, "work_journal", "work_journal_active.md"), sizeBytes: 100, from: "2026-12-03T10:00:00.000Z", to: "2026-12-03T10:05:00.000Z" }] }) as const,
      onJournalChanged: (listener: WorkJournalChangeListener) => { listeners.add(listener); return () => { listeners.delete(listener); }; },
    };
    const discovery = new RunFolderDiscovery(memoryDir);
    const refreshes = vi.spyOn(discovery, "findRunsOfRoot");
    const catalog = new EpisodicCatalog({ homes: memoryHomesOf(memoryDir), discovery, journals, tasks: { currentTaskOf: () => null } as never, quietMs: 20, maxWaitMs: 200 });
    catalogs.push(catalog);
    catalog.start({ taskTitles: { taskTitleOf: async () => null } });
    await catalog.whenStartPassDone();
    const file = (definitionId: string) => path.join(memoryDir, "episodic", encodeURIComponent(definitionId), "catalog.md");
    const startDirect = await fs.readFile(file(DIRECT_DEF), "utf8");
    const startMember = await fs.readFile(file(MEMBER_DEF), "utf8");
    // As the start pass names them: each unit as its Org's member.
    expect(startDirect.split("\n")[0]).toBe("# Episodic catalog: analyst");
    expect(startMember.split("\n")[0]).toBe("# Episodic catalog: lead");

    // The units' journals change; the catalog refreshes the roots those changes map to.
    for (const runDir of [direct, member]) for (const listener of listeners) listener({ runId: path.basename(runDir), memoryDir: runDir, package: {} as never });
    await vi.waitFor(() => expect(refreshes).toHaveBeenCalled(), { timeout: 5_000 });
    await Promise.all(refreshes.mock.results.map((result) => result.value));
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(await fs.readFile(file(DIRECT_DEF), "utf8"), "the direct-agent unit's catalog as the start pass wrote it").toBe(startDirect);
    expect(await fs.readFile(file(MEMBER_DEF), "utf8"), "the Team unit member's catalog as the start pass wrote it").toBe(startMember);

    // The Org is deleted: its units' entries leave.
    catalog.runDeleted({ rootSubjectKind: "agent_org", rootRunId: ORG });
    await vi.waitFor(async () => {
      expect((await fs.readFile(file(DIRECT_DEF), "utf8")).split("\n")[2]).toBe("0 runs.");
      expect((await fs.readFile(file(MEMBER_DEF), "utf8")).split("\n")[2]).toBe("0 runs.");
    }, { timeout: 5_000 });
  });
});
