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

/**
 * The list, Install, Update and Reinstall of a listed application. Who may call them is decided by the GraphQL permission
 * check, proven over `/graphql` (autobyteus-782, phone-list-surface E2E).
 */
describe("ApplicationListingResolver", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("NAS-60 answers the view with an upper-case status and plain items", async () => {
    service.view.mockResolvedValueOnce({
      status: "unreachable",
      items: [{ listingId: "acme/todo", name: "Todo", description: null, publisher: null, version: null, icon: null, translations: null,
        needsNewerAutoByteus: false, installedPackageId: "p", installedVersion: "1.0.0", updateAvailable: false, busy: false }],
    } as never);
    const listing = await new ApplicationListingResolver().applicationListing(true);
    expect(service.view).toHaveBeenCalledWith(true);
    expect(listing).toEqual({ status: "UNREACHABLE", items: [expect.objectContaining({ listingId: "acme/todo", installedVersion: "1.0.0", translations: null })] });
  });

  it("reinstalls and returns the listing view", async () => {
    const resolver = new ApplicationListingResolver();
    expect(await resolver.reinstallListedApplication("acme/todo")).toEqual({ status: "VERIFIED", items: [] });
    expect(service.reinstall).toHaveBeenCalledWith("acme/todo");
    service.reinstall.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_PACKAGE_REFUSED", "Use Update."));
    await expect(resolver.reinstallListedApplication("acme/todo"))
      .rejects.toMatchObject({ message: "Use Update.", extensions: { code: "APPLICATION_PACKAGE_REFUSED" } });
  });

  it("reports a refusal with its code and reason", async () => {
    service.install.mockRejectedValueOnce(new ApplicationPackageError("APPLICATION_NEEDS_NEWER_AUTOBYTEUS", "Todo needs a newer AutoByteus."));
    await expect(new ApplicationListingResolver().installListedApplication("acme/todo"))
      .rejects.toMatchObject({ message: "Todo needs a newer AutoByteus.", extensions: { code: "APPLICATION_NEEDS_NEWER_AUTOBYTEUS" } });
    service.update.mockRejectedValueOnce(new Error("disk full"));
    await expect(new ApplicationListingResolver().updateListedApplication("acme/todo"))
      .rejects.toMatchObject({ message: "disk full", extensions: { code: "APPLICATION_PACKAGE_REFUSED" } });
  });
});
