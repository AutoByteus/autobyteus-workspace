import { describe, expect, it, vi } from "vitest";
import { buildCanonicalApplicationId } from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { ApplicationCatalogTransitionService } from "../../../src/application-orchestration/services/application-catalog-transition-service.js";

const deferred = <T>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((nextResolve) => { resolve = nextResolve; });
  return { promise, resolve };
};

const application = (id: string, packageId = "pkg-a") => ({
  id,
  packageId,
  agentTools: [],
});

/** An invalid-manifest diagnostic of a catalog or candidate. */
const invalid = (applicationId: string, packageId = "pkg-a") => ({ applicationId, packageId });

const candidate = (
  applications: ReturnType<typeof application>[],
  scope: "package" | "application" = "package",
  diagnostics: ReturnType<typeof invalid>[] = [],
) => ({
  owner: {} as never,
  scope: scope === "package"
    ? { kind: "package" as const, packageId: "pkg-a" }
    : { kind: "application" as const, applicationId: applications[0]?.id ?? "app-a", packageId: "pkg-a" },
  applications,
  diagnostics,
  refreshedAt: "2026-08-27T00:00:00.000Z",
});

const buildHarness = (input: {
  oldApplications?: ReturnType<typeof application>[];
  oldDiagnostics?: ReturnType<typeof invalid>[];
  packageCandidate?: ReturnType<typeof candidate>;
  applicationCandidate?: ReturnType<typeof candidate>;
  stagePackage?: () => Promise<ReturnType<typeof candidate>>;
} = {}) => {
  const order: string[] = [];
  let snapshotCount = 0;
  const oldApplications = input.oldApplications ?? [application("app-a"), application("app-b"), application("app-c", "pkg-c")];
  const reentryService = {
    prepareParticipants: vi.fn(async (ids: string[]) => {
      const sorted = [...ids].sort();
      order.push(`prepare:${sorted.join(",")}`);
      return {
        owner: reentryService,
        participants: sorted.map((applicationId) => ({ applicationId, priorAvailability: null })),
      };
    }),
    recoverParticipants: vi.fn(async (_token: unknown, current: string[], setupRequired: ReadonlyMap<string, string>, options: unknown) => {
      // `recover:<current>:<not ready, with their setup reasons>:<options>`
      const notReady = [...setupRequired].map(([id, detail]) => `${id}=${detail}`).sort().join(",");
      order.push(`recover:${[...current].sort().join(",")}:${notReady}:${JSON.stringify(options)}`);
      return new Map();
    }),
    quarantineParticipants: vi.fn(async () => { order.push("quarantine"); }),
  };
  const bundleService = {
    getCatalogSnapshot: vi.fn(async () => {
      snapshotCount += 1;
      order.push(snapshotCount === 1 ? "snapshot.live" : "snapshot.committed");
      return { applications: oldApplications, diagnostics: input.oldDiagnostics ?? [], refreshedAt: "now" };
    }),
    requirePackageFolder: vi.fn(async (_packageId: string) => undefined),
    stagePackageCatalog: vi.fn(input.stagePackage ?? (async () => {
      order.push("stage.package");
      return input.packageCandidate ?? candidate([]);
    })),
    stageApplicationCatalog: vi.fn(async () => {
      order.push("stage.application");
      return input.applicationCandidate ?? candidate([application("app-a")], "application");
    }),
    prepareCatalogSlice: vi.fn((value: unknown) => {
      order.push("bundle.prepare");
      return { value };
    }),
    commitPreparedCatalogSlice: vi.fn(() => { order.push("bundle.commit"); }),
  };
  const applicationAgentToolCatalog = {
    prepareDelta: vi.fn(() => {
      order.push("tool.prepare");
      return {};
    }),
    commitPreparedDelta: vi.fn(() => { order.push("tool.commit"); }),
  };
  const readiness = {
    prepare: vi.fn(async () => { order.push("readiness"); }),
    getSetupRequiredDetail: vi.fn((_applicationId: string): string | null => null),
  };
  const storageLifecycleService = {
    listApplicationIds: vi.fn((): string[] => []),
    ensureWorkingDirectoriesPrepared: vi.fn(async (applicationId: string) => {
      order.push(`runtime:${applicationId}`);
      return {} as never;
    }),
  };
  const availability = {
    getAvailability: vi.fn(async (applicationId: string) => ({
      applicationId,
      state: "ACTIVE",
      detail: null as string | null,
      updatedAt: "now",
    })),
  };
  const configuration = {
    removeSecretsOfGoneApplications: vi.fn(async (ids: readonly string[]) => {
      order.push(`secrets:${ids.join(",")}`);
    }),
  };
  // autobyteus-749 (REQ-007, SR-010): gone applications lose their link trust next to their secrets.
  const linkTrust = {
    forgetApplications: vi.fn((ids: readonly string[]) => { order.push(`trust:${ids.join(",")}`); }),
  };
  // autobyteus-752 (DS-007): gone applications' computers are removed, with no event.
  const computers = {
    removeAll: vi.fn(async (id: string, reason: string) => {
      order.push(`computers:${id}:${reason}`);
      return [] as Array<{ computerId: string | null; error: unknown }>;
    }),
  };
  // autobyteus-87: a running application is stopped before it is replaced.
  const runControl = {
    stopBeforeReplacement: vi.fn(async (applicationId: string) => { order.push(`stop:${applicationId}`); }),
  };
  const service = new ApplicationCatalogTransitionService({
    runControl,
    configuration,
    linkTrust,
    computers,
    bundleService,
    applicationAgentToolCatalog,
    reentryService,
    catalogReconciliation: {
      reconcile: vi.fn(async () => { order.push("reconcile"); }),
    },
    definitionReadiness: readiness,
    availabilityService: availability,
    storageLifecycleService,
  } as never);
  return {
    service,
    order,
    storageLifecycleService,
    configuration,
    linkTrust,
    computers,
    bundleService,
    applicationAgentToolCatalog,
    reentryService,
    readiness,
    availability,
    runControl,
  };
};

describe("ApplicationCatalogTransitionService", () => {
  it("reports an invalid package from the catalog before consulting availability (AC-018)", async () => {
    const problem = "Invalid JSON in application-owned agent config";
    const { service, availability } = buildHarness({ oldDiagnostics: [{ ...invalid("app-b"), message: problem } as ReturnType<typeof invalid>] });
    await expect(service.packageProblem("pkg-a")).resolves.toBe(problem);
    expect(availability.getAvailability).not.toHaveBeenCalled();
    await expect(service.packageProblem("pkg-c")).resolves.toBeNull();
    expect(availability.getAvailability).toHaveBeenCalledExactlyOnceWith("app-c");
  });

  it("reports the first blocked application the catalog lists", async () => {
    const { service, availability } = buildHarness();
    availability.getAvailability.mockResolvedValueOnce({
      applicationId: "app-a", state: "QUARANTINED", updatedAt: "now", detail: "Unknown tool",
    });
    await expect(service.packageProblem("pkg-a")).resolves.toBe("Unknown tool");
  });

  it("drains only old target-package participants before mutation and commits paired target slices before recovery", async () => {
    const harness = buildHarness({ packageCandidate: candidate([]) });
    const mutationValue = { removed: true };

    await expect(harness.service.runPackageTransition({
      kind: "remove",
      packageId: "pkg-a",
      applyBeforeStage: async () => {
        harness.order.push("apply");
        return mutationValue;
      },
      finalizeAfterCommit: async (value) => {
        expect(value).toBe(mutationValue);
        harness.order.push("finalize");
      },
      rollbackSource: async () => { harness.order.push("rollback"); },
    })).resolves.toBe(mutationValue);

    expect(harness.order).toEqual([
      "snapshot.live",
      "prepare:app-a,app-b",
      "apply",
      "stage.package",
      "bundle.prepare",
      "tool.prepare",
      "bundle.commit",
      "tool.commit",
      "snapshot.committed",
      "reconcile",
      "readiness",
      "recover:::{}",
      "secrets:app-a,app-b",
      "trust:app-a,app-b",
      "computers:app-a:application_removed",
      "computers:app-b:application_removed",
      "finalize",
    ]);
    expect(harness.reentryService.prepareParticipants).not.toHaveBeenCalledWith(
      expect.arrayContaining(["app-c"]),
    );
  });

  it.each(["update", "reload"] as const)("stops each application of the package before an %s prepares or changes anything (autobyteus-87)", async (kind) => {
    const harness = buildHarness({ packageCandidate: candidate([application("app-a"), application("app-b")]) });

    await harness.service.runPackageTransition({
      kind, packageId: "pkg-a",
      applyBeforeStage: async () => { harness.order.push("apply"); },
      rollbackSource: async () => undefined,
    });

    expect(harness.order.slice(0, 5)).toEqual(["snapshot.live", "stop:app-a", "stop:app-b", "prepare:app-a,app-b", "apply"]);
    expect(harness.runControl.stopBeforeReplacement).not.toHaveBeenCalledWith("app-c");
  });

  it.each(["import", "remove"] as const)("stops nothing for an %s", async (kind) => {
    const harness = buildHarness({ packageCandidate: candidate([]) });

    await harness.service.runPackageTransition({
      kind, packageId: "pkg-a", applyBeforeStage: async () => undefined, rollbackSource: async () => undefined,
    });

    expect(harness.runControl.stopBeforeReplacement).not.toHaveBeenCalled();
  });

  it("refuses the change with nothing prepared, applied or quarantined when an application cannot be stopped", async () => {
    const harness = buildHarness();
    const failure = new Error("Brief Studio could not be stopped, so it was not replaced: The run did not end.");
    harness.runControl.stopBeforeReplacement.mockRejectedValueOnce(failure);
    const apply = vi.fn(async () => undefined);
    const rollback = vi.fn(async () => undefined);

    await expect(harness.service.runPackageTransition({
      kind: "update", packageId: "pkg-a", applyBeforeStage: apply, rollbackSource: rollback,
    })).rejects.toBe(failure);

    expect(harness.runControl.stopBeforeReplacement).toHaveBeenCalledTimes(1);
    expect(harness.reentryService.prepareParticipants).not.toHaveBeenCalled();
    expect(apply).not.toHaveBeenCalled();
    expect(rollback).not.toHaveBeenCalled();
    expect(harness.reentryService.quarantineParticipants).not.toHaveBeenCalled();
  });

  it("refuses a reload whose package folder cannot be read before anything is stopped, prepared or forgotten", async () => {
    const harness = buildHarness();
    harness.bundleService.requirePackageFolder.mockRejectedValue(new Error("There is no file or folder at /pkg-a on this node."));
    const applyBeforeStage = vi.fn(async () => undefined);
    await expect(harness.service.runPackageTransition({
      kind: "reload", packageId: "pkg-a", applyBeforeStage, rollbackSource: async () => undefined,
    })).rejects.toThrow("There is no file or folder at /pkg-a on this node.");
    await expect(harness.service.reloadAndReenter("app-a")).rejects.toThrow("There is no file or folder at /pkg-a on this node.");
    expect(harness.bundleService.requirePackageFolder.mock.calls).toEqual([["pkg-a"], ["pkg-a"]]);
    expect(applyBeforeStage).not.toHaveBeenCalled();
    expect(harness.order).toEqual(["snapshot.live"]);
  });

  it("does not ask for the package folder of a removal: a package whose folder is gone can be removed", async () => {
    const harness = buildHarness();
    harness.bundleService.requirePackageFolder.mockRejectedValue(new Error("gone"));
    await harness.service.runPackageTransition({
      kind: "remove", packageId: "pkg-a", applyBeforeStage: async () => undefined, rollbackSource: async () => undefined,
    });
    expect(harness.order).toContain("secrets:app-a,app-b");
  });

  it("serializes concurrent package transitions while ordinary work remains outside its mutex", async () => {
    const firstApply = deferred<void>();
    const harness = buildHarness({ oldApplications: [] });
    const first = harness.service.runPackageTransition({
      kind: "import",
      packageId: "pkg-a",
      applyBeforeStage: async () => {
        harness.order.push("apply.first.start");
        await firstApply.promise;
        harness.order.push("apply.first.finish");
        return "first";
      },
      rollbackSource: async () => undefined,
    });
    const second = harness.service.runPackageTransition({
      kind: "import",
      packageId: "pkg-b",
      applyBeforeStage: async () => {
        harness.order.push("apply.second");
        return "second";
      },
      rollbackSource: async () => undefined,
    });

    await vi.waitFor(() => expect(harness.order).toContain("apply.first.start"));
    expect(harness.order).not.toContain("apply.second");
    harness.order.push("ordinary.application.call");
    firstApply.resolve();

    await expect(first).resolves.toBe("first");
    await expect(second).resolves.toBe("second");
    expect(harness.order.indexOf("apply.first.finish"))
      .toBeLessThan(harness.order.indexOf("apply.second"));
    expect(harness.order.indexOf("ordinary.application.call"))
      .toBeLessThan(harness.order.indexOf("apply.first.finish"));
  });

  it("restores and re-stages actual source state before rethrowing the original transition failure", async () => {
    const failure = new Error("candidate invalid");
    let stageCount = 0;
    const restored = candidate([application("app-a")]);
    const harness = buildHarness({
      stagePackage: async () => {
        stageCount += 1;
        harness.order.push(`stage.${stageCount}`);
        if (stageCount === 1) throw failure;
        return restored;
      },
    });

    await expect(harness.service.runPackageTransition({
      kind: "reload",
      packageId: "pkg-a",
      applyBeforeStage: async () => {
        harness.order.push("apply");
        return "mutated";
      },
      rollbackSource: async (value, cause) => {
        expect(value).toBe("mutated");
        expect(cause).toBe(failure);
        harness.order.push("rollback.source");
      },
    })).rejects.toBe(failure);

    expect(harness.order).toContain("rollback.source");
    expect(harness.order.indexOf("rollback.source")).toBeLessThan(harness.order.indexOf("stage.2"));
    expect(harness.order.indexOf("tool.commit")).toBeLessThan(harness.order.indexOf("recover:app-a::{}"));
    expect(harness.reentryService.quarantineParticipants).not.toHaveBeenCalled();
  });

  it("quarantines affected participants and releases the mutex when rollback restoration also fails", async () => {
    const harness = buildHarness({
      stagePackage: async () => { throw new Error("stage failed"); },
    });

    await expect(harness.service.runPackageTransition({
      kind: "reload",
      packageId: "pkg-a",
      applyBeforeStage: async () => "mutated",
      rollbackSource: async () => { throw new Error("restore failed"); },
    })).rejects.toMatchObject({ name: "AggregateError" });
    expect(harness.reentryService.quarantineParticipants).toHaveBeenCalledTimes(1);

    harness.bundleService.stagePackageCatalog.mockResolvedValue(candidate([]) as never);
    await expect(harness.service.runPackageTransition({
      kind: "remove",
      packageId: "pkg-a",
      applyBeforeStage: async () => "next",
      rollbackSource: async () => undefined,
    })).resolves.toBe("next");
  });

  it("prepares each current application's runtime folder after the commits and before readiness on import", async () => {
    const harness = buildHarness({
      oldApplications: [],
      packageCandidate: candidate([application("app-a"), application("app-b")]),
    });

    await expect(harness.service.runPackageTransition({
      kind: "import",
      packageId: "pkg-a",
      applyBeforeStage: async () => "imported",
      rollbackSource: async () => undefined,
    })).resolves.toBe("imported");

    expect(harness.order.slice(harness.order.indexOf("tool.commit"))).toEqual([
      "tool.commit",
      "runtime:app-a",
      "runtime:app-b",
      "snapshot.committed",
      "reconcile",
      "readiness",
      "recover:app-a,app-b::{}",
      // After every committed transition: gone applications' secrets and link trust (none on this import).
      "secrets:",
      "trust:",
    ]);
  });

  it("prepares the reloaded application's runtime folder before readiness", async () => {
    const harness = buildHarness({
      oldApplications: [application("app-a")],
      applicationCandidate: candidate([application("app-a")], "application"),
    });

    await harness.service.reloadAndReenter("app-a");

    expect(harness.storageLifecycleService.ensureWorkingDirectoriesPrepared)
      .toHaveBeenCalledExactlyOnceWith("app-a");
    expect(harness.order.indexOf("runtime:app-a")).toBeGreaterThan(harness.order.indexOf("tool.commit"));
    expect(harness.order.indexOf("runtime:app-a")).toBeLessThan(harness.order.indexOf("readiness"));
  });

  it("uses the same staged owner for exact-application repair and can recover a previously inactive participant", async () => {
    const harness = buildHarness({
      oldApplications: [application("app-a")],
      applicationCandidate: candidate([application("app-a")], "application"),
    });

    await expect(harness.service.reloadAndReenter("app-a")).resolves.toMatchObject({
      applicationId: "app-a",
      state: "ACTIVE",
    });

    expect(harness.bundleService.stageApplicationCatalog).toHaveBeenCalledWith("app-a");
    expect(harness.reentryService.recoverParticipants).toHaveBeenCalledWith(
      expect.anything(),
      ["app-a"],
      new Map(),
      { recoverPreviouslyInactive: true },
    );
  });

  it("passes each not-ready current application's setup reason from readiness to reentry (autobyteus-296, AC-006)", async () => {
    const harness = buildHarness({
      oldApplications: [],
      packageCandidate: candidate([application("app-a"), application("app-b")]),
    });
    const detail = "Application setup is required: app-b/slot:draftingTeam: Codex App Server authentication is unavailable: no logged-in account.";
    harness.readiness.getSetupRequiredDetail.mockImplementation((applicationId: string) =>
      applicationId === "app-b" ? detail : null);

    await harness.service.runPackageTransition({
      kind: "import",
      packageId: "pkg-a",
      applyBeforeStage: async () => "imported",
      rollbackSource: async () => undefined,
    });

    expect(harness.reentryService.recoverParticipants).toHaveBeenCalledWith(
      expect.anything(), ["app-a", "app-b"], new Map([["app-b", detail]]), {});
    expect(harness.order.indexOf("readiness")).toBeLessThan(harness.order.indexOf(`recover:app-a,app-b:app-b=${detail}:{}`));
  });

  it("removes the secrets of the gone applications after a package removal, after readiness and recovery", async () => {
    const harness = buildHarness({ packageCandidate: candidate([application("app-a")]) });

    await harness.service.runPackageTransition({
      kind: "remove",
      packageId: "pkg-a",
      applyBeforeStage: async () => "removed",
      rollbackSource: async () => undefined,
    });

    expect(harness.configuration.removeSecretsOfGoneApplications).toHaveBeenCalledExactlyOnceWith(["app-b"]);
    expect(harness.order.indexOf("secrets:app-b")).toBeGreaterThan(harness.order.indexOf("readiness"));
    expect(harness.order.indexOf("secrets:app-b")).toBeGreaterThan(harness.order.findIndex((entry) => entry.startsWith("recover:")));
  });

  it.each(["import", "reload", "remove"] as const)("removes the secrets of applications a package %s leaves gone (autobyteus-39 DEC-005)", async (kind) => {
    const harness = buildHarness({ packageCandidate: candidate([]) });

    await harness.service.runPackageTransition({
      kind,
      packageId: "pkg-a",
      applyBeforeStage: async () => "applied",
      rollbackSource: async () => undefined,
    });

    expect(harness.configuration.removeSecretsOfGoneApplications).toHaveBeenCalledExactlyOnceWith(["app-a", "app-b"]);
  });

  it("keeps the secrets of an application whose manifest only became invalid in a package reload", async () => {
    const harness = buildHarness({ packageCandidate: candidate([application("app-a")], "package", [invalid("app-b")]) });

    await harness.service.runPackageTransition({
      kind: "reload",
      packageId: "pkg-a",
      applyBeforeStage: async () => "reloaded",
      rollbackSource: async () => undefined,
    });

    expect(harness.configuration.removeSecretsOfGoneApplications).toHaveBeenCalledExactlyOnceWith([]);
  });

  it("removes the secrets of an application that is invalid in the live catalog when its package is removed (AC-012)", async () => {
    const harness = buildHarness({
      oldApplications: [application("app-b")],
      oldDiagnostics: [invalid("app-a"), invalid("app-x", "pkg-other")],
      packageCandidate: candidate([]),
    });

    await harness.service.runPackageTransition({
      kind: "remove",
      packageId: "pkg-a",
      applyBeforeStage: async () => "removed",
      rollbackSource: async () => undefined,
    });

    expect(harness.configuration.removeSecretsOfGoneApplications).toHaveBeenCalledExactlyOnceWith(["app-a", "app-b"]);
  });

  it("a removal also forgets the package's stored applications the live catalog does not list; a reload keeps them", async () => {
    const storedOf = (packageId: string) => buildCanonicalApplicationId(packageId, "app-a");
    const harness = buildHarness({ oldApplications: [], packageCandidate: candidate([]) });
    harness.storageLifecycleService.listApplicationIds.mockReturnValue([storedOf("pkg-a"), storedOf("pkg-other")]);
    const run = (kind: "reload" | "remove") => harness.service.runPackageTransition({
      kind,
      packageId: "pkg-a",
      applyBeforeStage: async () => undefined,
      rollbackSource: async () => undefined,
    });

    await run("reload");
    expect(harness.configuration.removeSecretsOfGoneApplications).toHaveBeenLastCalledWith([]);
    await run("remove");
    expect(harness.configuration.removeSecretsOfGoneApplications).toHaveBeenLastCalledWith([storedOf("pkg-a")]);
    expect(harness.linkTrust.forgetApplications).toHaveBeenLastCalledWith([storedOf("pkg-a")]);
  });

  it("keeps the secrets when a removal is rolled back after a readiness failure (after the commit)", async () => {
    const harness = buildHarness({ packageCandidate: candidate([]) });
    const failure = new Error("readiness failed");
    harness.readiness.prepare.mockRejectedValueOnce(failure);

    await expect(harness.service.runPackageTransition({
      kind: "remove",
      packageId: "pkg-a",
      applyBeforeStage: async () => "removed",
      rollbackSource: async () => { harness.order.push("rollback.source"); },
    })).rejects.toBe(failure);

    expect(harness.order).toContain("rollback.source");
    expect(harness.configuration.removeSecretsOfGoneApplications).not.toHaveBeenCalled();
    expect(harness.linkTrust.forgetApplications).not.toHaveBeenCalled();
  });

  it("keeps the secrets when a removal fails before its commit (staging throws) and the source is rolled back", async () => {
    const failure = new Error("staging failed");
    let staged = 0;
    const harness = buildHarness({
      stagePackage: async () => {
        staged += 1;
        if (staged === 1) throw failure;
        return candidate([application("app-a"), application("app-b")]);
      },
    });

    await expect(harness.service.runPackageTransition({
      kind: "remove",
      packageId: "pkg-a",
      applyBeforeStage: async () => "removed",
      rollbackSource: async () => { harness.order.push("rollback.source"); },
    })).rejects.toBe(failure);

    expect(harness.order).toContain("rollback.source");
    expect(harness.configuration.removeSecretsOfGoneApplications).not.toHaveBeenCalled();
  });

  it("removes the secrets of an application a single-application reload finds deleted, and keeps those of an invalid one", async () => {
    const deleted = buildHarness({ oldApplications: [application("app-a")], applicationCandidate: candidate([], "application") });
    await deleted.service.reloadAndReenter("app-a");
    expect(deleted.configuration.removeSecretsOfGoneApplications).toHaveBeenCalledExactlyOnceWith(["app-a"]);
    expect(deleted.order.indexOf("secrets:app-a")).toBeGreaterThan(deleted.order.findIndex((entry) => entry.startsWith("recover:")));

    const madeInvalid = buildHarness({
      oldApplications: [application("app-a")],
      applicationCandidate: candidate([], "application", [invalid("app-a")]),
    });
    await madeInvalid.service.reloadAndReenter("app-a");
    expect(madeInvalid.configuration.removeSecretsOfGoneApplications).toHaveBeenCalledExactlyOnceWith([]);

    // An application invalid in the live catalog and still invalid: not gone.
    const stillInvalid = buildHarness({
      oldApplications: [],
      oldDiagnostics: [invalid("app-a")],
      applicationCandidate: candidate([], "application", [invalid("app-a")]),
    });
    await stillInvalid.service.reloadAndReenter("app-a");
    expect(stillInvalid.configuration.removeSecretsOfGoneApplications).toHaveBeenCalledExactlyOnceWith([]);
  });

  it("removes nothing when a single-application reload fails after its commit", async () => {
    const harness = buildHarness({ oldApplications: [application("app-a")], applicationCandidate: candidate([], "application") });
    harness.readiness.prepare.mockRejectedValueOnce(new Error("readiness failed"));

    await harness.service.reloadAndReenter("app-a");

    expect(harness.reentryService.quarantineParticipants).toHaveBeenCalledTimes(1);
    expect(harness.configuration.removeSecretsOfGoneApplications).not.toHaveBeenCalled();
  });

  describe("computers of gone applications (autobyteus-752, DS-007)", () => {
    it("a removal removes each gone application's computers with application_removed, after the commit and before the finalizer", async () => {
      const harness = buildHarness({ packageCandidate: candidate([]) });

      await harness.service.runPackageTransition({
        kind: "remove",
        packageId: "pkg-a",
        applyBeforeStage: async () => "removed",
        finalizeAfterCommit: async () => { harness.order.push("finalize"); },
        rollbackSource: async () => undefined,
      });

      expect(harness.computers.removeAll.mock.calls).toEqual([["app-a", "application_removed"], ["app-b", "application_removed"]]);
      expect(harness.order.indexOf("computers:app-a:application_removed")).toBeGreaterThan(harness.order.indexOf("bundle.commit"));
      expect(harness.order.indexOf("computers:app-b:application_removed")).toBeLessThan(harness.order.indexOf("finalize"));
    });

    it("an application kept by an update keeps its computers; a failed removal is logged and never thrown", async () => {
      const harness = buildHarness({ packageCandidate: candidate([application("app-a")]) });
      harness.computers.removeAll.mockResolvedValueOnce([{ computerId: "cmp_0123456789", error: new Error("docker rm failed") }]);
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      try {
        await expect(harness.service.runPackageTransition({
          kind: "update",
          packageId: "pkg-a",
          applyBeforeStage: async () => "updated",
          rollbackSource: async () => undefined,
        })).resolves.toBe("updated");
        expect(harness.computers.removeAll.mock.calls).toEqual([["app-b", "application_removed"]]);
        expect(warn.mock.calls.flat().join(" ")).toContain("cmp_0123456789");
      } finally {
        warn.mockRestore();
      }
    });
  });

  describe("link trust of gone applications (autobyteus-749, REQ-007, SR-010)", () => {
    it.each(["import", "update", "reload", "remove"] as const)("forgets the link trust of applications a package %s leaves gone", async (kind) => {
      const harness = buildHarness({ packageCandidate: candidate([]) });

      await harness.service.runPackageTransition({
        kind,
        packageId: "pkg-a",
        applyBeforeStage: async () => "applied",
        rollbackSource: async () => undefined,
      });

      expect(harness.linkTrust.forgetApplications).toHaveBeenCalledExactlyOnceWith(["app-a", "app-b"]);
    });

    it("an update that drops one application forgets only its trust, after the commit and before the finalizer", async () => {
      const harness = buildHarness({ packageCandidate: candidate([application("app-a")]) });

      await harness.service.runPackageTransition({
        kind: "update",
        packageId: "pkg-a",
        applyBeforeStage: async () => "updated",
        finalizeAfterCommit: async () => { harness.order.push("finalize"); },
        rollbackSource: async () => undefined,
      });

      expect(harness.linkTrust.forgetApplications).toHaveBeenCalledExactlyOnceWith(["app-b"]);
      expect(harness.order.indexOf("trust:app-b")).toBeGreaterThan(harness.order.indexOf("bundle.commit"));
      expect(harness.order.indexOf("trust:app-b")).toBeLessThan(harness.order.indexOf("finalize"));
    });

    it("keeps the trust of an application whose manifest only became invalid", async () => {
      const harness = buildHarness({ packageCandidate: candidate([application("app-a")], "package", [invalid("app-b")]) });

      await harness.service.runPackageTransition({
        kind: "reload",
        packageId: "pkg-a",
        applyBeforeStage: async () => "reloaded",
        rollbackSource: async () => undefined,
      });

      expect(harness.linkTrust.forgetApplications).toHaveBeenCalledExactlyOnceWith([]);
    });

    it("forgets the trust of an application a single-application reload finds deleted; removes nothing when it fails", async () => {
      const deleted = buildHarness({ oldApplications: [application("app-a")], applicationCandidate: candidate([], "application") });
      await deleted.service.reloadAndReenter("app-a");
      expect(deleted.linkTrust.forgetApplications).toHaveBeenCalledExactlyOnceWith(["app-a"]);

      const failed = buildHarness({ oldApplications: [application("app-a")], applicationCandidate: candidate([], "application") });
      failed.readiness.prepare.mockRejectedValueOnce(new Error("readiness failed"));
      await failed.service.reloadAndReenter("app-a");
      expect(failed.linkTrust.forgetApplications).not.toHaveBeenCalled();
    });

    it("logs a failure to forget and never throws after the commit: the transition and its finalizer complete", async () => {
      const harness = buildHarness({ packageCandidate: candidate([]) });
      harness.linkTrust.forgetApplications.mockImplementation(() => { throw new Error("database is locked"); });
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      try {
        await expect(harness.service.runPackageTransition({
          kind: "remove",
          packageId: "pkg-a",
          applyBeforeStage: async () => "removed",
          finalizeAfterCommit: async () => { harness.order.push("finalize"); },
          rollbackSource: async () => { harness.order.push("rollback"); },
        })).resolves.toBe("removed");

        expect(harness.order).toContain("finalize");
        expect(harness.order).not.toContain("rollback");
        expect(warn).toHaveBeenCalledExactlyOnceWith("Could not forget the link trust of gone applications (Error).");
      } finally {
        warn.mockRestore();
      }
    });
  });
});
