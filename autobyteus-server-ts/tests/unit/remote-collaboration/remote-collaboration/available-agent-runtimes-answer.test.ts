import { describe, expect, it } from "vitest";
import { AvailableAgentRuntimesAnswer } from "../../../../src/remote-collaboration/inbound/available-agent-runtimes-answer.js";

/** autobyteus-771 DEC-017: a peer asks what this node can run now; the answer is this node's own tool report. */
const envelope = { fromNodeId: "srv_a", toNodeId: "srv_b" };

describe("AvailableAgentRuntimesAnswer", () => {
  it("answers this node's report, read with the runtime asked", async () => {
    const report = { checkedAt: "2026-12-15T10:00:00.000Z", agentRuntimes: [] };
    const asked: (string | undefined)[] = [];
    const answer = new AvailableAgentRuntimesAnswer({ read: async (runtime) => { asked.push(runtime); return report; } });
    await expect(answer.list({ ...envelope, runtime: "codex_app_server" })).resolves.toEqual({ accepted: true, report });
    await answer.list(envelope);
    expect(asked).toEqual(["codex_app_server", undefined]);
  });

  it("refuses with this node's words for a runtime it cannot read, and when it does not report runtimes", async () => {
    await expect(new AvailableAgentRuntimesAnswer({ read: async () => "codex_app_server is signed out. Sign in and try again." }).list(envelope))
      .resolves.toEqual({ accepted: false, code: "REMOTE_REQUEST_INVALID", message: "codex_app_server is signed out. Sign in and try again." });
    await expect(new AvailableAgentRuntimesAnswer({ read: async () => null }).list(envelope))
      .resolves.toMatchObject({ accepted: false, message: "This node does not report its agent runtimes." });
  });
});
