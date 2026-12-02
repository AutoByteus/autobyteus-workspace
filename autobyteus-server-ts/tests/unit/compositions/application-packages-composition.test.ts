/**
 * The wiring of the application packages' lifecycle owners (design-spec Ownership Map): one command service, one
 * listing service over the signed list, and the busy state the listing shows is the command service's own.
 */
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { composeApplicationPackages } from "../../../src/compositions/application-packages-composition.js";
import { ApplicationListingService } from "../../../src/application-packages/listing/application-listing-service.js";
import { ApplicationPackageCommandService } from "../../../src/application-packages/services/application-package-command-service.js";
import { TestListingWeb } from "../../helpers/application-listing-publisher.js";
import { packTestApplication } from "../../helpers/application-package-archive.js";

let dataDir: string;
beforeEach(async () => { dataDir = await fs.mkdtemp(path.join(os.tmpdir(), "compose-packages-")); });
afterEach(async () => { await fs.rm(dataDir, { recursive: true, force: true }); });

const compose = (web: TestListingWeb, extra: object = {}) => composeApplicationPackages({
  dataDir,
  registry: { listListingPackageRecords: async () => [], findPackageRecord: async () => null } as never,
  provider: {} as never,
  catalogTransition: {} as never,
  definitionChanges: {} as never,
  listingSource: web.source,
  fetch: web.fetch,
  ...extra,
});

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

  it("with no listing source in the call it reads the environment's, which fails closed without a key", async () => {
    vi.stubEnv("AUTOBYTEUS_APPLICATIONS_LISTING_URL", "https://listing.test/applications-listing.json");
    vi.stubEnv("AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY", "");
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const web = new TestListingWeb();
      web.publishListing([]);
      const { applicationListingService } = compose(web, { listingSource: undefined });
      expect((await applicationListingService.view(true)).status).toBe("unverified");
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
