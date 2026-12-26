/**
 * What an application is told when a native (AutoByteus) agent stops without its turn completing (autobyteus-97 AC-010,
 * AC-011), for a team member and for a single agent: a compaction that pauses, and a turn that an internal error ends.
 * The real native agent, agent run, reporters, binding observer and tool gate; the model is scripted.
 */
import { AgentInputUserMessage } from "autobyteus-ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createRecoveryFixture, eventually, ORIGINAL_A, summary } from "../agent-execution/recovery-native-fixture.js";
import { createBoundRun, type ObservedSubject } from "../../helpers/observed-application-run.js";

const attached = { status: "ATTACHED", lastErrorMessage: null };
let close: (() => Promise<void>) | undefined;
afterEach(async () => { await close?.(); close = undefined; });

const setUp = async (subject: ObservedSubject) => {
  const native = await createRecoveryFixture();
  const bound = createBoundRun(subject, {}, { agentRun: native.run });
  await bound.attach();
  close = async () => { await bound.stop(); await native.close(); };
  return { native, bound };
};

describe.each(["team", "agent"] as const)("a native agent that stops in its turn, %s", (subject) => {
  it("tells each pause of a compaction once, and is attached again after a retry", async () => {
    const { native, bound } = await setUp(subject);
    const recovery = () => (native.native.context.state.memoryManager as any).getCompactionRecovery();
    // A single agent's text is empty (follow-up FU-001).
    const paused = { status: "FAILED", lastErrorMessage: subject === "team" ? "Compaction failed — send a message to retry" : null };
    native.compress.mockRejectedValue(new Error("compaction model down"));

    void native.submit(ORIGINAL_A, "A");
    await eventually(() => recovery()?.state === "awaiting_user");
    await vi.waitFor(() => expect(bound.state()).toEqual(paused));
    expect(await bound.callTool()).toBe("allowed");

    const first = recovery().failureEpoch;
    void native.submit("retry", "B");
    await eventually(() => recovery()?.state === "awaiting_user" && recovery().failureEpoch !== first);
    await vi.waitFor(() => expect(bound.statuses).toEqual(["ATTACHED", "FAILED", "ATTACHED", "FAILED"]));

    native.compress.mockResolvedValue(summary);
    void native.submit("retry again", "C");
    await eventually(() => native.native.context.state.activeTurn === null && native.run.getStatusSnapshot().status === "idle");

    await vi.waitFor(() => expect(bound.state()).toEqual(attached));
    expect(bound.statuses).toEqual(["ATTACHED", "FAILED", "ATTACHED", "FAILED", "ATTACHED"]);
    expect(bound.journal, "the runtime publishes each pause twice").toEqual(["RUN_FAILED", "RUN_FAILED"]);
  }, 60_000);

  it("tells a turn that an internal error ends once, and the next message is answered", async () => {
    const { native, bound } = await setUp(subject);
    const memory = native.native.context.state.memoryManager as any;
    vi.spyOn(memory, "appendWorkingContextUserMessage").mockImplementationOnce(() => {
      throw new Error("EACCES: permission denied");
    });

    await native.run.postUserMessage(new AgentInputUserMessage("work"));
    await vi.waitFor(() => expect(bound.state().status).toBe("FAILED"));

    expect(bound.state().lastErrorMessage).toContain("EACCES: permission denied");
    expect(native.run.getStatusSnapshot().status).toBe("error");
    expect(await bound.callTool()).toBe("allowed");

    const before = native.parent.requests.length;
    await native.run.postUserMessage(new AgentInputUserMessage("next message"));
    await eventually(() => native.parent.requests.length === before + 1 && native.run.getStatusSnapshot().status === "idle");

    expect(JSON.stringify(native.parent.requests.at(-1))).toContain("next message");
    await vi.waitFor(() => expect(bound.state()).toEqual(attached));
    expect(bound.journal).toEqual(["RUN_FAILED"]);
  }, 60_000);
});
