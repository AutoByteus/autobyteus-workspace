import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { buildCanonicalApplicationOwnedTeamId } from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { buildTeamLocalAgentDefinitionId } from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import { AgentSemanticMemory } from "../../../src/agent-memory/services/agent-semantic-memory.js";
import { memoryHomesOf } from "../../../src/agent-memory/store/memory-homes.js";
import { EPISODIC_CATALOG_FILE_NAME, EpisodicCatalogStore } from "../../../src/agent-episodic-catalog/store/episodic-catalog-store.js";
import { SemanticMemoryWorkspace } from "../../../src/workspaces/semantic-memory-workspace.js";

/**
 * One definition folder name rule (autobyteus-554 SR-009, DEC-016, AC-013; autobyteus-576 REQ-001: the limit is 255 bytes,
 * the file name limit): `encodeURIComponent(id)` up to 255 bytes;
 * a longer one is its first 120 bytes (never inside a `%XX`), `#`, and 16 hex characters of the ID's SHA-256. The
 * semantic folder, the episodic catalog folder and the Semantic tab's workspace lookup all use it (CRR-003 CR-002:
 * a bundled team-local run failed with ENAMETOOLONG).
 */
let memoryDir: string;

beforeEach(async () => {
  memoryDir = path.join(await fs.mkdtemp(path.join(os.tmpdir(), "definition-folder-names-")), "memory");
});
afterEach(async () => {
  await fs.rm(path.dirname(memoryDir), { recursive: true, force: true });
});

const platformHome = () => memoryHomesOf(memoryDir).platform;
const nameOf = (id: string): string => path.basename(platformHome().agentSemanticDir(id));
const prepare = (semanticMemory: AgentSemanticMemory, agentDefinitionId: string) =>
  semanticMemory.prepareForRun({ agentDefinitionId, memoryDir: path.join(memoryDir, "agents", "run-1") });
const hash16 = (id: string): string => createHash("sha256").update(id).digest("hex").slice(0, 16);

/** An application-bundled team-local agent, as RE-05's Brief Studio researcher: the bundle's path is in hex, twice. */
const bundledTeamLocalId = (localAgentId = "researcher"): string => buildTeamLocalAgentDefinitionId(
  buildCanonicalApplicationOwnedTeamId(
    `application-local:${encodeURIComponent("/Users/someone/autobyteus_org/autobyteus-worktrees/semantic-memory-for-every-agent/applications/brief-studio/dist/importable-package")}`,
    "brief-studio",
    "brief-studio-team",
  ),
  localAgentId,
);

describe("definition folder names that fit (unchanged)", () => {
  it.each([
    "computer-use-operator",
    "team-local-agent:marketing-team:marketing-reply-scout",
    "app-agent__6a2f9c__brief-writer",
    "x".repeat(201),
    "x".repeat(255),
    `${"y".repeat(252)}:`,
  ])("%s keeps exactly encodeURIComponent(id)", (id) => {
    expect(encodeURIComponent(id).length).toBeLessThanOrEqual(255);
    expect(nameOf(id)).toBe(encodeURIComponent(id));
  });
});

describe("definition folder names that do not fit (shortened)", () => {
  it("shortens a bundled team-local ID to a name every file system accepts (RE-05's 439 bytes)", () => {
    const id = bundledTeamLocalId();
    expect(encodeURIComponent(id).length).toBeGreaterThan(255);
    const name = nameOf(id);
    expect(name).toBe(`${encodeURIComponent(id).slice(0, 120)}#${hash16(id)}`);
    expect(Buffer.byteLength(name)).toBe(137);
  });

  it("shortens from 256 bytes on (autobyteus-576 AC-001)", () => {
    const id = "x".repeat(256);
    expect(nameOf(id)).toBe(`${"x".repeat(120)}#${hash16(id)}`);
    const escaped = `${"y".repeat(253)}:`;
    expect(encodeURIComponent(escaped).length).toBe(256);
    expect(nameOf(escaped)).toBe(`${"y".repeat(120)}#${hash16(escaped)}`);
  });

  it("gives two long IDs that share the first 120 bytes different names, and never a full name's", () => {
    const researcher = nameOf(bundledTeamLocalId("researcher"));
    const writer = nameOf(bundledTeamLocalId("writer"));
    expect(researcher.slice(0, 120)).toBe(writer.slice(0, 120));
    expect(researcher).not.toBe(writer);
    expect(encodeURIComponent(researcher)).not.toBe(researcher);
  });

  // N-13: the 120-byte cut never falls inside a `%XX` escape, so the kept prefix always decodes.
  it.each([
    [117, 120],
    [118, 118],
    [119, 119],
    [120, 120],
  ])("an escape starting at byte %i keeps a prefix of %i bytes that decodes", (escapeStart, kept) => {
    const id = `${"a".repeat(escapeStart)}:${"b".repeat(200)}`;
    const encoded = encodeURIComponent(id);
    expect(encoded.slice(escapeStart, escapeStart + 3)).toBe("%3A");
    const name = nameOf(id);
    const prefix = name.slice(0, name.indexOf("#"));
    expect(prefix).toBe(encoded.slice(0, kept));
    expect(() => decodeURIComponent(prefix)).not.toThrow();
    expect(name).toBe(`${prefix}#${hash16(id)}`);
  });

  it("keeps whole escapes for an ID of multi-byte characters", () => {
    const id = "研究".repeat(40);
    const name = nameOf(id);
    const prefix = name.slice(0, name.indexOf("#"));
    expect(prefix.length).toBe(117);
    expect(decodeURIComponent(prefix)).toBe("研究".repeat(6) + "研");
  });
});

describe("reading a folder name back (autobyteus-512: whose a semantic folder is)", () => {
  it("gives the ID of a full name, and null for a shortened name or one the rule never made", () => {
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    for (const id of ["computer-use-operator", "team-local-agent:se:designer", "研究 notes", "100%"]) {
      expect(semanticMemory.definitionIdOf(semanticMemory.folderOf(id))).toBe(id);
    }
    expect(semanticMemory.definitionIdOf(semanticMemory.folderOf(bundledTeamLocalId()))).toBeNull();
    expect(semanticMemory.definitionIdOf(path.join(memoryDir, "semantic", "100%"))).toBeNull();
  });
});

describe("one name for a long ID everywhere (AC-013)", () => {
  it.each([
    ["255 bytes: the full name", `${"y".repeat(252)}:`, false],
    ["256 bytes: the shortened name", `${"y".repeat(253)}:`, true],
  ])("%s, the same for the semantic folder, the episodic folder and the semantic_ws_ lookup (autobyteus-576 AC-001)", async (_label, id, shortened) => {
    const home = platformHome();
    const semanticMemory = new AgentSemanticMemory({ memoryDir });
    const name = path.basename(home.agentSemanticDir(id));
    expect(name.includes("#")).toBe(shortened);
    expect(name).toBe(shortened ? `${"y".repeat(120)}#${hash16(id)}` : encodeURIComponent(id));
    expect(path.basename(home.agentEpisodicDir(id))).toBe(name);
    const { agentFolder } = await prepare(semanticMemory, id);
    expect(agentFolder).toBe(semanticMemory.folderOf(id));
    expect(path.basename(agentFolder!)).toBe(name);
    await fs.writeFile(path.join(agentFolder!, "notes.md"), "# Notes\n");
    const workspace = await SemanticMemoryWorkspace.open(`semantic_ws_${encodeURIComponent(id)}`, semanticMemory);
    expect(workspace.getBasePath()).toBe(agentFolder);
  });

  it("prepares the semantic folder, writes the catalog and opens the Semantic tab's workspace under the same name", async () => {
    const id = bundledTeamLocalId();
    const home = platformHome();
    const semanticMemory = new AgentSemanticMemory({ memoryDir });

    const folders = await prepare(semanticMemory, id);
    expect(folders.agentFolder).toBe(semanticMemory.folderOf(id));
    expect((await fs.stat(folders.agentFolder!)).isDirectory()).toBe(true);
    expect(path.basename(home.agentEpisodicDir(id))).toBe(path.basename(folders.agentFolder!));

    const store = new EpisodicCatalogStore();
    expect(await store.writeCatalog(home, id, "# Catalog\n")).toBe(true);
    expect(await fs.readFile(path.join(home.agentEpisodicDir(id), EPISODIC_CATALOG_FILE_NAME), "utf8")).toBe("# Catalog\n");

    // The workspace ID stays the full encoded ID; only the folder is named by the rule.
    await fs.writeFile(path.join(folders.agentFolder!, "notes.md"), "# Notes\n");
    const workspace = await SemanticMemoryWorkspace.open(`semantic_ws_${encodeURIComponent(id)}`, semanticMemory);
    expect(workspace.getBasePath()).toBe(folders.agentFolder);
    expect(await semanticMemory.folderState(id)).toEqual({ folderPath: folders.agentFolder, exists: true, isEmpty: false });
  });

  it("does not read a shortened catalog folder back as a definition; full names still are", async () => {
    const home = platformHome();
    const store = new EpisodicCatalogStore();
    const longId = bundledTeamLocalId();
    for (const id of [longId, "computer-use-operator", "team-local-agent:se:designer"]) await store.writeCatalog(home, id, "# Catalog\n");
    await fs.mkdir(path.join(home.episodicRootDir(), "%20"));
    expect(await store.listCatalogDefinitionIds(home)).toEqual(["computer-use-operator", "team-local-agent:se:designer"]);
  });
});
