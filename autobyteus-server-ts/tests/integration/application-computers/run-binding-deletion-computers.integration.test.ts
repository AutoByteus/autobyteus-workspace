import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationExecutionEventIngressService } from "../../../src/application-orchestration/services/application-execution-event-ingress-service.js";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { ApplicationBindingOperationQueue } from "../../../src/application-orchestration/services/application-binding-operation-queue.js";
import { ApplicationOrchestrationStartupGate } from "../../../src/application-orchestration/services/application-orchestration-startup-gate.js";
import { ApplicationRunBindingLifecycleHub } from "../../../src/application-orchestration/services/application-run-binding-lifecycle-hub.js";
import { ApplicationRunBindingTerminalTransitionService } from "../../../src/application-orchestration/services/application-run-binding-terminal-transition-service.js";
import { ApplicationRunControlService } from "../../../src/application-orchestration/services/application-run-control-service.js";
import { ApplicationRunObserverService } from "../../../src/application-orchestration/services/application-run-observer-service.js";
import { ApplicationExecutionEventJournalStore } from "../../../src/application-orchestration/stores/application-execution-event-journal-store.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import { ApplicationComputerEventRelay } from "../../../src/application-computers/application-computer-event-relay.js";
import { StudioApplicationComputerService } from "../../../src/application-computers/studio-application-computer-service.js";
import { ComputerManager } from "../../../src/computers/computer-manager.js";
import { ComputerRecordsStore } from "../../../src/computers/computer-records-store.js";
import { ComputerRefusal } from "../../../src/computers/computer-refusal.js";
import type { ObservedRunLifecycleEvent } from "../../../src/runtime-management/domain/observed-run-lifecycle-event.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

/**
 * autobyteus-752 SR-004 (DEC-010, AC-012) and SR-005 (AR-006), the regression test of IMP-13. A backend deletes one of
 * its bindings (`agentExecution.delete` → 80's `deleteRunBinding`) while its run's computers exist: they are removed with
 * `run_deleted` (no `COMPUTER_REMOVED`) before the lookup rows they are owned through go. A `create` still preparing when
 * its run ended (delete or Stop) writes nothing. Real host service, binding, lookup and journal stores, observer, terminal
 * transition, run control, Studio computer service, relay and `ComputerManager`; Docker, the Computer Engine (always
 * running), readiness and the run's activity are scripted (the run is active until its binding ends it, as `AgentRunManager.hasActiveRun` answers).
 */
const APP = "local-package::computer-desk";
const RUN = "desk-run-1";
const TEAM_RUN = "desk-team-run-1";
const MEMBER_RUN = "desk-member-run-1";
const AT = "2026-12-09T09:00:00.000Z";

const agentBinding: ApplicationAgentBindingRecord = {
  bindingId: "binding-desk", applicationId: APP, launchRequestId: "ask-1", status: "ATTACHED",
  executionResourceRef: { source: "bundle", kind: "AGENT", localId: "computer-desk-agent" },
  runtime: { subject: "AGENT_RUN", agentRunId: RUN, definitionId: "computer-desk-agent", members: [] },
  createdAt: AT, updatedAt: AT, terminatedAt: null, lastErrorMessage: null,
};
const teamBinding: ApplicationAgentBindingRecord = {
  bindingId: "binding-team", applicationId: APP, launchRequestId: "ask-team", status: "ATTACHED",
  executionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "desk-team" },
  runtime: { subject: "TEAM_RUN", teamRunId: TEAM_RUN, definitionId: "desk-team",
    members: [{ memberAddress: "/Operator", displayName: "Operator", agentRunId: MEMBER_RUN }] },
  createdAt: AT, updatedAt: AT, terminatedAt: null, lastErrorMessage: null,
};

const deferred = <T = void>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((settle) => { resolve = settle; });
  return { promise, resolve };
};
const flush = () => new Promise((resolve) => setImmediate(resolve));

describe("run deletion and Stop with the run's computers (autobyteus-752 SR-004, SR-005)", () => {
  let tempRoot: string;
  beforeEach(async () => { tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "run-binding-deletion-computers-")); });
  afterEach(async () => { await fs.rm(tempRoot, { recursive: true, force: true }); });

  const buildHarness = async () => {
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: { getApplicationById: async (id: string) => (id === APP ? { id, name: "Computer Desk" } : null) } as never,
    });
    const bindingStore = new ApplicationRunBindingStore({ platformStateStore: storage.platformStateStore });
    const lookupStore = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    const journalStore = new ApplicationExecutionEventJournalStore({ platformStateStore: storage.platformStateStore });
    const ingressService = new ApplicationExecutionEventIngressService({ journalStore, dispatchQueue: { enqueue: vi.fn() } as never });

    // The runs: active until their binding ends them; a team's end ends its members (AgentRunManager terminates each).
    const activeRuns = new Set<string>();
    const listeners = new Map<string, (event: ObservedRunLifecycleEvent) => void>();
    const observe = (subject: ObservedRunLifecycleEvent["runtimeSubject"]) =>
      async (runId: string, listener: (event: ObservedRunLifecycleEvent) => void) => {
        listeners.set(runId, listener);
        listener({ runtimeSubject: subject, runId, phase: "ATTACHED", occurredAt: AT });
        return () => { listeners.delete(runId); };
      };
    const terminate = async (runId: string) => {
      activeRuns.delete(runId);
      if (runId === TEAM_RUN) activeRuns.delete(MEMBER_RUN);
      listeners.get(runId)?.({ runtimeSubject: runId === TEAM_RUN ? "TEAM_RUN" : "AGENT_RUN", runId, phase: "WAITING", occurredAt: AT });
      return true;
    };
    const terminalTransitionService = new ApplicationRunBindingTerminalTransitionService({
      bindingStore, ingressService, lifecycleHub: new ApplicationRunBindingLifecycleHub(),
    });
    const observer = new ApplicationRunObserverService({
      lifecycleGateway: {
        observeBoundRun: (descriptor: { runtimeSubject: string; agentRunId?: string; teamRunId?: string }, listener: never) =>
          descriptor.runtimeSubject === "AGENT_RUN"
            ? observe("AGENT_RUN")(descriptor.agentRunId!, listener)
            : observe("TEAM_RUN")(descriptor.teamRunId!, listener),
      } as never,
      bindingStore, lookupStore, ingressService, terminalTransitionService,
    });
    const startupGate = new ApplicationOrchestrationStartupGate();
    await startupGate.runStartupRecovery(async () => undefined);

    // The node's computers: the real manager, Docker and Chromium scripted.
    const dockerRemoved: string[] = [];
    const docker = {
      startContainer: vi.fn(async () => ({ exitCode: 0, stdout: "id", stderr: "", truncated: false, timedOut: false })),
      exec: vi.fn(),
      remove: vi.fn(async (computerId: string) => { dockerRemoved.push(computerId); }),
      listHostComputers: vi.fn(async () => [] as string[]),
      imagePresent: vi.fn(async () => true),
    };
    const readiness = { waitForBrowser: vi.fn(async () => undefined) };
    let ports = 48_000;
    const freePort = vi.fn(async () => (ports += 1));
    const records = new ComputerRecordsStore(path.join(tempRoot, "node-data"));
    const manager = new ComputerManager({
      docker: docker as never, readiness, records,
      pairing: { connect: vi.fn(), pair: vi.fn(), importPackages: vi.fn() } as never,
      peers: { list: async () => [], remove: vi.fn(), changeAddress: vi.fn(), rename: vi.fn() },
      engine: { availability: async () => null, ensureRunning: async () => undefined, whenRunning: (operation) => operation(),
        stop: async () => undefined, release: () => undefined, applied: () => null, isRunning: () => true },
      sharedFolders: { resolveForComputer: async () => [], resolveKept: async () => ({ folders: [], leftOut: [] }), listedNames: async () => [], listNamesFor: async () => [] },
      hostNodeId: async () => "srv_host",
      relayOffer: async () => ({}),
      images: { plain: () => "autobyteus/chrome-vnc:test", node: () => null },
      appDataDir: path.join(tempRoot, "node-data"),
      testCredentialsDir: null,
      isRunActive: (runId) => activeRuns.has(runId),
      isApplicationRun: () => true,
      runLabelsOf: async () => ({ agentName: null, conversation: null, application: null }),
      freePort,
    });
    const computers = new StudioApplicationComputerService({ computers: manager, runLookup: lookupStore });
    // What the lookup said about each computer's run when Docker removed it (rows must outlive the computers).
    const lookupAtRemoval = new Map<string, string | null>();
    const managerRemove = manager.remove.bind(manager);
    vi.spyOn(manager, "remove").mockImplementation(async (computerId, reason) => {
      const computer = (await manager.listComputers()).find((entry) => entry.computerId === computerId);
      if (computer?.owner.kind === "run") lookupAtRemoval.set(computerId, lookupStore.getLookupByRunId(computer.owner.runId)?.bindingId ?? null);
      return managerRemove(computerId, reason);
    });
    const appendComputerEvent = vi.spyOn(ingressService, "appendComputerEvent");
    const relay = new ApplicationComputerEventRelay({ computers, startupGate, bindings: bindingStore, ingress: ingressService });
    manager.onLifecycle(relay.listener);

    const runRemoval = {
      deleteApplicationRun: vi.fn(async () => ({ success: true, message: "deleted" })),
      deleteApplicationTeamRun: vi.fn(async () => ({ success: true, message: "deleted" })),
    };
    const host = new ApplicationOrchestrationHostService({
      queue: new ApplicationBindingOperationQueue(),
      startupGate, availabilityService: { requireApplicationActive: async () => undefined },
      bindingStore, lookupStore, runObserverService: observer,
      agentExecution: { observeAgentRunLifecycle: observe("AGENT_RUN"), terminateAgentRun: terminate },
      teamExecution: { observeTeamRunLifecycle: observe("TEAM_RUN"), terminateTeamRun: terminate },
      terminalTransitionService, runRemoval, agentActivity: { agentActivityChanged: vi.fn() }, computers,
    } as never);
    const status = { state: "ready", ready: true, lastFailure: null } as Record<string, unknown>;
    const runControl = new ApplicationRunControlService({
      stopMarks: { mark: vi.fn(), clear: vi.fn(), isStopped: vi.fn(() => false) } as never,
      applicationBundleService: { getApplicationById: async () => ({ name: "Computer Desk" }) } as never,
      toolCallLifecycle: { open: vi.fn(), quiesceAndDrain: vi.fn(async () => undefined), closeAsStopped: vi.fn() },
      eventDispatch: { suspendApplication: vi.fn(), resumePendingEventsForApplication: vi.fn() } as never,
      orchestrationHost: host,
      bindingStore,
      launcher: { ensureReady: vi.fn(), stop: vi.fn(async () => undefined) } as never,
      controller: { getStatus: () => status, updateStatus: (_id: string, next: Record<string, unknown>) => { Object.assign(status, next); } } as never,
      computers,
    });

    const bind = async (record: ApplicationAgentBindingRecord) => {
      await bindingStore.persistBinding(record);
      const runId = record.runtime.subject === "AGENT_RUN" ? record.runtime.agentRunId : record.runtime.teamRunId;
      const runIds = [runId, ...record.runtime.members.map((member) => member.agentRunId)];
      runIds.forEach((id) => activeRuns.add(id));
      lookupStore.replaceBindingLookups(APP, record.bindingId, runIds);
      await ingressService.appendBindingLifecycleEvent({ family: "RUN_STARTED", binding: record });
      await observer.attachBinding(record);
    };
    const families = () => appendComputerEvent.mock.calls.map(([input]) => `${input.family}:${input.payload.computerId}`);
    const settled = async () => { await flush(); await flush(); await flush(); };
    return { host, runControl, manager, computers, records, docker, readiness, freePort, dockerRemoved, lookupAtRemoval,
      lookupStore, bindingStore, bind, families, settled, status };
  };

  const create = (h: Awaited<ReturnType<typeof buildHarness>>, runId: string) =>
    h.manager.create({ kind: "run", runId }, { name: null, sharedFolders: [], autobyteus: null });
  const refusalOf = async (promise: Promise<unknown>) => {
    const error = await promise.catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ComputerRefusal);
    return (error as ComputerRefusal).code;
  };

  it("deletes a binding with a ready computer: removed with run_deleted while its lookup row exists, no COMPUTER_REMOVED; then rows and binding go", async () => {
    const h = await buildHarness();
    await h.bind(agentBinding);
    const { computerId } = await create(h, RUN);
    await h.settled();
    expect(h.families()).toEqual([`COMPUTER_READY:${computerId}`]);

    await h.host.deleteRunBinding(APP, agentBinding.bindingId);
    await h.settled();

    expect(h.manager.remove).toHaveBeenCalledExactlyOnceWith(computerId, "run_deleted");
    expect(h.lookupAtRemoval.get(computerId)).toBe(agentBinding.bindingId);
    expect(h.dockerRemoved).toEqual([computerId]);
    expect(await h.records.read()).toEqual([]);
    expect(h.families()).toEqual([`COMPUTER_READY:${computerId}`]);
    expect(h.lookupStore.getLookupByRunId(RUN)).toBeNull();
    expect(await h.bindingStore.getBinding(APP, agentBinding.bindingId)).toBeNull();
    expect(await h.computers.list(APP)).toEqual([]);
  });

  it("deletes a team binding: its member's computer removed with run_deleted", async () => {
    const h = await buildHarness();
    await h.bind(teamBinding);
    const { computerId } = await create(h, MEMBER_RUN);

    await h.host.deleteRunBinding(APP, teamBinding.bindingId);

    expect(h.manager.remove).toHaveBeenCalledExactlyOnceWith(computerId, "run_deleted");
    expect(h.lookupAtRemoval.get(computerId)).toBe(teamBinding.bindingId);
    expect(await h.records.read()).toEqual([]);
    expect(h.lookupStore.getLookupByRunId(MEMBER_RUN)).toBeNull();
  });

  it("deletes a binding with a starting computer: removed; its create ends COMPUTER_REMOVED_WHILE_STARTING; no event", async () => {
    const h = await buildHarness();
    await h.bind(agentBinding);
    const browser = deferred();
    h.readiness.waitForBrowser.mockImplementationOnce(async () => { await browser.promise; });
    const creating = create(h, RUN);
    await vi.waitFor(() => expect(h.readiness.waitForBrowser).toHaveBeenCalled());

    await h.host.deleteRunBinding(APP, agentBinding.bindingId);
    browser.resolve();

    expect(await refusalOf(creating)).toBe("COMPUTER_REMOVED_WHILE_STARTING");
    await h.settled();
    expect(h.dockerRemoved).toHaveLength(1);
    expect(await h.records.read()).toEqual([]);
    expect(h.families()).toEqual([]);
    expect(await h.bindingStore.getBinding(APP, agentBinding.bindingId)).toBeNull();
  });

  it("a computer that cannot be removed rejects the delete with the binding and its rows kept; a repeated delete finishes", async () => {
    const h = await buildHarness();
    await h.bind(agentBinding);
    const { computerId } = await create(h, RUN);
    h.docker.remove.mockRejectedValueOnce(new Error("docker rm failed"));

    await expect(h.host.deleteRunBinding(APP, agentBinding.bindingId))
      .rejects.toThrow(`The run's computers could not be removed: ${computerId}: Error: docker rm failed`);
    expect(h.lookupStore.getLookupByRunId(RUN)?.bindingId).toBe(agentBinding.bindingId);
    expect((await h.bindingStore.getBinding(APP, agentBinding.bindingId))?.status).toBe("TERMINATED");
    expect((await h.computers.list(APP)).map((computer) => [computer.computerId, computer.state])).toEqual([[computerId, "ready"]]);

    await h.host.deleteRunBinding(APP, agentBinding.bindingId);
    expect(h.dockerRemoved).toEqual([computerId]);
    expect(await h.records.read()).toEqual([]);
    expect(h.lookupStore.getLookupByRunId(RUN)).toBeNull();
    expect(await h.bindingStore.getBinding(APP, agentBinding.bindingId)).toBeNull();
  });

  it("an ended, not deleted binding keeps its computer, its owner and its events (IMP-13's control)", async () => {
    const h = await buildHarness();
    await h.bind(agentBinding);
    const { computerId } = await create(h, RUN);
    await h.host.terminateRunBinding(APP, agentBinding.bindingId);

    expect((await h.computers.list(APP)).map((computer) => computer.bindingId)).toEqual([agentBinding.bindingId]);
    await h.computers.remove(APP, computerId);
    await h.settled();
    expect(h.families()).toEqual([`COMPUTER_READY:${computerId}`, `COMPUTER_REMOVED:${computerId}`]);
  });

  it("a create held before its record write while the backend deletes its binding is refused COMPUTER_RUN_ENDED: no record, no container, rows gone", async () => {
    const h = await buildHarness();
    await h.bind(agentBinding);
    const port = deferred<number>();
    h.freePort.mockImplementationOnce(() => port.promise);
    const creating = create(h, RUN);
    await vi.waitFor(() => expect(h.freePort).toHaveBeenCalled());

    await h.host.deleteRunBinding(APP, agentBinding.bindingId);
    port.resolve(48_500);

    expect(await refusalOf(creating)).toBe("COMPUTER_RUN_ENDED");
    expect(h.docker.startContainer).not.toHaveBeenCalled();
    expect(await h.records.read()).toEqual([]);
    expect(h.lookupStore.getLookupByRunId(RUN)).toBeNull();
    expect(await h.bindingStore.getBinding(APP, agentBinding.bindingId)).toBeNull();
  });

  it("the same with Stop: the held create is refused COMPUTER_RUN_ENDED and Stop finishes with no computer left", async () => {
    const h = await buildHarness();
    await h.bind(agentBinding);
    const port = deferred<number>();
    h.freePort.mockImplementationOnce(() => port.promise);
    const creating = create(h, RUN);
    await vi.waitFor(() => expect(h.freePort).toHaveBeenCalled());

    const stopped = await h.runControl.stop(APP);
    port.resolve(48_501);

    expect(stopped).toMatchObject({ state: "stopped", lastFailure: null });
    expect(await refusalOf(creating)).toBe("COMPUTER_RUN_ENDED");
    expect(h.docker.startContainer).not.toHaveBeenCalled();
    expect(await h.records.read()).toEqual([]);
    expect(await h.computers.list(APP)).toEqual([]);
  });
});
