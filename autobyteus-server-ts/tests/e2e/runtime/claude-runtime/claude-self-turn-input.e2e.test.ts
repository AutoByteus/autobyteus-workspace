/**
 * Live E2E (autobyteus-695 AC-006): a message sent while Claude runs a turn it started on its own, or right after that
 * turn, is answered, with no error and no failed input.
 *
 * A Claude run starts a background command and ends its turn. When the command finishes, the CLI starts a turn on its
 * own: on the agent stream (a Team member's own stream too, autobyteus-688 C-6) its TURN_STARTED carries
 * `origin: "provider"` (autobyteus-695; a message's turn carries "input"). The case sends one message the moment that
 * turn starts (while it runs) and another the moment it completes. Haiku sometimes answers
 * the first request without calling Bash; the case then asks once more before it counts the setup as failed. Before the fix, a turn the
 * runtime started on its own could be taken as a message's turn and the message failed with
 * AGENT_RUN_INPUT_PROVIDER_PROTOCOL_VIOLATION.
 *
 * Cases (haiku, a few cents each), on a real in-process studio server through GraphQL and the WebSocket routes:
 *   STI-01  a standalone agent run, per installed CLI, "idle" and "loaded" (every event batch of the run takes
 *           LOADED_BATCH_DELAY_MS longer, as under load, which widens the window between the CLI and AgentRun)
 *   STI-02  a Team member (the Team's coordinator) on its own stream (messages sent on the team stream), "idle" and
 *           "loaded", with the CLI on PATH
 *   STI-03  the founder's shape: a Monitor's events keep waking the agent (a short turn of its own every few seconds)
 *           while six messages are sent, each the moment the run is idle. Each message is claimed as a new turn; the
 *           claim's preface lookup takes CLAIM_DELAY_MS longer, as a busy node's would, so a turn Claude starts on its own
 *           can start and end while the message is still on its way. That order failed before the fix ("Provider input
 *           result conflicted with the canonical turn identity."). Standalone per CLI, and a Team member
 * Each case passes only when both messages are answered (their exact replies arrive), no ERROR frame came, no frame
 * carries a failed input (RUNTIME_REJECTED, AGENT_RUN_INPUT_*, a failed command), and the input rows are where
 * autobyteus-695's rule in C-3's row step (autobyteus-688) puts them: one per message and no other (a turn Claude starts
 * on its own gets none); in a message's own turn right after its start; in an open turn it joins, before its reply.
 *
 * Gate: RUN_CLAUDE_E2E=1 and a signed-in `claude` CLI. Run with a clean environment that keeps the real HOME, USER and
 * LOGNAME (TESTING.md):
 *   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" RUN_CLAUDE_E2E=1 \
 *     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/claude-runtime/claude-self-turn-input.e2e.test.ts --no-watch
 * Optional CLAUDE_SELF_TURN_INPUT_E2E_EVIDENCE_DIR keeps per-case JSON.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import WebSocket from "ws";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { getDefaultAgentRunEventPipeline } from "../../../../src/agent-execution/events/default-agent-run-event-pipeline.js";
import { AgentRunInputPrefaceDispatch } from "../../../../src/agent-execution/domain/agent-run-input-preface-dispatch.js";
import { NativeRuntimeLiveHarness, isRecord, wait, type Json } from "../../helpers/native-runtime-live-harness.js";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import { resolveClaudeCliExecutableCandidates } from "../../../helpers/claude-cli-executable-candidates.js";
import { useStandaloneClaudeCli } from "../../helpers/claude-live-agent-harness.js";

const cliCandidates = resolveClaudeCliExecutableCandidates();
const ENABLED = process.env.RUN_CLAUDE_E2E === "1" && cliCandidates.length > 0;
const EVIDENCE_DIR = process.env.CLAUDE_SELF_TURN_INPUT_E2E_EVIDENCE_DIR?.trim() || null;
const LOADED_BATCH_DELAY_MS = 25;
const CLAIM_DELAY_MS = 2_500;
const MESSAGES = 6;
const STEP_MS = 240_000;
const variants = [["idle", 0], ["loaded", LOADED_BATCH_DELAY_MS]] as const;
const agentCases = cliCandidates.flatMap((candidate) => variants.map(([load, delay]) => [`${candidate.label}, ${load}`, candidate, delay] as const));
const teamCases = variants.map(([load, delay]) => [load, delay] as const);

type Frame = { type: string; payload: Json; at: number };
const until = async <T>(probe: () => T | undefined | null | false, label: string, frames: Frame[], ms = STEP_MS): Promise<T> => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { const value = probe(); if (value !== undefined && value !== null && value !== false) return value as T; await wait(50); }
  throw new Error(`Timed out after ${ms} ms waiting for ${label}; seen: ${frames.map((frame) => frame.type).join(",").slice(-1500)}`);
};
const FAILED_INPUT = /RUNTIME_REJECTED|AGENT_RUN_INPUT_[A-Z_]+|"status":"failed"|"kind":"failed"/u;

describe.skipIf(!ENABLED)("Claude: a message during or right after a turn Claude started on its own (live E2E)", () => {
  const harness = new NativeRuntimeLiveHarness({ evidenceDir: null, stepTimeoutMs: STEP_MS, tempPrefix: "claude-self-turn-input" });
  const sockets: WebSocket[] = [];

  beforeAll(async () => { await harness.start(); }, 180_000);
  afterAll(async () => { for (const socket of sockets) socket.terminate(); await harness.stop(); }, 300_000);
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllEnvs(); });

  const open = async (route: string): Promise<Frame[] & { socket?: WebSocket }> => {
    const socket = new WebSocket(`ws://${harness.url.hostname}:${harness.url.port}${route}`);
    sockets.push(socket);
    const frames: Frame[] & { socket?: WebSocket } = [];
    frames.socket = socket;
    socket.on("message", (raw: unknown) => {
      try { const parsed = JSON.parse(String(raw)) as Json; if (typeof parsed.type === "string") frames.push({ type: parsed.type, payload: isRecord(parsed.payload) ? parsed.payload : {}, at: Date.now() }); } catch { /* ignore */ }
    });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((frame) => frame.type === "CONNECTED"), `${route} CONNECTED`, frames, 30_000);
    return frames;
  };
  /**
   * A Team member's frames come on its own stream (autobyteus-688 C-6: the team stream carries only its members' status,
   * token usage and errors); its messages are sent on the team stream, as the app sends them.
   */
  const openMember = async (teamRunId: string, memberRunId: string) => {
    const team = await open(`/ws/agent-team/${teamRunId}`);
    const frames = await open(`/ws/agent/${memberRunId}?root_kind=agent_team&root_run_id=${teamRunId}`);
    return { frames, send: (content: string) => sendE2eSendMessageCommand(team.socket!, { agent_run_id: memberRunId, content }) };
  };
  const loadPipeline = (delayMs: number) => {
    if (delayMs <= 0) return;
    const pipeline = getDefaultAgentRunEventPipeline();
    const processBatch = pipeline.process.bind(pipeline);
    vi.spyOn(pipeline, "process").mockImplementation(async (input) => {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return processBatch(input);
    });
  };
  const record = async (name: string, value: Json) => {
    if (!EVIDENCE_DIR) return;
    await fs.mkdir(EVIDENCE_DIR, { recursive: true });
    await fs.writeFile(path.join(EVIDENCE_DIR, `${name.replace(/[^A-Za-z0-9_-]+/gu, "_")}.json`), `${JSON.stringify(value, null, 2)}\n`);
  };
  const definition = (name: string) => harness.createDefinition(name, "Do what the user asks with the available tools. Keep replies short.", []);

  /**
   * autobyteus-695 carried into C-3's row step, on one agent's stream. Every message sent has exactly one input row, in
   * the order sent, and no other row comes: a turn Claude starts on its own gets none. A message's own turn (origin
   * "input", the row its first) shows the row right after its start, before any output of that turn; a message joined to
   * an open turn shows it inside that turn. Either way the message's reply comes after its row. Returns each row's place.
   */
  const inputRowPlaces = (frames: Frame[], sent: ReadonlyArray<{ content: string; reply?: string }>) => {
    const textOf = (from: number, to: number) => frames.slice(from, to).filter((frame) => frame.type === "SEGMENT_CONTENT" || frame.type === "SEGMENT_CONTENT_BATCH")
      .flatMap((frame) => frame.type === "SEGMENT_CONTENT_BATCH" && Array.isArray(frame.payload.items) ? frame.payload.items as Json[] : [frame.payload])
      .filter((item) => item.segment_type === "text").map((item) => String(item.delta ?? "")).join("");
    const rows = frames.flatMap((frame, index) => frame.type === "USER_MESSAGE" ? [{ frame, index }] : []);
    expect(rows.map(({ frame }) => String(frame.payload.content ?? "")), "an input row for each message sent, and no other")
      .toEqual(sent.map(({ content }) => content));
    return sent.map(({ content, reply }, n) => {
      const { frame: row, index } = rows[n]!;
      const turnId = row.payload.turn_id;
      const label = `the row of "${content.slice(0, 50)}" (turn ${String(turnId)})`;
      const start = frames.findIndex((frame) => frame.type === "TURN_STARTED" && frame.payload.turn_id === turnId);
      const end = frames.findIndex((frame) => frame.type === "TURN_COMPLETED" && frame.payload.turn_id === turnId);
      expect(start, `${label}: in a turn started before it`).toBeGreaterThanOrEqual(0);
      expect(start, `${label}: in a turn started before it`).toBeLessThan(index);
      if (end >= 0) expect(index, `${label}: before its turn's end`).toBeLessThan(end);
      const origin = frames[start]!.payload.origin;
      const ownTurn = origin === "input" && !rows.some((other) => other.index < index && other.frame.payload.turn_id === turnId);
      const outputBefore = frames.slice(start + 1, index).filter((frame) => frame.type === "SEGMENT_START" && frame.payload.turn_id === turnId).length;
      if (ownTurn) expect(outputBefore, `${label}: a message's own turn shows its row right after its start`).toBe(0);
      if (reply) {
        expect(textOf(0, index), `${label}: no reply before the row`).not.toContain(reply);
        expect(textOf(index, frames.length), `${label}: the reply after the row`).toContain(reply);
      }
      return { message: content.slice(0, 60), turnId, origin, place: ownTurn ? "own turn, right after its start" : "joined to an open turn", outputBefore };
    });
  };

  /**
   * The scenario on one agent's frames: a background command, the wake turn Claude starts on its own, a message the
   * moment that turn starts, another the moment it completes, on one agent's own stream; `send` sends a message to it.
   */
  const scenario = async (name: string, frames: Frame[], send: (content: string) => void) => {
    const tag = `STI_${randomUUID().slice(0, 8)}`;
    const sent: Array<{ content: string; reply?: string }> = [];
    const say = (content: string, reply?: string) => { sent.push({ content, reply }); send(content); };
    // Text arrives as SEGMENT_CONTENT or, coalesced, as SEGMENT_CONTENT_BATCH items.
    const textSince = (at: number) => frames.filter((frame) => frame.at >= at && (frame.type === "SEGMENT_CONTENT" || frame.type === "SEGMENT_CONTENT_BATCH"))
      .flatMap((frame) => frame.type === "SEGMENT_CONTENT_BATCH" && Array.isArray(frame.payload.items) ? frame.payload.items as Json[] : [frame.payload])
      .filter((item) => item.segment_type === "text").map((item) => String(item.delta ?? "")).join("");
    const startedAt = Date.now();
    say([
      `Use the Bash tool with run_in_background set to true to run exactly: sleep 8; echo ${tag}_READY`,
      "Do not wait for it. Reply only STARTED and end your turn.",
      "When you are later told that it finished, reply only WOKE.",
    ].join("\n"));
    let firstEnd = await until(() => frames.find((frame) => frame.type === "TURN_COMPLETED"), "the first turn's end", frames);
    const runningTask = () => frames.find((frame) => frame.type === "BACKGROUND_TASK_UPDATED" && frame.payload.status === "running");
    if (!runningTask()) {
      // Haiku answered without calling Bash: ask once more (a setup retry, not part of what the case proves).
      const retryAt = Date.now();
      say(`You did not call the Bash tool. Call it now with run_in_background set to true for exactly: sleep 8; echo ${tag}_READY. Then reply only STARTED.`);
      firstEnd = await until(() => frames.find((frame) => frame.type === "TURN_COMPLETED" && frame.at >= retryAt), "the retried first turn's end", frames);
    }
    expect(runningTask(), `setup: Claude started the background command (${tag})`).toBeDefined();
    // The CLI starts a turn on its own when the command finishes: origin "provider".
    const notice = await until(() => frames.find((frame) => frame.type === "TURN_STARTED" && frame.at >= firstEnd.at
      && frame.payload.turn_id !== firstEnd.payload.turn_id && frame.payload.origin === "provider"),
      "the turn Claude started on its own", frames);
    const selfTurnId = String(notice.payload.turn_id ?? "");
    const duringSentAt = Date.now();
    say(`Reply with exactly ${tag}_DURING and nothing else.`, `${tag}_DURING`);
    const selfTurnEnd = await until(() => frames.find((frame) => frame.type === "TURN_COMPLETED" && frame.at >= notice.at
      && (selfTurnId === "" || frame.payload.turn_id === selfTurnId)), "the end of the turn Claude started", frames);
    const afterSentAt = Date.now();
    say(`Reply with exactly ${tag}_AFTER and nothing else.`, `${tag}_AFTER`);
    await until(() => textSince(duringSentAt).includes(`${tag}_DURING`) && textSince(afterSentAt).includes(`${tag}_AFTER`),
      "both replies", frames);
    await until(() => frames.filter((frame) => frame.type === "AGENT_STATUS").at(-1)?.payload.status === "idle", "idle at the end", frames, 60_000);
    await wait(1_500);
    const errors = frames.filter((frame) => frame.type === "ERROR");
    const failed = frames.filter((frame) => FAILED_INPUT.test(JSON.stringify(frame.payload)));
    const rowPlaces = () => { try { return inputRowPlaces(frames, sent); } catch (error) { return String(error); } };
    const turns = frames.filter((frame) => /^TURN_|^SYSTEM_TASK_NOTIFICATION$|^AGENT_COMMAND_ACK$/u.test(frame.type))
      .map((frame) => ({ type: frame.type, turnId: frame.payload.turn_id ?? null, origin: frame.payload.origin ?? null, ms: frame.at - startedAt,
        note: frame.type === "SYSTEM_TASK_NOTIFICATION" ? String(frame.payload.content ?? "").slice(0, 80)
          : frame.type === "AGENT_COMMAND_ACK" ? JSON.stringify(frame.payload).slice(0, 200) : undefined }));
    await record(name, { tag, selfTurnId, sentDuringMs: duringSentAt - startedAt, selfTurnEndMs: selfTurnEnd.at - startedAt, sentAfterMs: afterSentAt - startedAt,
      turns, errors: errors.map((frame) => frame.payload), failed: failed.map((frame) => ({ type: frame.type, payload: frame.payload })),
      repliesAfterDuring: textSince(duringSentAt).slice(0, 600), rows: rowPlaces() });

    // The wake turn is the runtime's own, the others the messages'.
    const origins = frames.filter((frame) => frame.type === "TURN_STARTED").map((frame) => frame.payload.origin);
    expect(origins.filter((origin) => origin === "provider").length, JSON.stringify(origins)).toBe(1);
    expect(notice.payload.origin).toBe("provider");
    expect(errors.map((frame) => frame.payload), "no error card").toEqual([]);
    expect(failed.map((frame) => frame.type), "no failed input").toEqual([]);
    expect(textSince(duringSentAt)).toContain(`${tag}_DURING`);
    expect(textSince(afterSentAt)).toContain(`${tag}_AFTER`);
    inputRowPlaces(frames, sent);
  };

  /** Every new-turn claim waits CLAIM_DELAY_MS for its preface, as on a busy node (the window the defect needs). */
  const slowClaims = () => {
    const take = AgentRunInputPrefaceDispatch.prototype.take;
    vi.spyOn(AgentRunInputPrefaceDispatch.prototype, "take").mockImplementation(async function (this: AgentRunInputPrefaceDispatch, kind) {
      if (kind === "start_turn") await new Promise((resolve) => setTimeout(resolve, CLAIM_DELAY_MS));
      return take.call(this, kind);
    });
  };
  /** STI-03's scenario: a Monitor's events wake the agent again and again while messages are sent the moment it is idle. */
  const monitorScenario = async (name: string, frames: Frame[], send: (content: string) => void) => {
    const tag = `STI3_${randomUUID().slice(0, 8)}`;
    const messages: Array<{ content: string; reply?: string }> = [];
    const say = (content: string, reply?: string) => { messages.push({ content, reply }); send(content); };
    const textSince = (at: number) => frames.filter((frame) => frame.at >= at && (frame.type === "SEGMENT_CONTENT" || frame.type === "SEGMENT_CONTENT_BATCH"))
      .flatMap((frame) => frame.type === "SEGMENT_CONTENT_BATCH" && Array.isArray(frame.payload.items) ? frame.payload.items as Json[] : [frame.payload])
      .filter((item) => item.segment_type === "text").map((item) => String(item.delta ?? "")).join("");
    const idle = () => frames.filter((frame) => frame.type === "AGENT_STATUS").at(-1)?.payload.status === "idle";
    const startedAt = Date.now();
    say([
      "Use the Monitor tool (not Bash) to watch the output of this exact command:",
      `for i in $(seq 1 12); do sleep 4; echo ${tag} tick $i; done`,
      "Give it the description \"ticks\". After it has started, reply only STARTED and end your turn.",
      "Each time you are notified of a new output line, reply only TICK.",
    ].join("\n"));
    await until(() => frames.some((frame) => frame.type === "TURN_COMPLETED"), "the first turn's end", frames);
    expect(frames.some((frame) => frame.type === "BACKGROUND_TASK_UPDATED" && frame.payload.status === "running"),
      `setup: Claude started the monitor (${tag})`).toBe(true);
    const sent: Array<{ n: number; at: number; selfTurnsStartedWhileWaiting: number }> = [];
    for (let n = 1; n <= MESSAGES; n += 1) {
      await until(() => idle(), `idle before message ${n}`, frames, 60_000);
      const at = Date.now();
      say(`Reply with exactly ${tag}_M${n} and nothing else.`, `${tag}_M${n}`);
      await until(() => textSince(at).includes(`${tag}_M${n}`), `the reply to message ${n}`, frames, 90_000);
      sent.push({ n, at: at - startedAt, selfTurnsStartedWhileWaiting: frames.filter((frame) => frame.type === "TURN_STARTED" && frame.at >= at
        && frame.at <= at + CLAIM_DELAY_MS && frame.payload.origin !== "input").length });
    }
    await wait(1_500);
    const errors = frames.filter((frame) => frame.type === "ERROR");
    const failed = frames.filter((frame) => FAILED_INPUT.test(JSON.stringify(frame.payload)));
    const turns = frames.filter((frame) => frame.type === "TURN_STARTED" || frame.type === "TURN_COMPLETED")
      .map((frame) => `${frame.type === "TURN_STARTED" ? "start" : "end"}:${String(frame.payload.origin ?? "-")}@${frame.at - startedAt}`);
    const rows = (() => { try { return inputRowPlaces(frames, messages); } catch (error) { return String(error); } })();
    await record(name, { tag, claimDelayMs: CLAIM_DELAY_MS, sent, turns, errors: errors.map((frame) => frame.payload),
      failed: failed.map((frame) => ({ type: frame.type, payload: frame.payload })), rows });
    expect(errors.map((frame) => frame.payload), "no error card").toEqual([]);
    expect(failed.map((frame) => frame.type), "no failed input").toEqual([]);
    inputRowPlaces(frames, messages);
  };

  it.each(cliCandidates.map((candidate) => [candidate.label, candidate] as const))("STI-03: a standalone Claude run answers every message while its Monitor keeps waking it (%s)", async (label, candidate) => {
    useStandaloneClaudeCli(candidate);
    slowClaims();
    const created = (await harness.gql<{ createAgentRun: { success: boolean; message: string; runId: string } }>(
      "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: await definition("sti3-agent"), workspaceRootPath: await fs.realpath(await harness.makeWorkspace()),
        llmModelIdentifier: "haiku", autoExecuteTools: true, runtimeKind: "claude_agent_sdk" } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const frames = await open(`/ws/agent/${created.runId}`);
    try {
      await monitorScenario(`STI-03-${label}`, frames, (content) => sendE2eSendMessageCommand(frames.socket!, { content }));
    } finally {
      await harness.gql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: created.runId }).catch(() => undefined);
    }
  }, STEP_MS * 5);

  it("STI-03: a Claude Team member answers every message while its Monitor keeps waking it (team)", async () => {
    slowClaims();
    const lead = await definition("sti3-lead");
    const mate = await definition("sti3-mate");
    const team = await harness.gql<{ createAgentTeamDefinition: { id: string } }>(
      "mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
      { input: { name: `sti3-team-${randomUUID().slice(0, 8)}`, description: "self-turn input", instructions: "Follow your instructions.",
        coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "mate", ref: mate, refScope: "SHARED" }] } });
    const config = { llmModelIdentifier: "haiku", autoExecuteTools: true, runtimeKind: "claude_agent_sdk", workspaceRootPath: await fs.realpath(await harness.makeWorkspace()) };
    const created = (await harness.gql<{ createAgentTeamRun: { success: boolean; message: string; teamRunId: string } }>(
      "mutation($input: CreateAgentTeamRunInput!) { createAgentTeamRun(input: $input) { success message teamRunId } }",
      { input: { teamDefinitionId: team.createAgentTeamDefinition.id, teamConfigs: [{ teamAddress: "/", ...config }],
        memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...config }, { memberAddress: "/mate", agentDefinitionId: mate, ...config }] } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const tree = (await harness.gql<{ getTeamRunResumeConfig: { executionTree: Json } }>(
      "query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { executionTree } }", { id: created.teamRunId })).getTeamRunResumeConfig.executionTree;
    const leadRunId = String((((tree.root_team as Json).members as Json[]).find((member) => member.address === "/lead") ?? {}).agent_run_id);
    const { frames, send } = await openMember(created.teamRunId, leadRunId);
    try {
      await monitorScenario("STI-03-team", frames, send);
    } finally {
      await harness.gql("mutation($id: String!) { terminateAgentTeamRun(teamRunId: $id) { success } }", { id: created.teamRunId }).catch(() => undefined);
    }
  }, STEP_MS * 5);

  it.each(agentCases)("STI-01: a standalone Claude run answers a message sent during and right after its own turn (%s)", async (label, candidate, delayMs) => {
    useStandaloneClaudeCli(candidate);
    loadPipeline(delayMs);
    const created = (await harness.gql<{ createAgentRun: { success: boolean; message: string; runId: string } }>(
      "mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: await definition("sti-agent"), workspaceRootPath: await fs.realpath(await harness.makeWorkspace()),
        llmModelIdentifier: "haiku", autoExecuteTools: true, runtimeKind: "claude_agent_sdk" } })).createAgentRun;
    expect(created.success, created.message).toBe(true);
    const frames = await open(`/ws/agent/${created.runId}`);
    try {
      await scenario(`STI-01-${label}`, frames, (content) => sendE2eSendMessageCommand(frames.socket!, { content }));
    } finally {
      await harness.gql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: created.runId }).catch(() => undefined);
    }
  }, STEP_MS * 5);

  it.each(teamCases)("STI-02: a Claude Team member answers a message sent during and right after its own turn (%s)", async (label, delayMs) => {
    loadPipeline(delayMs);
    const lead = await definition("sti-lead");
    const mate = await definition("sti-mate");
    const team = await harness.gql<{ createAgentTeamDefinition: { id: string } }>(
      "mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }",
      { input: { name: `sti-team-${randomUUID().slice(0, 8)}`, description: "self-turn input", instructions: "Follow your instructions.",
        coordinatorMemberName: "lead", nodes: [{ memberName: "lead", ref: lead, refScope: "SHARED" }, { memberName: "mate", ref: mate, refScope: "SHARED" }] } });
    const config = { llmModelIdentifier: "haiku", autoExecuteTools: true, runtimeKind: "claude_agent_sdk", workspaceRootPath: await fs.realpath(await harness.makeWorkspace()) };
    const created = (await harness.gql<{ createAgentTeamRun: { success: boolean; message: string; teamRunId: string } }>(
      "mutation($input: CreateAgentTeamRunInput!) { createAgentTeamRun(input: $input) { success message teamRunId } }",
      { input: { teamDefinitionId: team.createAgentTeamDefinition.id, teamConfigs: [{ teamAddress: "/", ...config }],
        memberConfigs: [{ memberAddress: "/lead", agentDefinitionId: lead, ...config }, { memberAddress: "/mate", agentDefinitionId: mate, ...config }] } })).createAgentTeamRun;
    expect(created.success, created.message).toBe(true);
    const tree = (await harness.gql<{ getTeamRunResumeConfig: { executionTree: Json } }>(
      "query($id: String!) { getTeamRunResumeConfig(teamRunId: $id) { executionTree } }", { id: created.teamRunId })).getTeamRunResumeConfig.executionTree;
    const leadRunId = String((((tree.root_team as Json).members as Json[]).find((member) => member.address === "/lead") ?? {}).agent_run_id);
    const { frames, send } = await openMember(created.teamRunId, leadRunId);
    try {
      await scenario(`STI-02-team-${label}`, frames, send);
    } finally {
      await harness.gql("mutation($id: String!) { terminateAgentTeamRun(teamRunId: $id) { success } }", { id: created.teamRunId }).catch(() => undefined);
    }
  }, STEP_MS * 5);
});
