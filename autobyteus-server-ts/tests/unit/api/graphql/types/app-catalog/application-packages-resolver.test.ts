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
import { ApplicationPackageError } from "../../../../../../src/application-packages/application-package-error.js";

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
    // Missing answers mean "no".
    expect(commands.importApplicationPackage).toHaveBeenCalledWith({ sourceKind: "LOCAL_PATH", source: " /x ", acceptUncheckedFile: false, replace: false });
    await expect(resolver.reloadApplicationPackage("p")).resolves.toEqual([]);
    await expect(resolver.removeApplicationPackage("p")).resolves.toEqual([]);
  });

  it("passes the owner's two answers about a package file to the command service", async () => {
    await new ApplicationPackageResolver().importApplicationPackage({ sourceKind: "LOCAL_PATH", source: "/a.tar.gz", acceptUncheckedFile: true, replace: true } as never);
    expect(commands.importApplicationPackage).toHaveBeenCalledWith({ sourceKind: "LOCAL_PATH", source: "/a.tar.gz", acceptUncheckedFile: true, replace: true });
  });

  it("answers a refusal with its code, and with the application only where the refusal names one", async () => {
    const resolver = new ApplicationPackageResolver();
    const input = { sourceKind: "LOCAL_PATH", source: "/a.tar.gz" } as never;
    commands.importApplicationPackage.mockRejectedValueOnce(new ApplicationPackageError(
      "APPLICATION_ALREADY_INSTALLED", "Todo is already installed from a file.", { packageId: "application-file:todo", name: "Todo" }));
    await expect(resolver.importApplicationPackage(input)).rejects.toMatchObject({
      message: "Todo is already installed from a file.",
      extensions: { code: "APPLICATION_ALREADY_INSTALLED", application: { packageId: "application-file:todo", name: "Todo" } },
    });
    commands.importApplicationPackage.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_FILE_NOT_CHECKED", "Not checked."));
    const unchecked: unknown = await resolver.importApplicationPackage(input).catch((error: unknown) => error);
    expect((unchecked as { extensions: Record<string, unknown> }).extensions).toEqual({ code: "APPLICATION_FILE_NOT_CHECKED" });
    commands.importApplicationPackage.mockRejectedValueOnce(new Error("This folder is not an application package."));
    await expect(resolver.importApplicationPackage(input)).rejects.toMatchObject({ extensions: { code: "APPLICATION_PACKAGE_REFUSED" } });
  });
});
