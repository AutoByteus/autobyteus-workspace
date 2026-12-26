import { afterEach, describe, expect, it, vi } from "vitest";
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
      expect.objectContaining({ phase: "AGENT_AT_REST" }),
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

    expect(observed).toEqual(["ATTACHED", "WORKING", "WAITING", "AGENT_AT_REST", "WORKING"]);
    unsubscribe?.();
  });
});

/** A run the test can replace, as an account move or a start after a failure does. */
const observeReplaceableRun = async (initialStatus = "idle") => {
  const newRun = (status: string) => {
    let listener: (event: unknown) => void = () => undefined;
    const run = {
      runId: "run-1",
      isActive: vi.fn(() => true),
      getStatusSnapshot: () => ({ status }),
      subscribeToEvents: (next: typeof listener) => { listener = next; return () => { listener = () => undefined; }; },
      status: (value: string) => listener(event(AgentRunEventType.AGENT_STATUS, { status: value })),
      /** A terminal error and the error status the runtime gives after it. */
      fail: (message?: string) => {
        if (message) listener(event(AgentRunEventType.ERROR, { message, error_scope: "runtime", error_effect: "terminal" }));
        run.status("error");
      },
    };
    return run;
  };
  const first = newRun(initialStatus);
  let publish!: (run: typeof first) => void;
  const service = new AgentRunService("/tmp/agent-run-lifecycle-observation", { ...NO_ROUTED_RUNS, standaloneRuns: NO_ELIGIBLE_STANDALONE_RUNS,
    agentRunManager: {
      getActiveRun: () => first,
      followRun: (_id: string, follow: (run: typeof first) => void) => { publish = follow; follow(first); return vi.fn(); },
    } as never,
    metadataService: {} as never, historyCatalogService: {} as never, workspaceManager: {} as never,
    provisioningService: {} as never, lifecycleService: { whenSettled: async () => undefined } as never,
  });
  const phases: string[] = [];
  const stop = await service.observeAgentRunLifecycle("run-1",
    (item) => phases.push(item.phase === "FAILED" ? `FAILED(${item.errorMessage})` : item.phase));
  return { run: first, phases, stop, replace: (status: string) => { const next = newRun(status); publish(next); return next; } };
};

describe("AgentRunService lifecycle observation after a failure (autobyteus-97)", () => {
  afterEach(() => { vi.useRealTimers(); });

  it("tells one failure for what repeats it, and a new one after the run worked again", async () => {
    const { run, phases, stop } = await observeReplaceableRun();
    run.status("running");
    run.fail("limit");
    run.fail("limit");
    run.fail();
    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING", "FAILED(limit)", "AGENT_AT_REST"]);

    run.status("running");
    run.fail("limit");

    expect(phases.slice(5)).toEqual(["ATTACHED", "WORKING", "WAITING", "FAILED(limit)", "AGENT_AT_REST"]);
    stop?.();
  });

  it("tells a new try that fails before its turn began when it names why", async () => {
    const { run, phases, stop } = await observeReplaceableRun();
    run.status("running");
    run.fail("limit");
    run.status("initializing");
    run.fail();
    expect(phases.filter((phase) => phase.startsWith("FAILED"))).toEqual(["FAILED(limit)"]);

    run.fail("the key is refused");

    expect(phases.filter((phase) => phase.startsWith("FAILED"))).toEqual(["FAILED(limit)", "FAILED(the key is refused)"]);
    stop?.();
  });

  it("tells nothing for the error a reopened failed run already has, then reports what it does", async () => {
    const { run, phases, stop } = await observeReplaceableRun("error");
    run.fail("the old failure");
    expect(phases).toEqual(["ATTACHED"]);

    run.status("running");
    run.fail("a new one");

    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING", "FAILED(a new one)", "AGENT_AT_REST"]);
    stop?.();
  });

  it("does not report a failed run whose program is gone as ended, and follows the run that the next input starts", async () => {
    vi.useFakeTimers();
    const { run, phases, stop, replace } = await observeReplaceableRun();
    run.status("running");
    run.fail("the process ended");
    run.isActive.mockReturnValue(false);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(phases).toEqual(["ATTACHED", "WORKING", "WAITING", "FAILED(the process ended)", "AGENT_AT_REST"]);

    const next = replace("idle");
    next.status("running");
    expect(phases.slice(5)).toEqual(["ATTACHED", "WORKING"]);

    next.status("idle");
    next.isActive.mockReturnValue(false);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(phases.slice(7)).toEqual(["WAITING", "AGENT_AT_REST", "TERMINATED"]);
    stop?.();
  });
});
