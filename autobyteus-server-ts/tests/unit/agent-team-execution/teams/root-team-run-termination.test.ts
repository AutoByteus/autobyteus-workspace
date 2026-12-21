import { noDelegations, openTaskRecords } from "../../../helpers/no-delegations.js";
import { NO_FILES_RECEIVED } from "../../../helpers/explicit-host-collaborators.js";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { describe, expect, it, vi } from "vitest";
import type { AgentOperationResult } from "../../../../src/agent-execution/domain/agent-operation-result.js";
import type { FrozenTeamRunTerminationScope } from "../../../../src/agent-team-execution/domain/frozen-team-run-termination-scope.js";
import { RootTeamRun } from "../../../../src/agent-team-execution/domain/root-team-run.js";
import { buildInitialTeamRunExecutionTree } from "../../../../src/agent-team-execution/services/team-run-execution-tree-builder.js";
import { TeamRunEventPublisher } from "../../../../src/agent-team-execution/services/team-run-event-publisher.js";
import { testAgentNode, testTeamRunConfig } from "../../../fixtures/current-team-run-fixtures.js";
import { isTeamRunMessageEvent } from "../../../../src/agent-team-execution/domain/team-run-event.js";
import { ACCEPTING_MODEL_SELECTION_VALIDATOR } from "../../../helpers/runtime-switch-fakes.js";

const deferred = <T>() => {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>((settle) => { resolve = settle; });
  return { promise, resolve };
};

const buildRoot = (input: {
  scope: FrozenTeamRunTerminationScope;
  executeDirectAgentCommand?: ReturnType<typeof vi.fn>;
  freezeForRootTermination?: ReturnType<typeof vi.fn>;
  onTerminated?: ReturnType<typeof vi.fn>;
  tryPrepareTerminationIfQuiescent?: ReturnType<typeof vi.fn>;
  closedTaskRefusal?: () => ReturnType<ConstructorParameters<typeof RootTeamRun>[0]["closedTasks"]["refusal"]>;
}) => {
  const lead = testAgentNode("/lead", { agentRunId: "lead-run" });
  const config = testTeamRunConfig({
    rootTeamRunId: "root-termination-run",
    coordinatorAddress: lead.address,
    children: [lead],
  });
  const tree = buildInitialTeamRunExecutionTree({
    config,
    teamDefinitionName: "Termination test team",
    createdAt: "2026-08-19T00:00:00.000Z",
  });
  const executeDirectAgentCommand = input.executeDirectAgentCommand ?? vi.fn(async () => ({ accepted: true as const }));
  const freezeForRootTermination = input.freezeForRootTermination ?? vi.fn(() => input.scope);
  const rootRun = {
    teamRunId: config.rootTeam.teamRunId,
    isActive: vi.fn(() => true),
    isTerminated: vi.fn(() => false),
    hasOpenExecutionWork: vi.fn(() => false),
    getLeafAgentStatusSnapshots: vi.fn(() => []),
    executeDirectAgentCommand,
    freezeForRootTermination,
    tryPrepareTerminationIfQuiescent: input.tryPrepareTerminationIfQuiescent ?? vi.fn(async () => null),
  };
  const persistence = {
    drain: vi.fn(async () => undefined),
    commitTaskMutation: vi.fn(),
    commitTaskSettlement: vi.fn(),
    commitMessageAppend: vi.fn(),
    commitExecutionTreeMutation: vi.fn(),
    readConsistent: vi.fn(),
    enterRootFailStop: vi.fn(),
  };
  const root = new RootTeamRun({ modelSelectionValidator: ACCEPTING_MODEL_SELECTION_VALIDATOR, delegationIndex: noDelegations(), taskRecords: openTaskRecords(), closedTasks: { refusal: input.closedTaskRefusal ?? (() => null) }, receivedFiles: NO_FILES_RECEIVED,
    rootRun: rootRun as never,
    config,
    tree,
    messages: Object.freeze({ schemaVersion: 1, rootTeamRunId: config.rootTeam.teamRunId, messages: Object.freeze([]) }),
    persistence: persistence as never,
    publisher: new TeamRunEventPublisher({ isMessageEvent: isTeamRunMessageEvent }),
    onTerminated: input.onTerminated,
  });
  return { root, lead, persistence, executeDirectAgentCommand, freezeForRootTermination };
};

describe("RootTeamRun termination stabilization", () => {
  it("closes admission synchronously and joins an admitted materializing command before freezing", async () => {
    const command = deferred<AgentOperationResult>();
    const order: string[] = [];
    const scope: FrozenTeamRunTerminationScope = {
      fenceAgentRunsForRootShutdown: vi.fn(async () => { order.push("fence"); return { accepted: true }; }),
      finish: vi.fn(async () => { order.push("finish"); return { accepted: true }; }),
    };
    const onTerminated = vi.fn(() => { order.push("terminated"); });
    const executeDirectAgentCommand = vi.fn(async () => {
      order.push("command-entered");
      const result = await command.promise;
      order.push("command-settled");
      return result;
    });
    const freezeForRootTermination = vi.fn(() => {
      order.push("freeze");
      return scope;
    });
    const { root, lead } = buildRoot({ scope, executeDirectAgentCommand, freezeForRootTermination, onTerminated });

    const admitted = root.executeAgentCommand(lead.agentRunId, {
      kind: "post_message",
      message: new AgentInputUserMessage("admitted before Stop"),
    });
    await vi.waitFor(() => expect(executeDirectAgentCommand).toHaveBeenCalledOnce());

    const termination = root.terminate();
    expect(root.isActive()).toBe(false);
    expect(freezeForRootTermination).not.toHaveBeenCalled();
    await expect(root.executeAgentCommand(lead.agentRunId, { kind: "interrupt" }))
      .rejects.toThrow("not accepting materializing operations");

    command.resolve({ accepted: true });
    await expect(admitted).resolves.toEqual({ accepted: true });
    await expect(termination).resolves.toEqual({ accepted: true });

    expect(order).toEqual([
      "command-entered",
      "command-settled",
      "freeze",
      "fence",
      "finish",
      "terminated",
    ]);
    expect(freezeForRootTermination).toHaveBeenCalledOnce();
    expect(onTerminated).toHaveBeenCalledOnce();
  });

  it("retains one frozen scope and retries it after a nonterminal descendant result", async () => {
    const onTerminated = vi.fn();
    const finish = vi.fn()
      .mockResolvedValueOnce({ accepted: false, code: "DESCENDANT_BUSY" })
      .mockResolvedValueOnce({ accepted: true });
    const scope: FrozenTeamRunTerminationScope = {
      fenceAgentRunsForRootShutdown: vi.fn(async () => ({ accepted: true })),
      finish,
    };
    const { root, freezeForRootTermination } = buildRoot({ scope, onTerminated });

    await expect(root.terminate()).resolves.toEqual({ accepted: false, code: "DESCENDANT_BUSY" });
    expect(onTerminated).not.toHaveBeenCalled();
    await expect(root.terminate()).resolves.toEqual({ accepted: true });

    expect(freezeForRootTermination).toHaveBeenCalledOnce();
    expect(scope.fenceAgentRunsForRootShutdown).toHaveBeenCalledTimes(2);
    expect(finish).toHaveBeenCalledTimes(2);
    expect(onTerminated).toHaveBeenCalledOnce();
  });

  it("completes the Agent fence before the persistence drain and local finish", async () => {
    const order: string[] = [];
    const scope: FrozenTeamRunTerminationScope = {
      fenceAgentRunsForRootShutdown: vi.fn(async () => {
        order.push("agent-fence");
        return { accepted: true };
      }),
      finish: vi.fn(async () => {
        order.push("local-finish");
        return { accepted: true };
      }),
    };
    const { root, persistence } = buildRoot({ scope });
    persistence.drain.mockImplementation(async () => { order.push("persistence-drain"); });

    await expect(root.terminate()).resolves.toEqual({ accepted: true });

    expect(order).toEqual([
      "agent-fence",
      "persistence-drain",
      "local-finish",
    ]);
  });

  describe("quiet shutdown in two halves (autobyteus-789: an app's idle shutdown)", () => {
    const quietPreparation = () => {
      const finish = vi.fn(async () => ({ accepted: true }));
      return { prepared: { cancel: vi.fn(), commit: vi.fn(() => ({ finish })) }, finish };
    };
    const unusedScope = { fenceAgentRunsForRootShutdown: vi.fn(), finish: vi.fn() } as never;

    it("answers null and changes nothing when a member is not quiet", async () => {
      const { root } = buildRoot({ scope: unusedScope });
      await expect(root.tryPrepareShutdownIfQuiet()).resolves.toBeNull();
      expect(root.isActive()).toBe(true);
    });

    it("closes admission while prepared, and cancel makes the Team active again", async () => {
      const { prepared } = quietPreparation();
      const { root } = buildRoot({ scope: unusedScope, tryPrepareTerminationIfQuiescent: vi.fn(async () => prepared) });
      const preparation = await root.tryPrepareShutdownIfQuiet();
      expect(preparation).not.toBeNull();
      expect(root.isActive()).toBe(false);
      await expect(root.tryPrepareShutdownIfQuiet()).resolves.toBeNull();
      preparation!.cancel();
      expect(prepared.cancel).toHaveBeenCalledOnce();
      expect(root.isActive()).toBe(true);
    });

    it("finish ends the Team as an idle shutdown with the prepared termination, fencing nothing", async () => {
      const { prepared, finish } = quietPreparation();
      const onTerminated = vi.fn();
      const freezeForRootTermination = vi.fn();
      const { root } = buildRoot({
        scope: unusedScope, onTerminated, freezeForRootTermination,
        tryPrepareTerminationIfQuiescent: vi.fn(async () => prepared),
      });
      const preparation = await root.tryPrepareShutdownIfQuiet();
      await expect(preparation!.finish()).resolves.toEqual({ accepted: true });
      expect(finish).toHaveBeenCalledOnce();
      expect(freezeForRootTermination).not.toHaveBeenCalled();
      expect(onTerminated).toHaveBeenCalledWith("idle_shutdown");
    });

    it("keeps shutDownIfQuiet's answers on the same halves", async () => {
      const { prepared } = quietPreparation();
      await expect(buildRoot({ scope: unusedScope }).root.shutDownIfQuiet()).resolves.toBe("not_quiet");
      const { root } = buildRoot({ scope: unusedScope, tryPrepareTerminationIfQuiescent: vi.fn(async () => prepared) });
      await expect(root.shutDownIfQuiet()).resolves.toBe("shut_down");
      await expect(root.shutDownIfQuiet()).resolves.toBe("not_applicable");
    });
  });
});

describe("RootTeamRun member stop (autobyteus-729 REQ-002)", () => {
  const scope: FrozenTeamRunTerminationScope = { fenceAgentRunsForRootShutdown: vi.fn(async () => ({ accepted: true })), finish: vi.fn(async () => ({ accepted: true })) };
  const closed = () => ({ accepted: false, code: "TASK_AGENT_RESOURCE_CLOSED", message: "closed" }) as const;

  it("goes to that member as `stop` in the gate, also when the Team's Task is closed (as an interrupt); a message there is still refused", async () => {
    const { root, lead, executeDirectAgentCommand } = buildRoot({ scope, closedTaskRefusal: closed });
    await expect(root.executeAgentCommand(lead.agentRunId, { kind: "stop" })).resolves.toEqual({ accepted: true });
    expect(executeDirectAgentCommand).toHaveBeenCalledExactlyOnceWith(lead.agentRunId, { kind: "stop" });
    await expect(root.executeAgentCommand(lead.agentRunId, { kind: "post_message", message: new AgentInputUserMessage("x") }))
      .resolves.toMatchObject({ accepted: false, code: "TASK_AGENT_RESOURCE_CLOSED" });
    expect(root.isActive()).toBe(true);
  });
});
