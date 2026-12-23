import "reflect-metadata";
import { beforeEach, describe, expect, it, vi } from "vitest";

const queries = { listApplicationPackages: vi.fn(async () => []), getApplicationPackageDetails: vi.fn(async () => null) };
const commands = {
  importApplicationPackage: vi.fn(async () => []),
  reloadApplicationPackage: vi.fn(async () => []),
  removeApplicationPackage: vi.fn(async () => []),
};
vi.mock("../../../../../../src/api/graphql/studio-application-api-services.js", () => ({
  getStudioApplicationPackageQueries: () => queries,
  getStudioApplicationPackageCommands: () => commands,
}));

import { ApplicationPackageResolver } from "../../../../../../src/api/graphql/types/application-packages.js";

/**
 * The operations that install, reload or remove application code. Who may call them is decided by the GraphQL permission
 * check, proven over `/graphql` (autobyteus-782, phone-list-surface E2E).
 */
describe("ApplicationPackageResolver", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("NAS-60 passes each operation to its service", async () => {
    const resolver = new ApplicationPackageResolver();
    await expect(resolver.applicationPackages()).resolves.toEqual([]);
    await expect(resolver.importApplicationPackage({ sourceKind: "LOCAL_PATH", source: " /x " } as never)).resolves.toEqual([]);
    expect(commands.importApplicationPackage).toHaveBeenCalledWith({ sourceKind: "LOCAL_PATH", source: " /x " });
    await expect(resolver.reloadApplicationPackage("p")).resolves.toEqual([]);
    await expect(resolver.removeApplicationPackage("p")).resolves.toEqual([]);
  });
});
