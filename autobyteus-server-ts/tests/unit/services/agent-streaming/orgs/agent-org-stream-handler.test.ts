import { afterEach, describe, expect, it, vi } from "vitest";
import { CollaborationStreamServerMessageSchema } from "@autobyteus/collaboration-stream-contracts";
import { AgentOrgStreamHandler } from "../../../../../src/services/agent-streaming/agent-org-stream-handler.js";
import { testAgentOrgExecutionTree, testOrgAgentNode, testOrgTeamNode } from "../../../../fixtures/current-agent-org-run-fixtures.js";
import type { AgentOrgRunEvent } from "../../../../../src/agent-org-execution/domain/agent-org-run-event.js";
import { createAgentOrgRootExecutionIdentity, createCollaborationMemberExecutionIdentity } from "../../../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import { RuntimeKind } from "../../../../../src/runtime-management/runtime-kind-enum.js";
import { delegatedChild, followTestChildRows, testRegistrations } from "../../../../helpers/child-rows-feed.js";
import { agentRootDouble, continuationOverUnattachedRecorder, RunTraceFixture, teamRootDouble } from "../../../../helpers/turn-failure-fakes.js";
import { agentInputTargetOf } from "../../../../../src/compositions/live-agent-root-of.js";
import { LiveAgentOrgContainer, type OrgUnitRoot } from "../../../../../src/agent-org-execution/container/live-agent-org-container.js";
import { CONTINUE_TEXT } from "../../../../../src/agent-execution/domain/continue-notice-text.js";

const orgRunId = "org-run-1";
const agent = testOrgAgentNode("/director", "agent-run-1");
const tree = testAgentOrgExecutionTree({ orgRunId, members: [agent] });
const messages = { schemaVersion: 1 as const, subjectKind: "agent_org" as const, orgRunId, messages: [] };
const execution = createCollaborationMemberExecutionIdentity({
  root: createAgentOrgRootExecutionIdentity(orgRunId),
  memberAddress: agent.address,
  agentRunId: agent.agentRunId,
});
const statuses = [{
  execution,
  details: { status: "idle" as const, backgroundTasksRunning: 0, lastTurnFailed: false, trigger: null, errorMessage: null, recoverableBlock: null },
  statusHint: "IDLE" as const, occurredAt: 1795452909697,
}];

const orgPackage = () => {
  const worker = testOrgAgentNode("/worker", "agent-worker-configured");
  const lead = testOrgAgentNode("/team/lead", "agent-lead-configured");
  const teamWorker = testOrgAgentNode("/team/worker", "agent-team-worker-configured");
  const team = testOrgTeamNode({
    address: "/team", teamRunId: "team-run-configured",
    coordinatorAddress: lead.address, members: [lead, teamWorker],
  });
  const base = testAgentOrgExecutionTree({ orgRunId, members: [agent, worker, team] });
  const executionTree = base;
  const memberStatuses = [worker, lead, teamWorker].map((member) => ({
    execution: createCollaborationMemberExecutionIdentity({
      root: createAgentOrgRootExecutionIdentity(orgRunId),
      memberAddress: member.address,
      agentRunId: member.agentRunId,
    }),
    details: { status: "idle" as const, backgroundTasksRunning: 0, lastTurnFailed: false, trigger: null, errorMessage: null, recoverableBlock: null },
    statusHint: "IDLE" as const, occurredAt: 1795452909697,
  }));
  return { tree: executionTree, messages, inputStates: [], statuses: [...statuses, ...memberStatuses] };
};

const connection = () => {
  const sent: string[] = [];
  return { sent, socket: { send: (value: string) => sent.push(value), close: vi.fn() } };
};

const harness = (snapshot = { tree, messages, statuses, inputStates: [] },
  options: Readonly<{
    stopped?: boolean;
    /** The Org's answer for the unit root of an agent (a real container's `unitRootOf` in the delivery tests). */
    unitRootOf?: (agentRunId: string, options: Readonly<{ restore: boolean }>) => Promise<OrgUnitRoot | null>;
    /** The binder from the restored unit root to the agent the continuation acts on (the real per-kind translation in the delivery tests). */
    unitInputTarget?: (unit: OrgUnitRoot, agentRunId: string) => Promise<unknown>;
    continuation?: { continueTurn: (input: never) => Promise<unknown> };
  }> = {}) => {
  // The run's one view stream (SR-062): the live run publishes into it, the feed and the stopped view's snapshot too.
  const feed = followTestChildRows();
  const publisher = feed.streams.streamOf<AgentOrgRunEvent>(createAgentOrgRootExecutionIdentity(orgRunId));
  const executeAgentCommand = vi.fn(async () => ({ accepted: true }));
  const executeAgentCommandWithExecutionKind = vi.fn(async (agentRunId: string) => ({
    result: { accepted: true },
    // A child row's command goes to the child's own run: no execution kind of this Org (autobyteus-461).
    executionKind: agentRunId.includes("child") ? null : "configured" as const,
  }));
  const recordRunActivity = vi.fn(async () => undefined);
  const run = {
    orgRunId,
    isActive: () => true,
    getExecutionTreeSnapshot: () => snapshot.tree,
    localChildren: { viewerAttached: () => undefined, viewerDetached: () => undefined },
    openPackageSnapshotConnection: () => publisher.openSnapshotConnection(() => snapshot),
    openViewSnapshotConnection: (atBase: () => unknown, read: (own: unknown, rows: unknown) => unknown) =>
      publisher.openSnapshotConnection(() => { const rows = atBase(); return read(snapshot, rows); }),
    executeAgentCommand,
    executeAgentCommandWithExecutionKind,
    // The unit root of an agent, restored for a Continue as for a message (autobyteus-83 SR-014).
    unitRootOf: vi.fn(options.unitRootOf ?? (async (agentRunId: string): Promise<OrgUnitRoot | null> =>
      agentRunId === agent.agentRunId ? { kind: "agent", root: agentRootDouble(agent.agentRunId) as never } : null)),
  };
  // The run's registration (SR-046): managed (live) or stopped; a restore registers it, a stop unregisters it.
  let managed = !options.stopped;
  const registrations = testRegistrations();
  const identity = createAgentOrgRootExecutionIdentity(orgRunId);
  const service = {
    getActive: vi.fn((id: string) => id === orgRunId && managed ? run : null),
    // The first message's restore (SR-046), after base's admission (SR-078; admitted unless a test says otherwise).
    restoreForInput: vi.fn(async () => { managed = true; registrations.register(identity); return run as unknown; }),
    restoreRefusal: vi.fn(async (_id: string): Promise<{ accepted: false; code: string; message: string } | null> => null),
    recordRunActivity,
  };
  const readStoredTree = vi.fn(async (id: string) => id === orgRunId ? snapshot.tree : null);
  // The user's Continue (autobyteus-83): the continuation, and the binder from a unit's restored root to the agent it acts on.
  const continueTurn = vi.fn(async (_input: unknown): Promise<{ outcome: string; reason?: string }> => ({ outcome: "accepted" }));
  const unitInputTarget = vi.fn(options.unitInputTarget ?? (async (_unit: OrgUnitRoot, agentRunId: string) => agentRunId === agent.agentRunId
    ? { agentRunId, memoryDir: "/memory/org-agent", postNotice: vi.fn(), switchAgentRuntime: vi.fn() } : null));
  return { continueTurn, unitInputTarget, publisher, executeAgentCommand, executeAgentCommandWithExecutionKind, recordRunActivity, service, run, feed, registrations, readStoredTree,
    stop: () => { managed = false; registrations.unregister(identity); },
    handler: new AgentOrgStreamHandler(service as never,
      { streams: feed.streams, rows: feed.rows, registrations, readStoredTree }, (options.continuation ?? { continueTurn }) as never, unitInputTarget as never) };
};

describe("AgentOrgStreamHandler", () => {
  it("CR-461-101: CONNECTED comes after every read, right before the snapshot, so a command sent on CONNECTED finds the session", async () => {
    const h = harness(undefined, { stopped: true });
    let release: () => void = () => undefined;
    h.readStoredTree.mockImplementationOnce(() => new Promise((resolve) => { release = () => resolve(tree); }));
    const sent: string[] = [];
    let sessionId: string | null = null;
    let readyOnConnected: boolean | null = null;
    // The client sends its command when CONNECTED arrives (a later task); the route takes messages once connect resolved.
    const socket = { close: vi.fn(), send: (value: string) => {
      sent.push(value);
      if (JSON.parse(value).type === "CONNECTED") setTimeout(() => { readyOnConnected = sessionId !== null; }, 0);
    } };
    const connecting = h.handler.connect(socket, orgRunId).then((id) => { sessionId = id; return id; });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(sent, "nothing while the snapshot is read").toEqual([]);
    release();
    const id = await connecting;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(readyOnConnected, "the session takes a command sent on CONNECTED").toBe(true);
    expect(sent.map((value) => JSON.parse(value).type).slice(0, 2)).toEqual(["CONNECTED", "ROOT_EXECUTION_VIEW_SNAPSHOT"]);
    h.handler.disconnect(id!);
  });

  it("sends the native snapshot for AGY Org root, direct Agents and nested Team members", async () => {
    const current = orgPackage();
    const agy = (launch: typeof current.tree.rootOrg.defaultLaunchConfiguration) => ({
      ...launch, runtimeKind: RuntimeKind.ANTIGRAVITY_CLI,
    });
    const root = current.tree.rootOrg;
    const agyTree = {
      ...current.tree,
      rootOrg: {
        ...root,
        defaultLaunchConfiguration: agy(root.defaultLaunchConfiguration),
        members: root.members.map((member) => "agentRunId" in member
          ? { ...member, launchConfiguration: agy(member.launchConfiguration) }
          : { ...member, defaultLaunchConfiguration: agy(member.defaultLaunchConfiguration),
            members: member.members.map((child) => ({ ...child, launchConfiguration: agy(child.launchConfiguration) })) }),
      },
    };
    const test = harness({ ...current, tree: agyTree });
    const client = connection();
    const sessionId = await test.handler.connect(client.socket, orgRunId);

    expect(sessionId, client.sent.at(-1)).toBeTruthy();
    expect(client.socket.close).not.toHaveBeenCalled();
    const messages = client.sent.map((value) => CollaborationStreamServerMessageSchema.parse(JSON.parse(value)));
    expect(messages.map((message) => message.type)).toEqual(["CONNECTED", "ROOT_EXECUTION_VIEW_SNAPSHOT", "RUN_TREE_SNAPSHOT", "ROOT_LIFECYCLE"]);
    expect(messages[1]).toMatchObject({ payload: { root_org: { execution_tree: { rootOrg: {
      defaultLaunchConfiguration: { runtimeKind: RuntimeKind.ANTIGRAVITY_CLI },
      members: [
        { launchConfiguration: { runtimeKind: RuntimeKind.ANTIGRAVITY_CLI } },
        { launchConfiguration: { runtimeKind: RuntimeKind.ANTIGRAVITY_CLI } },
        { defaultLaunchConfiguration: { runtimeKind: RuntimeKind.ANTIGRAVITY_CLI },
          members: [
            { launchConfiguration: { runtimeKind: RuntimeKind.ANTIGRAVITY_CLI } },
            { launchConfiguration: { runtimeKind: RuntimeKind.ANTIGRAVITY_CLI } },
          ] },
      ],
    } } } } });
  });

  it("opens one correlated native Org snapshot barrier and sequences events", async () => {
    const test = harness(); const client = connection(); const sessionId = await test.handler.connect(client.socket, orgRunId);
    expect(sessionId).toBeTruthy();
    const initial = client.sent.map((value) => CollaborationStreamServerMessageSchema.parse(JSON.parse(value)));
    expect(initial.map((message) => message.type)).toEqual(["CONNECTED", "ROOT_EXECUTION_VIEW_SNAPSHOT", "RUN_TREE_SNAPSHOT", "ROOT_LIFECYCLE"]);
    const snapshot = initial[1]; expect(snapshot.type).toBe("ROOT_EXECUTION_VIEW_SNAPSHOT");
    if (snapshot.type === "ROOT_EXECUTION_VIEW_SNAPSHOT") expect(snapshot.payload).toMatchObject({ root_subject_kind: "agent_org", root_run_id: orgRunId, root_org: { execution_tree: { rootOrg: { orgRunId } } } });
    test.publisher.publish({
      kind: "agent_presentation",
      execution,
      message: { type: "AGENT_STATUS", payload: {
        status: "running", background_tasks_running: 0, last_turn_failed: false, trigger: "user", tool_name: null,
        error_message: null, error_details: null, recoverableBlock: null,
      } },
    });
    // The run's own end reaches the view as its unregistration (SR-046), not as the run's lifecycle event.
    test.publisher.publish({ kind: "lifecycle", isActive: false });
    // Every frame after the base is sent in order, through the view's ordered sends (SR-062).
    for (let i = 0; i < 10; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
    const emitted = client.sent.slice(4).map((value) => CollaborationStreamServerMessageSchema.parse(JSON.parse(value)));
    expect(emitted.map((message) => message.type)).toEqual(["ROOT_EXECUTION_EVENT"]);
    expect(emitted[0]).toMatchObject({ payload: { root_subject_kind: "agent_org", root_run_id: orgRunId, change_sequence: 1, event: { kind: "agent_presentation" } } });
  });

  it("rejects wrong-root commands and routes a correlated command only to the exact AgentRun", async () => {
    const test = harness(); const client = connection(); const sessionId = await test.handler.connect(client.socket, orgRunId); expect(sessionId).toBeTruthy();
    const command = (rootRunId: string, commandId: string) => JSON.stringify({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: rootRunId, target_agent_run_id: agent.agentRunId, command_id: commandId, content: "Hello", context_file_paths: ["/tmp/context.txt"], image_urls: [], message_id: "message-1", dedupe_key: "dedupe-1" } });
    await test.handler.handleMessage(sessionId!, command("another-org", "wrong-root"));
    expect(test.executeAgentCommand).not.toHaveBeenCalled();
    expect(JSON.parse(client.sent.at(-1) ?? "{}")).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { command_id: "wrong-root", state: "failed", code: "AGENT_ORG_COMMAND_FAILED" } });
    await test.handler.handleMessage(sessionId!, command(orgRunId, "accepted"));
    expect(test.executeAgentCommandWithExecutionKind).toHaveBeenCalledTimes(1);
    expect(test.executeAgentCommandWithExecutionKind.mock.calls[0]?.[0]).toBe(agent.agentRunId);
    expect(test.executeAgentCommandWithExecutionKind.mock.calls[0]?.[1]).toMatchObject({ kind: "post_message", message: { content: "Hello", metadata: { input_origin: "user_message", message_id: "message-1", dedupe_key: "dedupe-1" } } });
    expect(test.recordRunActivity).toHaveBeenCalledWith(test.run, { summary: "Hello" });
    expect(JSON.parse(client.sent.at(-1) ?? "{}")).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { command_id: "accepted", state: "accepted" } });
  });

  describe("CONTINUE_TURN (autobyteus-83 DS-007)", () => {
    afterEach(() => vi.restoreAllMocks());
    const continueCommand = (extra: Record<string, unknown> = {}) => JSON.stringify({ type: "CONTINUE_TURN", payload: {
      root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId, command_id: "c-1", turn_id: "turn-9", switch_to: null, ...extra } });
    const lastResult = (client: ReturnType<typeof connection>) => client.sent.map((value) => JSON.parse(value) as { type: string; payload: Record<string, unknown> })
      .filter((message) => message.type === "CONTINUE_TURN_RESULT").at(-1);

    it("continues the agent's failed turn through the unit root the Org restored, answering the client that asked with the outcome", async () => {
      const test = harness(); const client = connection(); const sessionId = await test.handler.connect(client.socket, orgRunId);
      await test.handler.handleMessage(sessionId!, continueCommand());
      expect(test.run.unitRootOf).toHaveBeenCalledExactlyOnceWith(agent.agentRunId, { restore: true });
      const unit = await test.run.unitRootOf.mock.results[0]?.value;
      expect(test.unitInputTarget).toHaveBeenCalledExactlyOnceWith(unit, agent.agentRunId);
      const target = await test.unitInputTarget.mock.results[0]?.value;
      expect(test.continueTurn).toHaveBeenCalledExactlyOnceWith({ target, root: { kind: "agent_org", runId: "org-run-1" }, turnId: "turn-9", switchTo: null });
      expect(lastResult(client)).toEqual({ type: "CONTINUE_TURN_RESULT", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId, command_id: "c-1",
        target_agent_run_id: agent.agentRunId, turn_id: "turn-9", outcome: "accepted", reason: null } });
    });

    /**
     * SR-014 (CRR-003 CR-006, CRR-004 CR-008): a stopped Org's unit root is not live. The handler asks the Org for the unit's
     * root as a message does (the real container's `unitRootOf`, restoring it), binds the agent to that root by the real
     * per-kind translation (`agentInputTargetOf`, the folder it names the unit's own), and the real claims and continuation
     * act through it: the notice reaches the agent in the restored root, with no second lookup of a live root. Only the
     * unit roots (at their own public API) and the directory are doubles; the agent has not started (no recorder state).
     */
    describe("a stopped Org's units, through the real container, binder, claims and continuation", () => {
      type Unit = Readonly<{ rootSubjectKind: "agent" | "agent_team"; rootRunId: string }>;
      const agentUnit: Unit = { rootSubjectKind: "agent", rootRunId: agent.agentRunId };
      const teamUnit: Unit = { rootSubjectKind: "agent_team", rootRunId: "unit-team-1" };
      const stoppedOrg = (unit: Unit, traces: RunTraceFixture, held: Readonly<{ restorable?: boolean; teamHolds?: boolean }> = {}) => {
        const agentRoot = agentRootDouble(agent.agentRunId);
        const teamRoot = teamRootDouble(held.teamHolds === false ? {} : { [agent.agentRunId]: traces.dir });
        const live = new Set<string>();
        const restoring = (root: unknown) => vi.fn(async (rootRunId: string, restore: boolean) => {
          if (restore && held.restorable !== false) live.add(rootRunId);
          return live.has(rootRunId) ? root : null;
        });
        const roots = { agent: restoring(agentRoot), team: restoring(teamRoot) };
        const container = new LiveAgentOrgContainer({ container: { orgRunId } as never, composition: {} as never, stream: {} as never,
          directory: { unitOfAgent: async (_orgRunId: string, agentRunId: string) => agentRunId === agent.agentRunId ? { run: unit, orgAddress: agent.address } : null } as never,
          roots: roots as never });
        const real = continuationOverUnattachedRecorder();
        const test = harness(undefined, { stopped: true, continuation: real.continuation,
          unitRootOf: (agentRunId, restore) => container.unitRootOf(agentRunId, restore),
          unitInputTarget: (resolved, agentRunId) => agentInputTargetOf(resolved, agentRunId, async () => traces.dir, vi.fn()) });
        return { test, roots, agentRoot, teamRoot, real };
      };
      const switchTo = { runtime_kind: "claude_agent_sdk", llm_model_identifier: "sonnet-5" };
      const failedTurnOf = (prefix: string) => { const traces = new RunTraceFixture(prefix); traces.user("turn-9").failure("turn-9"); return traces; };
      const ask = async (test: ReturnType<typeof harness>, extra: Record<string, unknown> = {}) => {
        const client = connection(); const sessionId = await test.handler.connect(client.socket, orgRunId);
        await test.handler.handleMessage(sessionId!, continueCommand(extra));
        return { client, sessionId: sessionId!, answer: () => lastResult(client)?.payload };
      };

      it("Continue on a stopped agent unit: the unit's own root is restored once, the notice is posted through it, a second click is already continued", async () => {
        const traces = failedTurnOf("org-agent-unit-continue-");
        try {
          const { test, roots, agentRoot, real } = stoppedOrg(agentUnit, traces);
          expect(real.recorder.memoryDirOf(agent.agentRunId)).toBeNull();
          const { client, sessionId, answer } = await ask(test);
          expect(roots.agent).toHaveBeenCalledExactlyOnceWith(agent.agentRunId, true);
          expect(roots.team).not.toHaveBeenCalled();
          expect(answer()).toMatchObject({ target_agent_run_id: agent.agentRunId, turn_id: "turn-9", outcome: "accepted", reason: null });
          expect(agentRoot.postAgentUserMessage).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ message: expect.objectContaining({ content: CONTINUE_TEXT }) }));
          await test.handler.handleMessage(sessionId, continueCommand());
          expect(lastResult(client)?.payload).toMatchObject({ outcome: "already_continued" });
          expect(agentRoot.postAgentUserMessage).toHaveBeenCalledOnce();
        } finally {
          traces.cleanup();
        }
      });

      it("Continue on a stopped Team unit's member: the Team unit's root is restored once, the member's notice is its root's post_message command", async () => {
        const traces = failedTurnOf("org-team-unit-continue-");
        try {
          const { test, roots, teamRoot, agentRoot, real } = stoppedOrg(teamUnit, traces);
          expect(real.recorder.memoryDirOf(agent.agentRunId)).toBeNull();
          const { client, sessionId, answer } = await ask(test);
          expect(roots.team).toHaveBeenCalledExactlyOnceWith("unit-team-1", true);
          expect(roots.agent).not.toHaveBeenCalled();
          expect(answer()).toMatchObject({ target_agent_run_id: agent.agentRunId, turn_id: "turn-9", outcome: "accepted", reason: null });
          expect(teamRoot.executeAgentCommand).toHaveBeenCalledExactlyOnceWith(agent.agentRunId,
            expect.objectContaining({ kind: "post_message", message: expect.objectContaining({ content: CONTINUE_TEXT }) }));
          await test.handler.handleMessage(sessionId, continueCommand());
          expect(lastResult(client)?.payload).toMatchObject({ outcome: "already_continued" });
          expect(teamRoot.executeAgentCommand).toHaveBeenCalledOnce();
          expect(agentRoot.postAgentUserMessage).not.toHaveBeenCalled();
        } finally {
          traces.cleanup();
        }
      });

      it.each([
        ["agent unit", agentUnit, "agent" as const],
        ["Team unit's member", teamUnit, "team" as const],
      ])("Switch and continue on a stopped %s: the restored root switches the agent with the failed turn's launch as `from`, then posts the notice", async (_name, unit, kind) => {
        const traces = failedTurnOf("org-unit-switch-");
        try {
          const { test, agentRoot, teamRoot } = stoppedOrg(unit, traces);
          const { answer } = await ask(test, { switch_to: switchTo });
          expect(answer()).toMatchObject({ target_agent_run_id: agent.agentRunId, turn_id: "turn-9", outcome: "accepted", reason: null });
          const root = kind === "agent" ? agentRoot : teamRoot;
          expect(root.switchAgentRuntime).toHaveBeenCalledExactlyOnceWith(agent.agentRunId, expect.objectContaining({
            from: { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5" },
            launch: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5", llmConfig: null }, cause: null,
            notice: expect.objectContaining({ content: CONTINUE_TEXT }) }));
          expect(agentRoot.postAgentUserMessage).not.toHaveBeenCalled();
          expect(teamRoot.executeAgentCommand).not.toHaveBeenCalled();
        } finally {
          traces.cleanup();
        }
      });

      it.each([
        ["a unit root that cannot be restored", agentUnit, { restorable: false }, agent.agentRunId],
        ["a Team unit root that holds no placement for the agent", teamUnit, { teamHolds: false }, agent.agentRunId],
        ["an agent no unit of the Org holds", agentUnit, {}, "not-in-this-org"],
      ])("%s is not continuable: nothing is posted and the failure is not claimed", async (_name, unit, held, target) => {
        const traces = failedTurnOf("org-unit-refused-");
        try {
          const refused = stoppedOrg(unit, traces, held);
          const { answer } = await ask(refused.test, { target_agent_run_id: target });
          expect(answer()).toMatchObject({ target_agent_run_id: target, turn_id: "turn-9", outcome: "not_continuable" });
          expect(refused.agentRoot.postAgentUserMessage).not.toHaveBeenCalled();
          expect(refused.teamRoot.executeAgentCommand).not.toHaveBeenCalled();
          expect(refused.agentRoot.switchAgentRuntime).not.toHaveBeenCalled();

          // The same failure is still claimable on a restorable Org: the refusal took no claim.
          const retry = stoppedOrg(unit, traces);
          expect((await ask(retry.test)).answer()).toMatchObject({ outcome: "accepted" });
        } finally {
          traces.cleanup();
        }
      });
    });

    it("passes the picked model and answers a refused switch with the node's words", async () => {
      const test = harness(); const client = connection(); const sessionId = await test.handler.connect(client.socket, orgRunId);
      test.continueTurn.mockResolvedValueOnce({ outcome: "switch_refused", reason: "gpt-x can't run now" });
      await test.handler.handleMessage(sessionId!, continueCommand({ switch_to: { runtime_kind: "claude_agent_sdk", llm_model_identifier: "sonnet-5", llm_config: { effort: "high" } } }));
      expect(test.continueTurn).toHaveBeenCalledWith(expect.objectContaining({ switchTo: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet-5", llmConfig: { effort: "high" } } }));
      expect(lastResult(client)?.payload).toMatchObject({ outcome: "switch_refused", reason: "gpt-x can't run now" });
    });

    it("a stopped Org is restored like a message to its agent, then continued", async () => {
      const test = harness(undefined, { stopped: true }); const client = connection(); const sessionId = await test.handler.connect(client.socket, orgRunId);
      await test.handler.handleMessage(sessionId!, continueCommand());
      expect(test.service.restoreForInput).toHaveBeenCalledOnce();
      expect(test.continueTurn).toHaveBeenCalledOnce();
      expect(lastResult(client)?.payload).toMatchObject({ outcome: "accepted" });
    });

    it("an Org the restore admission refuses, an agent it does not hold, and a peer row are not continuable; nothing is continued", async () => {
      const refused = harness(undefined, { stopped: true }); const refusedClient = connection(); const refusedSession = await refused.handler.connect(refusedClient.socket, orgRunId);
      refused.service.restoreForInput.mockResolvedValueOnce({ accepted: false, code: "AGENT_ORG_NOT_RESTORABLE", message: "no" } as never);
      await refused.handler.handleMessage(refusedSession!, continueCommand());
      expect(lastResult(refusedClient)?.payload).toMatchObject({ outcome: "not_continuable" });

      const live = harness(); const client = connection(); const sessionId = await live.handler.connect(client.socket, orgRunId);
      await live.handler.handleMessage(sessionId!, continueCommand({ target_agent_run_id: "someone-else" }));
      expect(lastResult(client)?.payload).toMatchObject({ target_agent_run_id: "someone-else", outcome: "not_continuable" });
      (live.feed.rows as { peerRunOf: unknown }).peerRunOf = (id: string) => id === "peer-run" ? { kind: "agent", runId: "peer-run" } : null;
      await live.handler.handleMessage(sessionId!, continueCommand({ target_agent_run_id: "peer-run" }));
      expect(lastResult(client)?.payload).toMatchObject({ target_agent_run_id: "peer-run", outcome: "not_continuable" });
      expect(refused.continueTurn).not.toHaveBeenCalled();
      expect(live.continueTurn).not.toHaveBeenCalled();
    });

    it("a command for another Org, or a continuation that throws, is still answered: nothing changed, try again", async () => {
      const test = harness(); const client = connection(); const sessionId = await test.handler.connect(client.socket, orgRunId);
      vi.spyOn(console, "error").mockImplementation(() => undefined);
      await test.handler.handleMessage(sessionId!, continueCommand({ root_run_id: "another-org" }));
      expect(test.continueTurn).not.toHaveBeenCalled();
      expect(lastResult(client)?.payload).toMatchObject({ root_run_id: "another-org", turn_id: "turn-9", outcome: "not_accepted", reason: null });
      test.continueTurn.mockRejectedValueOnce(new Error("store unavailable"));
      await test.handler.handleMessage(sessionId!, continueCommand());
      expect(lastResult(client)?.payload).toMatchObject({ root_run_id: orgRunId, command_id: "c-1", outcome: "not_accepted" });
    });
  });

  it("keeps a child's and rejected sends out of Org history summary qualification", async () => {
    const test = harness(orgPackage()); const client = connection();
    const sessionId = await test.handler.connect(client.socket, orgRunId); expect(sessionId).toBeTruthy();
    const send = (target: string, id: string) => JSON.stringify({ type: "SEND_MESSAGE", payload: {
      root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: target,
      command_id: id, content: "Do not title", context_file_paths: [], image_urls: [],
      message_id: `message-${id}`, dedupe_key: `dedupe-${id}`,
    } });
    await test.handler.handleMessage(sessionId!, send("agent-child-run", "child"));
    test.executeAgentCommandWithExecutionKind.mockResolvedValueOnce({
      result: { accepted: false, code: "NOT_ACCEPTED" }, executionKind: "configured",
    });
    await test.handler.handleMessage(sessionId!, send(agent.agentRunId, "rejected"));
    expect(test.recordRunActivity).not.toHaveBeenCalled();
  });

  it("preserves an accepted ACK when derived history metadata cannot be committed", async () => {
    const test = harness(); const client = connection();
    test.recordRunActivity.mockRejectedValueOnce(new Error("index unavailable"));
    const observed = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const sessionId = await test.handler.connect(client.socket, orgRunId); expect(sessionId).toBeTruthy();
    await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "SEND_MESSAGE", payload: {
      root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId,
      command_id: "metadata-failure", content: "Accepted once", context_file_paths: [], image_urls: [],
      message_id: "message-metadata", dedupe_key: "dedupe-metadata",
    } }));
    expect(JSON.parse(client.sent.at(-1) ?? "{}")).toMatchObject({
      type: "AGENT_COMMAND_ACK", payload: { command_id: "metadata-failure", state: "accepted" },
    });
    expect(observed).toHaveBeenCalledOnce();
    observed.mockRestore();
  });

  it("enqueues concurrent summary attempts in accepted-result completion order", async () => {
    const test = harness(); const client = connection();
    let acceptFirst!: (value: unknown) => void;
    let acceptSecond!: (value: unknown) => void;
    const firstResult = new Promise((resolve) => { acceptFirst = resolve; });
    const secondResult = new Promise((resolve) => { acceptSecond = resolve; });
    test.executeAgentCommandWithExecutionKind.mockImplementation((_id, command) =>
      ((command as { message: { content: string } }).message.content === "Arrived first" ? firstResult : secondResult) as never);
    const sessionId = await test.handler.connect(client.socket, orgRunId); expect(sessionId).toBeTruthy();
    const send = (content: string, commandId: string) => JSON.stringify({ type: "SEND_MESSAGE", payload: {
      root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId,
      command_id: commandId, content, context_file_paths: [], image_urls: [],
      message_id: `message-${commandId}`, dedupe_key: `dedupe-${commandId}`,
    } });
    const first = test.handler.handleMessage(sessionId!, send("Arrived first", "first"));
    const second = test.handler.handleMessage(sessionId!, send("Completed first", "second"));
    acceptSecond({ result: { accepted: true }, executionKind: "configured" });
    await vi.waitFor(() => expect(test.recordRunActivity).toHaveBeenCalledTimes(1));
    acceptFirst({ result: { accepted: true }, executionKind: "configured" });
    await Promise.all([first, second]);
    expect(test.recordRunActivity.mock.calls.map((call) => call[1]?.summary))
      .toEqual(["Completed first", "Arrived first"]);
  });

  it.each([
    ["INTERRUPT_GENERATION", { kind: "interrupt" }],
    ["APPROVE_TOOL", { kind: "approve_tool", invocationId: "tool-1", approved: true, reason: "safe" }],
    ["DENY_TOOL", { kind: "approve_tool", invocationId: "tool-1", approved: false, reason: "blocked" }],
  ] as const)("acknowledges the strict %s command", async (type, expected) => {
    const test = harness(); const client = connection();
    const sessionId = await test.handler.connect(client.socket, orgRunId); expect(sessionId).toBeTruthy();
    const payload = {
      root_subject_kind: "agent_org", root_run_id: orgRunId,
      target_agent_run_id: agent.agentRunId, command_id: `command-${type}`,
      ...(type === "APPROVE_TOOL" || type === "DENY_TOOL"
        ? { invocation_id: "tool-1", reason: type === "APPROVE_TOOL" ? "safe" : "blocked" }
        : {}),
    };
    await test.handler.handleMessage(sessionId!, JSON.stringify({ type, payload }));
    expect(test.executeAgentCommand).toHaveBeenCalledWith(agent.agentRunId, expected);
    expect(JSON.parse(client.sent.at(-1) ?? "{}")).toMatchObject({
      type: "AGENT_COMMAND_ACK",
      payload: { command_id: `command-${type}`, command_type: type, state: "accepted" },
    });
  });

  it.each([
    ["INTERRUPT_GENERATION", "NO_ACTIVE_TURN", { state: "accepted", code: null }],
    ["INTERRUPT_GENERATION", "RUN_NOT_ACTIVE", { state: "accepted", code: null }],
    ["INTERRUPT_GENERATION", "RUNTIME_COMMAND_FAILED", { state: "rejected", code: "RUNTIME_COMMAND_FAILED" }],
    ["APPROVE_TOOL", "RUN_NOT_ACTIVE", { state: "rejected", code: "RUN_NOT_ACTIVE" }],
  ] as const)("answers a live agent's %s result %s with %o (autobyteus-533 AC-004)", async (type, code, ack) => {
    const test = harness(); const client = connection();
    test.executeAgentCommand.mockResolvedValueOnce({ accepted: false, code, message: "detail" } as never);
    const sessionId = await test.handler.connect(client.socket, orgRunId);
    await test.handler.handleMessage(sessionId!, JSON.stringify({ type, payload: {
      root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId, command_id: "c-r",
      ...(type === "APPROVE_TOOL" ? { invocation_id: "tool-1", reason: "safe" } : {}) } }));
    expect(JSON.parse(client.sent.at(-1) ?? "{}")).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { command_id: "c-r", ...ack } });
  });

  it("answers a peer row's Stop that is not running on its node as accepted (autobyteus-533 AC-004)", async () => {
    const test = harness(); const client = connection();
    const peer = { kind: "agent" as const, runId: "peer-run", postMessage: vi.fn(), interrupt: vi.fn(async () => ({ accepted: false, code: "RUN_NOT_ACTIVE", message: "AgentRun 'peer-run' is not running." })) };
    (test.feed.rows as { peerRunOf: unknown }).peerRunOf = (id: string) => id === "peer-run" ? peer : null;
    const sessionId = await test.handler.connect(client.socket, orgRunId);
    await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId,
      target_agent_run_id: "peer-run", command_id: "c-peer" } }));
    expect(JSON.parse(client.sent.at(-1)!)).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { command_id: "c-peer", state: "accepted", code: null } });
  });

  it("sends an agent's last status before the stopped Org's stored snapshot, in order, and keeps the stream (SR-046)", async () => {
    const test = harness(); const client = connection();
    expect(await test.handler.connect(client.socket, orgRunId)).toBeTruthy();
    test.publisher.publish({ kind: "agent_presentation", execution, message: { type: "AGENT_STATUS", payload: {
      status: "idle", background_tasks_running: 0, last_turn_failed: false, trigger: null, tool_name: null, error_message: null, error_details: null, recoverableBlock: null,
    } } });
    test.stop();
    for (let i = 0; i < 10; i += 1) await new Promise((resolve) => setTimeout(resolve, 0));
    const emitted = client.sent.slice(4).map((value) => CollaborationStreamServerMessageSchema.parse(JSON.parse(value)));
    expect(emitted).toMatchObject([
      { type: "ROOT_EXECUTION_EVENT", payload: { change_sequence: 1, event: {
        kind: "agent_presentation", agent_run_id: agent.agentRunId, message: { type: "AGENT_STATUS", payload: { status: "idle" } },
      } } },
      // The switch is an in-band snapshot at the current sequence, in the same live sequence (SR-062, DS-8).
      { type: "ROOT_EXECUTION_VIEW_SNAPSHOT", payload: { root_org: { is_active: false, base_change_sequence: 1, live_sequence_id: test.publisher.liveSequenceId } } },
      { type: "RUN_TREE_SNAPSHOT", payload: { base_change_sequence: 1 } },
      { type: "ROOT_LIFECYCLE", payload: { is_active: false } },
    ]);
    expect(client.socket.close).not.toHaveBeenCalled();
  });

  it("fails closed for an Org run that does not exist (no stored tree)", async () => {
    const test = harness(undefined, { stopped: true }); const client = connection();
    expect(await test.handler.connect(client.socket, "missing")).toBeNull();
    expect(JSON.parse(client.sent.at(-1) ?? "{}")).toMatchObject({ type: "ERROR", payload: { code: "AGENT_ORG_NOT_FOUND" } });
    expect(client.socket.close).toHaveBeenCalledWith(4004);
  });

  describe("SR-078 (CR-461-069): a stopped Org its migration could not convert answers base's reasons, never a schema error", () => {
    const notCataloged = { accepted: false as const, code: "AGENT_ORG_STATE_PACKAGE_NOT_CATALOGED", message: `AgentOrg '${orgRunId}' is not an admitted current package.` };
    const send = (sessionId: string, test: ReturnType<typeof harness>) => test.handler.handleMessage(sessionId, JSON.stringify({ type: "SEND_MESSAGE", payload: {
      root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId, command_id: "c-1",
      content: "Start please", context_file_paths: [], image_urls: [], message_id: "m-1", dedupe_key: "d-1" } }));

    it("the view connect asks the restore admission before reading the stored file: refused, it answers the admission's code and text and closes (CR-461-073)", async () => {
      const test = harness(undefined, { stopped: true }); const client = connection();
      test.service.restoreRefusal.mockResolvedValue(notCataloged);
      expect(await test.handler.connect(client.socket, orgRunId)).toBeNull();
      expect(JSON.parse(client.sent.at(-1) ?? "{}")).toMatchObject({ type: "ERROR", payload: { code: notCataloged.code, message: notCataloged.message } });
      expect(client.socket.close).toHaveBeenCalledWith(4004);
      expect(test.readStoredTree).not.toHaveBeenCalled();
    });

    it("an admitted Org whose stored file cannot be parsed: answered as not restorable, the schema detail in the log only", async () => {
      const test = harness(undefined, { stopped: true }); const client = connection();
      test.readStoredTree.mockRejectedValueOnce(new Error("Invalid AgentOrg execution tree: rootOrg.members[0].schemaVersion must be 2"));
      expect(await test.handler.connect(client.socket, orgRunId)).toBeNull();
      const error = JSON.parse(client.sent.at(-1) ?? "{}");
      expect(error).toMatchObject({ type: "ERROR", payload: { code: "AGENT_ORG_RUN_NOT_RESTORABLE",
        message: `AgentOrg run '${orgRunId}' cannot be restored: its saved state cannot be read. Its files were left unchanged.` } });
      expect(JSON.stringify(client.sent)).not.toMatch(/schemaVersion|rootOrg/);
    });

    it("the first message answers the admission's own reason code and text on its acknowledgement; nothing is posted", async () => {
      const test = harness(undefined, { stopped: true }); const client = connection();
      const sessionId = await test.handler.connect(client.socket, orgRunId);
      test.service.restoreForInput.mockResolvedValueOnce({ accepted: false, code: "TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED",
        message: "Token usage history must finish migrating before existing runs can be restored." });
      await send(sessionId!, test);
      expect(JSON.parse(client.sent.at(-1) ?? "{}")).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { state: "rejected",
        code: "TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED", message: "Token usage history must finish migrating before existing runs can be restored." } });
      expect(test.executeAgentCommandWithExecutionKind).not.toHaveBeenCalled();
      test.handler.disconnect(sessionId!);
    });
  });

  describe("SR-046: a stopped Org's view (stored mode), never restored to serve the view", () => {
    const flush = async () => { for (let i = 0; i < 10; i += 1) await new Promise((resolve) => setTimeout(resolve, 0)); };
    const parse = (client: ReturnType<typeof connection>) => client.sent.map((raw) => CollaborationStreamServerMessageSchema.parse(JSON.parse(raw)));

    it("connects from its stored tree with no statuses, a fresh base and lifecycle stopped; the Org stays stopped", async () => {
      const test = harness(undefined, { stopped: true }); const client = connection();
      expect(await test.handler.connect(client.socket, orgRunId)).toBeTruthy();
      const messages = parse(client);
      expect(messages.map((message) => message.type)).toEqual(["CONNECTED", "ROOT_EXECUTION_VIEW_SNAPSHOT", "RUN_TREE_SNAPSHOT", "ROOT_LIFECYCLE"]);
      // The run's one view stream (SR-062): the stopped view is numbered in it, under its live sequence.
      expect(messages[1]).toMatchObject({ payload: { root_org: { is_active: false, base_change_sequence: 0, agent_statuses: [], live_sequence_id: test.publisher.liveSequenceId } } });
      expect(messages[3]).toMatchObject({ payload: { is_active: false } });
      expect(test.service.restoreForInput).not.toHaveBeenCalled();
      test.feed.report({ run: createAgentOrgRootExecutionIdentity(orgRunId), added: [delegatedChild("analyst")], removed: [] });
      await test.feed.settled();
      // A stopped Org's view follows its tree too (SR-084).
      expect(parse(client).at(-1)).toMatchObject({ type: "ROOT_EXECUTION_EVENT", payload: { change_sequence: 1, event: { kind: "run_tree_changed", added: [{ key: "agent:analyst" }] } } });
    });

    it("SR-083, SR-084: a live Org's snapshot holds its own parts and statuses only; its delegated runs are its tree's rows", async () => {
      const test = harness(orgPackage());
      const org = createAgentOrgRootExecutionIdentity(orgRunId);
      test.feed.report({ run: org, added: [delegatedChild("idle", org), delegatedChild("fresh", org)], removed: [] });
      await test.feed.settled();
      const client = connection();
      const sessionId = await test.handler.connect(client.socket, orgRunId);
      const messages = parse(client);
      const snapshot = messages.find((message) => message.type === "ROOT_EXECUTION_VIEW_SNAPSHOT")!.payload as {
        root_org: { agent_statuses: Array<{ agent_run_id: string }>; execution_tree: { rootOrg: object } } };
      for (const delegated of ["idle", "fresh"]) expect(snapshot.root_org.agent_statuses.some((status) => status.agent_run_id === delegated)).toBe(false);
      expect(snapshot.root_org.execution_tree.rootOrg).not.toHaveProperty("taskExecutions");
      const tree = messages.find((message) => message.type === "RUN_TREE_SNAPSHOT")!.payload as { rows: Array<{ key: string }> };
      expect(tree.rows.map((row) => row.key)).toEqual(expect.arrayContaining(["agent:idle", "agent:fresh"]));
      test.handler.disconnect(sessionId!);
    });

    it("SR-066 (ARCH-REV-039 note 1): a peer child's message and interrupt reach its node through its handle; the stopped Org stays stopped", async () => {
      const test = harness(undefined, { stopped: true }); const client = connection();
      const peer = { kind: "agent" as const, runId: "peer-run", postMessage: vi.fn(async () => ({ accepted: true })), interrupt: vi.fn(async () => ({ accepted: true })) };
      (test.feed.rows as { peerRunOf: unknown }).peerRunOf = (id: string) => id === "peer-run" ? peer : null;
      const sessionId = await test.handler.connect(client.socket, orgRunId);
      await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId,
        target_agent_run_id: "peer-run", command_id: "c-send", content: "status?", context_file_paths: [], image_urls: [], message_id: "m-1", dedupe_key: "d-1" } }));
      expect(peer.postMessage).toHaveBeenCalledWith(expect.objectContaining({ content: "status?", messageId: "m-1", dedupeKey: "d-1" }));
      expect(JSON.parse(client.sent.at(-1)!)).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { state: "accepted" } });
      await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId,
        target_agent_run_id: "peer-run", command_id: "c-interrupt" } }));
      expect(peer.interrupt).toHaveBeenCalledOnce();
      // SR-069: a peer run takes no `@`, as at base; mentions that arrive anyway are refused and nothing is posted.
      await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "SEND_MESSAGE", payload: { root_subject_kind: "agent_org", root_run_id: orgRunId,
        target_agent_run_id: "peer-run", command_id: "c-mention", content: "@Code Reviewer?", context_file_paths: [], image_urls: [], message_id: "m-3", dedupe_key: "d-3",
        mentions: [{ kind: "agent", definition_id: "code-reviewer" }] } }));
      expect(JSON.parse(client.sent.at(-1)!)).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { state: "rejected", code: "REMOTE_RUN_MENTIONS_UNSUPPORTED" } });
      expect(peer.postMessage).toHaveBeenCalledOnce();
      expect(test.service.restoreForInput).not.toHaveBeenCalled();
      expect(test.executeAgentCommand).not.toHaveBeenCalled();
      test.handler.disconnect(sessionId!);
    });

    /** Each snapshot's base, then each numbered frame: the numbers a page would find missing (autobyteus-688 F-API-10). */
    const gapsOf = (client: ReturnType<typeof connection>) => {
      let held: number | null = null;
      const gaps: string[] = [];
      for (const message of parse(client)) {
        if (message.type === "ROOT_EXECUTION_VIEW_SNAPSHOT") { held = (message.payload as { root_org: { base_change_sequence: number } }).root_org.base_change_sequence; continue; }
        if (message.type !== "ROOT_EXECUTION_EVENT" || held === null) continue;
        const sequence = (message.payload as { change_sequence: number }).change_sequence;
        if (sequence > held + 1) gaps.push(`${held} then ${sequence}`);
        held = Math.max(held, sequence);
      }
      return { gaps, held };
    };
    const agentStatus = (status: "running" | "idle"): AgentOrgRunEvent => ({ kind: "agent_presentation", execution, message: { type: "AGENT_STATUS", payload: {
      status, background_tasks_running: 0, last_turn_failed: false, trigger: null, tool_name: null, error_message: null, error_details: null, recoverableBlock: null } } } as AgentOrgRunEvent);

    it("F-API-10: a stopped Org restored by a send keeps a contiguous sequence from its stored snapshot to the in-band live snapshot", async () => {
      const test = harness(undefined, { stopped: true }); const client = connection();
      // The restore, as the Org's: registered, its lifecycle (no frame), then its manager's status (a frame) while the send runs.
      test.service.restoreForInput.mockImplementation(async () => {
        test.registrations.register(createAgentOrgRootExecutionIdentity(orgRunId));
        test.publisher.publish({ kind: "lifecycle", isActive: true });
        test.publisher.publish(agentStatus("running"));
        return test.run as unknown;
      });
      test.service.getActive.mockImplementation((id: string) => id === orgRunId && test.service.restoreForInput.mock.calls.length > 0 ? test.run : null);
      const sessionId = await test.handler.connect(client.socket, orgRunId);
      await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "SEND_MESSAGE", payload: {
        root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId, command_id: "c-restore",
        content: "Start please", context_file_paths: [], image_urls: [], message_id: "m-r", dedupe_key: "d-r" } }));
      await flush();
      test.publisher.publish(agentStatus("idle"));
      await flush();
      const snapshots = parse(client).filter((message) => message.type === "ROOT_EXECUTION_VIEW_SNAPSHOT");
      expect(snapshots.map((message) => (message.payload as { root_org: { is_active: boolean } }).root_org.is_active)).toEqual([false, true]);
      expect(gapsOf(client)).toEqual({ gaps: [], held: 2 });
      expect(parse(client).find((message) => message.type === "AGENT_COMMAND_ACK")).toMatchObject({ payload: { command_id: "c-restore", state: "accepted" } });
      test.handler.disconnect(sessionId!);
    });

    it("F-API-10: a live Org's composition change, observed, gives an in-band snapshot; the frames around it stay contiguous", async () => {
      const test = harness(); const client = connection();
      const sessionId = await test.handler.connect(client.socket, orgRunId);
      test.publisher.publish(agentStatus("running"));
      test.publisher.publish({ kind: "composition_changed" });
      test.publisher.publish(agentStatus("idle"));
      await flush();
      test.publisher.publish(agentStatus("running"));
      await flush();
      expect(parse(client).filter((message) => message.type === "ROOT_EXECUTION_VIEW_SNAPSHOT")).toHaveLength(2);
      expect(gapsOf(client)).toEqual({ gaps: [], held: 3 });
      test.handler.disconnect(sessionId!);
    });

    it("a Stop for an agent of the stopped Org finds nothing to stop and an approval is refused, restoring nothing; a message to it restores the Org, then one live snapshot", async () => {
      const test = harness(undefined, { stopped: true }); const client = connection();
      const sessionId = await test.handler.connect(client.socket, orgRunId);
      await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "INTERRUPT_GENERATION", payload: {
        root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId, command_id: "c-1" } }));
      // autobyteus-533 AC-003: nothing to stop is accepted.
      expect(parse(client).at(-1)).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { command_id: "c-1", state: "accepted", code: null, message: null } });
      await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "APPROVE_TOOL", payload: {
        root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId, command_id: "c-a", invocation_id: "tool-1", reason: "safe" } }));
      expect(parse(client).at(-1)).toMatchObject({ type: "AGENT_COMMAND_ACK", payload: { command_id: "c-a", state: "rejected", code: "AGENT_ORG_STOPPED" } });
      expect(test.service.restoreForInput).not.toHaveBeenCalled();
      await test.handler.handleMessage(sessionId!, JSON.stringify({ type: "SEND_MESSAGE", payload: {
        root_subject_kind: "agent_org", root_run_id: orgRunId, target_agent_run_id: agent.agentRunId, command_id: "c-2",
        content: "Start please", context_file_paths: [], image_urls: [], message_id: "m-1", dedupe_key: "d-1" } }));
      await flush();
      expect(test.service.restoreForInput).toHaveBeenCalledOnce();
      expect(test.executeAgentCommandWithExecutionKind).toHaveBeenCalledOnce();
      const tail = parse(client).slice(-4);
      expect(tail.map((message) => message.type)).toEqual(["AGENT_COMMAND_ACK", "ROOT_EXECUTION_VIEW_SNAPSHOT", "RUN_TREE_SNAPSHOT", "ROOT_LIFECYCLE"]);
      expect(tail[1]).toMatchObject({ payload: { root_org: { is_active: true } } });
      expect(tail[3]).toMatchObject({ payload: { is_active: true } });
      expect(client.socket.close).not.toHaveBeenCalled();
    });
  });

  it("autobyteus-461 SR-063, SR-084: an open Org view gets its tree's changes in the run's sequence, after its snapshot, each once", async () => {
    const { handler, run, feed } = harness();
    const open = run.openViewSnapshotConnection;
    // A delegation committed while the run's own parts are read: after the base, so a frame after the snapshot.
    run.openViewSnapshotConnection = (atBase, read) => open(atBase, (own, rows) => {
      feed.report({ run: createAgentOrgRootExecutionIdentity(orgRunId), added: [delegatedChild("analyst")], removed: [] });
      return read(own, rows);
    });
    const client = connection();
    const sessionId = await handler.connect(client.socket, orgRunId);
    await feed.settled();
    const sent = client.sent.map((raw) => CollaborationStreamServerMessageSchema.parse(JSON.parse(raw)));
    expect(sent.map((message) => message.type)).toEqual(["CONNECTED", "ROOT_EXECUTION_VIEW_SNAPSHOT", "RUN_TREE_SNAPSHOT", "ROOT_LIFECYCLE", "ROOT_EXECUTION_EVENT"]);
    // The tree read at the same base; the row committed after it comes as the tree's change, once.
    expect(sent[2]).toMatchObject({ payload: { root_subject_kind: "agent_org", base_change_sequence: 0, rows: [{ key: `org_agent:${orgRunId}:delegator` }] } });
    expect(sent[4]).toMatchObject({ payload: { change_sequence: 1, event: { kind: "run_tree_changed",
      added: [{ key: "agent:analyst", parentKey: `org_agent:${orgRunId}:delegator`, depth: 1 }] } } });
    // Closed, then back after its assigner reactivated it: the tree is read when each notice is sent, so neither changes it.
    feed.report({ run: createAgentOrgRootExecutionIdentity(orgRunId), added: [], removed: [{ agentRunId: "analyst" }] });
    feed.report({ run: createAgentOrgRootExecutionIdentity(orgRunId), added: [delegatedChild("analyst")], removed: [] });
    await feed.settled();
    expect(JSON.parse(client.sent.at(-2)!)).toMatchObject({ payload: { change_sequence: 2, event: { kind: "run_tree_changed", added: [], removed: [], updated: [] } } });
    expect(JSON.parse(client.sent.at(-1)!)).toMatchObject({ payload: { change_sequence: 3, event: { kind: "run_tree_changed", added: [], removed: [], updated: [] } } });
    handler.disconnect(sessionId!);
  });
});
