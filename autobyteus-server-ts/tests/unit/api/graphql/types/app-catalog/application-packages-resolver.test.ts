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

/** REQ-010 / AC-008: every operation that installs, reloads or removes application code is an owner action (NA-7). */
const context = (kind: "owner" | "phone") => ({
  requestAbortSignal: new AbortController().signal,
  clientIdentity: kind === "owner" ? { kind: "owner" as const, credentialId: "launch" } : { kind: "phone" as const, deviceId: "phone-1" },
}) as never;

describe("ApplicationPackageResolver owner gate", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("NAS-61 refuses a phone credential on every operation, before any service is reached", async () => {
    const resolver = new ApplicationPackageResolver();
    const phone = context("phone");
    const refused = { extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } };
    await expect(resolver.applicationPackages(phone)).rejects.toMatchObject(refused);
    await expect(resolver.applicationPackageDetails("p", phone)).rejects.toMatchObject(refused);
    await expect(resolver.importApplicationPackage({ sourceKind: "LOCAL_PATH", source: "/x" } as never, phone)).rejects.toMatchObject(refused);
    await expect(resolver.reloadApplicationPackage("p", phone)).rejects.toMatchObject(refused);
    await expect(resolver.removeApplicationPackage("p", phone)).rejects.toMatchObject(refused);
    for (const service of [...Object.values(queries), ...Object.values(commands)]) expect(service).not.toHaveBeenCalled();
  });

  it("NAS-60 lets the owner through to the services", async () => {
    const resolver = new ApplicationPackageResolver();
    const owner = context("owner");
    await expect(resolver.applicationPackages(owner)).resolves.toEqual([]);
    await expect(resolver.importApplicationPackage({ sourceKind: "LOCAL_PATH", source: " /x " } as never, owner)).resolves.toEqual([]);
    expect(commands.importApplicationPackage).toHaveBeenCalledWith({ sourceKind: "LOCAL_PATH", source: " /x " });
    await expect(resolver.reloadApplicationPackage("p", owner)).resolves.toEqual([]);
    await expect(resolver.removeApplicationPackage("p", owner)).resolves.toEqual([]);
  });
});
