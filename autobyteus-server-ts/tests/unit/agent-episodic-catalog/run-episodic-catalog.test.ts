import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { episodicCatalogOfRun } from "../../../src/agent-episodic-catalog/services/run-episodic-catalog.js";
import { EpisodicCatalogStore } from "../../../src/agent-episodic-catalog/store/episodic-catalog-store.js";
import { MemoryHomes } from "../../../src/agent-memory/store/memory-homes.js";

describe("episodicCatalogOfRun", () => {
  const store = new EpisodicCatalogStore();
  const agentDefinitionId = "team-local-agent:t:writer";
  let dataDir: string;
  let homes: MemoryHomes;
  beforeEach(async () => {
    dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "run-catalog-"));
    homes = new MemoryHomes(path.join(dataDir, "memory"));
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await fs.rm(dataDir, { recursive: true, force: true });
  });

  it("silently omits the section until this definition's file exists, then finds it from a Team member's folder", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const run = { agentDefinitionId, memoryDir: path.join(homes.platform.dir, "agent_teams", "team", "writer") };
    expect(await episodicCatalogOfRun(run, homes)).toBeNull();
    expect(await fs.readdir(dataDir)).toEqual([]);
    await store.writeCatalog(homes.platform, "other", "Other runs");
    expect(await episodicCatalogOfRun(run, homes)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
    await store.writeCatalog(homes.platform, agentDefinitionId, "Earlier runs");
    expect(await episodicCatalogOfRun(run, homes)).toBe(
      path.join(homes.platform.dir, "episodic", "team-local-agent%3At%3Awriter", "catalog.md"),
    );
  });

  it("never substitutes the node's catalog for the application's, even for the same definition", async () => {
    await store.writeCatalog(homes.platform, agentDefinitionId, "Node runs");
    const app = homes.ofApplication("brief-studio");
    const run = { agentDefinitionId, memoryDir: path.join(app.dir, "agents", "run") };
    expect(await episodicCatalogOfRun(run, homes)).toBeNull();
    await store.writeCatalog(app, agentDefinitionId, "Application runs");
    expect(await episodicCatalogOfRun(run, homes)).toBe(path.join(app.agentEpisodicDir(agentDefinitionId), "catalog.md"));
  });

  it("gives no path without a run folder in a known home", async () => {
    await store.writeCatalog(homes.platform, agentDefinitionId, "Node runs");
    for (const memoryDir of [null, path.join(dataDir, "workspace")]) {
      expect(await episodicCatalogOfRun({ agentDefinitionId, memoryDir }, homes)).toBeNull();
    }
  });

  it("warns and omits the catalog on a naming or filesystem failure instead of preventing startup", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const memoryDir = path.join(homes.platform.dir, "agents", "run");
    expect(await episodicCatalogOfRun({ agentDefinitionId: "", memoryDir }, homes)).toBeNull();
    expect(warn).toHaveBeenCalledWith("EPISODIC_CATALOG_NOT_TOLD", { definitionId: "", reason: expect.any(String) });

    await fs.mkdir(homes.platform.dir);
    await fs.writeFile(homes.platform.episodicRootDir(), "Not a directory");
    expect(await episodicCatalogOfRun({ agentDefinitionId, memoryDir }, homes)).toBeNull();
    expect(warn).toHaveBeenCalledWith("EPISODIC_CATALOG_NOT_TOLD", { definitionId: agentDefinitionId, reason: expect.any(String) });
  });
});
