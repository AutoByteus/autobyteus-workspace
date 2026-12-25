/**
 * Live AutoByteus (native runtime) output-limit recovery and finish-handling E2E (Step 2), run through the real studio
 * server (HTTP GraphQL + agent WebSocket) with real providers, entered as the desktop app does: create an agent run
 * (with a small configured `max_tokens` where the case needs a cut) and send a message. The shared harness records every
 * provider request body; reloads use the app's `getRunProjection` query.
 *
 * Cases (each needs its provider key; a skip is not a pass):
 *   OLR-E2E-001  Opus, `max_tokens: 1200`, a 100-line `write_file` request cut on the turn's FIRST call (tool call or
 *                adaptive thinking): the hidden note follows the user's request in the merged "current message" shape,
 *                nothing of the cut is stored, and the model carries on with the ORIGINAL request in smaller pieces until
 *                all 100 lines exist; reload shows no note and no cut call; one usage record per LLM call
 *                (AC-003, REQ-003, D-08; CND-102 observation)
 *   OLR-E2E-002  Same cut after a tool result (the stuck-run shape): the note follows the tool result without the
 *                "current message" merge (AC-003, CND-102 contrast)
 *   OLR-E2E-003  Text-only cut: partial text kept, hidden resume note, two consecutive assistant parts live and after
 *                reload (AC-005)
 *   OLR-E2E-004  Exhaustion: four cut responses in a row → exactly 3 recoveries, then LLM_OUTPUT_LIMIT_EXHAUSTED naming
 *                the limit; unique llm_call_ids; the next user message yields a valid request (AC-006)
 *   OLR-E2E-005  DeepSeek (OpenAI-compatible) `finish_reason: length` mid tool call: same recovery (AC-011, AC-010)
 *   OLR-E2E-006  Refusal stop mid tool call → LLM_RESPONSE_REFUSED, no tool, no recovery; next message valid (AC-004)
 *   OLR-E2E-007  `model_context_window_exceeded` stop on a conversation near the context window (Settings context override
 *                just above the observed prompt, run `max_tokens` 1024) is a size refusal (autobyteus-90 REQ-003): the
 *                stopped tool call never runs, a hard-cap compaction runs in the same turn, the request is sent again once
 *                on the compacted context, the provider accepts it and the turn finishes the task; the next message is valid
 *   OLR-E2E-008  Stream ends without `message_stop` after a tool_use start → fails and rolls back; next message valid
 *                (AC-007)
 *   OLR-E2E-009b DeepSeek (OpenAI-compatible) tool call whose arguments are not JSON → the tool does not run; the next
 *                request carries the "malformed … Please retry." tool result and the provider accepts it; the turn
 *                continues (AC-012). Chat-completions `arguments` are model-generated with no documented server
 *                validation, so this is where malformed calls occur. Anthropic is not covered: without
 *                `eager_input_streaming` (not sent by AutoByteus) the API buffers and validates tool input before
 *                streaming it, so a completed `tool_use` with invalid JSON is not a supported scenario (Anthropic
 *                fine-grained tool streaming docs). If a later ticket enables eager input streaming, add an Anthropic case.
 *   OLR-E2E-011  Opus, `max_tokens: 400`: a write_file response cut mid tool call (whichever attempt it is) ends its segment as
 *                "Discarded", never executes, and is absent from the next request, which names the tool and the limit (AC-003)
 *   OLR-E2E-012  OpenAI (Responses) and Gemini: the 100-line write_file request under `max_tokens: 1200` (reasoning/thinking
 *                low), asked for in one call, is cut: the note matching the cut (tool call / kept text / nothing kept),
 *                discarded segments never execute, no cut call in history; the turn recovers or ends exhausted after 3
 *                attempts (AC-011). With the one-call instruction OpenAI keeps retrying one call and ends exhausted; without
 *                it, OpenAI and Gemini both recovered to 100/100 lines (ticket evidence `olr-popular2`).
 *   OLR-E2E-013  OpenAI and Gemini: a text-only cut keeps the partial text and resumes; reload shows only assistant
 *                parts after the request and no note (AC-005, AC-011)
 *   OLR-E2E-010  A small run output limit no longer cuts the compaction summary (DeepSeek, run `max_tokens` 96): every
 *                summary request on the agent's own model carries the raised, fitted limit of REQ-009/SR-010
 *                (L_eff = max(R, min(L, room)), L = max(R, min(16384, model max, floor(context / 4))); here the room is far
 *                above L, so exactly L), the first is the cached request (DeepSeek catalog mode, REQ-002), compaction
 *                completes, the agent's own requests keep `max_tokens` 96, and the agent recalls a fact from before
 *                compaction (AC-011, REQ-009). The length-cut rejection itself (AR-004) and the boundary rows of the
 *                fitted limit are unit-proven; a live cut would need an input within a few hundred tokens of the context.
 * OLR-E2E-006..008 and 009b use a one-shot rewrite of the REAL provider response text (the request still goes to the
 * provider) to produce stream shapes that real use produces but that cannot be requested on demand: a refusal or
 * context-window stop (Anthropic `stop_reason`; the context-window stop on a conversation that Settings puts near the
 * window, as a real stop needs), a network cut before `message_stop`, and DeepSeek tool-call arguments that are not JSON.
 *
 * Gate and environment: as `autobyteus-native-output-limit-live.e2e.test.ts` (RUN_NATIVE_OUTPUT_LIMIT_E2E=1, keys in
 * the test vault selected by AUTOBYTEUS_TEST_VAULT, clean `env -i`). OLR-E2E-007 and OLR-E2E-010 set two server settings (context override, trigger ratio) through
 * `updateServerSetting` and resets them to high values afterwards (predefined settings cannot be deleted). Cost: small (≤ ~25 short Opus calls, a few DeepSeek calls).
 */
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, type TestContext } from "vitest";
import {
  MAX_OUTPUT_LIMIT_RECOVERIES,
  OUTPUT_LIMIT_DISCARDED_TOOL_CALL_ERROR,
} from "autobyteus-ts/agent/loop/output-limit-recovery.js";
import {
  frameDigest,
  NativeRuntimeLiveHarness,
  requestMessages,
  summaryRequestMode,
  type CapturedCall,
  type RunSession,
  type WsMessage,
} from "../../helpers/native-runtime-live-harness.js";
import { watchRecordedUsage } from "../../helpers/recorded-usage.js";
import { localImportSecretIdForAlias } from "../../../../src/secret-management/provisioning/local-import-credential-alias-registry.js";
import { requireLiveCapability } from "../../../../../test-support/test-vault/live-server-vault.js";

const ENABLED = process.env.RUN_NATIVE_OUTPUT_LIMIT_E2E === "1";
const describeLive = ENABLED ? describe : describe.skip;
/** Skips the case with its reason when the live vault lacks the key the importer alias names (never a pass). */
const requireKey = (context: TestContext, alias: string) =>
  requireLiveCapability(context, String(localImportSecretIdForAlias(alias)));
const STEP_TIMEOUT_MS = Number(process.env.OUTPUT_LIMIT_E2E_STEP_TIMEOUT_MS || 1_200_000);
const EVIDENCE_DIR = process.env.OUTPUT_LIMIT_E2E_EVIDENCE_DIR?.trim() || null;
const ANTHROPIC_MODEL = process.env.OUTPUT_LIMIT_E2E_ANTHROPIC_MODEL?.trim() || "claude-opus-5-5";
const DEEPSEEK_MODEL = process.env.OUTPUT_LIMIT_E2E_DEEPSEEK_MODEL?.trim() || "deepseek-v4-flash";
const CURRENT_MESSAGE_CONNECTOR = "The user's current message is:";
/** Commonly used providers beyond Anthropic/DeepSeek; reasoning/thinking kept low so a small limit reaches visible output. */
const POPULAR_PROVIDERS = [
  { providerId: "OPENAI", keyAlias: "OPENAI_API_KEY", model: process.env.OUTPUT_LIMIT_E2E_OPENAI_MODEL?.trim() || "gpt-5.4-mini",
    extraParams: { reasoning_effort: "low" }, geminiMode: null },
  { providerId: "GEMINI", keyAlias: "VERTEX_AI_API_KEY", model: process.env.OUTPUT_LIMIT_E2E_GEMINI_MODEL?.trim() || "gemini-3.8-flash",
    extraParams: { thinking_level: "low" }, geminiMode: "VERTEX_EXPRESS" },
] as const;
/** Provider stop signals that mean "hit the output limit" (Anthropic, OpenAI-compatible, OpenAI Responses, Gemini). */
const OUTPUT_LIMIT_SIGNALS = ["max_tokens", "length", "max_output_tokens", "MAX_TOKENS"];
const isOutputLimited = (call: CapturedCall) => call.stopSignals.some((signal) => OUTPUT_LIMIT_SIGNALS.includes(signal));
type RecoveryVariant = "tool_call" | "kept_text" | "nothing_kept";
/** The note variant the product must choose, decided from what the cut response actually streamed. */
const expectedVariant = (cut: CapturedCall): RecoveryVariant =>
  cut.responseHasToolCall ? "tool_call" : cut.responseHasVisibleText ? "kept_text" : "nothing_kept";
const LINES_FILE = "sea-lines.md";
const linesRequest = (lines: number) => [
  `Create the file ${LINES_FILE} with exactly ${lines} lines.`,
  `Line N (for every N from 1 to ${lines}) is "Line N: " followed by one different sentence of 12 to 16 words about the sea.`,
  "Write every line in full.",
].join(" ");
/** First-call cut with room to recover: one 100-line write (~2,000 tokens) exceeds 1,200, a 40-line piece fits. */
const RECOVERABLE_LIMIT = 1200;
const RECOVERABLE_LINES = 100;
const PONG = "Reply with the single word pong.";

const has = (frames: WsMessage[], predicate: (frame: WsMessage) => boolean) => frames.some(predicate);
const discardedSegments = (frames: WsMessage[]) => frames.filter((frame) =>
  frame.type === "SEGMENT_END" && frame.payload.failed === true && String(frame.payload.error ?? "").startsWith(OUTPUT_LIMIT_DISCARDED_TOOL_CALL_ERROR.slice(0, 20)));
const toolStarts = (frames: WsMessage[]) => frames.filter((frame) => frame.type === "TOOL_EXECUTION_STARTED");
const userMessages = (call: CapturedCall) => requestMessages(call.body).filter((message) => message.role === "user");
const noteMessages = (call: CapturedCall) => requestMessages(call.body).filter((message) => message.text.includes("System note:"));
const assistantToolUses = (call: CapturedCall) => requestMessages(call.body)
  .filter((message) => message.role === "assistant").reduce((sum, message) => sum + message.toolUses, 0);
const projectionText = (conversation: unknown[]) => JSON.stringify(conversation);

describeLive("AutoByteus native runtime output-limit recovery (live)", () => {
  const harness = new NativeRuntimeLiveHarness({ evidenceDir: EVIDENCE_DIR, stepTimeoutMs: STEP_TIMEOUT_MS, tempPrefix: "output-limit-recovery-e2e" });
  const recordedUsage = watchRecordedUsage();
  /** The `llm_call_id` of each TOKEN_USAGE_UPDATED in the run's first turn: one per LLM call. */
  const usageCallIds = (runId: string, frames: WsMessage[]) =>
    recordedUsage.withFrames(runId, frames).map(({ usage }) => usage.llm_call_id ?? "");
  let chatDefinitionId = "";
  let writerDefinitionId = "";
  let readerWriterDefinitionId = "";
  const writerInstructions = [
    "You are a file-writing agent working in the workspace with tools.",
    "Use write_file to create a file and edit_file to change or extend an existing one.",
    "When a task is finished, reply with the single word done.",
  ].join("\n");

  beforeAll(async () => {
    await harness.start();
    chatDefinitionId = await harness.createDefinition("output-limit-recovery-chat", "You are a helpful assistant. Answer the user's request directly.", []);
    writerDefinitionId = await harness.createDefinition("output-limit-recovery-writer", writerInstructions, ["write_file", "edit_file"]);
    readerWriterDefinitionId = await harness.createDefinition("output-limit-recovery-reader-writer", writerInstructions, ["read_file", "write_file", "edit_file"]);
  }, 300_000);

  afterEach(async (context) => { await harness.finishCase(context); });
  afterAll(async () => { recordedUsage.stop(); await harness.stop(); }, 180_000);

  const anthropicModel = () => harness.catalogModel("ANTHROPIC", ANTHROPIC_MODEL);
  const fileLines = async (session: RunSession, name: string) => {
    const file = path.join(session.workspaceRootPath, name);
    if (!await stat(file).catch(() => null)) return null;
    return (await readFile(file, "utf-8")).split("\n").filter((line) => line.trim());
  };
  /**
   * Asserts the recovery request after `cut` carries the right hidden note. The note is found by content: on a first-call
   * cut (or consecutive notes) the product merges it into the preceding user message ("The user's current message is:",
   * CND-102), so its position is not fixed. Returns the variant exercised, for the evidence.
   */
  const assertRecoveryNote = (cut: CapturedCall, recovery: CapturedCall, limit: number, toolName = "write_file"): RecoveryVariant => {
    const variant = expectedVariant(cut);
    const conversation = requestMessages(recovery.body).filter((message) => message.role !== "system" && message.role !== "reasoning");
    const noteIndex = conversation.map((message) => message.text.includes("System note:")).lastIndexOf(true);
    expect(noteIndex, "the recovery request carries the hidden note").toBeGreaterThanOrEqual(0);
    expect(noteIndex, "the note is in the last message").toBe(conversation.length - 1);
    const note = conversation[noteIndex]!.text;
    const before = conversation[noteIndex - 1];
    if (variant === "tool_call") {
      expect(note).toContain(`hit the output limit of ${limit} tokens while generating a \`${toolName}\` tool call`);
    } else if (variant === "kept_text") {
      expect(note).toContain("Resume directly from where your previous message stopped");
      expect(before?.role, "the kept partial text precedes the note").toBe("assistant");
      expect(before!.text.length, "the partial text is kept").toBeGreaterThan(0);
    } else {
      expect(note).toContain(`hit the output limit of ${limit} tokens before producing any visible output`);
      expect(before === undefined || before.role !== "assistant" || before.toolUses > 0, "no kept assistant text before the note").toBe(true);
    }
    return variant;
  };

  /** The first recovery request after `cut` in the same phase. */
  const nextCall = (phaseCalls: CapturedCall[], cut: CapturedCall) => phaseCalls.find((call) => call.index > cut.index);

  it("OLR-E2E-001: a write_file cut on the turn's first call is discarded and the turn recovers with the hidden note", async (testContext) => {
    await requireKey(testContext, "ANTHROPIC_API_KEY");
    const model = await anthropicModel();
    const session = await harness.startRun(writerDefinitionId, model.modelIdentifier, { max_tokens: RECOVERABLE_LIMIT });
    const { error, frames } = await harness.runTurn(session, "OLR-001", linesRequest(RECOVERABLE_LINES));
    const phaseCalls = harness.callsOf("OLR-001");
    const cut = phaseCalls[0]!;
    const recovery = nextCall(phaseCalls, cut);
    const note = recovery ? noteMessages(recovery) : [];
    const lines = await fileLines(session, LINES_FILE);
    const projection = await harness.projection(session.runId);
    const callIds = usageCallIds(session.runId, frames);
    harness.recordCase("OLR-E2E-001", {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
      recoveryUserMessages: recovery ? userMessages(recovery).map((message) => message.text.slice(0, 1200)) : null,
      noteMergedWithCurrentMessageConnector: note.some((message) => message.text.includes(CURRENT_MESSAGE_CONNECTOR)),
      fileLineCount: lines?.length ?? null, firstLine: lines?.[0] ?? null, lastLine: lines?.at(-1) ?? null,
      projection, usageCallIds: callIds,
    });
    harness.assertAccepted(phaseCalls, "OLR-001");
    for (const call of phaseCalls) harness.assertLimit(call, "max_tokens", RECOVERABLE_LIMIT, "OLR-001");
    // The turn's FIRST response was cut. Opus may spend it on the write_file call or on adaptive thinking; either way
    // the hidden note follows the user's request directly (the CND-102 merge shape) and nothing of the cut is stored.
    expect(cut.stopSignals).toContain("max_tokens");
    expect(recovery, "the turn continued automatically").toBeTruthy();
    expect(note.length).toBeGreaterThanOrEqual(1);
    expect(note.at(-1)!.text).toContain(cut.responseHasToolCall
      ? `hit the output limit of ${RECOVERABLE_LIMIT} tokens while generating a \`write_file\` tool call`
      : `hit the output limit of ${RECOVERABLE_LIMIT} tokens before producing any visible output`);
    expect(assistantToolUses(recovery!), "no cut tool call in the recovery request").toBe(0);
    if (cut.responseHasToolCall) expect(discardedSegments(frames).length).toBeGreaterThanOrEqual(1);
    // Reload: no note and no discarded call in the conversation.
    expect(projectionText(projection)).not.toContain("System note:");
    expect(projectionText(projection)).not.toContain("Discarded:");
    // One usage record per LLM call, each with its own call id.
    expect(callIds.every(Boolean), `llm_call_ids ${JSON.stringify(callIds)}`).toBe(true);
    expect(new Set(callIds).size, `llm_call_ids ${JSON.stringify(callIds)}`).toBe(callIds.length);
    expect(callIds.length).toBe(phaseCalls.length);
    // CND-102 observation: the model continued the ORIGINAL request after the note.
    expect(lines, `${LINES_FILE} written after recovery`).not.toBeNull();
    expect(lines!.some((line) => line.startsWith("Line 1:")), "the written file is the requested file").toBe(true);
    expect(error, `ERROR frame: ${JSON.stringify(error?.payload)}`).toBeNull();
    expect(lines!.filter((line) => /^Line \d+:/.test(line)).length, "all requested lines, written in smaller pieces").toBe(RECOVERABLE_LINES);
    await harness.stopRun(session);
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-011: an Anthropic write_file cut mid tool call is discarded: segment failed, never executed, not in the next request", async (testContext) => {
    await requireKey(testContext, "ANTHROPIC_API_KEY");
    const model = await anthropicModel();
    const session = await harness.startRun(writerDefinitionId, model.modelIdentifier, { max_tokens: 400 });
    const { error, frames } = await harness.runTurn(session, "OLR-011", linesRequest(40));
    const phaseCalls = harness.callsOf("OLR-011");
    const cut = phaseCalls.find((call) => call.stopSignals.includes("max_tokens") && call.responseHasToolCall);
    const recovery = cut ? nextCall(phaseCalls, cut) : undefined;
    const discardedIds = discardedSegments(frames).map((frame) => String(frame.payload.id));
    const executedIds = frames.filter((frame) => frame.type.startsWith("TOOL_EXECUTION_"))
      .map((frame) => String(frame.payload.invocation_id ?? frame.payload.id ?? ""));
    harness.recordCase("OLR-E2E-011", {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
      discardedIds, executedIds,
      recoveryTail: recovery ? requestMessages(recovery.body).slice(-2).map((message) => ({ ...message, text: message.text.slice(0, 600) })) : null,
    });
    harness.assertAccepted(phaseCalls, "OLR-011");
    expect(cut, "a response cut by max_tokens while generating a tool call (4 attempts at 400 tokens)").toBeTruthy();
    expect(discardedIds.length, "the cut tool segment ends as discarded").toBeGreaterThanOrEqual(1);
    for (const id of discardedIds) expect(executedIds, `discarded call ${id} never executes`).not.toContain(id);
    expect(recovery, "the turn continued automatically").toBeTruthy();
    expect(noteMessages(recovery!).at(-1)!.text).toContain("hit the output limit of 400 tokens while generating a `write_file` tool call; the call was discarded and not executed");
    expect(assistantToolUses(recovery!), "the cut call is not in the next request")
      .toBe(phaseCalls.filter((call) => call.index < cut!.index && call.stopSignals.includes("tool_use")).length);
    expect(error === null || error.payload.code === "LLM_OUTPUT_LIMIT_EXHAUSTED", `ERROR frame: ${JSON.stringify(error?.payload)}`).toBe(true);
    await harness.stopRun(session);
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-002: a write_file cut after a tool result recovers with a note that is not merged as the user's current message", async (testContext) => {
    await requireKey(testContext, "ANTHROPIC_API_KEY");
    const model = await anthropicModel();
    const workspace = await harness.makeWorkspace({ "seed.txt": "Topic: the sea. Tone: calm. Each line names a different sea creature or coastal feature.\n" });
    const session = await harness.startRun(readerWriterDefinitionId, model.modelIdentifier, { max_tokens: RECOVERABLE_LIMIT }, workspace);
    const { error, frames } = await harness.runTurn(session, "OLR-002",
      `First read seed.txt with read_file. Then, following its topic and tone: ${linesRequest(RECOVERABLE_LINES)}`);
    const phaseCalls = harness.callsOf("OLR-002");
    // The first cut after the read_file result (the stuck-run shape).
    const cut = phaseCalls.find((call) => call.index > phaseCalls[0]!.index && call.stopSignals.includes("max_tokens"));
    const recovery = cut ? nextCall(phaseCalls, cut) : undefined;
    const note = recovery ? noteMessages(recovery) : [];
    harness.recordCase("OLR-E2E-002", {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
      recoveryMessages: recovery ? requestMessages(recovery.body).slice(-3).map((message) => ({ ...message, text: message.text.slice(0, 1200) })) : null,
      fileLineCount: (await fileLines(session, LINES_FILE))?.length ?? null,
    });
    harness.assertAccepted(phaseCalls, "OLR-002");
    expect(error === null || error.payload.code === "LLM_OUTPUT_LIMIT_EXHAUSTED", `ERROR frame: ${JSON.stringify(error?.payload)}`).toBe(true);
    expect(phaseCalls[0]!.stopSignals, "the first call is the read_file step").toContain("tool_use");
    expect(cut, "a response after the tool result was cut").toBeTruthy();
    // The note follows the tool result as its own message, not merged under "The user's current message is:".
    const tail = requestMessages(recovery!.body).slice(-2);
    expect(tail[0]!.toolResults.length, "the tool result precedes the note").toBeGreaterThan(0);
    expect(tail[1]!.text.startsWith("System note:"), "the note is the last message").toBe(true);
    expect(tail[1]!.text).not.toContain(CURRENT_MESSAGE_CONNECTOR);
    expect(assistantToolUses(recovery!), "only executed tool calls are in history")
      .toBe(phaseCalls.filter((call) => call.index < cut!.index && call.stopSignals.includes("tool_use")).length);
    await harness.stopRun(session);
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-003: a text-only cut keeps the partial text, resumes with the hidden note, and shows two assistant parts live and after reload", async (testContext) => {
    await requireKey(testContext, "ANTHROPIC_API_KEY");
    const model = await anthropicModel();
    const session = await harness.startRun(chatDefinitionId, model.modelIdentifier, { max_tokens: 300 });
    const { error, frames } = await harness.runTurn(session, "OLR-003",
      "Write an essay of about 330 words on the history of lighthouses. Plain paragraphs only: no title, headings or lists.");
    const phaseCalls = harness.callsOf("OLR-003");
    const cut = phaseCalls[0]!;
    const recovery = nextCall(phaseCalls, cut);
    const projection = await harness.projection(session.runId);
    const recoveryMessages = recovery ? requestMessages(recovery.body) : [];
    harness.recordCase("OLR-E2E-003", {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
      recoveryMessages: recoveryMessages.map((message) => ({ ...message, text: message.text.slice(0, 600) })), projection,
    });
    expect(error, `ERROR frame: ${JSON.stringify(error?.payload)}`).toBeNull();
    harness.assertAccepted(phaseCalls, "OLR-003");
    expect(cut.stopSignals).toContain("max_tokens");
    expect(cut.responseHasToolCall).toBe(false);
    expect(recovery, "the turn continued automatically").toBeTruthy();
    // user → assistant (kept partial text) → hidden resume note.
    const tail = recoveryMessages.slice(-2);
    expect(tail[0]!.role).toBe("assistant");
    expect(tail[0]!.text.length, "the partial text is kept").toBeGreaterThan(200);
    expect(tail[1]!.role).toBe("user");
    expect(tail[1]!.text).toContain("Resume directly from where your previous message stopped");
    // Live: one text segment per response part. Reload: the parts are consecutive assistant messages after the user's.
    const textSegments = frames.filter((frame) => frame.type === "SEGMENT_START" && frame.payload.segment_type === "text");
    expect(textSegments.length).toBe(phaseCalls.length);
    const entries = projection as Array<{ kind?: string; role?: string; content?: string }>;
    const userIndex = entries.findIndex((entry) => entry.role === "user");
    const assistantParts = entries.slice(userIndex + 1);
    expect(assistantParts.length, "one reloaded assistant message per response part").toBe(phaseCalls.length);
    expect(assistantParts.every((entry) => entry.role === "assistant")).toBe(true);
    expect(assistantParts[0]!.content).toBe(tail[0]!.text);
    expect(projectionText(projection)).not.toContain("System note:");
    await harness.stopRun(session);
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-004: four cut responses in a row end the turn with LLM_OUTPUT_LIMIT_EXHAUSTED after 3 recoveries; the next message is valid", async (testContext) => {
    await requireKey(testContext, "ANTHROPIC_API_KEY");
    const model = await anthropicModel();
    const session = await harness.startRun(chatDefinitionId, model.modelIdentifier, { max_tokens: 20 });
    const { error, frames } = await harness.runTurn(session, "OLR-004", "Write a 300-word paragraph about the history of lighthouses.");
    const phaseCalls = harness.callsOf("OLR-004");
    const callIds = usageCallIds(session.runId, frames);
    const followUp = await harness.runTurn(session, "OLR-004-next", "Reply with only the word ok.");
    const followUpCalls = harness.callsOf("OLR-004-next");
    harness.recordCase("OLR-E2E-004", {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames), usageCallIds: callIds,
      followUpError: followUp.error?.payload ?? null, followUpCalls: followUpCalls.map((call) => harness.summarize(call)),
      followUpMessages: followUpCalls[0] ? requestMessages(followUpCalls[0].body).map((message) => ({ ...message, text: message.text.slice(0, 300) })) : null,
    });
    harness.assertAccepted(phaseCalls, "OLR-004");
    expect(phaseCalls.length, "1 call + 3 recoveries").toBe(MAX_OUTPUT_LIMIT_RECOVERIES + 1);
    for (const call of phaseCalls) expect(call.stopSignals).toContain("max_tokens");
    expect(error?.payload.code).toBe("LLM_OUTPUT_LIMIT_EXHAUSTED");
    expect(String(error?.payload.message)).toContain("output limit of 20 tokens");
    expect(callIds.length).toBe(phaseCalls.length);
    expect(callIds.every(Boolean)).toBe(true);
    expect(new Set(callIds).size, `llm_call_ids ${JSON.stringify(callIds)}`).toBe(callIds.length);
    // The next user message produces a valid request that the provider accepts.
    harness.assertAccepted(followUpCalls, "OLR-004-next");
    expect(userMessages(followUpCalls[0]!).at(-1)!.text).toContain("Reply with only the word ok.");
    expect(assistantToolUses(followUpCalls[0]!)).toBe(0);
    await harness.stopRun(session);
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-005: DeepSeek finish_reason length mid tool call is discarded and recovered the same way", async (testContext) => {
    await requireKey(testContext, "DEEPSEEK_API_KEY");
    const model = await harness.catalogModel("DEEPSEEK", DEEPSEEK_MODEL);
    const session = await harness.startRun(writerDefinitionId, model.modelIdentifier, { max_tokens: 150, extra_params: { thinking_type: "disabled" } });
    const { error, frames } = await harness.runTurn(session, "OLR-005", linesRequest(40));
    const phaseCalls = harness.callsOf("OLR-005");
    const cut = phaseCalls.find((call) => call.stopSignals.includes("length") && call.responseHasToolCall);
    const recovery = cut ? nextCall(phaseCalls, cut) : undefined;
    const note = recovery ? noteMessages(recovery) : [];
    harness.recordCase("OLR-E2E-005", {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
      recoveryTail: recovery ? requestMessages(recovery.body).slice(-3).map((message) => ({ ...message, text: message.text.slice(0, 800) })) : null,
      fileLineCount: (await fileLines(session, LINES_FILE))?.length ?? null,
    });
    harness.assertAccepted(phaseCalls, "OLR-005");
    expect(cut, "a response cut by `length` while generating a tool call").toBeTruthy();
    expect(discardedSegments(frames).length).toBeGreaterThanOrEqual(1);
    expect(recovery, "the turn continued automatically").toBeTruthy();
    expect(note.at(-1)?.text).toContain("hit the output limit of 150 tokens while generating a `write_file` tool call");
    expect(assistantToolUses(recovery!)).toBe(phaseCalls.filter((call) => call.index < cut!.index && call.responseHasToolCall && !call.stopSignals.includes("length")).length);
    expect(error === null || error.payload.code === "LLM_OUTPUT_LIMIT_EXHAUSTED", `ERROR frame: ${JSON.stringify(error?.payload)}`).toBe(true);
    await harness.stopRun(session);
  }, STEP_TIMEOUT_MS);

  for (const provider of POPULAR_PROVIDERS) {
    const popularModel = async () => {
      if (provider.geminiMode) {
        await harness.gql("mutation($mode: GeminiSetupMode!) { useGeminiMode(mode: $mode) { setup { activeMode } } }", { mode: provider.geminiMode });
      }
      return harness.catalogModel(provider.providerId, provider.model);
    };

    it(`OLR-E2E-012 (${provider.providerId}): an output-limited write_file response is recovered (or, after 3 attempts, exhausted) the same way (AC-011)`, async (testContext) => {
      await requireKey(testContext, provider.keyAlias);
      const model = await popularModel();
      const casePhase = `OLR-012-${provider.providerId}`;
      const session = await harness.startRun(writerDefinitionId, model.modelIdentifier, { max_tokens: RECOVERABLE_LIMIT, extra_params: provider.extraParams });
      // Asking for one call makes the first attempt exceed the limit reliably (models otherwise sometimes split on their own).
      const { error, frames } = await harness.runTurn(session, casePhase, `${linesRequest(RECOVERABLE_LINES)} Write the whole file with one write_file call.`);
      const phaseCalls = harness.callsOf(casePhase);
      const cut = phaseCalls.find(isOutputLimited);
      const recovery = cut ? nextCall(phaseCalls, cut) : undefined;
      const discardedIds = discardedSegments(frames).map((frame) => String(frame.payload.id));
      const executedIds = frames.filter((frame) => frame.type.startsWith("TOOL_EXECUTION_"))
        .map((frame) => String(frame.payload.invocation_id ?? frame.payload.id ?? ""));
      const caseDetails = {
        model: model.modelIdentifier, error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)),
        frames: frameDigest(frames), discardedIds, executedIds,
        recoveryTail: recovery ? requestMessages(recovery.body).slice(-3).map((message) => ({ ...message, text: message.text.slice(0, 600) })) : null,
        fileLineCount: (await fileLines(session, LINES_FILE))?.length ?? null,
      };
      harness.recordCase(`OLR-E2E-012-${provider.providerId}`, caseDetails);
      harness.assertAccepted(phaseCalls, casePhase);
      expect(cut, `a response hit the ${RECOVERABLE_LIMIT}-token output limit`).toBeTruthy();
      expect(recovery, "the turn continued automatically").toBeTruthy();
      const variant = assertRecoveryNote(cut!, recovery!, RECOVERABLE_LIMIT);
      harness.recordCase(`OLR-E2E-012-${provider.providerId}`, { ...caseDetails, recoveryVariant: variant });
      if (variant === "tool_call") expect(discardedIds.length, "the cut tool segment ends as discarded").toBeGreaterThanOrEqual(1);
      for (const id of discardedIds) expect(executedIds, `discarded call ${id} never executes`).not.toContain(id);
      expect(assistantToolUses(recovery!), "only executed tool calls are in history")
        .toBe(phaseCalls.filter((call) => call.index < cut!.index && call.responseHasToolCall && !isOutputLimited(call)).length);
      // Ordinary tool errors the model then corrects (e.g. a relative path) are fine; no other LLM-level failure ends the turn.
      const llmErrors = frames.filter((frame) => frame.type === "ERROR" && String(frame.payload.code ?? "").startsWith("LLM_")
        && frame.payload.code !== "LLM_OUTPUT_LIMIT_EXHAUSTED");
      expect(llmErrors, JSON.stringify(llmErrors.map((frame) => frame.payload))).toHaveLength(0);
      expect(has(frames, (frame) => frame.type === "TURN_COMPLETED")).toBe(true);
      await harness.stopRun(session);
    }, STEP_TIMEOUT_MS);

    it(`OLR-E2E-013 (${provider.providerId}): a text-only cut keeps the partial text and resumes; parts are consecutive after reload (AC-005, AC-011)`, async (testContext) => {
      await requireKey(testContext, provider.keyAlias);
      const model = await popularModel();
      const casePhase = `OLR-013-${provider.providerId}`;
      const session = await harness.startRun(chatDefinitionId, model.modelIdentifier, { max_tokens: 300, extra_params: provider.extraParams });
      const { error, frames } = await harness.runTurn(session, casePhase,
        "Write an essay of about 330 words on the history of lighthouses. Plain paragraphs only: no title, headings or lists.");
      const phaseCalls = harness.callsOf(casePhase);
      const cut = phaseCalls[0]!;
      const recovery = nextCall(phaseCalls, cut);
      const projection = await harness.projection(session.runId);
      const recoveryMessages = recovery ? requestMessages(recovery.body).filter((message) => message.role !== "reasoning") : [];
      const caseDetails = {
        model: model.modelIdentifier, error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
        recoveryMessages: recoveryMessages.map((message) => ({ ...message, text: message.text.slice(0, 600) })), projection,
      };
      harness.recordCase(`OLR-E2E-013-${provider.providerId}`, caseDetails);
      harness.assertAccepted(phaseCalls, casePhase);
      expect(isOutputLimited(cut), `first response stop signals ${JSON.stringify(cut.stopSignals)}`).toBe(true);
      expect(cut.responseHasToolCall).toBe(false);
      expect(recovery, "the turn continued automatically").toBeTruthy();
      // Visible text → kept + "Resume directly"; reasoning only → nothing kept + "answer again" (note found by content).
      const variant = assertRecoveryNote(cut, recovery!, 300);
      harness.recordCase(`OLR-E2E-013-${provider.providerId}`, { ...caseDetails, recoveryVariant: variant });
      const entries = projection as Array<{ role?: string; content?: string }>;
      const userIndex = entries.findIndex((entry) => entry.role === "user");
      expect(entries.slice(userIndex + 1).every((entry) => entry.role === "assistant"), "reload: only assistant parts after the request").toBe(true);
      expect(projectionText(projection)).not.toContain("System note:");
      expect(error === null || error.payload.code === "LLM_OUTPUT_LIMIT_EXHAUSTED", `ERROR frame: ${JSON.stringify(error?.payload)}`).toBe(true);
      await harness.stopRun(session);
    }, STEP_TIMEOUT_MS);
  }

  const rewriteStopReason = (from: string, to: string) => (text: string) =>
    text.replace(`"stop_reason":"${from}"`, `"stop_reason":"${to}"`);

  const runRejectedStop = async (caseId: string, stopReason: string, expectedCode: string) => {
    const model = await anthropicModel();
    const session = await harness.startRun(writerDefinitionId, model.modelIdentifier, null);
    harness.rewriteNextResponse(rewriteStopReason("tool_use", stopReason));
    const { error, frames } = await harness.runTurn(session, caseId, "Create hello.txt with write_file containing exactly the text: hello");
    const phaseCalls = harness.callsOf(caseId);
    const next = await harness.runTurn(session, `${caseId}-next`, PONG);
    const nextCalls = harness.callsOf(`${caseId}-next`);
    harness.recordCase(caseId, {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
      nextError: next.error?.payload ?? null, nextMessages: nextCalls[0] ? requestMessages(nextCalls[0].body).map((message) => ({ ...message, text: message.text.slice(0, 300) })) : null,
    });
    expect(phaseCalls.length, "one call, no recovery").toBe(1);
    expect(phaseCalls[0]!.rewritten, "the stop reason was rewritten").toBe(true);
    expect(error?.payload.code).toBe(expectedCode);
    expect(String(error?.payload.message)).toContain(stopReason);
    expect(toolStarts(frames)).toHaveLength(0);
    expect(await stat(path.join(session.workspaceRootPath, "hello.txt")).catch(() => null), "no tool ran").toBeNull();
    expect(noteMessages(phaseCalls[0]!)).toHaveLength(0);
    expect(next.error, `next ERROR: ${JSON.stringify(next.error?.payload)}`).toBeNull();
    harness.assertAccepted(nextCalls, `${caseId}-next`);
    expect(assistantToolUses(nextCalls[0]!), "the refused tool call is not in history").toBe(0);
    await harness.stopRun(session);
  };

  it("OLR-E2E-006: a refusal stop mid tool call fails clearly with no tool and no recovery; the next message is valid", async (testContext) => {
    await requireKey(testContext, "ANTHROPIC_API_KEY");
    await runRejectedStop("OLR-E2E-006", "refusal", "LLM_RESPONSE_REFUSED");
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-007: a model_context_window_exceeded stop near the context window compacts the conversation in the turn and sends the request again once; the turn finishes", async (testContext) => {
    await requireKey(testContext, "ANTHROPIC_API_KEY");
    const caseId = "OLR-E2E-007";
    const RUN_LIMIT = 1024;
    const model = await anthropicModel();
    const setSettings = async (values: Record<string, string>) => { for (const [key, value] of Object.entries(values)) await harness.updateServerSetting(key, value); };
    const high = { AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE: "1000000", AUTOBYTEUS_COMPACTION_TRIGGER_RATIO: "0.95" };
    try {
      await setSettings(high);
      const session = await harness.startRun(writerDefinitionId, model.modelIdentifier, { max_tokens: RUN_LIMIT });
      // A long conversation: four turns of warehouse notes (about 5,000 tokens each).
      const notes = (from: number) => Array.from({ length: 150 }, (_, index) =>
        `Note ${from + index}: warehouse bin ${from + index} holds ${(from + index) * 7} units of part P-${1000 + from + index}.`).join("\n");
      for (const [index, from] of [1, 151, 301, 451].entries()) {
        const turn = await harness.runTurn(session, `${caseId}-T${index + 1}`, `${notes(from)}\n\nKeep these warehouse notes for later. Reply with only the word ok.`);
        expect(turn.error, JSON.stringify(turn.error?.payload)).toBeNull();
      }
      const observed = harness.callsOf(`${caseId}-T4`).filter((call) => call.usage).at(-1)!.usage!.inputTotal;
      // The conversation is near the window: the window (Settings override) holds the run's output limit, the safety
      // margin and an input budget of 1.15 times the observed prompt, so the next request stays under the trigger
      // (0.95 of the budget) and the provider's context-window stop is what the turn meets.
      const settings = { AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE: String(Math.ceil(1.15 * observed) + RUN_LIMIT + 256), AUTOBYTEUS_COMPACTION_TRIGGER_RATIO: "0.95" };
      await setSettings(settings);
      harness.rewriteNextResponse(rewriteStopReason("tool_use", "model_context_window_exceeded"));
      const { error, frames } = await harness.runTurn(session, caseId, "Create hello.txt with write_file containing exactly the text: hello");
      const phaseCalls = harness.callsOf(caseId);
      const stopped = phaseCalls[0]!;
      const summaryCalls = phaseCalls.filter((call) => summaryRequestMode(call.body) !== null);
      const agentCalls = phaseCalls.filter((call) => summaryRequestMode(call.body) === null);
      const resend = agentCalls.find((call) => call.index > stopped.index);
      const statuses = frames.filter((frame) => frame.type === "COMPACTION_STATUS");
      const order = (type: string, predicate: (frame: WsMessage) => boolean = () => true) => frames.findIndex((frame) => frame.type === type && predicate(frame));
      const fileText = await readFile(path.join(session.workspaceRootPath, "hello.txt"), "utf-8").catch(() => null);
      const next = await harness.runTurn(session, `${caseId}-next`, PONG);
      harness.recordCase(caseId, {
        observedPrompt: observed, settings, runLimit: RUN_LIMIT, error: error?.payload ?? null,
        calls: phaseCalls.map((call) => ({ ...harness.summarize(call), summaryMode: summaryRequestMode(call.body) })),
        frames: frameDigest(frames), compactionFrames: statuses.map((frame) => frame.payload), fileText,
        resendMessages: resend ? requestMessages(resend.body).map((message) => ({ ...message, text: message.text.slice(0, 300) })) : null,
        nextError: next.error?.payload ?? null,
      });
      expect(stopped.rewritten, "the provider's response was rewritten to the context-window stop").toBe(true);
      expect(error, `ERROR: ${JSON.stringify(error?.payload)}`).toBeNull();
      // The size refusal requests a compaction in this turn; it runs and completes before the request is sent again.
      expect(statuses.map((frame) => frame.payload.phase)).toEqual(["requested", "started", "completed"]);
      expect(summaryCalls.length, "a summary request was sent").toBeGreaterThan(0);
      expect(summaryCalls[0]!.index, "after the stopped request").toBeGreaterThan(stopped.index);
      harness.assertAccepted(summaryCalls.slice(-1), "the accepted summary request");
      // Sent again once: the next agent request follows the compaction and is accepted on the compacted context.
      expect(resend, "the request was sent again").toBeDefined();
      expect(resend!.index, "the resend follows the summary").toBeGreaterThan(summaryCalls.at(-1)!.index);
      harness.assertAccepted(agentCalls.slice(1), "agent requests after the stop");
      expect(JSON.stringify(resend!.body), "the resend carries the summary").toContain("## Task and constraints");
      expect(requestMessages(resend!.body).some((message) => message.role === "user" && message.text.includes("Create hello.txt")), "and the current request").toBe(true);
      expect(resend!.usage!.inputTotal, "the resend is much smaller than the stopped request").toBeLessThan(stopped.usage!.inputTotal / 2);
      // The stopped response's tool call never ran; the task was done after the resend.
      expect(toolStarts(frames).length, "one tool call ran (from the resend)").toBeGreaterThanOrEqual(1);
      expect(order("TOOL_EXECUTION_STARTED"), "no tool ran before the compaction completed")
        .toBeGreaterThan(order("COMPACTION_STATUS", (frame) => frame.payload.phase === "completed"));
      expect(fileText?.trim()).toBe("hello");
      expect(has(frames, (frame) => frame.type === "TURN_COMPLETED")).toBe(true);
      expect(next.error, `next ERROR: ${JSON.stringify(next.error?.payload)}`).toBeNull();
      harness.assertAccepted(harness.callsOf(`${caseId}-next`), `${caseId}-next`);
      await harness.stopRun(session);
    } finally {
      await setSettings(high).catch(() => undefined);
    }
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-008: a stream that ends without message_stop after a tool_use start fails and rolls back; the next message is valid", async (testContext) => {
    await requireKey(testContext, "ANTHROPIC_API_KEY");
    const model = await anthropicModel();
    const session = await harness.startRun(writerDefinitionId, model.modelIdentifier, null);
    harness.rewriteNextResponse((text) => text.replace(/event: message_stop\r?\ndata: [^\n]*\r?\n(\r?\n)?/, ""));
    const { error, frames } = await harness.runTurn(session, "OLR-008", "Create hello.txt with write_file containing exactly the text: hello");
    const phaseCalls = harness.callsOf("OLR-008");
    const next = await harness.runTurn(session, "OLR-008-next", PONG);
    const nextCalls = harness.callsOf("OLR-008-next");
    harness.recordCase("OLR-E2E-008", {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
      nextError: next.error?.payload ?? null, nextMessages: nextCalls[0] ? requestMessages(nextCalls[0].body).map((message) => ({ ...message, text: message.text.slice(0, 300) })) : null,
    });
    expect(phaseCalls).toHaveLength(1);
    expect(phaseCalls[0]!.rewritten, "message_stop was removed").toBe(true);
    expect(phaseCalls[0]!.responseHasToolCall).toBe(true);
    expect(error, "the turn failed").not.toBeNull();
    expect(toolStarts(frames)).toHaveLength(0);
    expect(await stat(path.join(session.workspaceRootPath, "hello.txt")).catch(() => null)).toBeNull();
    expect(next.error, `next ERROR: ${JSON.stringify(next.error?.payload)}`).toBeNull();
    harness.assertAccepted(nextCalls, "OLR-008-next");
    expect(assistantToolUses(nextCalls[0]!), "the broken response is rolled back").toBe(0);
    await harness.stopRun(session);
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-009b: DeepSeek tool call with malformed arguments does not run; the model gets the retry error and the turn continues", async (testContext) => {
    await requireKey(testContext, "DEEPSEEK_API_KEY");
    const model = await harness.catalogModel("DEEPSEEK", DEEPSEEK_MODEL);
    const session = await harness.startRun(writerDefinitionId, model.modelIdentifier, { extra_params: { thinking_type: "disabled" } });
    harness.rewriteNextResponse((text) => text.replace('"arguments":"', '"arguments":"@@'));
    const { error, frames } = await harness.runTurn(session, "OLR-009b", "Create hello.txt with write_file containing exactly the text: hello");
    const phaseCalls = harness.callsOf("OLR-009b");
    const retry = phaseCalls[1];
    const toolResults = retry ? requestMessages(retry.body).flatMap((message) => message.toolResults) : [];
    const content = await readFile(path.join(session.workspaceRootPath, "hello.txt"), "utf-8").catch(() => null);
    harness.recordCase("OLR-E2E-009b", {
      error: error?.payload ?? null, calls: phaseCalls.map((call) => harness.summarize(call)), frames: frameDigest(frames),
      retryToolResults: toolResults.map((result) => result.slice(0, 400)), fileContent: content,
    });
    expect(phaseCalls[0]!.rewritten, "the tool arguments were corrupted").toBe(true);
    harness.assertAccepted(phaseCalls, "OLR-009b");
    expect(retry, "the turn continued").toBeTruthy();
    expect(toolResults.some((result) => result.includes("malformed") && result.includes("Please retry")), "malformed-call tool result").toBe(true);
    // Ordinary tool errors on the model's retries are fine; no LLM-level failure ends the turn.
    const llmErrors = frames.filter((frame) => frame.type === "ERROR" && String(frame.payload.code ?? "").startsWith("LLM_"));
    expect(llmErrors, JSON.stringify(llmErrors.map((frame) => frame.payload))).toHaveLength(0);
    expect(has(frames, (frame) => frame.type === "TURN_COMPLETED")).toBe(true);
    expect(content?.trim()).toBe("hello");
    await harness.stopRun(session);
  }, STEP_TIMEOUT_MS);

  it("OLR-E2E-010: a small run output limit does not cut the summary: summary requests carry the fitted raised limit and compaction completes", async (testContext) => {
    await requireKey(testContext, "DEEPSEEK_API_KEY");
    const model = await harness.catalogModel("DEEPSEEK", DEEPSEEK_MODEL);
    const RUN_LIMIT = 96;
    const CONTEXT = 60_000;
    const settings: Record<string, string> = {
      AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE: String(CONTEXT),
      AUTOBYTEUS_COMPACTION_TRIGGER_RATIO: "0.3",
    };
    // REQ-009 / SR-010 with R = 96 (< 16384): the ceiling L; each request sends max(R, min(L, room)).
    const ceiling = Math.max(RUN_LIMIT, Math.min(16_384, model.maxOutputTokens ?? 16_384, Math.floor(CONTEXT / 4)));
    const settingMessages: string[] = [];
    try {
      for (const [key, value] of Object.entries(settings)) settingMessages.push(await harness.updateServerSetting(key, value));
      const session = await harness.startRun(chatDefinitionId, model.modelIdentifier, { max_tokens: RUN_LIMIT, extra_params: { thinking_type: "disabled" } });
      // Filler that a correct note summarizes in one line (nothing to list verbatim) plus one fact to recall afterwards.
      const logs = (from: number) => Array.from({ length: 600 }, (_, index) =>
        `Log line ${from + index}: nightly job ${from + index} finished; service healthy; no action needed.`).join("\n");
      const ended = (frame: WsMessage) => frame.type === "COMPACTION_BLOCKED" || frame.type === "TURN_COMPLETED";
      const sends = [
        `Remember this: the vault access code is VX-4471.\n${logs(1)}\n\nReply with only the word ok.`,
        `${logs(601)}\n\nReply with only the word ok.`,
        "What is the vault access code I gave you at the start? Reply with the code only.",
      ];
      const sendFrames: WsMessage[][] = [];
      for (const [index, content] of sends.entries()) {
        const frames = await harness.sendAndWaitFor(session, `OLR-010-T${index + 1}`, content, ended, `OLR-010-T${index + 1} outcome`);
        sendFrames.push(frames);
        if (has(frames, (frame) => frame.type === "COMPACTION_BLOCKED")) break;
        await harness.waitFor(session, 0, (frame) => frame.type === "AGENT_STATUS" && frame.payload.status === "idle", "idle");
      }
      const allFrames = sendFrames.flat();
      const statuses = allFrames.filter((frame) => frame.type.startsWith("COMPACTION_"));
      const turnCalls = ["OLR-010-T1", "OLR-010-T2", "OLR-010-T3"].flatMap((phase) => harness.callsOf(phase));
      const compactionCalls = turnCalls.filter((call) => summaryRequestMode(call.body) !== null);
      const agentCalls = turnCalls.filter((call) => summaryRequestMode(call.body) === null);
      const modes = compactionCalls.map((call) => summaryRequestMode(call.body));
      const answer = (sendFrames[2] ?? []).filter((frame) => frame.type === "SEGMENT_CONTENT").map((frame) => String(frame.payload.delta ?? "")).join("");
      harness.recordCase("OLR-E2E-010", {
        settingMessages, sendsMade: sendFrames.length, modes, ceiling, answer: answer.slice(0, 100),
        summaryMaxTokens: compactionCalls.map((call) => call.body.max_tokens), agentMaxTokens: [...new Set(agentCalls.map((call) => call.body.max_tokens))],
        errors: allFrames.filter((frame) => frame.type === "ERROR").map((frame) => frame.payload),
        compactionFrames: statuses.map((frame) => ({ type: frame.type, ...frame.payload })),
        compactionCalls: compactionCalls.map((call) => harness.summarize(call)), turnCalls: turnCalls.map((call) => harness.summarize(call)),
      });
      expect(has(allFrames, (frame) => frame.type === "COMPACTION_BLOCKED"), "compaction is not blocked by the small run limit").toBe(false);
      expect(compactionCalls.length, "compaction summary calls were made").toBeGreaterThan(0);
      // REQ-002: DeepSeek's catalog mode is the cached summary request first; fallback attempts are transcript requests.
      expect(modes[0], "cached summary request first").toBe("cached");
      const firstTranscript = modes.indexOf("transcript");
      if (firstTranscript >= 0) expect(modes.slice(firstTranscript).every((mode) => mode === "transcript"), JSON.stringify(modes)).toBe(true);
      for (const call of compactionCalls) {
        expect(call.stream, `summary call ${call.index} is streamed on the agent's model`).toBe(true);
        // Room = context - input - margin; the provider-reported input (x1.5 for the estimate) leaves far more than L.
        expect(CONTEXT - Math.ceil(1.5 * (call.usage?.inputTotal ?? CONTEXT)) - 256, `summary call ${call.index} room`).toBeGreaterThan(ceiling);
        harness.assertLimit(call, "max_tokens", ceiling, "OLR-010 compaction (fitted raised limit)");
        expect(call.stopSignals, `summary call ${call.index} is not cut`).not.toContain("length");
      }
      expect(statuses.some((frame) => frame.payload.phase === "completed"), "compaction completed").toBe(true);
      // The agent's own requests keep the run limit; the fact from before compaction is still known.
      expect(agentCalls.length).toBeGreaterThan(0);
      for (const call of agentCalls) harness.assertLimit(call, "max_tokens", RUN_LIMIT, "OLR-010 agent request");
      expect(answer, "the agent recalls the fact after compaction").toContain("VX-4471");
      await harness.stopRun(session);
    } finally {
      await harness.updateServerSetting("AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE", "1000000").catch(() => undefined);
      await harness.updateServerSetting("AUTOBYTEUS_COMPACTION_TRIGGER_RATIO", "0.95").catch(() => undefined);
    }
  }, STEP_TIMEOUT_MS);
});
