import { describe, expect, it } from "vitest";
import { buildApplicationCatalogTransitionPlan } from "../../../src/application-orchestration/domain/application-catalog-transition-plan.js";

/** A staged candidate with these valid applications and invalid-manifest diagnostics. */
const candidate = (applications: string[], invalid: string[] = []) => ({
  owner: {} as never,
  scope: { kind: "package" as const, packageId: "pkg" },
  applications: applications.map((id) => ({ id })) as never,
  diagnostics: invalid.map((applicationId) => ({ applicationId, packageId: "pkg" })) as never,
  refreshedAt: "now",
});

const goneOf = (oldValid: string[], oldInvalid: string[], next: ReturnType<typeof candidate>) =>
  buildApplicationCatalogTransitionPlan({ oldApplicationIds: oldValid, oldUnlistedApplicationIds: oldInvalid, candidate: next })
    .goneApplicationIds;

describe("application catalog transition plan: gone applications (autobyteus-39 DEC-005)", () => {
  it("a reload that drops A: A is gone", () => {
    expect(goneOf(["A", "B"], [], candidate(["B"]))).toEqual(["A"]);
  });

  it("a reload that makes A invalid: nothing is gone, though A is no longer valid", () => {
    const plan = buildApplicationCatalogTransitionPlan({ oldApplicationIds: ["A", "B"], oldUnlistedApplicationIds: [], candidate: candidate(["B"], ["A"]) });
    expect(plan.goneApplicationIds).toEqual([]);
    expect(plan.removedApplicationIds).toEqual(["A"]);
  });

  it("a removal while A is invalid: A and B are gone", () => {
    expect(goneOf(["B"], ["A"], candidate([]))).toEqual(["A", "B"]);
  });

  it("a single-application reload of A, A deleted (valid or invalid before): A is gone", () => {
    expect(goneOf(["A"], [], candidate([]))).toEqual(["A"]);
    expect(goneOf([], ["A"], candidate([]))).toEqual(["A"]);
  });

  it("an invalid application that is fixed, or stays invalid, is not gone", () => {
    expect(goneOf([], ["A"], candidate(["A"]))).toEqual([]);
    expect(goneOf([], ["A"], candidate([], ["A"]))).toEqual([]);
  });

  it("an application new in the candidate is never gone", () => {
    expect(goneOf(["A"], [], candidate(["A", "C"], ["D"]))).toEqual([]);
  });
});
