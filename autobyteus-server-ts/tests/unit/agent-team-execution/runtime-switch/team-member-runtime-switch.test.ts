/**
 * autobyteus-646 R-11, R-12 (Team root): one member of a live Team switches runtime automatically in the root's gate. Its
 * own checks first (still on the failed launch, no pending switch), then the member stops quietly (its handle stays
 * registered), only its new launch and pending switch (with its cause, R-7) are committed into the Team tree and stored,
 * its handle's selection is swapped, then the continue message is posted to it. The other members keep running. Real
 * root, flat backend, manager and tree persistence; only the provider execution is a double.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { SenderType } from "autobyteus-ts/agent/sender-type.js";
import { RuntimeKind } from "../../../../src/runtime-management/runtime-kind-enum.js";
import type { AgentRuntimeSwitchRequest } from "../../../../src/agent-collaboration/execution/domain/agent-runtime-switch-request.js";
import { ROOT, cleanupDirectories, harness } from "../helpers/team-root-collaborator-harness.js";

afterEach(async () => { vi.restoreAllMocks(); await cleanupDirectories(); });

const CAUSE = { kind: "usage_limit" as const, resetAt: "2026-11-27T09:00:00.000Z", chosenBy: "agent_history" as const, reason: null };
const request = (): AgentRuntimeSwitchRequest => ({
  from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "test-model" },
  launch: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", llmConfig: null },
  cause: CAUSE,
  notice: new AgentInputUserMessage("Continue the task where it was left off.", SenderType.SYSTEM, null, { sender_id: "system.usage_limit" }),
});
const userMessage = () => AgentInputUserMessage.fromDict({ content: "Start.", context_files: null,
  metadata: { input_origin: "user_message", message_id: "m-1", dedupe_key: "d-1" } });

/** A Team whose coordinator worked and failed (its turn ended in error), and whose worker runs. */
const failedCoordinator = async () => {
  const f = await harness({ withTeammate: true });
  await f.root.executeAgentCommand("run-coordinator", { kind: "post_message", message: userMessage() });
  await f.root.executeAgentCommand("run-worker", { kind: "post_message", message: userMessage() });
  f.handles.get("run-coordinator")!.emit("error");
  return f;
};

describe("RootTeamRun.switchAgentRuntime", () => {
  it("persists the selected settings of a personal switch and passes them to the member", async () => {
    const f = await failedCoordinator();
    const launch = { ...request().launch, llmConfig: { effort: "high" } };
    expect(await f.root.switchAgentRuntime("run-coordinator", { ...request(), launch, cause: null })).toEqual({ kind: "switched" });
    const stored = await f.dependencies.executionTreeStore.read(f.teamMemoryDir, ROOT);
    expect(stored!.rootTeam.members.find(member => member.agentRunId === "run-coordinator")!.launchConfiguration).toMatchObject(launch);
    expect(f.handles.get("run-coordinator")!.handle.replaceSelection).toHaveBeenCalledWith(expect.objectContaining(launch));
  });

  it("stops the member quietly, commits its launch and pending switch with the cause, swaps its selection and posts the continue message", async () => {
    const f = await failedCoordinator();
    const coordinator = f.handles.get("run-coordinator")!;
    const worker = f.handles.get("run-worker")!;
    await expect(f.root.switchAgentRuntime("run-coordinator", request())).resolves.toEqual({ kind: "switched" });
    expect(coordinator.finish).toHaveBeenCalledOnce();
    const member = f.root.getExecutionTreeSnapshot().rootTeam.members.find((node) => node.agentRunId === "run-coordinator")!;
    expect(member.launchConfiguration).toMatchObject({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" });
    expect(member.pendingRuntimeSwitch).toMatchObject({ from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER }, cause: CAUSE });
    // R-19: the member's launch records who chose it, not the person's `settings`.
    expect(member.launchSource).toEqual({ origin: "agent_history", fallbacks: [] });
    const stored = await f.dependencies.executionTreeStore.read(f.teamMemoryDir, ROOT);
    expect(stored!.rootTeam.members.find((node) => node.agentRunId === "run-coordinator")!.pendingRuntimeSwitch).toEqual(member.pendingRuntimeSwitch);
    expect(coordinator.handle.replaceSelection).toHaveBeenCalledWith(expect.objectContaining({
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus", pendingRuntimeSwitch: member.pendingRuntimeSwitch }));
    expect((coordinator.handle.postMessage.mock.calls.at(-1) as unknown[])[0]).toMatchObject({ content: "Continue the task where it was left off." });
    // The rest of the Team keeps running.
    expect(worker.finish).not.toHaveBeenCalled();
    expect(f.root.getExecutionTreeSnapshot().rootTeam.members.find((node) => node.agentRunId === "run-worker")!.pendingRuntimeSwitch).toBeUndefined();
  });

  it("a member still in its turn is not quiet: nothing is stopped, committed or posted", async () => {
    const f = await harness({ withTeammate: true });
    await f.root.executeAgentCommand("run-coordinator", { kind: "post_message", message: userMessage() });
    const before = f.root.getExecutionTreeSnapshot();
    await expect(f.root.switchAgentRuntime("run-coordinator", request())).resolves.toEqual({ kind: "not_quiet" });
    expect(f.root.getExecutionTreeSnapshot()).toBe(before);
    expect(f.handles.get("run-coordinator")!.handle.replaceSelection).not.toHaveBeenCalled();
  });

  it("R-12: a member no longer on the failed launch, or with a switch pending, is already switched: nothing stopped, committed or posted", async () => {
    const f = await failedCoordinator();
    const before = f.root.getExecutionTreeSnapshot();
    await expect(f.root.switchAgentRuntime("run-coordinator", { ...request(), from: { runtimeKind: RuntimeKind.CODEX_APP_SERVER, llmModelIdentifier: "other" } }))
      .resolves.toEqual({ kind: "already_switched" });
    expect(f.root.getExecutionTreeSnapshot()).toBe(before);
    expect(f.handles.get("run-coordinator")!.finish).not.toHaveBeenCalled();
    // After one switch, the same event finds the member switched (its launch moved and a switch is pending).
    await expect(f.root.switchAgentRuntime("run-coordinator", request())).resolves.toEqual({ kind: "switched" });
    await expect(f.root.switchAgentRuntime("run-coordinator", request())).resolves.toEqual({ kind: "already_switched" });
  });

  it("an agent that is not a member is refused", async () => {
    const f = await harness();
    await expect(f.root.switchAgentRuntime("run-stranger", request())).resolves.toEqual({ kind: "failed", reason: "it is not a configured member of this Team" });
  });

  it("restart consistency: after the commit the stored tree holds the new launch and pending switch, so the run restores with them", async () => {
    const f = await failedCoordinator();
    await f.root.switchAgentRuntime("run-coordinator", request());
    await f.root.terminate();
    const reopened = await f.reopen();
    const member = reopened.getExecutionTreeSnapshot().rootTeam.members.find((node) => node.agentRunId === "run-coordinator")!;
    expect(member.launchConfiguration.runtimeKind).toBe(RuntimeKind.CLAUDE_AGENT_SDK);
    expect(member.pendingRuntimeSwitch?.cause).toEqual(CAUSE);
  });

  it("autobyteus-844: a switch without a notice switches only the member and posts nothing", async () => {
    const f = await failedCoordinator();
    const coordinator = f.handles.get("run-coordinator")!;
    const posted = coordinator.handle.postMessage.mock.calls.length;
    await expect(f.root.switchAgentRuntime("run-coordinator", { ...request(), cause: null, notice: null })).resolves.toEqual({ kind: "switched" });
    expect(coordinator.handle.postMessage.mock.calls.length).toBe(posted);
    expect(f.root.getExecutionTreeSnapshot().rootTeam.members.find((node) => node.agentRunId === "run-coordinator")!.launchConfiguration)
      .toMatchObject({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" });
  });

  it("SR-006: an application's switch re-edits the member's pending switch from the launch it is on now; the first `from` stays", async () => {
    const f = await failedCoordinator();
    const appRequest = (from: AgentRuntimeSwitchRequest["from"], llmModelIdentifier: string): AgentRuntimeSwitchRequest =>
      ({ from, launch: { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier, llmConfig: null }, cause: null, notice: null, pendingSwitch: "re_edit" });
    const member = () => f.root.getExecutionTreeSnapshot().rootTeam.members.find((node) => node.agentRunId === "run-coordinator")!;
    await expect(f.root.switchAgentRuntime("run-coordinator", appRequest(request().from, "opus"))).resolves.toEqual({ kind: "switched" });
    const first = member().pendingRuntimeSwitch!;
    // Another device that still shows the old launch is told so.
    await expect(f.root.switchAgentRuntime("run-coordinator", appRequest(request().from, "sonnet"))).resolves.toEqual({ kind: "already_switched" });
    await expect(f.root.switchAgentRuntime("run-coordinator",
      appRequest({ runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, llmModelIdentifier: "opus" }, "sonnet"))).resolves.toEqual({ kind: "switched" });
    expect(member().launchConfiguration.llmModelIdentifier).toBe("sonnet");
    expect(member().pendingRuntimeSwitch).toEqual(first);
  });
});

it("autobyteus-498: a stop after an account change reaches the working member's own handle; the Team and its other members stay live", async () => {
  const f = await failedCoordinator();
  const before = f.root.getExecutionTreeSnapshot();
  const worker = f.handles.get("run-worker")!;
  const stop = vi.fn(async () => worker.finish());
  Object.assign(worker.handle, { stopForAccountChange: stop });
  await expect(f.root.stopAgent("run-worker")).resolves.toBe(true);
  expect(stop).toHaveBeenCalledOnce();
  expect(f.handles.get("run-coordinator")!.finish).not.toHaveBeenCalled();
  expect(f.root.getExecutionTreeSnapshot()).toEqual(before);
  await expect(f.root.stopAgent("someone-else")).resolves.toBe(false);
  // The Team still takes the member's next message.
  await expect(f.root.executeAgentCommand("run-worker", { kind: "post_message", message: userMessage() })).resolves.toMatchObject({ accepted: true });
});

it("autobyteus-498: a member that could not be stopped is answered as such", async () => {
  const f = await failedCoordinator();
  Object.assign(f.handles.get("run-worker")!.handle, { stopForAccountChange: vi.fn(async () => ({ accepted: false, code: "RUN_TERMINATION_FAILED", message: "still busy" })) });
  await expect(f.root.stopAgent("run-worker")).resolves.toBe(false);
});
