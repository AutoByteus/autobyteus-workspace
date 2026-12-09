import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationExecutionEventIngressService } from "../../../src/application-orchestration/services/application-execution-event-ingress-service.js";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { ApplicationOrchestrationStartupGate } from "../../../src/application-orchestration/services/application-orchestration-startup-gate.js";
import { ApplicationRunBindingLifecycleHub } from "../../../src/application-orchestration/services/application-run-binding-lifecycle-hub.js";
import { ApplicationRunBindingTerminalTransitionService } from "../../../src/application-orchestration/services/application-run-binding-terminal-transition-service.js";
import { ApplicationRunObserverService } from "../../../src/application-orchestration/services/application-run-observer-service.js";
import { ApplicationExecutionEventJournalStore } from "../../../src/application-orchestration/stores/application-execution-event-journal-store.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import { ApplicationComputerEventRelay } from "../../../src/application-computers/application-computer-event-relay.js";
import { StudioApplicationComputerService } from "../../../src/application-computers/studio-application-computer-service.js";
import type { ComputerSummary } from "../../../src/computers/computer-lifecycle.js";
import type { ObservedRunLifecycleEvent } from "../../../src/runtime-management/domain/observed-run-lifecycle-event.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

/**
 * PROBE, autobyteus-752 × autobyteus-80 base refresh (not a regression test; it records what the merged tree does).
 * 80's `deleteRunBinding` (through `agentExecution.delete`) deletes the binding's run-lookup rows; 752 derives a
 * computer's application only from that lookup (`ownerOf`). Real host service, binding/lookup/journal stores, observer,
 * terminal transition, computer service and event relay; the computer manager is a fake holding one ready computer.
 */
const APP = "local-package::computer-desk";
const RUN = "desk-run-1";
const AT = "2026-12-09T09:00:00.000Z";

const record: ApplicationAgentBindingRecord = {
  bindingId: "binding-desk", applicationId: APP, launchRequestId: "ask-1", status: "ATTACHED",
  executionResourceRef: { source: "bundle", kind: "AGENT", localId: "computer-desk-agent" },
  runtime: { subject: "AGENT_RUN", agentRunId: RUN, definitionId: "computer-desk-agent", members: [] },
  createdAt: AT, updatedAt: AT, terminatedAt: null, lastErrorMessage: null,
};
const deskComputer: ComputerSummary = { computerId: "cmp_desk", createdByRunId: RUN, kind: "plain", state: "ready", createdAt: AT };

describe("PROBE: a binding deleted through agentExecution.delete while its run's computer exists", () => {
  let tempRoot: string;
  beforeEach(async () => { tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "binding-deletion-computer-probe-")); });
  afterEach(async () => { await fs.rm(tempRoot, { recursive: true, force: true }); });

  const buildHarness = async () => {
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: { getApplicationById: async (id: string) => (id === APP ? { id } : null) } as never,
    });
    const bindingStore = new ApplicationRunBindingStore({ platformStateStore: storage.platformStateStore });
    const lookupStore = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    const journalStore = new ApplicationExecutionEventJournalStore({ platformStateStore: storage.platformStateStore });
    const ingressService = new ApplicationExecutionEventIngressService({ journalStore, dispatchQueue: { enqueue: vi.fn() } as never });
    const listeners = new Map<string, (event: ObservedRunLifecycleEvent) => void>();
    const observe = async (runId: string, listener: (event: ObservedRunLifecycleEvent) => void) => {
      listeners.set(runId, listener);
      listener({ runtimeSubject: "AGENT_RUN", runId, phase: "ATTACHED", occurredAt: AT });
      return () => { listeners.delete(runId); };
    };
    const terminate = async (runId: string) => {
      listeners.get(runId)?.({ runtimeSubject: "AGENT_RUN", runId, phase: "WAITING", occurredAt: AT });
      return true;
    };
    const terminalTransitionService = new ApplicationRunBindingTerminalTransitionService({
      bindingStore, ingressService, lifecycleHub: new ApplicationRunBindingLifecycleHub(),
    });
    const observer = new ApplicationRunObserverService({
      lifecycleGateway: { observeBoundRun: (descriptor: { agentRunId?: string }, listener: never) => observe(descriptor.agentRunId!, listener) } as never,
      bindingStore, lookupStore, ingressService, terminalTransitionService,
    });
    const startupGate = new ApplicationOrchestrationStartupGate();
    await startupGate.runStartupRecovery(async () => undefined);
    // The run history's removal of the run (80): it never touches computers (src/run-history has no computer code).
    const runRemoval = { deleteApplicationRun: vi.fn(async () => ({ success: true, message: "deleted" })), deleteApplicationTeamRun: vi.fn() };
    const host = new ApplicationOrchestrationHostService({
      startupGate, availabilityService: { requireApplicationActive: async () => undefined },
      bindingStore, lookupStore, runObserverService: observer,
      agentExecution: { observeAgentRunLifecycle: observe, terminateAgentRun: terminate },
      teamExecution: { observeTeamRunLifecycle: observe, terminateTeamRun: terminate },
      terminalTransitionService, runRemoval, agentActivity: { agentActivityChanged: vi.fn() },
    } as never);

    // The node's computers: a fake ComputerManager holding the desk agent's ready computer.
    const nodeComputers: ComputerSummary[] = [deskComputer];
    const manager = {
      listComputers: vi.fn(async () => [...nodeComputers]),
      desktopTarget: vi.fn(async () => ({ host: "127.0.0.1", port: 47_000 })),
      noteControlInput: vi.fn(),
      remove: vi.fn(async (computerId: string) => {
        nodeComputers.splice(nodeComputers.findIndex((entry) => entry.computerId === computerId), 1);
      }),
    };
    const computers = new StudioApplicationComputerService({ computers: manager, runLookup: lookupStore });
    const appendComputerEvent = vi.spyOn(ingressService, "appendComputerEvent");
    const relay = new ApplicationComputerEventRelay({ computers, startupGate, bindings: bindingStore, ingress: ingressService });

    await bindingStore.persistBinding(record);
    lookupStore.replaceBindingLookups(APP, record.bindingId, [RUN]);
    await ingressService.appendBindingLifecycleEvent({ family: "RUN_STARTED", binding: record });
    await observer.attachBinding(record);
    return { host, computers, manager, nodeComputers, relay, appendComputerEvent };
  };

  const flush = () => new Promise((resolve) => setImmediate(resolve));

  it("control: an ended (terminated, not deleted) binding's computer still belongs to the application", async () => {
    const h = await buildHarness();
    await h.host.terminateRunBinding(APP, record.bindingId);

    expect(await h.computers.list(APP)).toEqual([
      { computerId: "cmp_desk", state: "ready", kind: "plain", agentRunId: RUN, bindingId: record.bindingId },
    ]);
    h.relay.listener({ type: "removed", reason: "removed_by_application", computer: deskComputer });
    await flush(); await flush();
    expect(h.appendComputerEvent).toHaveBeenCalledOnce();
  });

  it("after deleteRunBinding the computer stays on the node but no longer belongs to any application", async () => {
    const h = await buildHarness();
    expect((await h.computers.list(APP)).map((entry) => entry.computerId)).toEqual(["cmp_desk"]);

    await h.host.deleteRunBinding(APP, record.bindingId);

    // Still on the node (counted in COMPUTER_LIMITS.maxComputers until the idle sweep).
    expect(h.nodeComputers.map((entry) => entry.computerId)).toEqual(["cmp_desk"]);
    expect(h.computers.ownerOf(deskComputer)).toBeNull();
    // computers.list: not listed.
    expect(await h.computers.list(APP)).toEqual([]);
    // Screen: desktopOf null → the page socket closes 4404 COMPUTER_DESKTOP_UNAVAILABLE.
    expect(await h.computers.desktopOf(APP, "cmp_desk")).toBeNull();
    // computers.remove: COMPUTER_NOT_FOUND, nothing removed.
    await expect(h.computers.remove(APP, "cmp_desk")).rejects.toMatchObject({ code: "COMPUTER_NOT_FOUND" });
    // Stop (run-control removeAll "application_stopped"): removes nothing, reports no failure.
    expect(await h.computers.removeAll(APP, "application_stopped")).toEqual([]);
    expect(h.manager.remove).not.toHaveBeenCalled();
    expect(h.nodeComputers).toHaveLength(1);
    // When it is finally removed (idle sweep), the relay finds no owner: no COMPUTER_REMOVED reaches the backend.
    h.relay.listener({ type: "removed", reason: "idle", computer: deskComputer });
    await flush(); await flush();
    expect(h.appendComputerEvent).not.toHaveBeenCalled();
  });
});
