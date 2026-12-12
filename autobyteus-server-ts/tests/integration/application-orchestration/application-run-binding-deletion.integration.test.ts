import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationAgentActivityService } from "../../../src/application-orchestration/services/application-agent-activity-service.js";
import { ApplicationExecutionEventIngressService } from "../../../src/application-orchestration/services/application-execution-event-ingress-service.js";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { ApplicationBindingOperationQueue } from "../../../src/application-orchestration/services/application-binding-operation-queue.js";
import { ApplicationOrchestrationStartupGate } from "../../../src/application-orchestration/services/application-orchestration-startup-gate.js";
import { ApplicationRunBindingLifecycleHub } from "../../../src/application-orchestration/services/application-run-binding-lifecycle-hub.js";
import { ApplicationRunBindingTerminalTransitionService } from "../../../src/application-orchestration/services/application-run-binding-terminal-transition-service.js";
import { ApplicationRunObserverService } from "../../../src/application-orchestration/services/application-run-observer-service.js";
import { ApplicationExecutionEventJournalStore } from "../../../src/application-orchestration/stores/application-execution-event-journal-store.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import type { ObservedRunLifecycleEvent } from "../../../src/runtime-management/domain/observed-run-lifecycle-event.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APP = "local-package::lead-radar";
const OTHER_APP = "local-package::brief-studio";
const AGENT_RUN = "lead-radar-run-1";
const TEAM_RUN = "app-team-run-1";
const MEMBER_RUN = "app-team-member-run-1";
const AT = "2026-12-09T09:00:00.000Z";

const binding = (applicationId: string, subject: "AGENT_RUN" | "TEAM_RUN", suffix = ""): ApplicationAgentBindingRecord => ({
  bindingId: `binding-${subject === "AGENT_RUN" ? "agent" : "team"}${suffix}`,
  applicationId,
  launchRequestId: `search-${subject === "AGENT_RUN" ? "agent" : "team"}${suffix}`,
  status: "ATTACHED",
  executionResourceRef: subject === "AGENT_RUN"
    ? { source: "bundle", kind: "AGENT", localId: "lead-researcher" }
    : { source: "bundle", kind: "AGENT_TEAM", localId: "drafting-team" },
  runtime: subject === "AGENT_RUN"
    ? { subject: "AGENT_RUN", agentRunId: `${AGENT_RUN}${suffix}`, definitionId: "lead-researcher", members: [] }
    : {
        subject: "TEAM_RUN", teamRunId: `${TEAM_RUN}${suffix}`, definitionId: "drafting-team",
        members: [{ memberAddress: "/coordinator", displayName: "Coordinator", agentRunId: `${MEMBER_RUN}${suffix}` }],
      },
  createdAt: AT,
  updatedAt: AT,
  terminatedAt: null,
  lastErrorMessage: null,
});

/**
 * autobyteus-80 UC-002 (DS-004): an application deletes one of its bindings with its runs through `agentExecution.delete`
 * (the capability handler calls `deleteRunBinding`). Real binding, lookup and journal stores, real terminal transition
 * and observer; the run history's removal is recorded (its own tests cover the removal itself).
 */
describe("an application deletes its binding and runs (autobyteus-80 UC-002)", () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-binding-deletion-"));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const buildHarness = async () => {
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: { getApplicationById: async (id: string) => ([APP, OTHER_APP].includes(id) ? { id } : null) } as never,
    });
    const bindingStore = new ApplicationRunBindingStore({ platformStateStore: storage.platformStateStore });
    const lookupStore = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    const journalStore = new ApplicationExecutionEventJournalStore({ platformStateStore: storage.platformStateStore });
    const ingressService = new ApplicationExecutionEventIngressService({ journalStore, dispatchQueue: { enqueue: vi.fn() } as never });
    const listeners = new Map<string, (event: ObservedRunLifecycleEvent) => void>();
    const observe = (subject: ObservedRunLifecycleEvent["runtimeSubject"]) =>
      async (runId: string, listener: (event: ObservedRunLifecycleEvent) => void) => {
        listeners.set(runId, listener);
        listener({ runtimeSubject: subject, runId, phase: "ATTACHED", occurredAt: AT });
        return () => { listeners.delete(runId); };
      };
    // The app scope's Stop of its own run: the turn is interrupted (idle) and the run ends.
    const terminated: string[] = [];
    const terminate = async (runId: string) => {
      terminated.push(runId);
      listeners.get(runId)?.({ runtimeSubject: "AGENT_RUN", runId, phase: "WAITING", occurredAt: AT });
      return true;
    };
    const agentExecution = { observeAgentRunLifecycle: observe("AGENT_RUN"), terminateAgentRun: terminate };
    const teamExecution = { observeTeamRunLifecycle: observe("TEAM_RUN"), terminateTeamRun: terminate };
    const terminalTransitionService = new ApplicationRunBindingTerminalTransitionService({
      bindingStore, ingressService, lifecycleHub: new ApplicationRunBindingLifecycleHub(),
    });
    const observer = new ApplicationRunObserverService({
      lifecycleGateway: {
        observeBoundRun: (descriptor: { runtimeSubject: string; agentRunId?: string; teamRunId?: string }, listener: never) =>
          descriptor.runtimeSubject === "AGENT_RUN"
            ? agentExecution.observeAgentRunLifecycle(descriptor.agentRunId!, listener)
            : teamExecution.observeTeamRunLifecycle(descriptor.teamRunId!, listener),
      } as never,
      bindingStore, lookupStore, ingressService, terminalTransitionService,
    });
    const startupGate = new ApplicationOrchestrationStartupGate();
    await startupGate.runStartupRecovery(async () => undefined);
    // Each step's view of the records when the run history removes the runs: they go before the lookup and binding rows.
    const seenAtRemoval: Array<{ runId: string; binding: string | null; lookup: string | null }> = [];
    const removal = { answer: { success: true, message: "deleted" } as { success: boolean; message: string } };
    const record = async (runId: string, bindingId: string) => {
      seenAtRemoval.push({ runId, binding: (await bindingStore.getBinding(APP, bindingId))?.status ?? null,
        lookup: lookupStore.getLookupByRunId(runId)?.bindingId ?? null });
      return removal.answer;
    };
    const runRemoval = {
      deleteApplicationRun: vi.fn((runId: string) => record(runId, `binding-agent${runId.slice(AGENT_RUN.length)}`)),
      deleteApplicationTeamRun: vi.fn((teamRunId: string) => record(teamRunId, `binding-team${teamRunId.slice(TEAM_RUN.length)}`)),
    };
    const agentActivity = { agentActivityChanged: vi.fn() };
    const host = new ApplicationOrchestrationHostService({
      queue: new ApplicationBindingOperationQueue(),
      startupGate, availabilityService: { requireApplicationActive: async () => undefined },
      bindingStore, lookupStore, runObserverService: observer, agentExecution, teamExecution, terminalTransitionService,
      runRemoval, agentActivity,
      // autobyteus-752 SR-004: no computers here (run-binding-deletion-computers.integration.test.ts covers them).
      computers: { removeBindingComputers: async () => [] },
    } as never);
    const activity = new ApplicationAgentActivityService({
      bindingStore, observer,
      runRows: { agentRun: async () => null, teamRun: async () => null },
    });
    const bind = async (record: ApplicationAgentBindingRecord) => {
      await bindingStore.persistBinding(record);
      const runId = record.runtime.subject === "AGENT_RUN" ? record.runtime.agentRunId : record.runtime.teamRunId;
      lookupStore.replaceBindingLookups(record.applicationId, record.bindingId,
        [runId, ...record.runtime.members.map((member) => member.agentRunId)]);
      await ingressService.appendBindingLifecycleEvent({ family: "RUN_STARTED", binding: record });
      await observer.attachBinding(record);
      return runId;
    };
    const rowsOf = (applicationId: string, launchRequestId: string, bindingId: string) => {
      const file = path.join(storage.storageLifecycleService.requireStorageLayout(applicationId).platformDatabasePath);
      const db = new DatabaseSync(file, { readOnly: true });
      try {
        const count = (sql: string, value: string) => Number((db.prepare(sql).get(value) as { n: number }).n);
        return {
          bindings: count("SELECT count(*) AS n FROM __autobyteus_run_bindings WHERE binding_id = ?", bindingId),
          members: count("SELECT count(*) AS n FROM __autobyteus_run_binding_members WHERE binding_id = ?", bindingId),
          journal: count("SELECT count(*) AS n FROM __autobyteus_execution_event_journal WHERE launch_request_id = ?", launchRequestId),
        };
      } finally {
        db.close();
      }
    };
    return { host, bind, rowsOf, bindingStore, lookupStore, activity, runRemoval, agentActivity, terminated, seenAtRemoval, removal, listeners };
  };

  it("deletes a finished search's binding: its run removed, then its lookup rows, then its binding and journal rows; the feed is told", async () => {
    const harness = await buildHarness();
    const record = binding(APP, "AGENT_RUN");
    await harness.bind(record);
    await harness.host.terminateRunBinding(APP, record.bindingId);
    harness.terminated.length = 0;
    expect(harness.rowsOf(APP, record.launchRequestId, record.bindingId)).toEqual({ bindings: 1, members: 0, journal: 2 });

    await expect(harness.host.deleteRunBinding(APP, record.bindingId)).resolves.toBeUndefined();

    expect(harness.terminated).toEqual([]);
    expect(harness.seenAtRemoval).toEqual([{ runId: AGENT_RUN, binding: "TERMINATED", lookup: record.bindingId }]);
    expect(harness.lookupStore.getLookupByRunId(AGENT_RUN)).toBeNull();
    expect(harness.rowsOf(APP, record.launchRequestId, record.bindingId)).toEqual({ bindings: 0, members: 0, journal: 0 });
    expect(await harness.activity.listActivity(APP)).toEqual([]);
    expect(harness.agentActivity.agentActivityChanged).toHaveBeenCalledExactlyOnceWith(APP);
  });

  it("ends a running search's binding first (its run stopped, RUN_TERMINATED journaled), then deletes it", async () => {
    const harness = await buildHarness();
    const record = binding(APP, "AGENT_RUN");
    await harness.bind(record);
    harness.listeners.get(AGENT_RUN)?.({ runtimeSubject: "AGENT_RUN", runId: AGENT_RUN, phase: "WORKING", occurredAt: AT });

    await harness.host.deleteRunBinding(APP, record.bindingId);

    expect(harness.terminated).toEqual([AGENT_RUN]);
    expect(harness.seenAtRemoval).toEqual([{ runId: AGENT_RUN, binding: "TERMINATED", lookup: record.bindingId }]);
    expect(harness.rowsOf(APP, record.launchRequestId, record.bindingId)).toEqual({ bindings: 0, members: 0, journal: 0 });
  });

  it("deletes a team binding: the team run removed, its member's lookup and member rows gone", async () => {
    const harness = await buildHarness();
    const record = binding(APP, "TEAM_RUN");
    await harness.bind(record);
    expect(harness.rowsOf(APP, record.launchRequestId, record.bindingId).members).toBe(1);

    await harness.host.deleteRunBinding(APP, record.bindingId);

    expect(harness.runRemoval.deleteApplicationTeamRun).toHaveBeenCalledExactlyOnceWith(TEAM_RUN);
    expect(harness.runRemoval.deleteApplicationRun).not.toHaveBeenCalled();
    expect(harness.lookupStore.getLookupByRunId(TEAM_RUN)).toBeNull();
    expect(harness.lookupStore.getLookupByRunId(MEMBER_RUN)).toBeNull();
    expect(harness.rowsOf(APP, record.launchRequestId, record.bindingId)).toEqual({ bindings: 0, members: 0, journal: 0 });
  });

  it("resolves with nothing changed for a repeated delete, an unknown ID and another app's binding (AC-006)", async () => {
    const harness = await buildHarness();
    const mine = binding(APP, "AGENT_RUN");
    const theirs = binding(OTHER_APP, "AGENT_RUN", "-other");
    await harness.bind(mine);
    await harness.bind(theirs);
    await harness.host.deleteRunBinding(APP, mine.bindingId);
    harness.runRemoval.deleteApplicationRun.mockClear();
    harness.agentActivity.agentActivityChanged.mockClear();

    await expect(harness.host.deleteRunBinding(APP, mine.bindingId)).resolves.toBeUndefined();
    await expect(harness.host.deleteRunBinding(APP, "no-such-binding")).resolves.toBeUndefined();
    await expect(harness.host.deleteRunBinding(APP, theirs.bindingId)).resolves.toBeUndefined();

    expect(harness.runRemoval.deleteApplicationRun).not.toHaveBeenCalled();
    expect(harness.agentActivity.agentActivityChanged).not.toHaveBeenCalled();
    expect((await harness.bindingStore.getBinding(OTHER_APP, theirs.bindingId))?.status).toBe("ATTACHED");
    expect(harness.lookupStore.getLookupByRunId(`${AGENT_RUN}-other`)?.applicationId).toBe(OTHER_APP);
    expect(harness.terminated).toEqual([AGENT_RUN]);
  });

  it("rejects with the history's reason when the run cannot be removed; the binding stays, and a later delete finishes it", async () => {
    const harness = await buildHarness();
    const record = binding(APP, "AGENT_RUN");
    await harness.bind(record);
    harness.removal.answer = { success: false, message: "Run is active. Terminate it before deleting history." };

    await expect(harness.host.deleteRunBinding(APP, record.bindingId)).rejects.toThrow("Run is active. Terminate it before deleting history.");

    expect((await harness.bindingStore.getBinding(APP, record.bindingId))?.status).toBe("TERMINATED");
    expect(harness.lookupStore.getLookupByRunId(AGENT_RUN)?.bindingId).toBe(record.bindingId);
    expect(harness.agentActivity.agentActivityChanged).not.toHaveBeenCalled();

    harness.removal.answer = { success: true, message: "deleted" };
    await harness.host.deleteRunBinding(APP, record.bindingId);
    expect(harness.rowsOf(APP, record.launchRequestId, record.bindingId)).toEqual({ bindings: 0, members: 0, journal: 0 });
    expect(harness.lookupStore.getLookupByRunId(AGENT_RUN)).toBeNull();
  });
});
