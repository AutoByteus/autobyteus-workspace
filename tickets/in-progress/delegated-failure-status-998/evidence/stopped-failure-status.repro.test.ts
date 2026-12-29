// Reproduction for autobyteus-998: a delegated agent whose last turn failed, then stopped.
// Copy to autobyteus-server-ts/tests/unit/agent-tools/delegated-agents/ and run it there. Red on the base, green after the fix.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, expect, it } from "vitest";
import { DelegatedAgentStatus } from "../../../../src/agent-collaboration/execution/task/delegated-agent-status.js";
import { ExternalRuntimeMemoryWriter } from "../../../../src/agent-memory/store/external-runtime-memory-writer.js";
import { openTurnFailureOf } from "../../../../src/agent-execution/turn-failures/turn-failure-records.js";

const message = "You've hit your usage limit. Visit https://chatgpt.com/settings/usage to purchase more credits or try again at Jan 4th, 2027 4:44 AM.";
const failedAt = Date.parse("2026-12-28T19:37:00.000Z");
let folder = "";
afterEach(() => fs.rmSync(folder, { recursive: true, force: true }));

it("a stopped agent whose last turn failed reads error, with the reason, and says that it is stopped", async () => {
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "status-998-"));
  const writer = new ExternalRuntimeMemoryWriter({ memoryDir: folder });
  writer.appendRawTrace({ traceType: "user", turnId: "turn-1", content: "Review the notes.", sourceEvent: "test", ts: failedAt - 1000 } as never);
  writer.appendTurnFailure({ turn_id: "turn-1", code: "CODEX_TURN_FAILED", message, error_kind: "usage_limit",
    runtime_kind: "codex_app_server", llm_model_identifier: "test-model" } as never, failedAt);
  expect(openTurnFailureOf(folder)).toMatchObject({ message, errorKind: "usage_limit" }); // The fact is stored and readable.
  const reader = new (DelegatedAgentStatus as never as new (...input: unknown[]) => DelegatedAgentStatus)(
    { ownRun: async () => "worker" }, { agentRuns: { getAgentRun: () => null }, teamRuns: { getActiveTeamRun: () => null } },
    { getAgentRunResumeConfig: async () => ({}) }, async () => new Map([["agent", folder]]));
  expect(await reader.read({ execution: { agentRunId: "agent" } } as never)).toEqual({ target_agent_run_id: "agent", name: "worker",
    status: "error", stopped: true, failure: { error_kind: "usage_limit", message, failed_at: "2026-12-28T19:37:00.000Z" } });
});
