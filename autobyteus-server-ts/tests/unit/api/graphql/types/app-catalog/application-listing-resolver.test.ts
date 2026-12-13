import "reflect-metadata";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationPackageError } from "../../../../../../src/application-packages/application-package-error.js";

const service = {
  view: vi.fn(async () => ({ status: "verified", items: [] })),
  install: vi.fn(async () => ({ status: "verified", items: [] })),
  reinstall: vi.fn(async () => ({ status: "verified", items: [] })),
  update: vi.fn(async () => ({ status: "verified", items: [] })),
};
vi.mock("../../../../../../src/api/graphql/studio-application-api-services.js", () => ({ getStudioApplicationListing: () => service }));

import { ApplicationListingResolver } from "../../../../../../src/api/graphql/types/application-listing.js";

/** REQ-010 / AC-008: the list, Install and Update of a listed application are owner actions (NA-7). */
const context = (kind: "owner" | "phone") => ({
  requestAbortSignal: new AbortController().signal,
  clientIdentity: kind === "owner" ? { kind: "owner" as const, credentialId: "launch" } : { kind: "phone" as const, deviceId: "phone-1" },
}) as never;

describe("ApplicationListingResolver", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("NAS-61 refuses a phone credential on every operation, before the listing service is reached", async () => {
    const resolver = new ApplicationListingResolver();
    const refused = { extensions: { code: "NODE_ROUTE_NOT_PERMITTED" } };
    await expect(resolver.applicationListing(true, context("phone"))).rejects.toMatchObject(refused);
    await expect(resolver.installListedApplication("acme/todo", context("phone"))).rejects.toMatchObject(refused);
    await expect(resolver.updateListedApplication("acme/todo", context("phone"))).rejects.toMatchObject(refused);
    await expect(resolver.reinstallListedApplication("acme/todo", context("phone"))).rejects.toMatchObject(refused);
    for (const operation of Object.values(service)) expect(operation).not.toHaveBeenCalled();
  });

  it("NAS-60 answers the owner the view with an upper-case status and plain items", async () => {
    service.view.mockResolvedValueOnce({
      status: "unreachable",
      items: [{ listingId: "acme/todo", name: "Todo", description: null, publisher: null, version: null, icon: null, translations: null,
        needsNewerAutoByteus: false, installedPackageId: "p", installedVersion: "1.0.0", updateAvailable: false, busy: false }],
    } as never);
    const listing = await new ApplicationListingResolver().applicationListing(true, context("owner"));
    expect(service.view).toHaveBeenCalledWith(true);
    expect(listing).toEqual({ status: "UNREACHABLE", items: [expect.objectContaining({ listingId: "acme/todo", installedVersion: "1.0.0", translations: null })] });
  });

  it("reinstalls only for the owner and returns the listing view", async () => {
    const resolver = new ApplicationListingResolver();
    expect(await resolver.reinstallListedApplication("acme/todo", context("owner"))).toEqual({ status: "VERIFIED", items: [] });
    expect(service.reinstall).toHaveBeenCalledWith("acme/todo");
    service.reinstall.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", "Use Update."));
    await expect(resolver.reinstallListedApplication("acme/todo", context("owner")))
      .rejects.toMatchObject({ message: "Use Update.", extensions: { code: "APPLICATION_PACKAGE_REFUSED" } });
  });

  it("reports a refusal with its code and reason", async () => {
    service.install.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_NEEDS_NEWER_AUTOBYTEUS", "Todo needs a newer AutoByteus."));
    await expect(new ApplicationListingResolver().installListedApplication("acme/todo", context("owner")))
      .rejects.toMatchObject({ message: "Todo needs a newer AutoByteus.", extensions: { code: "APPLICATION_NEEDS_NEWER_AUTOBYTEUS" } });
    service.update.mockRejectedValueOnce(new Error("disk full"));
    await expect(new ApplicationListingResolver().updateListedApplication("acme/todo", context("owner")))
      .rejects.toMatchObject({ message: "disk full", extensions: { code: "APPLICATION_PACKAGE_REFUSED" } });
  });
});
