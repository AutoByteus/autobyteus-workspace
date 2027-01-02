import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";
import type { ApplicationCatalogEntry } from "../../../../../../src/application-bundles/domain/models.js";

const application = (localId: string, overrides: Partial<ApplicationCatalogEntry>): ApplicationCatalogEntry => ({
  id: `application-file:${localId}__${localId}`, projectFolder: null, localApplicationId: localId, packageId: `application-file:${localId}`,
  name: "Garden Planner", description: "Plan your beds.", translations: null, iconAssetPath: null,
  bundleResources: [], executionResourceSlots: [], agentTools: [], writable: true, ...overrides,
});
const translations = { "zh-CN": { name: "花园规划", description: "规划你的花圃。" } };
const translated = application("garden-planner", { translations });
const plain = application("todo", { name: "Todo" });
const bundleService = {
  listApplications: vi.fn(async () => [translated, plain]),
  getApplicationById: vi.fn(async (id: string) => [translated, plain].find((entry) => entry.id === id) ?? null),
};
vi.mock("../../../../../../src/api/graphql/studio-application-api-services.js", () => ({
  getStudioApplicationBundleService: () => bundleService,
}));

import { ApplicationResolver } from "../../../../../../src/api/graphql/types/application.js";

/** autobyteus-1001: the node sends every language's texts; the window picks the one of its language. */
describe("ApplicationResolver: an application's texts in other languages", () => {
  it("sends them beside the manifest's own name in the list, and null for an application without", async () => {
    const [first, second] = await new ApplicationResolver().listApplications();
    expect(first).toMatchObject({ name: "Garden Planner", description: "Plan your beds.", translations });
    expect(second).toMatchObject({ name: "Todo", translations: null });
  });

  it("sends them with one application's details", async () => {
    await expect(new ApplicationResolver().application(translated.id)).resolves.toMatchObject({ name: "Garden Planner", translations });
    await expect(new ApplicationResolver().application(plain.id)).resolves.toMatchObject({ translations: null });
  });
});
