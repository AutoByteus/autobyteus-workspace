/**
 * autobyteus-752 DS-001/002/005/006/007, UC-009: `StudioApplicationComputerService` over a fake manager and run lookup.
 * Ownership is derived only in `ownerOf` (creating run → lookup → application and binding); every operation keeps to the
 * caller's application, and another application's computer is answered as an unknown one. Also the standalone answer.
 */
import { describe, expect, it, vi } from "vitest";
import { ApplicationComputersError } from "@autobyteus/application-sdk-contracts";
import type { ComputerSummary } from "../../../src/computers/computer-lifecycle.js";
import { StudioApplicationComputerService } from "../../../src/application-computers/studio-application-computer-service.js";
import { StandaloneApplicationComputerService } from "../../../src/application-computers/standalone-application-computer-service.js";

const APP_A = "pkg::app-a";
const APP_B = "pkg::app-b";

const computer = (computerId: string, runId: string, overrides: Partial<ComputerSummary> = {}): ComputerSummary => ({
  computerId, owner: { kind: "run", runId }, state: "ready", kind: "plain", createdAt: "2026-12-08T10:00:00.000Z", ...overrides,
});

const harness = () => {
  const computers = [
    computer("cmp_a_agent", "run-a-agent"),
    computer("cmp_a_member", "run-a-member", { kind: "autobyteus", state: "starting" }),
    computer("cmp_b", "run-b"),
    computer("cmp_user", "run-user"),
  ];
  const lookups: Record<string, { runId: string; applicationId: string; bindingId: string }> = {
    "run-a-agent": { runId: "run-a-agent", applicationId: APP_A, bindingId: "binding-a1" },
    // A team member's run: the lookup covers members (`collectBindingRunIds`).
    "run-a-member": { runId: "run-a-member", applicationId: APP_A, bindingId: "binding-a2" },
    "run-b": { runId: "run-b", applicationId: APP_B, bindingId: "binding-b1" },
  };
  const manager = {
    listComputers: vi.fn(async () => computers),
    desktopTarget: vi.fn(async (computerId: string) =>
      (computers.find((entry) => entry.computerId === computerId)?.state === "ready" ? { host: "127.0.0.1", port: 47_000 } : null)),
    noteControlInput: vi.fn(),
    remove: vi.fn(async (_computerId: string, _reason: string) => undefined),
  };
  const service = new StudioApplicationComputerService({
    computers: manager,
    runLookup: { getLookupByRunId: (runId: string) => lookups[runId] ?? null },
  });
  return { service, manager, computers };
};

const notFound = async (promise: Promise<unknown>) => {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApplicationComputersError);
  expect(error).toMatchObject({ code: "COMPUTER_NOT_FOUND" });
};

describe("StudioApplicationComputerService", () => {
  it("ownerOf: the application and binding whose run created the computer; null for a user's own run or kept computer", () => {
    const { service } = harness();
    expect(service.ownerOf({ owner: { kind: "run", runId: "run-a-member" } })).toEqual({ applicationId: APP_A, bindingId: "binding-a2" });
    expect(service.ownerOf({ owner: { kind: "run", runId: "run-user" } })).toBeNull();
    expect(service.ownerOf({ owner: { kind: "user", name: "Books", folders: [] } })).toBeNull();
  });

  it("lists only the application's computers, oldest first as the manager lists them, in C1's shape", async () => {
    const { service } = harness();
    await expect(service.list(APP_A)).resolves.toEqual([
      { computerId: "cmp_a_agent", state: "ready", kind: "plain", agentRunId: "run-a-agent", bindingId: "binding-a1" },
      { computerId: "cmp_a_member", state: "starting", kind: "autobyteus", agentRunId: "run-a-member", bindingId: "binding-a2" },
    ]);
    await expect(service.list(APP_B)).resolves.toEqual([
      { computerId: "cmp_b", state: "ready", kind: "plain", agentRunId: "run-b", bindingId: "binding-b1" },
    ]);
    await expect(service.list("pkg::none")).resolves.toEqual([]);
  });

  it("desktopOf: the screen of the application's ready computer; Control input is use; null for starting, another's, a user's or unknown", async () => {
    const { service, manager } = harness();
    const desktop = await service.desktopOf(APP_A, "cmp_a_agent");
    expect(desktop?.target).toEqual({ host: "127.0.0.1", port: 47_000 });
    desktop!.noteControlInput();
    expect(manager.noteControlInput).toHaveBeenCalledExactlyOnceWith("cmp_a_agent");

    for (const computerId of ["cmp_a_member", "cmp_b", "cmp_user", "cmp_unknown"]) {
      await expect(service.desktopOf(APP_A, computerId)).resolves.toBeNull();
    }
    expect(manager.desktopTarget).toHaveBeenCalledTimes(2);
  });

  it("remove: the application's own computer with removed_by_application; another's, a user's, unknown or not a string are COMPUTER_NOT_FOUND and nothing is removed", async () => {
    const { service, manager } = harness();
    await service.remove(APP_A, "cmp_a_member");
    expect(manager.remove).toHaveBeenCalledExactlyOnceWith("cmp_a_member", "removed_by_application");

    await notFound(service.remove(APP_A, "cmp_b"));
    await notFound(service.remove(APP_A, "cmp_user"));
    await notFound(service.remove(APP_A, "cmp_unknown"));
    await notFound(service.remove(APP_A, 42 as never));
    expect(manager.remove).toHaveBeenCalledTimes(1);
  });

  it("removeAll: each of the application's computers with the reason; never throws, returns what could not be removed", async () => {
    const { service, manager } = harness();
    const failure = new Error("docker rm failed");
    manager.remove.mockImplementation(async (computerId: string) => { if (computerId === "cmp_a_agent") throw failure; });

    await expect(service.removeAll(APP_A, "application_stopped")).resolves.toEqual([{ computerId: "cmp_a_agent", error: failure }]);
    expect(manager.remove.mock.calls).toEqual([["cmp_a_agent", "application_stopped"], ["cmp_a_member", "application_stopped"]]);

    const unreadable = new Error("records unreadable");
    manager.listComputers.mockRejectedValueOnce(unreadable);
    await expect(service.removeAll(APP_B, "application_removed")).resolves.toEqual([{ computerId: null, error: unreadable }]);
  });

  it("removeBindingComputers (SR-004): only that binding's computers, with run_deleted; never throws, returns what could not be removed", async () => {
    const { service, manager } = harness();
    await expect(service.removeBindingComputers(APP_A, "binding-a2")).resolves.toEqual([]);
    expect(manager.remove.mock.calls).toEqual([["cmp_a_member", "run_deleted"]]);

    // Another application's binding ID names none of this application's computers.
    await expect(service.removeBindingComputers(APP_A, "binding-b1")).resolves.toEqual([]);
    expect(manager.remove).toHaveBeenCalledTimes(1);

    const failure = new Error("docker rm failed");
    manager.remove.mockRejectedValueOnce(failure);
    await expect(service.removeBindingComputers(APP_A, "binding-a1")).resolves.toEqual([{ computerId: "cmp_a_agent", error: failure }]);
    const unreadable = new Error("records unreadable");
    manager.listComputers.mockRejectedValueOnce(unreadable);
    await expect(service.removeBindingComputers(APP_A, "binding-a1")).resolves.toEqual([{ computerId: null, error: unreadable }]);
  });
});

describe("StandaloneApplicationComputerService (DS-008)", () => {
  it("refuses every request with COMPUTERS_NEED_STUDIO; Stop, package removal and run deletion have nothing to remove", async () => {
    const service = new StandaloneApplicationComputerService();
    for (const request of [service.list(), service.desktopOf(), service.remove()]) {
      await expect(request).rejects.toMatchObject({ name: "ApplicationComputersError", code: "COMPUTERS_NEED_STUDIO", message: "Computers need AutoByteus Studio." });
    }
    await expect(service.removeAll()).resolves.toEqual([]);
    await expect(service.removeBindingComputers()).resolves.toEqual([]);
  });
});
