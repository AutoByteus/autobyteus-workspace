import { describe, expect, it, vi } from "vitest";
import type { ApplicationAgentBindingRecord } from "../../../src/application-orchestration/domain/models.js";
import { ApplicationBoundRunLifecycleGateway } from "../../../src/application-orchestration/services/application-bound-run-lifecycle-gateway.js";
import { ApplicationRunObserverService } from "../../../src/application-orchestration/services/application-run-observer-service.js";
import type { ObservedRunLifecycleEvent } from "../../../src/runtime-management/domain/observed-run-lifecycle-event.js";

/** autobyteus-87 (DS-003): a Team run tells its observer its members as it follows its definition; the binding stores them. */
const teamBinding = (status: ApplicationAgentBindingRecord["status"]): ApplicationAgentBindingRecord => ({
  bindingId: "binding-1", applicationId: "app-1", launchRequestId: "launch-1", status,
  executionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "team-1" },
  runtime: {
    subject: "TEAM_RUN", teamRunId: "team-run-1", definitionId: "team-def-1",
    members: [
      { memberAddress: "/writer", displayName: "writer", agentRunId: "run-writer" },
      { memberAddress: "/checker", displayName: "checker", agentRunId: "run-checker" },
    ],
  },
  createdAt: "2026-12-20T10:00:00.000Z", updatedAt: "2026-12-20T10:00:00.000Z", terminatedAt: null, lastErrorMessage: null,
});

const members = (
  current: Array<[string, string]>, former: Array<[string, string]> = [], occurredAt = "2026-12-21T10:00:00.000Z",
): ObservedRunLifecycleEvent => ({
  runtimeSubject: "TEAM_RUN", runId: "team-run-1", phase: "MEMBERS", occurredAt,
  members: current.map(([memberAddress, agentRunId]) => ({ memberAddress, agentRunId })),
  formerMembers: former.map(([memberAddress, agentRunId]) => ({ memberAddress, agentRunId })),
});
const phase = (value: "ATTACHED" | "FAILED" | "TERMINATED", errorMessage?: string): ObservedRunLifecycleEvent =>
  ({ runtimeSubject: "TEAM_RUN", runId: "team-run-1", phase: value, occurredAt: "2026-12-21T10:00:01.000Z",
    ...(errorMessage === undefined ? {} : { errorMessage }) });

const harness = async (initial: ApplicationAgentBindingRecord, reported: ObservedRunLifecycleEvent[]) => {
  let stored = initial;
  let emit!: (event: ObservedRunLifecycleEvent) => void;
  const persistBinding = vi.fn(async (record: ApplicationAgentBindingRecord) => { stored = record; return record; });
  const replaceBindingLookups = vi.fn();
  const transition = vi.fn(async () => stored);
  const observer = new ApplicationRunObserverService({
    lifecycleGateway: new ApplicationBoundRunLifecycleGateway({
      agentExecution: {} as never,
      teamExecution: {
        observeTeamRunLifecycle: async (_teamRunId: string, listener: (event: ObservedRunLifecycleEvent) => void) => {
          emit = listener;
          for (const event of reported) listener(event);
          return () => undefined;
        },
      } as never,
    }),
    bindingStore: { getBinding: async () => stored, persistBinding } as never,
    lookupStore: { replaceBindingLookups } as never,
    ingressService: { appendBindingLifecycleEvent: vi.fn(async () => undefined) } as never,
    terminalTransitionService: { transition } as never,
  });
  await observer.attachBinding(initial, { awaitInitialAttached: true });
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
  return { observer, emit: async (event: ObservedRunLifecycleEvent) => { emit(event); await settle(); },
    stored: () => stored, persistBinding, replaceBindingLookups, transition };
};

describe("ApplicationRunObserverService members of a followed team", () => {
  const started: Array<[string, string]> = [["/writer", "run-writer"], ["/checker", "run-checker"]];
  const changed: Array<[string, string]> = [["/writer", "run-writer"], ["/editor", "run-editor"]];
  const checkerLeft: Array<[string, string]> = [["/checker", "run-checker"]];
  const formerChecker = [{ memberAddress: "/checker", displayName: "checker", agentRunId: "run-checker" }];

  it("stores the members reported before ATTACHED on an ended binding, then attaches it", async () => {
    const { stored, replaceBindingLookups } = await harness(teamBinding("TERMINATED"), [members(changed, checkerLeft), phase("ATTACHED")]);

    expect(stored()).toMatchObject({ status: "ATTACHED", runtime: {
      members: [
        { memberAddress: "/writer", displayName: "writer", agentRunId: "run-writer" },
        { memberAddress: "/editor", displayName: "editor", agentRunId: "run-editor" },
      ],
      formerMembers: formerChecker,
    } });
    expect(replaceBindingLookups).toHaveBeenLastCalledWith("app-1", "binding-1",
      ["team-run-1", "run-writer", "run-editor", "run-checker"]);
  });

  it("follows a change while the run is open, without touching the status, and takes a returning member back", async () => {
    const { emit, stored, persistBinding, transition } = await harness(teamBinding("ATTACHED"), [members(started), phase("ATTACHED")]);
    expect(persistBinding).not.toHaveBeenCalled(); // the same members: nothing to write

    await emit(members(changed, checkerLeft));
    expect(stored()).toMatchObject({ status: "ATTACHED", runtime: { formerMembers: formerChecker }, updatedAt: "2026-12-21T10:00:00.000Z" });

    await emit(members([...changed, ["/checker", "run-checker"]], []));
    expect(stored().runtime.members.map((member) => member.memberAddress)).toEqual(["/writer", "/editor", "/checker"]);
    expect((stored().runtime as { formerMembers?: unknown[] }).formerMembers).toEqual([]);
    expect(persistBinding).toHaveBeenCalledTimes(2);
    expect(transition).not.toHaveBeenCalled();
  });

  it("keeps the members and former runs when a failed run works again and is told ATTACHED a second time", async () => {
    const { emit, stored, replaceBindingLookups } = await harness(teamBinding("ATTACHED"), [members(started), phase("ATTACHED")]);
    await emit(members(changed, checkerLeft));
    await emit(phase("FAILED", "usage limit"));
    expect(stored()).toMatchObject({ status: "FAILED", lastErrorMessage: "usage limit" });
    const followed = stored().runtime;

    // The reporter tells no MEMBERS with it (autobyteus-97: a run that works again is ATTACHED again).
    await emit(phase("ATTACHED"));

    expect(stored()).toMatchObject({ status: "ATTACHED", lastErrorMessage: null });
    expect(stored().runtime).toEqual(followed);
    expect(stored().runtime).toMatchObject({ formerMembers: formerChecker });
    expect(replaceBindingLookups).toHaveBeenLastCalledWith("app-1", "binding-1",
      ["team-run-1", "run-writer", "run-editor", "run-checker"]);
  });
});
