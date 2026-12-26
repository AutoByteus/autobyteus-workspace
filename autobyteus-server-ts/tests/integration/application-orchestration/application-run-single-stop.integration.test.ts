import "reflect-metadata";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentRunService } from "../../../src/agent-execution/services/agent-run-service.js";
import { StandaloneAgentRunLifecycleService } from "../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { StandaloneRunTransitions } from "../../../src/agent-execution/services/standalone-run-transitions.js";
import { TeamRunService } from "../../../src/agent-team-execution/services/team-run-service.js";
import { AgentRunResolver } from "../../../src/api/graphql/types/agent-run.js";
import { AgentTeamRunResolver } from "../../../src/api/graphql/types/agent-team-run.js";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationAgentActivityService } from "../../../src/application-orchestration/services/application-agent-activity-service.js";
import { ApplicationOrchestrationHostService } from "../../../src/application-orchestration/services/application-orchestration-host-service.js";
import { ApplicationBindingOperationQueue } from "../../../src/application-orchestration/services/application-binding-operation-queue.js";
import { ApplicationOrchestrationStartupGate } from "../../../src/application-orchestration/services/application-orchestration-startup-gate.js";
import { createApplicationRunOf } from "../../../src/application-orchestration/services/application-owned-run-lookup.js";
import { ApplicationRunBindingLifecycleHub } from "../../../src/application-orchestration/services/application-run-binding-lifecycle-hub.js";
import { ApplicationRunBindingTerminalTransitionService } from "../../../src/application-orchestration/services/application-run-binding-terminal-transition-service.js";
import { ApplicationRunObserverService } from "../../../src/application-orchestration/services/application-run-observer-service.js";
import { ApplicationRunBindingStore } from "../../../src/application-orchestration/stores/application-run-binding-store.js";
import { ApplicationRunLookupStore } from "../../../src/application-orchestration/stores/application-run-lookup-store.js";
import type { ObservedRunLifecycleEvent } from "../../../src/runtime-management/domain/observed-run-lifecycle-event.js";
import { createTestApplicationStorage } from "../../helpers/application-storage-composition.js";
import { withStudioServices } from "../../helpers/studio-services.js";
import { NO_PEER_RUNS, NO_TURN_FAILURE_STOPS } from "../../helpers/run-routing-fakes.js";

const APP = "local-package::brief-studio";
const AGENT_RUN = "app-agent-run-1";
const TEAM_RUN = "app-team-run-1";
const MEMBER_RUN = "app-team-member-run-1";
const AT = "2026-12-05T09:00:00.000Z";

const binding = (subject: "AGENT_RUN" | "TEAM_RUN"): ApplicationAgentBindingRecord => ({
  bindingId: subject === "AGENT_RUN" ? "binding-agent" : "binding-team",
  applicationId: APP,
  launchRequestId: subject === "AGENT_RUN" ? "launch-agent" : "launch-team",
  status: "ATTACHED",
  executionResourceRef: subject === "AGENT_RUN"
    ? { source: "bundle", kind: "AGENT", localId: "researcher" }
    : { source: "bundle", kind: "AGENT_TEAM", localId: "drafting-team" },
  runtime: subject === "AGENT_RUN"
    ? { subject: "AGENT_RUN", agentRunId: AGENT_RUN, definitionId: "researcher", members: [] }
    : {
        subject: "TEAM_RUN", teamRunId: TEAM_RUN, definitionId: "drafting-team",
        members: [{ memberAddress: "/coordinator", displayName: "Coordinator", agentRunId: MEMBER_RUN }],
      },
  createdAt: AT,
  updatedAt: AT,
  terminatedAt: null,
  lastErrorMessage: null,
});

/**
 * SR-007: the user's stop of one working app run, from its run view or run row, through the studio's GraphQL terminate:
 * the studio service routes it to the app's host, which records that it was working (record D) before it ends it.
 */
describe("single-run stop of an application's run (autobyteus-732, SR-007)", () => {
  let tempRoot: string;

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-single-stop-"));
  });

  afterEach(async () => {
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const buildHarness = async () => {
    const storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: { getApplicationById: async (id: string) => (id === APP ? { id: APP } : null) } as never,
    });
    const bindingStore = new ApplicationRunBindingStore({ platformStateStore: storage.platformStateStore });
    const lookupStore = new ApplicationRunLookupStore({ globalPlatformStateStore: storage.globalPlatformStateStore });
    const listeners = new Map<string, (event: ObservedRunLifecycleEvent) => void>();
    const observe = (subject: ObservedRunLifecycleEvent["runtimeSubject"]) =>
      async (runId: string, listener: (event: ObservedRunLifecycleEvent) => void) => {
        listeners.set(runId, listener);
        listener({ runtimeSubject: subject, runId, phase: "ATTACHED", occurredAt: AT });
        return () => { listeners.delete(runId); };
      };
    // The app scope's runs: a stop interrupts the turn (idle) and the run ends.
    const appScopeTerminate = vi.fn(async (runId: string) => {
      listeners.get(runId)?.({ runtimeSubject: "AGENT_RUN", runId, phase: "WAITING", occurredAt: AT });
      return true;
    });
    const agentExecution = {
      observeAgentRunLifecycle: observe("AGENT_RUN"),
      terminateAgentRun: vi.fn(async (runId: string) => {
        await appScopeTerminate(runId);
        return { success: true, message: "ok", route: "runtime", runtimeKind: null };
      }),
    };
    const teamExecution = { observeTeamRunLifecycle: observe("TEAM_RUN"), terminateTeamRun: appScopeTerminate };
    const lifecycleHub = new ApplicationRunBindingLifecycleHub();
    const ingressService = { appendBindingLifecycleEvent: vi.fn(async () => undefined) };
    const terminalTransitionService = new ApplicationRunBindingTerminalTransitionService({
      bindingStore, ingressService: ingressService as never, lifecycleHub,
    });
    const observer = new ApplicationRunObserverService({
      lifecycleGateway: {
        observeBoundRun: (descriptor: { runtimeSubject: string; agentRunId?: string; teamRunId?: string }, listener: never) =>
          descriptor.runtimeSubject === "AGENT_RUN"
            ? agentExecution.observeAgentRunLifecycle(descriptor.agentRunId!, listener)
            : teamExecution.observeTeamRunLifecycle(descriptor.teamRunId!, listener),
      } as never,
      bindingStore,
      lookupStore,
      ingressService: ingressService as never,
      terminalTransitionService,
    });
    const startupGate = new ApplicationOrchestrationStartupGate();
    await startupGate.runStartupRecovery(async () => undefined);
    // An app that became unavailable can still have open bindings: the user's stop is not refused for it.
    const availabilityService = { requireApplicationActive: vi.fn(async () => { throw new Error("quarantined"); }) };
    const host = new ApplicationOrchestrationHostService({
      startupGate, availabilityService, bindingStore, lookupStore, runObserverService: observer,
      agentExecution, teamExecution, terminalTransitionService,
      queue: new ApplicationBindingOperationQueue(), continuation: {} as never,
    } as never);
    const applicationRunOf = createApplicationRunOf({ lookupStore, bindingStore, host });
    const unused = {} as never;
    // The user's Stop of a live app run routes to its host (UC-011). For a run the host does not take (an ended one),
    // the run services fall through to their own stop paths, recorded here.
    const studioFallthrough = {
      stopRoot: vi.fn(async () => null),
      getActiveRun: vi.fn(() => null),
      terminateTeamRun: vi.fn(async () => false),
    };
    const agentRunManager = { getActiveRun: studioFallthrough.getActiveRun };
    // The owner's stop path is the real lifecycle service, which asks the manager for the run.
    const lifecycleService = Object.assign(Object.create(StandaloneAgentRunLifecycleService.prototype), {
      transitions: new StandaloneRunTransitions(), agentRunManager, historyCatalogService: unused,
    }) as StandaloneAgentRunLifecycleService;
    const studioAgentRuns = new AgentRunService(tempRoot, {
      agentRunManager: agentRunManager as never, metadataService: unused,
      historyCatalogService: unused, workspaceManager: unused, provisioningService: unused, lifecycleService,
      standaloneRuns: { stopRoot: studioFallthrough.stopRoot } as never,
      applicationRunOf, peerRunOf: NO_PEER_RUNS,
    });
    const studioTeamRuns = new TeamRunService({
      turnFailureStops: NO_TURN_FAILURE_STOPS,
      agentTeamRunManager: { getManagedTeamRun: () => null, terminateTeamRun: studioFallthrough.terminateTeamRun } as never,
      teamDefinitionService: unused, teamRunHistoryCatalogService: unused,
      workspaceManager: unused, tokenUsageReadiness: unused, definitionAdmissionService: unused,
      agentRunIdentityAllocator: unused, teamRunIdentityAllocator: unused,
      applicationRunOf, peerRunOf: NO_PEER_RUNS,
    });
    const activity = new ApplicationAgentActivityService({
      bindingStore,
      observer,
      runRows: {
        agentRun: async () => ({ name: "Researcher", request: "Find leads", lastActivityAt: AT }),
        teamRun: async () => ({ name: "Drafting Team", request: "Draft a brief", lastActivityAt: AT }),
      },
    });
    const bind = async (record: ApplicationAgentBindingRecord, runId: string) => {
      await bindingStore.persistBinding(record);
      lookupStore.replaceBindingLookups(APP, record.bindingId, [runId, ...record.runtime.members.map((member) => member.agentRunId)]);
      await observer.attachBinding(record);
      listeners.get(runId)?.({ runtimeSubject: record.runtime.subject, runId, phase: "WORKING", occurredAt: AT });
      await vi.waitFor(() => expect(observer.isWorking(record.bindingId)).toBe(true));
    };
    const endedAs = async (bindingId: string) =>
      (await bindingStore.listBindingActivity(APP)).find((record) => record.binding.bindingId === bindingId)?.endedAs;
    const emit = (runId: string, phase: "WORKING" | "WAITING" | "FAILED" | "TERMINATED") =>
      listeners.get(runId)?.({
        runtimeSubject: "AGENT_RUN", runId, phase, occurredAt: AT, ...(phase === "FAILED" ? { errorMessage: "model error" } : {}),
      });
    return {
      studioAgentRuns, studioTeamRuns, studioFallthrough, activity, bind, emit, bindingStore, endedAs, appScopeTerminate,
    };
  };

  it("stops a working bound agent run through the studio GraphQL terminate: D=STOPPED, binding TERMINATED", async () => {
    const harness = await buildHarness();
    await harness.bind(binding("AGENT_RUN"), AGENT_RUN);

    const result = await withStudioServices({ agentRunService: harness.studioAgentRuns }, () =>
      new AgentRunResolver().terminateAgentRun(AGENT_RUN));

    expect(result).toMatchObject({ success: true });
    expect(harness.appScopeTerminate).toHaveBeenCalledWith(AGENT_RUN);
    expect((await harness.bindingStore.getBinding(APP, "binding-agent"))?.status).toBe("TERMINATED");
    expect(await harness.endedAs("binding-agent")).toBe("STOPPED");
    expect(await harness.activity.listActivity(APP)).toEqual([
      { runId: AGENT_RUN, runKind: "AGENT", name: "Researcher", request: "Find leads", status: "STOPPED", lastActivityAt: AT },
    ]);
  });

  it("stops a working bound team run through the studio GraphQL terminate: D=STOPPED, binding TERMINATED", async () => {
    const harness = await buildHarness();
    await harness.bind(binding("TEAM_RUN"), TEAM_RUN);

    const result = await withStudioServices({ teamRunService: harness.studioTeamRuns }, () =>
      new AgentTeamRunResolver().terminateAgentTeamRun(TEAM_RUN));

    expect(result).toMatchObject({ success: true });
    expect((await harness.bindingStore.getBinding(APP, "binding-team"))?.status).toBe("TERMINATED");
    expect(await harness.endedAs("binding-team")).toBe("STOPPED");
    expect(await harness.activity.listActivity(APP)).toEqual([
      { runId: TEAM_RUN, runKind: "AGENT_TEAM", name: "Drafting Team", request: "Draft a brief", status: "STOPPED", lastActivityAt: AT },
    ]);
  });

  it("refuses a stop naming a member run of an app's team with RUN_OWNED_BY_APPLICATION; the team keeps running", async () => {
    const harness = await buildHarness();
    await harness.bind(binding("TEAM_RUN"), TEAM_RUN);

    const result = await withStudioServices({ agentRunService: harness.studioAgentRuns }, () =>
      new AgentRunResolver().terminateAgentRun(MEMBER_RUN));

    expect(result).toMatchObject({ success: false, code: "RUN_OWNED_BY_APPLICATION" });
    expect(harness.appScopeTerminate).not.toHaveBeenCalled();
    expect((await harness.bindingStore.getBinding(APP, "binding-team"))?.status).toBe("ATTACHED");
    expect((await harness.activity.listActivity(APP))[0]?.status).toBe("WORKING");
  });

  it("records D=DONE for an app run stopped after it finished its turn", async () => {
    const harness = await buildHarness();
    await harness.bind(binding("AGENT_RUN"), AGENT_RUN);
    harness.emit(AGENT_RUN, "WAITING");
    expect((await harness.activity.listActivity(APP))[0]?.status).toBe("DONE");

    const result = await withStudioServices({ agentRunService: harness.studioAgentRuns }, () =>
      new AgentRunResolver().terminateAgentRun(AGENT_RUN));

    expect(result).toMatchObject({ success: true });
    expect((await harness.bindingStore.getBinding(APP, "binding-agent"))?.status).toBe("TERMINATED");
    expect(await harness.endedAs("binding-agent")).toBe("DONE");
    expect((await harness.activity.listActivity(APP))[0]?.status).toBe("DONE");
  });

  it("records D=FAILED for a failed app run that is then stopped, though its observer still read it working", async () => {
    const harness = await buildHarness();
    await harness.bind(binding("AGENT_RUN"), AGENT_RUN);
    harness.emit(AGENT_RUN, "FAILED");
    await vi.waitFor(async () =>
      expect((await harness.bindingStore.getBinding(APP, "binding-agent"))?.status).toBe("FAILED"));
    expect((await harness.activity.listActivity(APP))[0]?.status).toBe("FAILED");

    const result = await withStudioServices({ agentRunService: harness.studioAgentRuns }, () =>
      new AgentRunResolver().terminateAgentRun(AGENT_RUN));

    expect(result).toMatchObject({ success: true });
    expect((await harness.bindingStore.getBinding(APP, "binding-agent"))?.status).toBe("TERMINATED");
    expect(await harness.endedAs("binding-agent")).toBe("FAILED");
    expect((await harness.activity.listActivity(APP))[0]?.status).toBe("FAILED");
  });

  it("records D=FAILED for a failed app run that ends by itself", async () => {
    const harness = await buildHarness();
    await harness.bind(binding("AGENT_RUN"), AGENT_RUN);
    harness.emit(AGENT_RUN, "FAILED");
    await vi.waitFor(async () =>
      expect((await harness.bindingStore.getBinding(APP, "binding-agent"))?.status).toBe("FAILED"));

    harness.emit(AGENT_RUN, "TERMINATED");

    await vi.waitFor(async () =>
      expect((await harness.bindingStore.getBinding(APP, "binding-agent"))?.status).toBe("TERMINATED"));
    expect(await harness.endedAs("binding-agent")).toBe("FAILED");
    expect((await harness.activity.listActivity(APP))[0]?.status).toBe("FAILED");
  });

  it("answers not found for a studio stop of an ended app run, agent or team, and the host ends nothing again (SR-008)", async () => {
    const harness = await buildHarness();
    await harness.bind(binding("AGENT_RUN"), AGENT_RUN);
    await harness.bind(binding("TEAM_RUN"), TEAM_RUN);
    await withStudioServices({ agentRunService: harness.studioAgentRuns, teamRunService: harness.studioTeamRuns }, async () => {
      await new AgentRunResolver().terminateAgentRun(AGENT_RUN);
      await new AgentTeamRunResolver().terminateAgentTeamRun(TEAM_RUN);
    });
    harness.appScopeTerminate.mockClear();
    const ended = await harness.bindingStore.getBinding(APP, "binding-agent");

    const [agentResult, teamResult] = await withStudioServices(
      { agentRunService: harness.studioAgentRuns, teamRunService: harness.studioTeamRuns },
      async () => [
        await new AgentRunResolver().terminateAgentRun(AGENT_RUN),
        await new AgentTeamRunResolver().terminateAgentTeamRun(TEAM_RUN),
      ] as const,
    );

    expect(agentResult).toMatchObject({ success: false });
    expect(teamResult).toMatchObject({ success: false });
    expect(harness.appScopeTerminate).not.toHaveBeenCalled();
    expect(harness.studioFallthrough.getActiveRun).toHaveBeenCalledWith(AGENT_RUN);
    expect(harness.studioFallthrough.terminateTeamRun).toHaveBeenCalledWith(TEAM_RUN);
    expect(await harness.bindingStore.getBinding(APP, "binding-agent")).toEqual(ended);
    expect(await harness.endedAs("binding-agent")).toBe("STOPPED");
  });
});
