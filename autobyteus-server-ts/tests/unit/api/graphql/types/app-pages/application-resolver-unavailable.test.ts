import "reflect-metadata";
import { buildCanonicalApplicationId } from "../../../../../../src/application-bundles/utils/application-bundle-identity.js";
import { buildLocalApplicationPackageId } from "../../../../../../src/application-packages/utils/application-package-root-summary.js";
import { describe, expect, it, vi } from "vitest";

import type { UnavailableApplication } from "../../../../../../src/application-bundles/domain/unavailable-application.js";

const unavailable: UnavailableApplication = {
  projectFolder: null,
  localApplicationId: "lead-radar",
  applicationId: "application-listing:lead-radar__lead-radar",
  packageId: "application-listing:lead-radar",
  name: "Lead Radar",
  translations: { "zh-CN": { name: "线索雷达" } },
  installedVersion: "1.1.0",
  sourceKind: "LISTING",
  removable: true,
  listingId: "autobyteus/lead-radar",
  fileName: null,
  refusal: "MADE_FOR_OLDER_AUTOBYTEUS",
  detail: "Unsupported ui.frontendSdkContractVersion '6'. (/Users/someone/.autobyteus/packages/lead-radar)",
};
const bundleService = { listUnavailableApplications: vi.fn(async () => [structuredClone(unavailable)]) };
vi.mock("../../../../../../src/api/graphql/studio-application-api-services.js", () => ({
  getStudioApplicationBundleService: () => bundleService,
}));

import { ApplicationResolver } from "../../../../../../src/api/graphql/types/application.js";

const context = (kind: "owner" | "phone" | "none") => ({
  requestAbortSignal: new AbortController().signal,
  clientIdentity: kind === "owner" ? { kind: "owner" as const, credentialId: "launch" }
    : kind === "phone" ? { kind: "phone" as const, deviceId: "phone-1" } : undefined,
}) as never;

/** autobyteus-816, Data Contract B: open to every credential (the phone reads it); the node's message to the owner only. */
describe("ApplicationResolver.listUnavailableApplications", () => {
  it("keeps the canonical IDs for the same local ID in different folders, but restricts the diagnostic to the owner", async () => {
    const rows = ["/one", "/two"].map((root): UnavailableApplication => {
      const packageId = buildLocalApplicationPackageId(root);
      return {
        ...unavailable, packageId, applicationId: buildCanonicalApplicationId(packageId, "sample"),
        sourceKind: "LOCAL_PATH", listingId: null, installedVersion: null, detail: "Invalid manifest in " + root,
      };
    });
    const resolver = new ApplicationResolver();
    bundleService.listUnavailableApplications.mockResolvedValueOnce(rows).mockResolvedValueOnce(rows);
    const phone = await resolver.listUnavailableApplications(context("phone"));
    expect(phone).toEqual(rows.map((row) => ({ ...row, detail: null })));
    expect(new Set(phone.map((row) => row.applicationId)).size).toBe(2);
    expect(await resolver.listUnavailableApplications(context("owner"))).toEqual(rows);
  });

  it("gives the owner the node's message", async () => {
    await expect(new ApplicationResolver().listUnavailableApplications(context("owner"))).resolves.toEqual([unavailable]);
  });

  it.each(["phone", "none"] as const)("lists the refused applications for a %s credential without the node's message", async (kind) => {
    await expect(new ApplicationResolver().listUnavailableApplications(context(kind))).resolves.toEqual([
      { ...unavailable, detail: null },
    ]);
  });
});
