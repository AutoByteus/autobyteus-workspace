import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import { ClaudeAgentRunContext } from "../../../src/agent-execution/backends/claude/backend/claude-agent-run-context.js";
import { ClaudeSessionEventConverter } from "../../../src/agent-execution/backends/claude/events/claude-session-event-converter.js";
import { ClaudeProviderSessionLifecycle } from "../../../src/agent-execution/backends/claude/session/claude-provider-session-lifecycle.js";
import { buildClaudeSessionConfig } from "../../../src/agent-execution/backends/claude/session/claude-session-config.js";
import { ClaudeSessionToolUseCoordinator } from "../../../src/agent-execution/backends/claude/session/claude-session-tool-use-coordinator.js";
import { ClaudeSession } from "../../../src/agent-execution/backends/claude/session/claude-session.js";
import { AgentRunConfig } from "../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../src/agent-execution/domain/agent-run-context.js";
import { stampForDelivery } from "../../../src/agent-execution/domain/agent-run-event.js";
import { buildRuntimeAgentToolExposure } from "../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { RuntimeMemoryEventAccumulator } from "../../../src/agent-memory/services/runtime-memory-event-accumulator.js";
import { ExternalRuntimeMemoryWriter } from "../../../src/agent-memory/store/external-runtime-memory-writer.js";
import { WORK_JOURNAL_RENDERER_REVISION } from "../../../src/agent-work-journal/domain/work-journal-models.js";
import { WorkJournalService } from "../../../src/agent-work-journal/services/work-journal-service.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { createTestRunWorkspaceSkills } from "../../fixtures/run-workspace-skills-fixtures.js";
import { createAgentToolMcpRunSessionsStub } from "../../helpers/agent-tool-mcp-run-sessions-stub.js";
import { createFakeClaudeSdkClient, flushClaudeSession } from "../../helpers/fake-claude-streaming-sdk.js";
import { comparableLines } from "../journal-record-fixtures.js";
import { BASE_TS, makeRunDir, makeTempMemoryRoot, rotateActive, writeActive } from "../raw-trace-folder-fixtures.js";

/**
 * autobyteus-498 CR-018: a Claude call that a Switch, Stop or restart ended is told to the next conversation as interrupted,
 * never as refused by the person. From Claude's own frames to the journal's line: the real session, approval coordinator,
 * event converter, trace recording and journal; only the Claude process is a stand-in, which answers with the words of
 * Claude Code 2.1.354.
 */
const STOPPED = "The user doesn't want to proceed with this tool use. The tool use was rejected (eg. if it was a file edit, the new_string was NOT written to the file). STOP what you are doing and wait for the user to tell you how to proceed.";
const STOPPED_WITH_CORRECTION = `${STOPPED} Correction to the text above: this call was stopped while running, not refused before it ran. It may have run in part or in full, so check the current state before you run it again.`;
const CANCELLED = "The user doesn't want to take this action right now. STOP what you are doing and wait for the user to tell you how to proceed.";

const SESSION_ID = "11111111-1111-4111-8111-111111111111";
const RUN_ID = "run_journal_1";

type Call = Readonly<{ id: string; name: string; input: Record<string, unknown> }>;
const BASH: Call = { id: "toolu-bash", name: "Bash", input: { command: "sleep 600" } };

const openRun = async (memoryDir: string, autoExecuteTools: boolean) => {
  const sdkClient = createFakeClaudeSdkClient({ providerSessionId: SESSION_ID });
  let session!: ClaudeSession;
  const runContext = new AgentRunContext({
    runId: RUN_ID,
    config: new AgentRunConfig({ agentDefinitionId: "agent-1", llmModelIdentifier: "haiku", autoExecuteTools,
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK, memoryDir, llmConfig: null }),
    runtimeContext: new ClaudeAgentRunContext({
      workspaceSkills: createTestRunWorkspaceSkills(),
      sessionConfig: buildClaudeSessionConfig({ model: "haiku", workingDirectory: "/tmp", permissionMode: "default", autoExecuteTools, llmConfig: null }),
      carpenterSystemPrompt: "## Agent Identity\n\n- Name: Test agent",
      runtimeToolExposure: buildRuntimeAgentToolExposure([]),
      sessionId: null,
    }),
  });
  session = new ClaudeSession({
    runContext,
    providerSessionLifecycle: ClaudeProviderSessionLifecycle.reserveNew(() => SESSION_ID),
    dependencies: {
      sdkClient: sdkClient as never,
      toolingCoordinator: new ClaudeSessionToolUseCoordinator(new Map(), new Map(), (_context, event) => session.emitRuntimeEvent(event)),
      agentToolMcpRunSessions: createAgentToolMcpRunSessionsStub() as never,
      isRunSessionActive: () => true,
      terminateRunSession: async () => undefined,
    },
  });
  const writer = new ExternalRuntimeMemoryWriter({ memoryDir });
  const accumulator = new RuntimeMemoryEventAccumulator({ runId: RUN_ID, writer, toolTraceLifecycleGroups: writer.readToolTraceLifecycleGroups() });
  const converter = new ClaudeSessionEventConverter(RUN_ID);
  session.subscribeRuntimeEvents((event) => {
    for (const converted of converter.convert(event as never)) accumulator.recordRunEvent(stampForDelivery(converted));
  });
  const accepted = await session.submitInput(new AgentInputUserMessage("Do the long work."), { kind: "start_turn" });
  if (!accepted.accepted) throw new Error(accepted.code);
  await flushClaudeSession();
  const claude = sdkClient.current;
  claude.init();
  const frame = (type: "assistant" | "user", content: unknown[]) =>
    claude.emit({ type, session_id: SESSION_ID, message: { id: "m1", role: type, content } });
  const answer = (call: Call, content: unknown) =>
    frame("user", [{ type: "tool_result", tool_use_id: call.id, content, is_error: true }]);
  return {
    session,
    turnId: accepted.turnId,
    answer,
    use: async (...calls: Call[]) => {
      frame("assistant", calls.map((call) => ({ type: "tool_use", ...call })));
      await flushClaudeSession();
    },
    /** Claude asks before it runs the call, as in a run without auto-approval. */
    ask: (call: Call) => sdkClient.sessions[0]!.options.canUseTool!(call.name, call.input, { toolUseID: call.id } as never),
    /** The person's Stop, which a Switch uses too: Claude answers its open calls, then ends the turn. */
    stop: async (answers: () => void) => {
      claude.interruptOutcomes.push(() => {
        queueMicrotask(() => {
          answers();
          claude.emit({ type: "result", subtype: "error_during_execution", session_id: SESSION_ID,
            user_message_uuids: [claude.sent[0]!.uuid], terminal_reason: "aborted_tools", is_error: true });
        });
        return { stillQueued: [], cancelled: [] };
      });
      await session.interrupt(accepted.turnId);
      await flushClaudeSession();
    },
    exit: async () => {
      claude.fail(new Error("killed"));
      await flushClaudeSession();
    },
  };
};

const journalFile = (memoryDir: string, name = "work_journal_active.md") => path.join(memoryDir, "work_journal", name);
const target = (memoryDir: string) => ({ runId: RUN_ID, memoryDir, runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK });

describe("a stopped Claude call in the work journal (autobyteus-498 CR-018)", () => {
  let root: string;
  let runDir: string;
  beforeEach(() => { root = makeTempMemoryRoot(); runDir = makeRunDir(root); });
  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  const journalLines = async (memoryDir: string): Promise<string[]> => {
    await new WorkJournalService().ensureCurrent(target(memoryDir));
    const dir = path.join(memoryDir, "work_journal");
    const file = fs.readdirSync(dir).find((name) => name.endsWith(".md"))!;
    const text = fs.readFileSync(path.join(dir, file), "utf-8");
    expect(text).not.toMatch(/STOP what you are doing|wait for the user|doesn't want to|rejected by the user/);
    return comparableLines(text);
  };

  it.each([
    ["a single agent", ["agents", "run_single"]],
    ["a Team member", ["agent_teams", "team_run_1", "member_run_1"]],
  ])("says interrupted for every kind of call a Stop ended: %s", async (_label, folder) => {
    const memoryDir = path.join(root, ...folder);
    fs.mkdirSync(memoryDir, { recursive: true });
    const calls: Array<[Call, unknown]> = [
      [BASH, STOPPED],
      [{ id: "toolu-edit", name: "Edit", input: { file_path: "/w/a.ts", old_string: "a", new_string: "b" } }, STOPPED],
      [{ id: "toolu-write", name: "Write", input: { file_path: "/w/b.md", content: "# B" } }, CANCELLED],
      [{ id: "toolu-read", name: "Read", input: { file_path: "/w/a.ts" } }, STOPPED_WITH_CORRECTION],
      [{ id: "toolu-agent", name: "Agent", input: { description: "Review the tests", prompt: "Read them." } }, STOPPED_WITH_CORRECTION],
      [{ id: "toolu-todo", name: "TodoWrite", input: { todos: [] } }, CANCELLED],
      // Claude answers some calls with content blocks instead of a string.
      [{ id: "toolu-platform", name: "delegate_task", input: { recipient_address: "/reviewer", task_id: "demo-42" } }, [{ type: "text", text: STOPPED }]],
      [{ id: "toolu-mcp", name: "mcp__browser__open_page", input: { url: "https://example.com" } }, [{ type: "text", text: CANCELLED }]],
    ];
    const run = await openRun(memoryDir, true);
    await run.use(...calls.map(([call]) => call));
    await run.stop(() => { for (const [call, content] of calls) run.answer(call, content); });

    const lines = await journalLines(memoryDir);
    const outcomes = lines.filter((line) => / → /.test(line));
    expect(outcomes).toEqual([
      "Command: sleep 600 → interrupted",
      "Edit file: /w/a.ts (+1 −1) → interrupted",
      "Write file: /w/b.md (1 lines) → interrupted",
      "Command: cat -n /w/a.ts → interrupted",
      "Spawn sub-agent: Review the tests → interrupted",
      "Update to-do list (0 items) → interrupted",
      "Delegate task demo-42 to /reviewer → interrupted",
      expect.stringMatching(/open_page .* → interrupted$/),
    ]);
  });

  it("says interrupted for a call Claude never answered, because its process was closed (Switch, restart)", async () => {
    const run = await openRun(runDir, true);
    await run.use(BASH);
    await run.session.closeProcess("Tool approval cancelled because run was closed.");
    await flushClaudeSession();
    expect(await journalLines(runDir)).toContain("Command: sleep 600 → interrupted");
  });

  it.each([
    ["a Stop", (run: Awaited<ReturnType<typeof openRun>>) => run.stop(() => run.answer(BASH, STOPPED))],
    ["closing the run", (run: Awaited<ReturnType<typeof openRun>>) => run.session.closeProcess("Tool approval cancelled because run was closed.")],
    ["the end of Claude's process", (run: Awaited<ReturnType<typeof openRun>>) => run.exit()],
  ])("says interrupted for a call that still waited for the person's approval: %s", async (_label, end) => {
    const run = await openRun(runDir, false);
    await run.use(BASH);
    const decision = run.ask(BASH);
    await flushClaudeSession();
    await end(run);
    await expect(decision).resolves.toMatchObject({ behavior: "deny" });
    expect(await journalLines(runDir)).toContain("Command: sleep 600 → interrupted");
  });

  it.each([
    [null, "Tool execution denied by user."],
    ["Not on this machine.", "Not on this machine."],
  ])("keeps what the person really refused as a refusal, whatever Claude answers later: %s", async (reason, recorded) => {
    const run = await openRun(runDir, false);
    await run.use(BASH);
    const decision = run.ask(BASH);
    await flushClaudeSession();
    await run.session.approveTool(BASH.id, false, reason);
    await decision;
    // Claude's own answer to the refused call, then a Stop of the same turn: neither changes the record.
    await run.stop(() => run.answer(BASH, STOPPED));
    expect(await journalLines(runDir)).toContain(`Command: sleep 600 → failed: ${recorded}`);
    const results = fs.readFileSync(path.join(runDir, "raw_traces_active.jsonl"), "utf-8").split("\n").filter(Boolean)
      .map((line) => JSON.parse(line) as Record<string, unknown>).filter((record) => record.trace_type === "tool_result");
    expect(results).toMatchObject([{ source_event: "TOOL_DENIED", tool_error: recorded }]);
  });

  it("makes a closed journal of revision 6 again, from the call recorded before the update; the raw file stays", async () => {
    const record = (n: number, extra: Record<string, unknown>) => ({ id: `rt_${n}`, seq: n, ts: BASE_TS + n, turn_id: "t1", ...extra });
    writeActive(runDir, [
      record(1, { trace_type: "user", content: "Do the long work." }),
      record(2, { trace_type: "tool_call", tool_name: "Bash", tool_call_id: "c1", tool_args: { command: "sleep 600" } }),
      record(3, { trace_type: "tool_result", tool_name: "Bash", tool_call_id: "c1", tool_result: null, tool_error: STOPPED,
        source_event: "TOOL_EXECUTION_FAILED" }),
    ]);
    const rawFile = path.join(runDir, rotateActive(runDir, RuntimeKind.CLAUDE_AGENT_SDK));
    const rawBefore = fs.readFileSync(rawFile, "utf-8");
    const service = new WorkJournalService();
    await service.ensureCurrent(target(runDir));
    const closed = journalFile(runDir, "work_journal_000001.md");
    const manifest = journalFile(runDir, "work_journal_manifest.json");
    const current = fs.readFileSync(closed, "utf-8");
    fs.writeFileSync(closed, current.replace("→ interrupted", "→ rejected by the user"));
    fs.writeFileSync(manifest, JSON.stringify({ ...JSON.parse(fs.readFileSync(manifest, "utf-8")), renderer_revision: 6 }));

    await service.ensureCurrent(target(runDir));
    expect(comparableLines(fs.readFileSync(closed, "utf-8"))).toContain("Command: sleep 600 → interrupted");
    expect(fs.readFileSync(closed, "utf-8")).toBe(current);
    expect(JSON.parse(fs.readFileSync(manifest, "utf-8")).renderer_revision).toBe(WORK_JOURNAL_RENDERER_REVISION);
    expect(WORK_JOURNAL_RENDERER_REVISION).toBeGreaterThan(6);
    expect(fs.readFileSync(rawFile, "utf-8")).toBe(rawBefore);
  });
});
