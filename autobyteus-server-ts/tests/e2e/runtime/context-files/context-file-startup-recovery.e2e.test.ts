import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContextFileProcessFixture } from "../../helpers/context-file-process-fixture.js";
import { testAgentNode, testExecutionTree } from "../../../fixtures/current-team-run-fixtures.js";
import { writeAttachmentSidecars } from "../../../fixtures/current-attachment-package-fixtures.js";
import { restoreByMemberMessage } from "../../helpers/restore-by-member-message.js";

const run = process.env.RUN_CONTEXT_FILE_PROCESS_E2E === "1" ? describe : describe.skip;
const digest = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
const put = async (file: string, value: unknown) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, typeof value === "string" ? value : JSON.stringify(value));
};
const locator = (id: string) => `/rest/team-runs/${id}/agent-runs/${id}-agent/context-files/ctx_file__notes.txt`;
async function seedTeam(root: string, id: string, uri?: string) {
  const directory = path.join(root, "memory", "agent_teams", id);
  await put(path.join(directory, "team_run_execution_tree.json"), testExecutionTree({ rootTeamRunId: id,
    coordinatorAddress: "/worker", children: [testAgentNode("/worker", { agentRunId: `${id}-agent` })] }));
  writeAttachmentSidecars(directory, "team");
  await put(path.join(directory, `${id}-agent`, "context_files", "ctx_file__notes.txt"), `${id} original bytes`);
  if (uri) await put(path.join(directory, `${id}-agent`, "raw_traces_active.jsonl"),
    JSON.stringify({ id: "historical", trace_type: "user", content: "Retained history", media: { images: [uri] } }) + "\n");
}
async function residue(root: string) {
  await fs.mkdir(path.join(root, "memory", "agent_teams", "empty", "empty-member"), { recursive: true });
  await put(path.join(root, "memory", "agent_teams", "incomplete", "member", "raw_traces_active.jsonl"),
    '{"id":"retained","trace_type":"user","content":"Keep this historical data"}\n');
}
run("Incomplete stored runs and missing referenced files through actual startup entrypoints", () => {
  let f: ContextFileProcessFixture;
  beforeEach(() => { f = new ContextFileProcessFixture(); });
  afterEach(async ({ task }) => {
    const evidence = process.env.CONTEXT_FILE_E2E_EVIDENCE_DIR;
    if (evidence) {
      await fs.mkdir(evidence, { recursive: true });
      await fs.writeFile(path.join(evidence, `recovery-${task.name.replace(/[^a-z0-9]+/gi, "-")}.log`), `Root: ${f.root}\n${f.logs}`);
    }
    await f.cleanup(Boolean(evidence && task.result?.state === "fail"));
  }, 30_000);

  async function newWork() {
    await f.gql(`mutation {reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}`);
    const owner = await f.launch("agent");
    const events = await f.send(`/ws/agent/${owner.runId}`, null, "New work after historical exclusions.", []);
    expect(events.some(event => event.type === "ASSISTANT_COMPLETE")).toBe(true);
    expect(f.requests.length).toBeGreaterThan(0);
  }
  async function unavailable(id: string) {
    expect((await fetch(f.origin + locator(id))).status).toBe(404);
    await expect(f.gql(`query($id:String!,$agent:String!){getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $agent, root: { kind: "agent_team", runId: $id }) { conversation: frames }}`, { id, agent: `${id}-agent` })).rejects.toThrow();
    // The user's message to its member on its view does not restore it (autobyteus-461 CR-461-008: the product's only restore).
    await expect(restoreByMemberMessage({ url: f.origin, gql: (query, variables) => f.gql(query, variables), kind: "team", runId: id, memberRunId: `${id}-agent`, timeoutMs: 15_000 })).rejects.toThrow();
    expect((await f.gql(`query($id:String!){getTeamRunResumeConfig(teamRunId:$id){isActive}}`, { id }).catch(() => null))?.getTeamRunResumeConfig?.isActive ?? false).toBe(false);
  }

  async function readableHistory(id: string) {
    expect(await (await fetch(f.origin + locator(id))).text()).toBe(`${id} original bytes`);
    const projection = await f.gql(`query($id:String!,$agent:String!){getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $agent, root: { kind: "agent_team", runId: $id }) { conversation: frames }}`, { id, agent: `${id}-agent` });
    expect(JSON.stringify(projection)).toContain("Retained history");
    expect((await fetch(f.origin + locator("incomplete"))).status).toBe(404);
    expect((await fetch(f.origin + "/rest/team-runs/incomplete/members/worker/context-files/ctx_file__notes.txt")).status).toBe(404);
  }

  it("preserves incomplete roots while missing historical references fail only at requested access in both hosts", async () => {
    await f.setup({ seed: residue });
    await f.stop();
    await seedTeam(f.root, "good");
    await seedTeam(f.root, "old-dependent", "/rest/team-runs/incomplete/members/worker/context-files/ctx_file__notes.txt");
    await seedTeam(f.root, "exact-dependent", locator("incomplete"));
    await f.start();
    const retained = path.join(f.root, "memory", "agent_teams", "incomplete", "member", "raw_traces_active.jsonl");
    const before = digest(await fs.readFile(retained));
    for (const id of ["empty", "incomplete"]) await unavailable(id);
    for (const id of ["old-dependent", "exact-dependent"]) await readableHistory(id);
    expect(await (await fetch(f.origin + locator("good"))).text()).toBe("good original bytes");
    expect((await f.gql(`query{getTeamRunResumeConfig(teamRunId:"good"){teamRunId}}`)).getTeamRunResumeConfig.teamRunId).toBe("good");
    await newWork(); await f.stop();
    expect(await f.standalone()).toContain("STANDALONE_ADMITTED");
    await f.start();
    await unavailable("incomplete");
    for (const id of ["old-dependent", "exact-dependent"]) await readableHistory(id);
    expect(await (await fetch(f.origin + locator("good"))).text()).toBe("good original bytes");
    expect(digest(await fs.readFile(retained))).toBe(before);
  }, 150_000);

  it("starts both hosts when all historical roots are excluded and executes genuinely new work", async () => {
    await f.setup({ seed: residue });
    await unavailable("incomplete"); await unavailable("empty");
    await f.stop(); expect(await f.standalone()).toContain("STANDALONE_ADMITTED");
    await f.start();
    await newWork();
    expect(await fs.readFile(path.join(f.root, "memory", "agent_teams", "incomplete", "member", "raw_traces_active.jsonl"), "utf8"))
      .toContain("Keep this historical data");
  }, 150_000);

});
