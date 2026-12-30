import path from "node:path";
import { expect, onTestFinished, vi } from "vitest";
import { EpisodicCatalogStore } from "../../src/agent-episodic-catalog/store/episodic-catalog-store.js";
import { MemoryHomes } from "../../src/agent-memory/store/memory-homes.js";
import { appConfigProvider } from "../../src/config/app-config-provider.js";

/**
 * The two semantic memory sections of a run in an application's memory home, exactly as the requirements give them
 * (autobyteus-978 DEC-002). The node's wording is asserted where the sections were introduced.
 */
export const applicationSemanticSections = (agentFolder: string, globalFolder: string): string =>
  `## Semantic Memory\n\nYour semantic memory is the folder \`${agentFolder}\`. It belongs to you and is shared by all your runs in this application. Write the reusable knowledge you learn there as documents; how you organize them is up to you and your skills.\n\n## Global Semantic Memory\n\nThe global semantic memory of this application is the folder \`${globalFolder}\`. It is shared by every agent of this application: facts that are true for everyone, such as what the product is, the words it uses and the user's standing rules. Read it when you need such facts. Write there only what is true for every agent; keep what only you need in your own semantic memory.`;

/** The node has a catalog for the same definition in both cases. Only the application's may appear. */
export const prepareApplicationMemory = async (dataDir: string, definitionId: string, withCatalog: boolean) => {
  const homes = new MemoryHomes(path.join(dataDir, "memory"));
  const app = homes.ofApplication("brief-studio");
  const root = vi.spyOn(appConfigProvider.config, "getMemoryDir").mockReturnValue(homes.platform.dir);
  onTestFinished(() => { root.mockRestore(); });
  const store = new EpisodicCatalogStore();
  await store.writeCatalog(homes.platform, definitionId, "Node catalog contents");
  if (withCatalog) await store.writeCatalog(app, definitionId, "Application catalog contents");

  return {
    appMemory: app.dir,
    expectCatalogIn(prompt: string) {
      expect(prompt).not.toContain(homes.platform.episodicRootDir());
      expect(prompt).not.toContain("catalog contents");
      if (withCatalog) {
        expect(prompt).toContain("## Episodic Memory");
        expect(prompt).toContain(path.join(app.agentEpisodicDir(definitionId), "catalog.md"));
      } else {
        expect(prompt).not.toContain("## Episodic Memory");
      }
    },
  };
};
