import { appText, keyProblems, wrappedRefusal } from "../../helpers/key-problem-fixtures.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApplicationAgentToolCallLifecycle } from "../../../src/application-agent-tools/services/application-agent-tool-call-lifecycle.js";
import { ApplicationStoppedError } from "../../../src/application-engine/domain/application-stopped-error.js";
import { ApplicationEngineController } from "../../../src/application-engine/services/application-engine-controller.js";
import { ApplicationEngineLauncher } from "../../../src/application-engine/services/application-engine-launcher.js";
import { ApplicationExecutionEventDispatchQueue } from "../../../src/application-orchestration/services/application-execution-event-dispatch-queue.js";
import { ApplicationExecutionEventDispatchService } from "../../../src/application-orchestration/services/application-execution-event-dispatch-service.js";
import { ApplicationRunControlService } from "../../../src/application-orchestration/services/application-run-control-service.js";
import { ApplicationExecutionEventJournalStore } from "../../../src/application-orchestration/stores/application-execution-event-journal-store.js";
import { ApplicationStopMarks } from "../../../src/application-orchestration/stores/application-stop-marks-store.js";
import { sendApplicationRouteError } from "../../../src/api/rest/application-route-error.js";
import { createTestApplicationStorage, type TestApplicationStorage } from "../../helpers/application-storage-composition.js";

const APP = "local-package::brief-studio";
const STOPPED_MESSAGE = "Brief Studio is stopped. Open it in AutoByteus to use its tools.";

const deferred = <T>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((nextResolve) => { resolve = nextResolve; });
  return { promise, resolve };
};

const bundleService = {
  getApplicationById: vi.fn(async (applicationId: string) =>
    applicationId === APP ? { id: APP, localApplicationId: "brief-studio", name: "Brief Studio" } : null),
};

describe("ApplicationRunControlService (autobyteus-732, Stop and Enter)", () => {
  let tempRoot: string;
  let storage: TestApplicationStorage;
  let stopMarks: ApplicationStopMarks;
  const dispatchServices: ApplicationExecutionEventDispatchService[] = [];

  beforeEach(async () => {
    tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "application-run-control-"));
    storage = createTestApplicationStorage({
      appConfig: { getAppDataDir: () => tempRoot },
      applicationBundleService: bundleService as never,
    });
    stopMarks = new ApplicationStopMarks({ globalPlatformStateStore: storage.globalPlatformStateStore });
  });

  afterEach(async () => {
    for (const service of dispatchServices.splice(0)) service.stop();
    await fs.rm(tempRoot, { recursive: true, force: true });
  });

  const buildHarness = (overrides: {
    endRunBinding?: (applicationId: string, bindingId: string) => Promise<unknown>;
    launcherStop?: (applicationId: string) => Promise<void>;
    bindings?: string[];
    computerFailures?: Array<{ computerId: string | null; error: unknown }>;
  } = {}) => {
    const order: string[] = [];
    const controller = new ApplicationEngineController();
    controller.updateStatus(APP, {
      applicationId: APP, state: "ready", ready: true, startedAt: "2026-12-05T09:00:00.000Z", lastFailure: null, exposures: null,
    });
    const toolCallLifecycle = new ApplicationAgentToolCallLifecycle();
    toolCallLifecycle.open(APP);
    const eventDispatch = {
      suspendApplication: vi.fn(() => { order.push("events.suspend"); }),
      resumePendingEventsForApplication: vi.fn(async () => { order.push("events.resume"); }),
    };
    const orchestrationHost = {
      endRunBinding: vi.fn(async (applicationId: string, bindingId: string) => {
        order.push(`binding.end:${bindingId}:${controller.getStatus(applicationId).state}`);
        await overrides.endRunBinding?.(applicationId, bindingId);
        return null;
      }),
    };
    const launcher = {
      ensureReady: vi.fn(async (applicationId: string) => {
        order.push(`launcher.ensureReady:${stopMarks.isStopped(applicationId) ? "stopped" : "clear"}`);
        return controller.getStatus(applicationId);
      }),
      stop: vi.fn(async (applicationId: string) => {
        order.push("launcher.stop");
        if (overrides.launcherStop) return overrides.launcherStop(applicationId);
        controller.updateStatus(applicationId, { ...controller.getStatus(applicationId), state: "stopped", ready: false });
      }),
    };
    const service = new ApplicationRunControlService({
      stopMarks,
      applicationBundleService: bundleService as never,
      toolCallLifecycle,
      eventDispatch,
      orchestrationHost,
      bindingStore: {
        listNonterminalBindings: vi.fn(async () =>
          (overrides.bindings ?? ["binding-a", "binding-b"]).map((bindingId) => ({ bindingId })) as never),
      },
      launcher,
      controller,
      computers: {
        removeAll: vi.fn(async (applicationId: string, reason: string) => {
          order.push(`computers.removeAll:${applicationId === APP ? "app" : applicationId}:${reason}`);
          return overrides.computerFailures ?? [];
        }),
      },
    });
    return { service, order, controller, toolCallLifecycle, eventDispatch, orchestrationHost, launcher };
  };

  it.each(keyProblems)("keeps $problem out of a failed Stop's lastFailure", async (keyProblem) => {
    const { service, controller } = buildHarness({
      bindings: ["binding-a"], endRunBinding: async () => { throw wrappedRefusal(keyProblem); },
    });
    await expect(service.stop(APP)).resolves.toMatchObject({ lastFailure: appText });
    expect(controller.getStatus(APP).lastFailure).toBe(appText);
  });

  it("stops in order: mark, hold events, drain tools, then refuse them as stopped, STOPPING, end runs one at a time, remove the app's computers (autobyteus-752 DS-006), stop the worker", async () => {
    const { service, order, toolCallLifecycle, controller } = buildHarness();
    const inFlight = deferred<void>();
    const admitted = toolCallLifecycle.runAdmitted(APP, async () => {
      await inFlight.promise;
      order.push(`tool.finish:${stopMarks.isStopped(APP) ? "stopped" : "clear"}`);
    });

    const stopping = service.stop(APP);
    await vi.waitFor(() => expect(order).toContain("events.suspend"));
    expect(stopMarks.isStopped(APP)).toBe(true);
    expect(order).not.toContain("launcher.stop");
    inFlight.resolve();
    await admitted;
    const status = await stopping;

    expect(order).toEqual([
      "events.suspend",
      "tool.finish:stopped",
      "binding.end:binding-a:stopping",
      "binding.end:binding-b:stopping",
      "computers.removeAll:app:application_stopped",
      "launcher.stop",
    ]);
    expect(status).toMatchObject({ state: "stopped", lastFailure: null });
    expect(controller.getStatus(APP).state).toBe("stopped");
    expect(stopMarks.list()).toEqual([APP]);
    await expect(toolCallLifecycle.runAdmitted(APP, async () => "never"))
      .rejects.toMatchObject({ code: "APPLICATION_STOPPED", message: STOPPED_MESSAGE });
  });

  it("is idempotent: a second Stop keeps one mark and ends nothing new", async () => {
    const { service } = buildHarness({ bindings: [] });
    await service.stop(APP);
    await expect(service.stop(APP)).resolves.toMatchObject({ state: "stopped", lastFailure: null });
    expect(stopMarks.list()).toEqual([APP]);
  });

  it("answers a successful Stop of an app whose earlier start failed as stopped, without that failure", async () => {
    const { service, controller } = buildHarness({ bindings: [], launcherStop: async () => undefined });
    controller.updateStatus(APP, { ...controller.getStatus(APP), state: "failed", ready: false, lastFailure: "exit code 1" });

    await expect(service.stop(APP)).resolves.toMatchObject({ state: "stopped", ready: false, lastFailure: null });
    expect(controller.getStatus(APP)).toMatchObject({ state: "stopped", lastFailure: null });
  });

  it("keeps the mark and reports lastFailure when a run cannot be ended; the worker is still stopped", async () => {
    const { service, order } = buildHarness({
      endRunBinding: async (_applicationId, bindingId) => {
        if (bindingId === "binding-a") throw new Error("run run-a did not end");
      },
    });

    const status = await service.stop(APP);

    expect(status).toMatchObject({ state: "stopped", lastFailure: "run run-a did not end" });
    expect(order).toContain("binding.end:binding-b:stopping");
    expect(order).toContain("launcher.stop");
    expect(stopMarks.isStopped(APP)).toBe(true);
  });

  it("a computer that could not be removed joins lastFailure and keeps the mark; the worker is still stopped (autobyteus-752)", async () => {
    const { service, order } = buildHarness({
      bindings: [],
      computerFailures: [{ computerId: "cmp_0123456789", error: new Error("docker rm failed") }, { computerId: null, error: new Error("unreadable") }],
    });

    const status = await service.stop(APP);

    expect(status).toMatchObject({
      state: "stopped",
      lastFailure: "Computer cmp_0123456789 was not removed: docker rm failed The application's computers could not be listed: unreadable",
    });
    expect(order).toEqual(["events.suspend", "computers.removeAll:app:application_stopped", "launcher.stop"]);
    expect(stopMarks.isStopped(APP)).toBe(true);
  });

  it("does not leave a worker that failed to stop as STOPPING", async () => {
    const { service, controller } = buildHarness({
      bindings: [],
      launcherStop: async () => { throw new Error("worker did not exit"); },
    });

    const status = await service.stop(APP);

    expect(status).toMatchObject({ state: "failed", ready: false, lastFailure: "worker did not exit" });
    expect(controller.getStatus(APP)).toMatchObject({ state: "failed", lastFailure: "worker did not exit" });
    expect(stopMarks.isStopped(APP)).toBe(true);
  });

  it.each(["ready", "starting_worker", "preparing_storage", "stopping"] as const)(
    "stops a %s application before it is replaced, as its user's Stop does (autobyteus-87)", async (state) => {
      const { service, order, controller } = buildHarness({ bindings: ["binding-a"] });
      controller.updateStatus(APP, { ...controller.getStatus(APP), state, ready: state === "ready" });

      await service.stopBeforeReplacement(APP);

      expect(order).toEqual(["events.suspend", "binding.end:binding-a:stopping", "computers.removeAll:app:application_stopped", "launcher.stop"]);
      expect(stopMarks.isStopped(APP)).toBe(true);
    });

  it.each([
    { state: "stopped", marked: false, bindings: ["binding-a"], why: "its program is off and it has open conversations" },
    { state: "failed", marked: false, bindings: [], why: "it failed to start" },
    { state: "stopped", marked: true, bindings: [], why: "its user's Stop already finished" },
  ] as const)("leaves an application alone before a replacement when $why", async ({ state, marked, bindings }) => {
    const { service, order, controller } = buildHarness({ bindings: [...bindings] });
    controller.updateStatus(APP, { ...controller.getStatus(APP), state, ready: false });
    if (marked) stopMarks.mark(APP);

    await service.stopBeforeReplacement(APP);

    expect(order).toEqual([]);
    expect(stopMarks.isStopped(APP)).toBe(marked);
  });

  it("repeats a Stop that did not finish (marked, a conversation still open), though nothing is running", async () => {
    const { service, orchestrationHost, controller } = buildHarness({ bindings: ["binding-a"] });
    controller.updateStatus(APP, { ...controller.getStatus(APP), state: "stopped", ready: false });
    stopMarks.mark(APP);

    await service.stopBeforeReplacement(APP);

    expect(orchestrationHost.endRunBinding).toHaveBeenCalledWith(APP, "binding-a", "application_stopped");
  });

  it("rejects a replacement with the Stop's own failure, keeping the application stopped", async () => {
    const { service } = buildHarness({ bindings: ["binding-a"], endRunBinding: async () => { throw new Error("The run did not end."); } });

    await expect(service.stopBeforeReplacement(APP))
      .rejects.toThrow("Brief Studio could not be stopped, so it was not replaced: The run did not end.");
    expect(stopMarks.isStopped(APP)).toBe(true);
  });

  it("takes its turn behind an Enter of the same application", async () => {
    const { service, order, launcher } = buildHarness({ bindings: [] });
    const starting = deferred<void>();
    launcher.ensureReady.mockImplementationOnce((async () => { await starting.promise; order.push("entered"); }) as never);
    const entering = service.enter(APP);
    const stopping = service.stopBeforeReplacement(APP);
    await vi.waitFor(() => expect(launcher.ensureReady).toHaveBeenCalledOnce());
    expect(order).not.toContain("events.suspend");
    starting.resolve();
    await Promise.all([entering, stopping]);
    expect(order.indexOf("entered")).toBeLessThan(order.indexOf("events.suspend"));
  });

  it("enters in order: clear the mark, open the tools, start, resume the held events", async () => {
    const { service, order, toolCallLifecycle } = buildHarness({ bindings: [] });
    await service.stop(APP);
    order.length = 0;

    await expect(service.enter(APP)).resolves.toMatchObject({ applicationId: APP });

    expect(order).toEqual(["launcher.ensureReady:clear", "events.resume"]);
    expect(stopMarks.isStopped(APP)).toBe(false);
    await expect(toolCallLifecycle.runAdmitted(APP, async () => "ok")).resolves.toBe("ok");
  });

  it("runs a Stop and an Enter of one app one after the other (two windows, a double click)", async () => {
    const release = deferred<void>();
    const { service, order } = buildHarness({
      bindings: ["binding-a"],
      endRunBinding: async () => release.promise,
    });

    const stopping = service.stop(APP);
    const entering = service.enter(APP);
    await vi.waitFor(() => expect(order).toContain("binding.end:binding-a:stopping"));
    expect(order).not.toContain("launcher.ensureReady:clear");
    release.resolve();
    await Promise.all([stopping, entering]);

    expect(order.indexOf("launcher.stop")).toBeLessThan(order.indexOf("launcher.ensureReady:clear"));
    expect(stopMarks.isStopped(APP)).toBe(false);
  });

  it("returns a stopped app's tool lane to service closed as stopped, and any other app's open", async () => {
    const { service, toolCallLifecycle } = buildHarness();
    stopMarks.mark(APP);
    toolCallLifecycle.close(APP);
    toolCallLifecycle.open("other-app");
    toolCallLifecycle.close("other-app");

    await service.returnToolLaneToService(APP);
    await service.returnToolLaneToService("other-app");

    await expect(toolCallLifecycle.runAdmitted(APP, async () => "never"))
      .rejects.toMatchObject({ code: "APPLICATION_STOPPED", message: STOPPED_MESSAGE });
    await expect(toolCallLifecycle.runAdmitted("other-app", async () => "ok")).resolves.toBe("ok");
  });

  it("the launcher refuses a stopped app without starting it, with the app's name", async () => {
    const controller = new ApplicationEngineController();
    const launcher = new ApplicationEngineLauncher({
      applicationBundleService: bundleService as never,
      storageLifecycleService: {} as never,
      orchestrationHostService: {} as never,
      agentStreamingService: { stopApplication: vi.fn() } as never,
      applicationConfiguration: {} as never,
      computers: {} as never,
      controller,
      stopMarks,
      workerStderrEcho: null,
    });
    stopMarks.mark(APP);

    const refusal = await launcher.ensureReady(APP).catch((error: unknown) => error);

    expect(refusal).toBeInstanceOf(ApplicationStoppedError);
    expect(refusal).toMatchObject({ code: "APPLICATION_STOPPED", applicationId: APP, message: STOPPED_MESSAGE });
    expect(controller.getStatus(APP).state).toBe("stopped");
  });

  it("page traffic to a stopped app gets 409 APPLICATION_STOPPED", () => {
    const send = vi.fn();
    const code = vi.fn(() => ({ send }));

    sendApplicationRouteError({ code }, new ApplicationStoppedError(APP, "Brief Studio"));

    expect(code).toHaveBeenCalledWith(409);
    expect(send).toHaveBeenCalledWith({ detail: STOPPED_MESSAGE, code: "APPLICATION_STOPPED", applicationId: APP });
  });

  it("dispatch holds a stopped app's events without counting an attempt, and sends them after Enter", async () => {
    const journalStore = new ApplicationExecutionEventJournalStore({ platformStateStore: storage.platformStateStore });
    await journalStore.appendEventAwaitable(APP, {
      eventId: "event-1",
      applicationId: APP,
      family: "RUN_STARTED",
      publishedAt: "2026-12-05T09:00:00.000Z",
      binding: {
        bindingId: "binding-1", applicationId: APP, launchRequestId: "launch-1", status: "ATTACHED",
        executionResourceRef: { source: "bundle", kind: "AGENT", localId: "researcher" },
        runtime: { subject: "AGENT_RUN", agentRunId: "run-1", definitionId: "researcher", members: [] },
        createdAt: "2026-12-05T09:00:00.000Z", updatedAt: "2026-12-05T09:00:00.000Z",
        terminatedAt: null, lastErrorMessage: null,
      },
      producer: null,
      payload: {},
    });
    const engineLauncher = { ensureReady: vi.fn(async () => undefined) };
    const engineController = { invokeApplicationEventHandler: vi.fn(async () => ({ status: "acknowledged" as const })) };
    const dispatch = new ApplicationExecutionEventDispatchService({
      applicationBundleService: { listApplications: vi.fn(async () => [{ id: APP }]) } as never,
      availabilityReader: { isApplicationActive: vi.fn(async () => true) },
      platformStateStore: storage.platformStateStore,
      journalStore,
      eventQueue: new ApplicationExecutionEventDispatchQueue(),
      engineLauncher: engineLauncher as never,
      engineController,
      stopMarks,
    });
    dispatchServices.push(dispatch);
    stopMarks.mark(APP);

    await dispatch.resumePendingEventsForApplication(APP);
    dispatch.schedule(APP);
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(engineLauncher.ensureReady).not.toHaveBeenCalled();
    await expect(journalStore.getNextPendingRecordIfPresent(APP)).resolves.toMatchObject({ lastDispatchAttemptNumber: 0 });

    stopMarks.clear(APP);
    await dispatch.resumePendingEventsForApplication(APP);
    await vi.waitFor(() => expect(engineController.invokeApplicationEventHandler).toHaveBeenCalledTimes(1));
  });
});
