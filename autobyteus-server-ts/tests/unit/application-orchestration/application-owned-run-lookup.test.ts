import { describe, expect, it, vi } from "vitest";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { createApplicationRunOf } from "../../../src/application-orchestration/services/application-owned-run-lookup.js";

const APP = "local-package::owned-runs";

const teamBinding = {
  bindingId: "binding-1",
  applicationId: APP,
  runtime: {
    subject: "TEAM_RUN",
    teamRunId: "team-run-1",
    definitionId: "team",
    members: [{ memberAddress: "/coordinator", displayName: "Coordinator", agentRunId: "member-run-1" }],
  },
} as unknown as ApplicationAgentBindingRecord;

const subject = (
  endResult: { status: string } | null = { status: "TERMINATED" },
  bindingStatus: ApplicationAgentBindingRecord["status"] = "ATTACHED",
) => {
  const endRunBinding = vi.fn(async () => endResult as never);
  const applicationRunOf = createApplicationRunOf({
    lookupStore: {
      getLookupByRunId: (runId) => ["team-run-1", "member-run-1"].includes(runId)
        ? { runId, applicationId: APP, bindingId: "binding-1" } as never
        : null,
    },
    bindingStore: { getBinding: async (applicationId, bindingId) => applicationId === APP && bindingId === "binding-1" ? { ...teamBinding, status: bindingStatus } : null },
    host: { endRunBinding },
  });
  return { applicationRunOf, endRunBinding };
};

describe("createApplicationRunOf (autobyteus-732, SR-007)", () => {
  it("answers null for a run no app owns", async () => {
    await expect(subject().applicationRunOf("studio-run")).resolves.toBeNull();
  });

  it("answers member_run for a member of an app's team run, and nothing ends", async () => {
    const { applicationRunOf, endRunBinding } = subject();

    await expect(applicationRunOf("member-run-1")).resolves.toEqual({ kind: "member_run" });
    expect(endRunBinding).not.toHaveBeenCalled();
  });

  it("stops a binding's own run as the user's stop through the host, true only when the binding ended", async () => {
    const { applicationRunOf, endRunBinding } = subject();
    const owned = await applicationRunOf(" team-run-1 ");

    expect(owned?.kind).toBe("binding_run");
    await expect(owned?.kind === "binding_run" && owned.terminate()).resolves.toBe(true);
    expect(endRunBinding).toHaveBeenCalledWith(APP, "binding-1", "user_stopped");

    const failed = await subject({ status: "FAILED" }).applicationRunOf("team-run-1");
    await expect(failed?.kind === "binding_run" && failed.terminate()).resolves.toBe(false);
    const gone = await subject(null).applicationRunOf("team-run-1");
    await expect(gone?.kind === "binding_run" && gone.terminate()).resolves.toBe(false);
  });

  it("answers null for the runs of an ended binding, which the lookup keeps (SR-008)", async () => {
    for (const status of ["TERMINATED", "ORPHANED"] as const) {
      const { applicationRunOf, endRunBinding } = subject(undefined, status);
      await expect(applicationRunOf("team-run-1")).resolves.toBeNull();
      await expect(applicationRunOf("member-run-1")).resolves.toBeNull();
      expect(endRunBinding).not.toHaveBeenCalled();
    }
  });
});
