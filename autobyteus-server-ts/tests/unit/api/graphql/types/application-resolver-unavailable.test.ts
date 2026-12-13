import "reflect-metadata";
import { describe, expect, it, vi } from "vitest";

const unavailable = {
  applicationId: "application-listing:lead-radar__lead-radar",
  packageId: "application-listing:lead-radar",
  name: "Lead Radar",
  installedVersion: "1.1.0",
  sourceKind: "LISTING",
  removable: true,
  listingId: "autobyteus/lead-radar",
  fileName: null,
  refusal: "MADE_FOR_OLDER_AUTOBYTEUS",
  detail: "Unsupported ui.frontendSdkContractVersion '6'. (/Users/someone/.autobyteus/packages/lead-radar)",
};
const bundleService = { listUnavailableApplications: vi.fn(async () => [structuredClone(unavailable)]) };
vi.mock("../../../../../src/api/graphql/studio-application-api-services.js", () => ({
  getStudioApplicationBundleService: () => bundleService,
}));

import { ApplicationResolver } from "../../../../../src/api/graphql/types/application.js";

const context = (kind: "owner" | "phone" | "none") => ({
  requestAbortSignal: new AbortController().signal,
  clientIdentity: kind === "owner" ? { kind: "owner" as const, credentialId: "launch" }
    : kind === "phone" ? { kind: "phone" as const, deviceId: "phone-1" } : undefined,
}) as never;

/** autobyteus-816, Data Contract B: open to every credential (the phone reads it); the node's message to the owner only. */
describe("ApplicationResolver.listUnavailableApplications", () => {
  it("gives the owner the node's message", async () => {
    await expect(new ApplicationResolver().listUnavailableApplications(context("owner"))).resolves.toEqual([unavailable]);
  });

  it.each(["phone", "none"] as const)("lists the refused applications for a %s credential without the node's message", async (kind) => {
    await expect(new ApplicationResolver().listUnavailableApplications(context(kind))).resolves.toEqual([
      { ...unavailable, detail: null },
    ]);
  });
});
