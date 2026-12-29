/**
 * The stopped runs an account change continues beyond the ones it stopped (autobyteus-959 REQ-005): those of the roots the
 * history has as present whose open failure is the runtime's usage limit, whose conversation is of another account than
 * the one in use, and that nobody stopped while that failure was open. The account file, the traces and the Stop's note are
 * real files in each agent's folder; the history and the stored facts are doubles.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LimitStoppedRuns } from "../../../src/restart-resume/limit-stopped-runs.js";
import type { RootExecutionIdentity } from "../../../src/agent-collaboration/execution/domain/root-execution-identity.js";
import type { RunRootRef } from "../../../src/model-routing/services/switch-proposals.js";
import { RunTraceFixture, type FailureFields } from "../../helpers/turn-failure-fakes.js";

const CODEX = "codex_app_server";
const IN_USE = { accountId: "second", signInRevision: 1, identityId: "new-person" };
type Stored = { runtimeKind?: string; accountId?: string; identityId?: string };

const agentRoot = (rootRunId: string): RootExecutionIdentity => ({ rootSubjectKind: "agent", rootRunId });
const teamRoot = (rootRunId: string): RootExecutionIdentity => ({ rootSubjectKind: "agent_team", rootRunId });

let memory: string;
beforeEach(() => { memory = fs.mkdtempSync(path.join(os.tmpdir(), "limit-stopped-")); });
afterEach(() => { vi.restoreAllMocks(); fs.rmSync(memory, { recursive: true, force: true }); });

/** An agent's folder: the account its conversation was begun on (`null`: no file) and a turn that failed, or did not. */
const folderOf = (agentRunId: string, conversation: Stored | null = {}, failure: FailureFields | null = {}) => {
  const folder = path.join(memory, agentRunId);
  const trace = new RunTraceFixture("", folder);
  fs.mkdirSync(folder, { recursive: true });
  if (conversation) {
    fs.writeFileSync(path.join(folder, "conversation_account.json"), JSON.stringify(
      { runtimeKind: CODEX, conversationId: `c-${agentRunId}`, accountId: "default", ...conversation }));
  }
  trace.user("turn-1");
  if (failure) trace.failure("turn-1", failure); else trace.assistant("turn-1");
  return folder;
};

const finderOf = (input: {
  /** The roots the history has as present. */
  present: RootExecutionIdentity[];
  /** Root run id → its agents' folders. */
  roots: Record<string, Record<string, string>>;
  live?: string[]; applicationOwned?: string[]; unknown?: string[];
}) => {
  const agentFoldersOf = vi.fn(async (root: RunRootRef) => new Map(Object.entries(input.roots[root.runId] ?? {})));
  const failureFactsOf = vi.fn(async (_root: RunRootRef, agentRunId: string) => input.unknown?.includes(agentRunId) ? null : {
    memoryDir: `/stored/${agentRunId}`, agentDefinitionId: "writer", workspaceRootPath: null,
    applicationOwned: input.applicationOwned?.includes(agentRunId) ?? false,
  });
  const finder = new LimitStoppedRuns({
    history: { present: async () => input.present },
    liveRuns: { getActiveRun: (id: string) => (input.live?.includes(id) ? {} : null) as never },
    agentFoldersOf,
    failureFactsOf,
    accountInUse: () => IN_USE,
  });
  const find = async (besides: string[] = [], askedBy?: string) =>
    (await finder.find(CODEX as never, new Set(besides), askedBy)).map((target) => target.agentRunId);
  return { finder, find, agentFoldersOf, failureFactsOf };
};

describe("LimitStoppedRuns", () => {
  it("finds the agent of a standalone root and a member of a Team, each in its place, with the failure to continue", async () => {
    const h = finderOf({
      present: [agentRoot("solo"), teamRoot("team")],
      roots: { solo: { solo: folderOf("solo") }, team: { member: folderOf("member") } },
    });

    await expect(h.finder.find(CODEX as never, new Set())).resolves.toEqual([
      { root: agentRoot("solo"), agentRunId: "solo", place: "host", interruptedTurn: true, failure: { turnId: "turn-1", memoryDir: "/stored/solo" } },
      { root: teamRoot("team"), agentRunId: "member", place: "member", interruptedTurn: true, failure: { turnId: "turn-1", memoryDir: "/stored/member" } },
    ]);
    expect(h.failureFactsOf).toHaveBeenCalledWith({ kind: "agent_team", runId: "team" }, "member");
  });

  it("leaves a run somebody stopped while this failed turn was its last; a note of an earlier turn says nothing", async () => {
    const stoppedAt = (agentRunId: string, note: string) => {
      const folder = folderOf(agentRunId);
      fs.writeFileSync(path.join(folder, "stopped_turn_failure.json"), note);
      return folder;
    };
    const h = finderOf({
      present: [teamRoot("team")],
      roots: { team: {
        stopped: stoppedAt("stopped", JSON.stringify({ turnId: "turn-1" })),
        "stopped-earlier": stoppedAt("stopped-earlier", JSON.stringify({ turnId: "turn-0" })),
        "note-unreadable": stoppedAt("note-unreadable", "{ not json"),
        never: folderOf("never"),
      } },
    });

    await expect(h.find()).resolves.toEqual(["stopped-earlier", "note-unreadable", "never"]);
    expect(h.failureFactsOf.mock.calls.map(([, id]) => id)).toEqual(["stopped-earlier", "note-unreadable", "never"]);
  });

  it("leaves a run that is live, one the caller continues already, and an application's", async () => {
    const h = finderOf({
      present: [teamRoot("team")],
      roots: { team: {
        live: folderOf("live"), stopped: folderOf("stopped"), "of-an-application": folderOf("of-an-application"),
        "not-held": folderOf("not-held"), found: folderOf("found"),
      } },
      live: ["live"], applicationOwned: ["of-an-application"], unknown: ["not-held"],
    });

    await expect(h.find(["stopped"])).resolves.toEqual(["found"]);
  });

  it("leaves a conversation on the account in use, of another runtime, or without an account file", async () => {
    const h = finderOf({
      present: [teamRoot("team")],
      roots: { team: {
        "in-use": folderOf("in-use", { accountId: "second", identityId: "new-person" }),
        "same-line-unread-person": folderOf("same-line-unread-person", { accountId: "second" }),
        "other-runtime-conversation": folderOf("other-runtime-conversation", { runtimeKind: "grok_build" }),
        "no-file": folderOf("no-file", null),
        "another-person": folderOf("another-person", { accountId: "second", identityId: "old-person" }),
      } },
    });

    await expect(h.find()).resolves.toEqual(["another-person"]);
  });

  it("leaves a run that did not fail, one that failed for another reason, and one whose failure is another runtime's", async () => {
    const h = finderOf({
      present: [teamRoot("team")],
      roots: { team: {
        "did-not-fail": folderOf("did-not-fail", {}, null),
        "other-reason": folderOf("other-reason", {}, { errorKind: null }),
        "other-runtime-failure": folderOf("other-runtime-failure", {}, { runtimeKind: "claude_agent_sdk" }),
        limit: folderOf("limit"),
      } },
    });

    await expect(h.find()).resolves.toEqual(["limit"]);
    // The stored facts are read only for a run that is one by its two files.
    expect(h.failureFactsOf.mock.calls.map(([, id]) => id)).toEqual(["limit"]);
  });

  it("takes any failed turn of the run whose agent asked for the change; every other run still needs the usage limit (autobyteus-979)", async () => {
    const h = finderOf({
      present: [teamRoot("team")],
      roots: { team: {
        asking: folderOf("asking", {}, { errorKind: null }),
        "other-reason": folderOf("other-reason", {}, { errorKind: null }),
        limit: folderOf("limit"),
      } },
    });

    await expect(h.find([], "asking")).resolves.toEqual(["asking", "limit"]);
    await expect(h.find([], "limit")).resolves.toEqual(["limit"]);
    await expect(h.find()).resolves.toEqual(["limit"]);
  });

  it("keeps every other condition for the asking agent's run: only what the failure was is not asked", async () => {
    const failed = (agentRunId: string, conversation: Stored = {}) => folderOf(agentRunId, conversation, { errorKind: null });
    const stopped = failed("stopped");
    fs.writeFileSync(path.join(stopped, "stopped_turn_failure.json"), JSON.stringify({ turnId: "turn-1" }));
    const h = finderOf({
      present: [teamRoot("team")],
      roots: { team: {
        live: failed("live"), continued: failed("continued"), "of-an-application": failed("of-an-application"),
        "on-the-account-in-use": failed("on-the-account-in-use", { accountId: "second", identityId: "new-person" }),
        "other-runtime-failure": folderOf("other-runtime-failure", {}, { errorKind: null, runtimeKind: "claude_agent_sdk" }),
        "did-not-fail": folderOf("did-not-fail", {}, null),
        stopped, found: failed("found"),
      } },
      live: ["live"], applicationOwned: ["of-an-application"],
    });

    for (const asking of ["live", "continued", "of-an-application", "on-the-account-in-use", "other-runtime-failure", "did-not-fail", "stopped"]) {
      await expect(h.find(["continued"], asking), asking).resolves.toEqual([]);
    }
    await expect(h.find(["continued"], "found")).resolves.toEqual(["found"]);
  });

  it("logs a root that cannot be read and goes on with the others", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const h = finderOf({ present: [teamRoot("broken"), teamRoot("team")], roots: { team: { member: folderOf("member") } } });
    h.agentFoldersOf.mockImplementationOnce(async () => { throw new Error("tree unreadable"); });

    await expect(h.find()).resolves.toEqual(["member"]);
    expect(warn).toHaveBeenCalledExactlyOnceWith("Account change: the usage-limit runs of agent_team 'broken' could not be read: Error: tree unreadable");
  });
});
