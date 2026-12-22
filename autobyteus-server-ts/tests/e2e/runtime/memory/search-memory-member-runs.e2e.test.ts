/**
 * `search_memory` from every kind of run (autobyteus-512: REQ-002, AC-001, AC-002, AC-005), through the real Studio
 * server: standalone run, Team members (a shared and a team-local agent), an Org's direct agent and its Team member, a
 * delegated agent, a delegated Team's coordinator, and a run restored after Stop.
 *
 * Semantic memory is every agent's: from each of these kinds the call must succeed and find the documents of other
 * agents, of an agent that never runs and the global one, each with its `owner` in words. The folder of each agent is
 * the one its run's composed system prompt names, and the document is written into it after the run started (as an
 * agent writes it), so it is read at the next search. `episodic` still finds other runs and leaves the asking run out.
 *
 * Scripted AGY only (no model; `CALL_TOOL:` calls the real tool over the run's Agent Tools MCP session). Only the
 * embedding model is the deterministic stand-in (tests/helpers/fake-embedding-model.ts), so nothing is downloaded.
 *
 * Command:
 *   env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
 *     ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/memory/search-memory-member-runs.e2e.test.ts --no-watch
 * Optional: SEARCH_MEMORY_E2E_EVIDENCE_DIR=<dir> writes search-memory-member-runs.json (folders, documents found).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resetEmbeddingIndexForTests } from "../../../../src/embeddings/embedding-index.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { MemorySearch, resetMemorySearchForTests } from "../../../../src/memory-search/memory-search.js";
import { createFakeEmbeddingIndex } from "../../../helpers/fake-embedding-model.js";
import { callTool, segment, startCollaborationHarness, type CollaborationHarness, type Rec } from "../../helpers/collaboration-root-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";

const { home, priorHome } = await vi.hoisted(async () => {
  // A disposable HOME keeps the scripted actors' files out of the user's home.
  if (process.env["RUN_AGY_FAILURE_E2E"] !== "1") return { home: "", priorHome: process.env["HOME"] };
  const nodeFs = await import("node:fs");
  const nodeOs = await import("node:os");
  const nodePath = await import("node:path");
  const priorHome = process.env["HOME"];
  const home = nodeFs.realpathSync(nodeFs.mkdtempSync(nodePath.join(nodeOs.tmpdir(), "sm512-home-")));
  process.env["HOME"] = home;
  return { home, priorHome };
});
const cli = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1" && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;
const EVIDENCE_DIR = process.env.SEARCH_MEMORY_E2E_EVIDENCE_DIR?.trim() || "";

const unique = randomUUID().slice(0, 6);
// One word the text index keeps whole; it stands in every document and in every run's journal.
const CODEWORD = `wombat${Math.floor(100000 + Math.random() * 900000)}`;
const EVERYONE = "Everyone (shared by all agents)";
/** A word of one document only, so that each can be asked for although a search returns five. */
const wordOf = (definition: string) => `okapi${CODEWORD.slice(-6)}${definition.replace(/\W/g, "")}`;

type Root = Awaited<ReturnType<CollaborationHarness["startRoot"]>>;
/** One run that calls the tool: the root it lives in, its run, and the key of its agent definition. */
type Caller = { label: string; root: Root; runId: string; address: string; definition: string };

suite("search_memory from every kind of run (real server, isolated data, scripted AGY)", () => {
  let h: CollaborationHarness, packageRoot = "", globalFolder = "";
  const definitions: Record<string, string> = {};
  const names: Record<string, string> = {};
  const ids: Record<string, string> = {};
  const folders = new Map<string, string>();
  const evidence: Record<string, unknown> = { codeword: CODEWORD, rows: [] as unknown[] };
  const callers: Caller[] = [];
  let soloRoot: Root, teamRoot: Root;

  const writeAgent = async (dir: string, name: string) => {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, "agent.md"), `---\nname: ${name}\ndescription: search_memory member E2E\nrole: assistant\n---\n\nInstructions of ${name}.\n`);
    await fs.writeFile(path.join(dir, "agent-config.json"), `${JSON.stringify({ toolNames: [] }, null, 2)}\n`);
  };
  const writeDocument = async (folder: string, name: string, text: string) => {
    await fs.mkdir(folder, { recursive: true });
    const file = path.join(folder, name);
    await fs.writeFile(file, `# Lesson\n\n${text}\n`);
    return file;
  };
  const search = (caller: Caller, args: Rec = {}) =>
    caller.root.calls(caller.runId, caller.address, callTool("search_memory", { query: CODEWORD, ...args }));
  /** The semantic memory folders the run's own system prompt names: what this agent is told it has. */
  const promptFolders = async (runId: string) => {
    const prompt = await h.promptOf(runId);
    const own = /Your semantic memory is the folder `([^`]+)`/.exec(prompt)?.[1];
    const shared = /The global semantic memory of this node is the folder `([^`]+)`/.exec(prompt)?.[1];
    expect(own && shared, `semantic memory sections in the prompt of ${runId}`).toBeTruthy();
    // REQ-009: the prompt gives no path to past work.
    expect(prompt).not.toContain("work_journal");
    return { own: own!, shared: shared! };
  };
  const ownDocument = (definition: string) => path.join(folders.get(definition)!, `own-${definition}.md`);
  const globalDocument = () => path.join(globalFolder, "product.md");
  const lesson = (definition: string) => `The ${definition} rule names ${CODEWORD} and ${wordOf(definition)}.`;
  /** The agent's name as `owner` gives it; only the package's team-local agent has a team of its own definition. */
  const ownerOf = (definition: string) => ({
    shared: `sm512-shared-${unique}`, "team-local": `sm512-local-${unique} (sm512-team-${unique})`,
  } as Record<string, string>)[definition] ?? names[definition]!;
  /** Every semantic document there is, with the owner its result must name. */
  const documents = () => [
    ...[...folders.keys()].map((definition) => ({ definition, owner: ownerOf(definition), file: ownDocument(definition) })),
    { definition: "everyone", owner: EVERYONE, file: globalDocument() },
  ];
  const rowsOf = (result: Rec) => ((result.semantic.results ?? []) as Rec[]).map((row) => ({ owner: row.owner, file: row.file }));

  /**
   * The run's first call succeeds; then its own folder (from its prompt) gets this agent's document, unless a run of the
   * same definition already wrote it.
   */
  const join = async (caller: Caller) => {
    const first = await search(caller, { memory_type: "semantic" });
    expect(first.isError, `${caller.label}: ${JSON.stringify(first)}`).toBe(false);
    expect(Object.keys(first).filter((key) => key !== "isError"), caller.label).toEqual(["semantic"]);
    const { own, shared } = await promptFolders(caller.runId);
    expect(shared, `${caller.label}: global folder`).toBe(globalFolder);
    const known = folders.get(caller.definition);
    if (known) {
      expect(own, `${caller.label}: the folder of its definition`).toBe(known);
    } else {
      expect([...folders.values()], `${caller.label}: a folder of its own`).not.toContain(own);
      folders.set(caller.definition, own);
      await writeDocument(own, `own-${caller.definition}.md`, lesson(caller.definition));
    }
    callers.push(caller);
  };

  /** Both groups for one run: five of everyone's documents, each with its owner; past work of other runs, never its own. */
  const assertSearch = async (caller: Caller) => {
    const result = await search(caller);
    expect(result.isError, `${caller.label}: ${JSON.stringify(result)}`).toBe(false);
    expect(Object.keys(result).filter((key) => key !== "isError"), caller.label).toEqual(["semantic", "episodic"]);
    const found = rowsOf(result);
    expect(found, `${caller.label}: five documents`).toHaveLength(5);
    expect(documents().map(({ owner, file }) => ({ owner, file })), `${caller.label}: each with its owner`)
      .toEqual(expect.arrayContaining(found));
    for (const row of result.semantic.results as Rec[]) {
      expect(row.lines, caller.label).toBe("1-3");
      expect(row.heading, caller.label).toBe("Lesson");
      expect(row.snippet, caller.label).toContain(CODEWORD);
    }
    // An agent that never runs: found by its word, from any run.
    const theirs = await search(caller, { query: wordOf("stranger"), memory_type: "semantic" });
    expect(rowsOf(theirs), `${caller.label}: another agent's document`).toEqual([
      { owner: names.stranger, file: ownDocument("stranger") }]);
    const runs = ((result.episodic.results ?? []) as Rec[]).map((row) => row.runId as string);
    expect(runs, `${caller.label}: the asking run is left out`).not.toContain(caller.runId);
    expect(runs.length, `${caller.label}: past work of other runs is found: ${JSON.stringify(result.episodic).slice(0, 800)}`).toBeGreaterThan(0);
    (evidence.rows as unknown[]).push({ label: caller.label, runId: caller.runId, definition: caller.definition,
      documents: found, episodicRuns: runs.length, semanticCoverage: result.semantic.coverage ?? null });
  };

  const indexNow = async () => {
    expect((await h.graphql<{ startMemoryIndexing: boolean }>("mutation { startMemoryIndexing }")).startMemoryIndexing).toBe(true);
    await until(async () => (await h.graphql<{ memoryIndexStatus: { state: string } }>("{ memoryIndexStatus { state } }"))
      .memoryIndexStatus.state === "READY", "memory index READY", 60_000);
  };

  beforeAll(async () => {
    h = await startCollaborationHarness("sm512-members");
    // Only the embedding model is the stand-in, for every consumer in this process, so nothing is downloaded.
    const fake = await createFakeEmbeddingIndex({ filesPresent: true, rootDir: path.join(h.dataDir, "embeddings-fake") });
    resetEmbeddingIndexForTests(fake.index);
    const memory = new MemorySearch({ appDataDir: appConfigProvider.config.getAppDataDir(),
      memoryDir: appConfigProvider.config.getMemoryDir(), embeddings: () => fake.index, activeModelId: () => "fake-model-a" });
    resetMemorySearchForTests(memory);
    memory.start();
    globalFolder = path.join(appConfigProvider.config.getMemoryDir(), "semantic-global");

    for (const key of ["solo", "manager", "direct", "lead", "peer", "coordinator", "helper", "stranger"]) {
      names[key] = `SM512 ${key} ${unique}`;
      definitions[key] = await h.agentDefinition(names[key]!);
    }
    names.squad = `SM512 squad ${unique}`;
    ids.squad = await h.teamDefinition(names.squad, [["lead", definitions.lead!], ["peer", definitions.peer!]], "lead");
    names.crew = `SM512 crew ${unique}`;
    ids.crew = await h.teamDefinition(names.crew, [["coordinator", definitions.coordinator!], ["helper", definitions.helper!]], "coordinator");
    ids.org = await h.orgDefinition(`SM512 Org ${unique}`, [
      { memberName: "manager", ref: definitions.direct, refType: "AGENT", refScope: "SHARED" },
      { memberName: "squad", ref: ids.squad, refType: "AGENT_TEAM", refScope: "SHARED" }], []);

    // A local agent package with a team whose second member is team-local, as the team of the motivating case is.
    packageRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "sm512-package-")));
    const team = path.join(packageRoot, "agent-teams", `sm512-team-${unique}`);
    await fs.mkdir(team, { recursive: true });
    await fs.writeFile(path.join(team, "team.md"), `---\nname: sm512-team-${unique}\ndescription: search_memory team-local\n---\n\nAnswer.\n`);
    await writeAgent(path.join(packageRoot, "agents", `sm512-shared-${unique}`), `sm512-shared-${unique}`);
    await writeAgent(path.join(team, "agents", `sm512-local-${unique}`), `sm512-local-${unique}`);
    await fs.writeFile(path.join(team, "team-config.json"), JSON.stringify({ coordinatorMemberName: "manager", members: [
      { memberName: "manager", ref: `sm512-shared-${unique}`, refScope: "shared" },
      { memberName: "mate", ref: `sm512-local-${unique}`, refScope: "team_local" }], handoffs: [], avatarUrl: null }, null, 2));
    await h.graphql(`mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }`,
      { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
    const local = (await h.graphql<{ agentDefinitions: Rec[] }>("{ agentDefinitions { id ownershipScope } }")).agentDefinitions
      .find((entry) => entry.ownershipScope === "TEAM_LOCAL" && String(entry.id).includes(`sm512-local-${unique}`));
    expect(local, "team-local definition").toBeTruthy();
    definitions["team-local"] = local!.id as string;
    definitions.shared = `sm512-shared-${unique}`;
    ids.packageTeam = (await h.graphql<{ agentTeamDefinitions: Rec[] }>("{ agentTeamDefinitions { id name } }")).agentTeamDefinitions
      .find((entry) => entry.name === `sm512-team-${unique}`)!.id as string;

    // The global document, and a document of an agent that never runs.
    await writeDocument(globalFolder, "product.md", `Every report names ${CODEWORD} and ${wordOf("everyone")}.`);
    const stranger = (await h.graphql<{ agentDefinition: { semanticMemoryPath: string } }>(
      "query($id: String!) { agentDefinition(id: $id) { semanticMemoryPath } }", { id: definitions.stranger })).agentDefinition;
    folders.set("stranger", stranger.semanticMemoryPath);
    await writeDocument(stranger.semanticMemoryPath, "own-stranger.md", lesson("stranger"));
  }, 240_000);

  afterAll(async () => {
    if (h) await h.close();
    resetMemorySearchForTests(null);
    resetEmbeddingIndexForTests(null);
    if (packageRoot) await fs.rm(packageRoot, { recursive: true, force: true });
    if (EVIDENCE_DIR && (evidence.rows as unknown[]).length) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "search-memory-member-runs.json"),
        `${JSON.stringify({ ...evidence, folders: Object.fromEntries(folders) }, null, 2)}\n`);
    }
    if (home) {
      if (priorHome === undefined) delete process.env["HOME"]; else process.env["HOME"] = priorHome;
      await fs.rm(home, { recursive: true, force: true });
    }
  }, 180_000);

  it("MR-01: a standalone run, both Team members, the Org's direct agent and its Team member can each search", async () => {
    soloRoot = await h.startRoot("agent", { manager: definitions.solo! });
    await join({ label: "standalone", root: soloRoot, runId: soloRoot.managerRunId, address: "/", definition: "solo" });

    teamRoot = await h.startRoot("team", { team: ids.packageTeam!, manager: definitions.shared!, mate: definitions["team-local"]! });
    await join({ label: "team member (shared)", root: teamRoot, runId: teamRoot.members["/manager"]!, address: "/manager", definition: "shared" });
    await join({ label: "team member (team-local)", root: teamRoot, runId: teamRoot.members["/mate"]!, address: "/mate", definition: "team-local" });
    expect(path.basename(folders.get("team-local")!), "a team-local folder name").toContain("%3A");

    const org = await h.startRoot("org", { org: ids.org! });
    await join({ label: "org direct agent", root: org, runId: org.members["/manager"]!, address: "/manager", definition: "direct" });
    await join({ label: "org team member", root: org, runId: org.members["/squad/lead"]!, address: "/squad/lead", definition: "lead" });
  }, 420_000);

  it("MR-02: a delegated agent and a delegated team's coordinator can each search", async () => {
    // A delegated copy of the standalone agent's definition: the same folder, so its earlier document is its own.
    const copy = await teamRoot.calls(teamRoot.members["/manager"]!, "/manager",
      callTool("delegate_task", { recipient_address: `/${segment(names.solo!)}`, description: "Reply OK." }));
    expect(copy.delegated, JSON.stringify(copy)).toBe(true);
    await teamRoot.waitForTaskAgent(copy.target_agent_run_id);
    await join({ label: "delegated agent", root: teamRoot, runId: copy.target_agent_run_id, address: "delegated", definition: "solo" });

    const crew = await soloRoot.calls(soloRoot.managerRunId, "/",
      callTool("delegate_task", { recipient_address: `/${segment(names.crew!)}`, description: "Reply OK." }));
    expect(crew.delegated, JSON.stringify(crew)).toBe(true);
    await soloRoot.waitForTaskAgent(crew.target_team_run_id);
    await join({ label: "delegated team coordinator", root: soloRoot, runId: crew.target_team_coordinator_agent_run_id,
      address: "delegated", definition: "coordinator" });
  }, 420_000);

  it("MR-03: with past work indexed, each run gets every agent's documents with their owners, and other runs' past work", async () => {
    await indexNow();
    expect(callers.length, "every kind joined").toBe(7);
    for (const caller of callers) await assertSearch(caller);
    // Every owner, as a run reads it: each document by its own word.
    expect(documents(), "six agents that ran, one that never does, and everyone").toHaveLength(8);
    for (const document of documents()) {
      const answer = await search(callers[0]!, { query: wordOf(document.definition), memory_type: "semantic" });
      expect(rowsOf(answer), document.definition).toEqual([{ owner: document.owner, file: document.file }]);
    }
  }, 600_000);

  it("MR-04: a standalone run and a Team member restored after Stop search as before", async () => {
    const solo = callers.find((caller) => caller.label === "standalone")!;
    const mate = callers.find((caller) => caller.label === "team member (team-local)")!;
    await h.terminate("agent", solo.root.rootId);
    await h.terminate("team", mate.root.rootId);
    solo.root.close();
    mate.root.close();
    const reopenedSolo = await h.reopenRoot(solo.root);
    const reopenedTeam = await h.reopenRoot(mate.root);
    await assertSearch({ ...solo, label: "standalone, restored", root: reopenedSolo });
    await assertSearch({ ...mate, label: "team member (team-local), restored", root: reopenedTeam });
  }, 420_000);
});
