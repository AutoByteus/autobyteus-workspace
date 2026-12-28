import { beforeEach, describe, expect, it, vi } from "vitest";

const listAntigravityModels = vi.hoisted(() => vi.fn());
vi.mock("../../../../src/runtime-management/antigravity-cli-capability.js", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../../../src/runtime-management/antigravity-cli-capability.js")>(),
  listAntigravityModels,
}));

import { AgyDiscoveryError } from "../../../../src/runtime-management/antigravity-cli-capability.js";
import { getRuntimeAvailabilityService } from "../../../../src/runtime-management/runtime-availability-service.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";

/**
 * autobyteus-22 SR-004: the Antigravity CLI provider says that it is unavailable because it is not signed in
 * (`signedOut`), for the launch check only; `reason` keeps the capability's text, which Settings shows.
 */
describe("Antigravity CLI availability: signed out", () => {
  beforeEach(() => listAntigravityModels.mockReset());

  it("AGY_SIGN_IN_REQUIRED: unavailable, signedOut, the capability's own reason", async () => {
    listAntigravityModels.mockRejectedValueOnce(new AgyDiscoveryError("AGY_SIGN_IN_REQUIRED"));
    await expect(getRuntimeAvailabilityService().getRuntimeAvailability(RuntimeKind.ANTIGRAVITY_CLI)).resolves.toEqual({
      runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, enabled: false, reason: "Not signed in on this node. Run `agy` to sign in.", signedOut: true,
    });
  });

  it("any other failure, or a signed-in CLI: no signedOut", async () => {
    listAntigravityModels.mockRejectedValueOnce(new AgyDiscoveryError("AGY_CLI_UNAVAILABLE"));
    const unavailable = await getRuntimeAvailabilityService().getRuntimeAvailability(RuntimeKind.ANTIGRAVITY_CLI);
    expect(unavailable).toMatchObject({ enabled: false, reason: expect.stringContaining("not installed") });
    expect(unavailable).not.toHaveProperty("signedOut");

    listAntigravityModels.mockRejectedValueOnce(new Error("spawn failed"));
    expect(await getRuntimeAvailabilityService().getRuntimeAvailability(RuntimeKind.ANTIGRAVITY_CLI)).not.toHaveProperty("signedOut");

    listAntigravityModels.mockResolvedValueOnce([]);
    await expect(getRuntimeAvailabilityService().getRuntimeAvailability(RuntimeKind.ANTIGRAVITY_CLI)).resolves.toEqual({
      runtimeKind: RuntimeKind.ANTIGRAVITY_CLI, enabled: true, reason: null,
    });
  });
});
