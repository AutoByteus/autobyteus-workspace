import { describe, expect, it, vi } from "vitest";
import { AgentRunEventType, type AgentRunEvent } from "../../../../src/agent-execution/domain/agent-run-event.js";
import { AgentRunService } from "../../../../src/agent-execution/services/agent-run-service.js";
import { StandaloneAgentRunLifecycleService } from "../../../../src/agent-execution/services/standalone-agent-run-lifecycle-service.js";
import { AgentRunProvisioningService } from "../../../../src/agent-execution/services/agent-run-provisioning-service.js";
import { NO_ELIGIBLE_STANDALONE_RUNS } from "../../../helpers/explicit-host-collaborators.js";
import { NO_ROUTED_RUNS } from "../../../helpers/run-routing-fakes.js";

const event = (
  eventType: AgentRunEventType,
  payload: Record<string, unknown>,
): AgentRunEvent => ({
  runId: "run-1",
  eventType,
  payload,
  statusHint: eventType === AgentRunEventType.AGENT_STATUS && payload.status === "error"
    ? "ERROR"
    : null,
});

describe("AgentRunService lifecycle observation", () => {
  it("ignores diagnostic content and fails only when canonical error status follows terminal evidence", async () => {
    let runtimeListener: ((event: unknown) => void) | null = null;
    const activeRun = {
      runId: "run-1",
      subscribeToEvents: vi.fn((listener) => {
        runtimeListener = listener;
        return vi.fn();
      }),
      isActive: vi.fn(() => true),
      getStatusSnapshot: vi.fn(() => ({ status: "idle" })),
    };
    const lifecycleService = Object.create(
      StandaloneAgentRunLifecycleService.prototype,
    ) as StandaloneAgentRunLifecycleService;
    const provisioningService = Object.create(
      AgentRunProvisioningService.prototype,
    ) as AgentRunProvisioningService;
    const service = new AgentRunService("/tmp/agent-run-lifecycle-observation", { ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
      agentRunManager: {
        getActiveRun: vi.fn(() => activeRun),
        followRun: (_id: string, follow: (run: typeof activeRun) => void) => { follow(activeRun); return vi.fn(); },
      } as never,
      metadataService: {} as any,
      historyCatalogService: {} as any,
      workspaceManager: {} as any,
      provisioningService,
      lifecycleService,
    });
    const observed: Array<{ phase: string; errorMessage?: string | null }> = [];
    const unsubscribe = await service.observeAgentRunLifecycle("run-1", (item) => observed.push(item));

    runtimeListener!(event(AgentRunEventType.ERROR, {
      message: "recoverable",
      error_scope: "turn",
      error_effect: "diagnostic",
      turn_id: "turn-b",
    }));
    runtimeListener!(event(AgentRunEventType.AGENT_STATUS, { status: "running" }));
    expect(observed.map((item) => item.phase)).toEqual(["ATTACHED", "WORKING"]);

    runtimeListener!(event(AgentRunEventType.ERROR, {
      message: "terminal failure",
      error_scope: "turn",
      error_effect: "terminal",
      turn_id: "turn-b",
    }));
    runtimeListener!(event(AgentRunEventType.AGENT_STATUS, { status: "error" }));

    expect(observed).toEqual([
      expect.objectContaining({ runtimeSubject: "AGENT_RUN", runId: "run-1", phase: "ATTACHED" }),
      expect.objectContaining({ phase: "WORKING" }),
      expect.objectContaining({ phase: "WAITING" }),
      expect.objectContaining({ phase: "FAILED", errorMessage: "terminal failure" }),
    ]);
    unsubscribe?.();
  });

  it("tells WORKING at once for a run already working, then WAITING and WORKING only when the status changes (autobyteus-732)", async () => {
    let runtimeListener: ((event: unknown) => void) | null = null;
    const activeRun = {
      runId: "run-1",
      subscribeToEvents: vi.fn((listener) => {
        runtimeListener = listener;
        return vi.fn();
      }),
      isActive: vi.fn(() => true),
      getStatusSnapshot: vi.fn(() => ({ status: "running" })),
    };
    const service = new AgentRunService("/tmp/agent-run-lifecycle-observation", { ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
      agentRunManager: {
        getActiveRun: vi.fn(() => activeRun),
        followRun: (_id: string, follow: (run: typeof activeRun) => void) => { follow(activeRun); return vi.fn(); },
      } as never,
      metadataService: {} as any,
      historyCatalogService: {} as any,
      workspaceManager: {} as any,
      provisioningService: Object.create(AgentRunProvisioningService.prototype) as AgentRunProvisioningService,
      lifecycleService: Object.create(StandaloneAgentRunLifecycleService.prototype) as StandaloneAgentRunLifecycleService,
    });
    const observed: string[] = [];
    const unsubscribe = await service.observeAgentRunLifecycle("run-1", (item) => observed.push(item.phase));
    expect(observed).toEqual(["ATTACHED", "WORKING"]);

    runtimeListener!(event(AgentRunEventType.AGENT_STATUS, { status: "running" }));
    runtimeListener!(event(AgentRunEventType.AGENT_STATUS, { status: "idle" }));
    runtimeListener!(event(AgentRunEventType.AGENT_STATUS, { status: "idle" }));
    runtimeListener!(event(AgentRunEventType.AGENT_STATUS, { status: "running" }));

    expect(observed).toEqual(["ATTACHED", "WORKING", "WAITING", "WORKING"]);
    unsubscribe?.();
  });
});
