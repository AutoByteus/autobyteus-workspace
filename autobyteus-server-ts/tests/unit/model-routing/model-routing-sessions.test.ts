import { describe, expect, it } from "vitest";
import { ModelRoutingSessions } from "../../../src/model-routing/services/model-routing-sessions.js";
import { nodeFacts, testSessions, startRequest, validChoices } from "./model-routing-fixtures.js";

const open = () => {
  const sessions = testSessions();
  return { sessions, session: sessions.openSession(startRequest(), nodeFacts()) };
};

describe("ModelRoutingSessions validates the router's decision against the session's report (DS-004, REQ-006)", () => {
  it("AC-004: an unusable model is returned to the router with the reason; a valid answer then settles the session", async () => {
    const { sessions, session } = open();
    const [ie, cr] = validChoices();
    const wrong = await sessions.submit("req_1", [ie!, { ...cr!, model: "opus" }]);
    expect(wrong).toEqual({ accepted: false, message: expect.stringContaining("/set/code_reviewer: claude_agent_sdk / opus is not usable now") });
    expect(sessions.isOpen("req_1")).toBe(true);
    expect(await sessions.submit("req_1", validChoices())).toEqual({ accepted: true, message: "Accepted: 2 choices for runtime request req_1." });
    await expect(session.outcome).resolves.toEqual({ kind: "chosen", choices: [
      { address: "/set/implementation_engineer", runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-sol", llmConfig: { effort: "high" }, taskKind: "implementation", reason: "Codex is strongest at code here." },
      { address: "/set/code_reviewer", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: {}, taskKind: "Code Review", reason: "Sonnet reviews with a long context." },
    ] });
  });

  it("refuses a blocked model, a signed-out runtime, the wrong runtime for a required one, a missing agent, a long task kind and no reason", async () => {
    const { sessions } = open();
    const [ie, cr] = validChoices();
    const result = await sessions.submit("req_1", [
      { ...ie!, runtime: "claude_agent_sdk", model: "sonnet" },
      { ...cr!, runtime: "antigravity_cli", model: "gemini", taskKind: "x".repeat(41), reason: " " },
    ]);
    expect(result.accepted).toBe(false);
    expect(result.message).toContain("/set/implementation_engineer: it must stay on codex_app_server");
    expect(result.message).toContain("/set/code_reviewer: antigravity_cli is signed out");
    expect(result.message).toContain("/set/code_reviewer: taskKind must be 1-40 characters.");
    expect(result.message).toContain("/set/code_reviewer: a one-sentence reason is required.");
    expect((await sessions.submit("req_1", [{ ...ie!, model: "gpt-mini" }])).message).toEqual(expect.stringContaining(
      "/set/implementation_engineer: codex_app_server / gpt-mini is blocked until 2026-10-27 04:00 UTC (5-hour)"));
    expect((await sessions.submit("req_1", [ie!])).message).toContain("/set/code_reviewer: no choice was given.");
    expect((await sessions.submit("req_1", [...validChoices(), { ...ie!, agent: "/other" }])).message).toContain("/other: this request does not list that agent.");
  });

  it("requires a settings object, rejects invalid settings, and lets the router correct them", async () => {
    const sessions = new ModelRoutingSessions({ validator: {
      validate: async ({ selection, context }) => {
        expect(context).toMatchObject({ handOver: "no_session", currentModelIdentifier: null, workspaceRootPath: "/work" });
        return (selection.llmConfig as Record<string, unknown>).effort === "bad"
          ? { kind: "invalid", errors: [{ path: "effort", message: "unsupported" }] }
          : { kind: "valid", selection: { ...selection, llmConfig: selection.llmConfig as Record<string, unknown> }, continuation: "hand_over" };
      },
    } });
    const { requestId } = sessions.openSession(startRequest(), nodeFacts());
    const [ie, cr] = validChoices();
    for (const settings of [undefined, null, [], "none"]) {
      expect((await sessions.submit(requestId, [{ ...ie, settings }, cr!])).message).toContain("settings is required");
    }
    expect((await sessions.submit(requestId, [{ ...ie, settings: { effort: "bad" } }, cr!])).message).toContain("effort: unsupported");
    expect((await sessions.submit(requestId, validChoices())).accepted).toBe(true);
    expect((await sessions.submit(requestId, validChoices())).accepted).toBe(false);
  });

  it("SR-012: an unknown, answered or failed request changes nothing and says so", async () => {
    const { sessions, session } = open();
    expect(await sessions.submit("req_9", validChoices())).toEqual({ accepted: false, message: expect.stringContaining("Runtime request req_9 is no longer open") });
    session.fail("no valid answer within 40 seconds");
    await expect(session.outcome).resolves.toEqual({ kind: "failed", reason: "no valid answer within 40 seconds" });
    expect(await sessions.submit("req_1", validChoices())).toEqual({ accepted: false,
      message: "Runtime request req_1 is no longer open (answered or timed out); nothing was changed." });
  });
});
