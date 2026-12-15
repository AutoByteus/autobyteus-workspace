import "reflect-metadata";
import { afterEach, describe, expect, it, vi } from "vitest";
import { configurePendingRemoteStarts } from "../../../../../src/agent-collaboration/execution/remote/pending-remote-starts-binding.js";
import type { PendingRemoteStarts } from "../../../../../src/agent-collaboration/execution/remote/pending-remote-starts.js";
import type { PendingRemoteStartRecord } from "../../../../../src/agent-collaboration/execution/remote/pending-remote-start-log.js";
import { PendingRemoteStartsResolver } from "../../../../../src/api/graphql/types/pending-remote-starts.js";

/** autobyteus-771 UC-007: the delegation card's GraphQL over the node's held delegations. */
const RECORD = {
  id: "ps_1", at: "2026-12-15T10:00:00.000Z", sender: {} as never, senderRun: {} as never,
  peer: { nodeId: "node-docker", name: "docker" }, address: "/design", spawn: {} as never,
  needsLaunch: [{ address: "/design/lead", name: "lead", why: "auto_approve_off", detail: "",
    suggestion: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { thinking: "high" }, proposedBy: "model_router", reason: "Free now." } as never }],
  status: "started", choice: null, result: { kind: "team", teamRunId: "team-1", teamCoordinatorAgentRunId: "run-lead" },
  lastError: null, noticeUndelivered: "the run is refused",
} as PendingRemoteStartRecord;

let binding: { close(): void } | null = null;
const bind = (starts: Partial<PendingRemoteStarts>) => { binding = configurePendingRemoteStarts(starts as PendingRemoteStarts); };
afterEach(() => { binding?.close(); binding = null; });

describe("PendingRemoteStartsResolver", () => {
  it("lists the delegating agent's held delegations for the card", () => {
    const forDelegatingAgent = vi.fn(() => [RECORD]);
    bind({ forDelegatingAgent });
    expect(new PendingRemoteStartsResolver().pendingRemoteStarts(" run-pm ")).toEqual([{
      id: "ps_1", at: "2026-12-15T10:00:00.000Z", node: "docker", address: "/design", target: "design", status: "STARTED",
      needsLaunch: [{ address: "/design/lead", name: "lead", why: "auto_approve_off", detail: "",
        suggestion: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: { thinking: "high" }, proposedBy: "model_router", reason: "Free now." } }],
      startedRunId: "team-1", lastError: null, noticeUndelivered: "the run is refused",
    }]);
    expect(forDelegatingAgent).toHaveBeenCalledWith("run-pm");
  });

  it("reads the other node's options, or why they could not be read", async () => {
    const options = vi.fn(async (_id: string, runtime?: string) => (runtime ? { error: "not reachable" } : { report: { agentRuntimes: [] } }));
    bind({ options } as never);
    const resolver = new PendingRemoteStartsResolver();
    await expect(resolver.remoteLaunchOptions("ps_1", " ")).resolves.toEqual({ report: { agentRuntimes: [] }, error: null });
    expect(options).toHaveBeenLastCalledWith("ps_1", undefined);
    await expect(resolver.remoteLaunchOptions("ps_1", "codex_app_server")).resolves.toEqual({ report: null, error: "not reachable" });
  });

  it("Start passes the person's launches; a refusal is the answer's refusal", async () => {
    const start = vi.fn(async () => ({ kind: "refused" as const, reason: "It is already starting." }));
    bind({ start } as never);
    const result = await new PendingRemoteStartsResolver().startPendingRemoteStart("ps_1",
      [{ address: "/design/lead", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet" }]);
    expect(result).toEqual({ pendingStart: null, refusal: "It is already starting." });
    expect(start).toHaveBeenCalledWith("ps_1", [{ address: "/design/lead", runtimeKind: "claude_agent_sdk", llmModelIdentifier: "sonnet", llmConfig: null }]);
  });

  it("Cancel answers the card as it stands; blank IDs are refused", async () => {
    bind({ cancel: vi.fn(async () => ({ kind: "cancelled" as const, record: { ...RECORD, status: "cancelled", result: null } as PendingRemoteStartRecord })) } as never);
    const resolver = new PendingRemoteStartsResolver();
    await expect(resolver.cancelPendingRemoteStart("ps_1")).resolves.toMatchObject({ pendingStart: { status: "CANCELLED", startedRunId: null }, refusal: null });
    await expect(resolver.cancelPendingRemoteStart(" ")).rejects.toThrow("pendingId is required.");
  });

  it("a server that did not compose them says so", () => {
    expect(() => new PendingRemoteStartsResolver().pendingRemoteStarts("run-pm")).toThrow("Delegation cards are not available on this server.");
  });
});
