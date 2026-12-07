/**
 * The wiring of the application packages' lifecycle owners (design-spec Ownership Map): one command service, one
 * listing service over the signed list, and the busy state the listing shows is the command service's own.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { composeApplicationPackages, composeNodeApplicationPackages } from "../../../src/compositions/application-packages-composition.js";
import { ApplicationListingService } from "../../../src/application-packages/listing/application-listing-service.js";
import { ApplicationPackageCommandService } from "../../../src/application-packages/services/application-package-command-service.js";
import { TestListingWeb } from "../../helpers/application-listing-publisher.js";
import { packTestApplication } from "../../helpers/application-package-archive.js";

let dataDir: string;
beforeEach(async () => { dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "compose-packages-")); });
afterEach(async () => { await fs.rm(dataDir, { recursive: true, force: true }); });

const inputs = { dataDir: "", registry: { listListingPackageRecords: async () => [], findPackageRecord: async () => null } as never, provider: {} as never, hostManagement: { catalogTransition: {} as never, linkTrust: {} as never }, definitionChanges: {} as never };
const compose = (web: TestListingWeb) => composeApplicationPackages({ ...inputs, dataDir, listingSource: web.source, fetch: web.fetch });

describe("composeApplicationPackages", () => {
  it("builds the command service and a listing service that reads the given source with the given fetch", async () => {
    const web = new TestListingWeb();
    const { bytes } = await packTestApplication("todo");
    web.publishListing([web.publishPackage(bytes, { id: "acme/todo", version: "1.0.0", name: "Todo" })]);
    const { packageCommandService, applicationListingService } = compose(web);
    expect(packageCommandService).toBeInstanceOf(ApplicationPackageCommandService);
    expect(applicationListingService).toBeInstanceOf(ApplicationListingService);
    const view = await applicationListingService.view(true);
    expect(view.status).toBe("verified");
    expect(view.items.map((item) => item.listingId)).toEqual(["acme/todo"]);
    expect(web.requested).toEqual([web.source.url, `${web.source.url}.sig`]);
  });

  it("the running node's composition reads the listing's address and key from the environment once, which fails closed without a key", async () => {
    vi.stubEnv("AUTOBYTEUS_APPLICATIONS_LISTING_URL", "https://listing.test/applications-listing.json");
    vi.stubEnv("AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY", "");
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const web = new TestListingWeb();
    web.publishListing([]);
    vi.stubGlobal("fetch", web.fetch);
    try {
      const { packageCommandService, applicationListingService } = composeNodeApplicationPackages({ ...inputs, dataDir });
      expect(packageCommandService).toBeInstanceOf(ApplicationPackageCommandService);
      expect((await applicationListingService.view(true)).status).toBe("unverified");
      expect(web.requested[0]).toBe("https://listing.test/applications-listing.json");
    } finally {
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    }
  });
});
