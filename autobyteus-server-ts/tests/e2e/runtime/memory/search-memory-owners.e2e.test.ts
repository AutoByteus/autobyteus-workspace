/**
 * Whose a semantic memory document is (`owner`), through the real Studio server (autobyteus-512: AC-002, UC-002), for
 * the definitions only the real loaders produce: an Org's own agent and its own Team's agent (an agent package), an
 * installed application's Team agent and its own agent (their folder names are shortened), and definitions that change
 * after their documents were written. One scripted run asks for each document by a word only it holds.
 *
 * Cases:
 *  - OW-01: `Name (Org)`, `Name (Team)` and `Name` as the loaders give them, shortened folder names included.
 *  - OW-02: a renamed agent shows its new name; a definition broken while the server runs keeps its last good name; an
 *    application agent whose file cannot be read is named by its folder and by its own name again once repaired; a
 *    definition that never loaded is named by its ID.
 *  - OW-03: a deleted agent and a removed agent package leave the definition ID; a removed application leaves the
 *    folder name. No search fails.
 *
 * Scripted AGY only (no model; `CALL_TOOL:` calls the real tool over the run's Agent Tools MCP session). Only the
 * embedding model is the deterministic stand-in (tests/helpers/fake-embedding-model.ts), so nothing is downloaded.
 *
 * Command:
 *   env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
 *     ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/memory/search-memory-owners.e2e.test.ts --no-watch
 * Optional: SEARCH_MEMORY_E2E_EVIDENCE_DIR=<dir> writes search-memory-owners.json (owner and folder per step).
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { buildAgentOrgOwnedDefinitionId } from "../../../../src/agent-org-definition/utils/agent-org-owned-definition-id.js";
import { buildTeamLocalAgentDefinitionId } from "../../../../src/agent-team-definition/utils/team-local-definition-id.js";
import {
  buildCanonicalApplicationOwnedAgentId,
  buildCanonicalApplicationOwnedTeamId,
} from "../../../../src/application-bundles/utils/application-bundle-identity.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { resetEmbeddingIndexForTests } from "../../../../src/embeddings/embedding-index.js";
import { MemorySearch, resetMemorySearchForTests } from "../../../../src/memory-search/memory-search.js";
import {
  buildConfigurationProbePackage,
  CONFIGURATION_PROBE_APPLICATION_ID,
} from "../../../fixtures/application-configuration/build-package.mjs";
import { createFakeEmbeddingIndex } from "../../../helpers/fake-embedding-model.js";
import { callTool, startCollaborationHarness, type CollaborationHarness, type Rec } from "../../helpers/collaboration-root-harness.js";
import { until } from "../../helpers/agy-runtime-error-fixture.js";

const { home, priorHome } = await vi.hoisted(async () => {
  // A disposable HOME keeps the scripted actors' files out of the user's home.
  if (process.env["RUN_AGY_FAILURE_E2E"] !== "1") return { home: "", priorHome: process.env["HOME"] };
  const nodeFs = await import("node:fs");
  const nodeOs = await import("node:os");
  const nodePath = await import("node:path");
  const priorHome = process.env["HOME"];
  const home = nodeFs.realpathSync(nodeFs.mkdtempSync(nodePath.join(nodeOs.tmpdir(), "sm512-owners-home-")));
  process.env["HOME"] = home;
  return { home, priorHome };
});
const cli = process.env.ANTIGRAVITY_CLI_COMMAND ?? "";
const enabled = process.env.RUN_AGY_FAILURE_E2E === "1" && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;
const EVIDENCE_DIR = process.env.SEARCH_MEMORY_E2E_EVIDENCE_DIR?.trim() || "";

const unique = randomUUID().slice(0, 6);
const digits = String(Math.floor(100000 + Math.random() * 900000));
/** A word of one document only, so that each is asked for alone. */
const wordOf = (key: string) => `heron${digits}${key}`;
const NAMES = {
  org: `SM512 Studio ${unique}`,
  squad: `SM512 Squad ${unique}`,
  orgAgent: `SM512 Org Writer ${unique}`,
  orgTeamAgent: `SM512 Squad Lead ${unique}`,
  renamed: `SM512 Renamed ${unique}`,
  broken: `SM512 Broken ${unique}`,
  deleted: `SM512 Deleted ${unique}`,
} as const;
type Key = "orgagent" | "orgteamagent" | "appteamagent" | "appagent" | "renamed" | "broken" | "neverloaded" | "deleted";

suite("search_memory names whose each semantic document is (real server, isolated data, scripted AGY)", () => {
  let h: CollaborationHarness, agentPackageRoot = "", applicationRoot = "", agentPackageId = "", applicationPackageId = "", probeApplicationDir = "";
  let asker: { runId: string; root: Awaited<ReturnType<CollaborationHarness["startRoot"]>> };
  const ids = {} as Record<Key, string>;
  const folders = {} as Record<Key, string>;
  const files = {} as Record<Key, string>;
  const evidence: Array<Record<string, unknown>> = [];

  const writeAgent = async (dir: string, name: string) => {
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, "agent.md"), `---\nname: ${name}\ndescription: search_memory owners E2E\nrole: assistant\n---\n\nInstructions of ${name}.\n`);
    await fs.writeFile(path.join(dir, "agent-config.json"), `${JSON.stringify({ toolNames: [] }, null, 2)}\n`);
  };
  const folderOf = async (definitionId: string) => (await h.graphql<{ agentDefinition: { semanticMemoryPath: string } }>(
    "query($id: String!) { agentDefinition(id: $id) { semanticMemoryPath } }", { id: definitionId })).agentDefinition.semanticMemoryPath;
  const place = async (key: Key, folder: string) => {
    folders[key] = folder;
    files[key] = path.join(folder, "lesson.md");
    await fs.mkdir(folder, { recursive: true });
    await fs.writeFile(files[key], `# Lesson\n\nThe rule is ${wordOf(key)}.\n`);
  };
  /** The one document holding the key's word, asked for by the run: its `owner`. The call never fails. */
  const ownerOf = async (key: Key, step: string): Promise<string> => {
    const answer: Rec = await asker.root.calls(asker.runId, "/",
      callTool("search_memory", { query: wordOf(key), memory_type: "semantic" }));
    expect(answer.isError, `${step} ${key}: ${JSON.stringify(answer)}`).toBe(false);
    const rows = (answer.semantic.results ?? []) as Rec[];
    expect(rows.map((row) => row.file), `${step} ${key}`).toEqual([files[key]]);
    evidence.push({ step, key, owner: rows[0]!.owner, folder: path.basename(folders[key]) });
    return rows[0]!.owner as string;
  };

  beforeAll(async () => {
    h = await startCollaborationHarness("sm512-owners");
    const fake = await createFakeEmbeddingIndex({ filesPresent: true, rootDir: path.join(h.dataDir, "embeddings-fake") });
    resetEmbeddingIndexForTests(fake.index);
    const memory = new MemorySearch({ appDataDir: appConfigProvider.config.getAppDataDir(),
      memoryDir: appConfigProvider.config.getMemoryDir(), embeddings: () => fake.index, activeModelId: () => "fake-model-a" });
    resetMemorySearchForTests(memory);
    memory.start();

    // An agent package with an Org that owns an agent and a Team with its own agent.
    agentPackageRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "sm512-owners-package-")));
    const orgId = `sm512-studio-${unique}`;
    const orgDir = path.join(agentPackageRoot, "agent-orgs", orgId);
    ids.orgagent = buildAgentOrgOwnedDefinitionId("agent", orgId, "writer");
    const squadId = buildAgentOrgOwnedDefinitionId("agent_team", orgId, "squad");
    ids.orgteamagent = buildTeamLocalAgentDefinitionId(squadId, "lead");
    await fs.mkdir(path.join(orgDir, "agent-teams", "squad"), { recursive: true });
    // A package needs one of these at its root; this one holds only the Org.
    await fs.mkdir(path.join(agentPackageRoot, "agents"));
    await fs.writeFile(path.join(orgDir, "org.md"), `---\nname: ${NAMES.org}\ndescription: search_memory owners E2E\n---\n\nRun the studio.\n`);
    await fs.writeFile(path.join(orgDir, "org-config.json"), JSON.stringify({ members: [
      { memberName: "writer", ref: ids.orgagent, refType: "agent", refScope: "org_local" },
      { memberName: "squad", ref: squadId, refType: "agent_team", refScope: "org_local" },
    ], handoffs: [], avatarUrl: null, defaultLaunchConfig: null }));
    await writeAgent(path.join(orgDir, "agents", "writer"), NAMES.orgAgent);
    await fs.writeFile(path.join(orgDir, "agent-teams", "squad", "team.md"), `---\nname: ${NAMES.squad}\ndescription: search_memory owners E2E\n---\n\nAnswer.\n`);
    await fs.writeFile(path.join(orgDir, "agent-teams", "squad", "team-config.json"), JSON.stringify({ coordinatorMemberName: "lead",
      members: [{ memberName: "lead", ref: "lead", refScope: "team_local" }], handoffs: [], avatarUrl: null }));
    await writeAgent(path.join(orgDir, "agent-teams", "squad", "agents", "lead"), NAMES.orgTeamAgent);
    agentPackageId = (await h.graphql<{ importAgentPackage: Array<{ packageId: string; path: string }> }>(
      "mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId path } }",
      { input: { sourceKind: "LOCAL_PATH", source: agentPackageRoot } })).importAgentPackage
      .find((entry) => entry.path === agentPackageRoot)!.packageId;

    // An installed application with a bundled Team ("Probe Team": "Probe Agent") and its own agent ("Probe Solo").
    applicationRoot = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "sm512-owners-application-")));
    // An application's agent ID holds its package's path in hex. This folder makes the ID long enough for the shortened
    // folder name OW-01 expects, however short the temporary directory's own path is.
    const built = buildConfigurationProbePackage({ destination: path.join(applicationRoot, "a-folder-that-makes-the-package-path-long", "package"), agent: true });
    probeApplicationDir = built.applicationRoot;
    const known = (await h.graphql<{ applicationPackages: Array<{ packageId: string }> }>("{ applicationPackages { packageId } }"))
      .applicationPackages.map((entry) => entry.packageId);
    applicationPackageId = (await h.graphql<{ importApplicationPackage: Array<{ packageId: string }> }>(
      "mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId } }",
      { input: { sourceKind: "LOCAL_PATH", source: built.packageRoot } })).importApplicationPackage
      .find((entry) => !known.includes(entry.packageId))!.packageId;
    ids.appteamagent = buildTeamLocalAgentDefinitionId(
      buildCanonicalApplicationOwnedTeamId(applicationPackageId, CONFIGURATION_PROBE_APPLICATION_ID, "probe-team"), "probe");
    ids.appagent = buildCanonicalApplicationOwnedAgentId(applicationPackageId, CONFIGURATION_PROBE_APPLICATION_ID, "probe-solo");

    ids.renamed = await h.agentDefinition(NAMES.renamed);
    ids.broken = await h.agentDefinition(NAMES.broken);
    ids.deleted = await h.agentDefinition(NAMES.deleted);
    for (const key of ["orgagent", "orgteamagent", "appteamagent", "appagent", "renamed", "broken", "deleted"] as const) {
      await place(key, await folderOf(ids[key]));
    }
    // A definition that never loaded: its files were broken before the server first read them.
    ids.neverloaded = `sm512-never-${unique}`;
    const never = path.join(h.dataDir, "agents", ids.neverloaded);
    await fs.mkdir(never, { recursive: true });
    await fs.writeFile(path.join(never, "agent.md"), "half-written");
    await fs.writeFile(path.join(never, "agent-config.json"), "{ \"toolNames\": [");
    await place("neverloaded", path.join(appConfigProvider.config.getMemoryDir(), "semantic", ids.neverloaded));

    const manager = await h.agentDefinition(`SM512 asker ${unique}`);
    const root = await h.startRoot("agent", { manager });
    asker = { root, runId: root.managerRunId };
  }, 240_000);

  afterAll(async () => {
    if (h) await h.close();
    resetMemorySearchForTests(null);
    resetEmbeddingIndexForTests(null);
    for (const dir of [agentPackageRoot, applicationRoot]) if (dir) await fs.rm(dir, { recursive: true, force: true });
    if (EVIDENCE_DIR && evidence.length) {
      await fs.mkdir(EVIDENCE_DIR, { recursive: true });
      await fs.writeFile(path.join(EVIDENCE_DIR, "search-memory-owners.json"), `${JSON.stringify({ ids, folders, steps: evidence }, null, 2)}\n`);
    }
    if (home) {
      if (priorHome === undefined) delete process.env["HOME"]; else process.env["HOME"] = priorHome;
      await fs.rm(home, { recursive: true, force: true });
    }
  }, 180_000);

  it("OW-01: an Org's own agents and an application's agents are named with their team or org", async () => {
    for (const key of ["appteamagent", "appagent"] as const) {
      expect(path.basename(folders[key]), `${key}: a shortened folder name`).toContain("#");
    }
    expect(await ownerOf("orgagent", "loaded")).toBe(`${NAMES.orgAgent} (${NAMES.org})`);
    expect(await ownerOf("orgteamagent", "loaded")).toBe(`${NAMES.orgTeamAgent} (${NAMES.squad})`);
    expect(await ownerOf("appteamagent", "loaded")).toBe("Probe Agent (Probe Team)");
    expect(await ownerOf("appagent", "loaded")).toBe("Probe Solo");
  }, 180_000);

  it("OW-02: a rename shows at once, and a definition that cannot be read never fails the search", async () => {
    expect(await ownerOf("renamed", "before rename")).toBe(NAMES.renamed);
    await h.graphql("mutation($input: UpdateAgentDefinitionInput!) { updateAgentDefinition(input: $input) { id } }",
      { input: { id: ids.renamed, name: `${NAMES.renamed} again` } });
    expect(await ownerOf("renamed", "after rename")).toBe(`${NAMES.renamed} again`);

    // Broken while the server runs: the loader keeps the last good definition and reports the issue.
    await fs.writeFile(path.join(h.dataDir, "agents", ids.broken, "agent-config.json"), "{ \"toolNames\": [");
    await until(async () => (await h.graphql<{ agentDefinitions: Array<{ id: string; loadIssue: unknown }> }>(
      "{ agentDefinitions { id loadIssue { code } } }")).agentDefinitions.some((entry) => entry.id === ids.broken && entry.loadIssue),
    "the broken definition is reported", 60_000);
    expect(await ownerOf("broken", "broken while running")).toBe(NAMES.broken);

    expect(await ownerOf("neverloaded", "never loaded")).toBe(ids.neverloaded);

    // An application agent's files are read at each lookup. Only this agent is asserted while its file is broken: the
    // definition listing that finds shortened folder names fails as a whole then, as the Agents page does.
    const config = path.join(probeApplicationDir, "agent-teams", "probe-team", "agents", "probe", "agent-config.json");
    const good = await fs.readFile(config, "utf8");
    await fs.writeFile(config, "{ \"toolNames\": [");
    try {
      expect(await ownerOf("appteamagent", "application agent unreadable")).toBe(path.basename(folders.appteamagent));
    } finally {
      await fs.writeFile(config, good);
    }
    expect(await ownerOf("appteamagent", "application agent repaired")).toBe("Probe Agent (Probe Team)");
  }, 240_000);

  it("OW-03: a definition that is gone leaves its ID, or its folder name when the folder says none", async () => {
    expect((await h.graphql<{ deleteAgentDefinition: { success: boolean } }>(
      "mutation($id: String!) { deleteAgentDefinition(id: $id) { success } }", { id: ids.deleted })).deleteAgentDefinition.success).toBe(true);
    expect(await ownerOf("deleted", "agent deleted")).toBe(ids.deleted);

    await h.graphql("mutation($id: String!) { removeAgentPackage(packageId: $id) { packageId } }", { id: agentPackageId });
    expect(await ownerOf("orgagent", "agent package removed")).toBe(ids.orgagent);
    expect(await ownerOf("orgteamagent", "agent package removed")).toBe(ids.orgteamagent);

    await h.graphql("mutation($id: String!) { removeApplicationPackage(packageId: $id) { packageId } }", { id: applicationPackageId });
    expect(await ownerOf("appteamagent", "application removed")).toBe(path.basename(folders.appteamagent));
    expect(await ownerOf("appagent", "application removed")).toBe(path.basename(folders.appagent));
  }, 240_000);
});
