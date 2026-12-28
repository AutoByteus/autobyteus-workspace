import { randomUUID } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
import { vi } from "vitest";
import WebSocket from "ws";
import { AcpAgentSession } from "../../../src/agent-execution/backends/acp/session/acp-agent-session.js";
import { agentStreamFramesOf, waitConnected, type AgentStreamFrame } from "./agent-stream-frames.js";
import { sendE2eSendMessageCommand } from "./websocket-command-helpers.js";

const tool = "list_available_agents";
export function releaseAgent() {
  const marker = "PROOF-" + randomUUID();
  const instructions = "Call CallMcpTool once with server autobyteus_agent_tools, toolName list_available_agents, arguments {}. " +
    "Do not call other tools. Then reply with exactly " + marker;
  return { marker, instructions, toolNames: [tool] };
}

type Usage = { getAgentRunTokenUsageSummary: { grossInputTokens: number; outputTokens: number; modelCallCount: number } };

type Graphql = (query: string, variables: { id: string }) => Promise<Usage>;

type Report = { total: number; calls: number };

async function matchesLedger(graphql: Graphql, id: string, reports: Report[]) {
  // A missing vendor report is not evidence that the two sides both counted zero.
  const [report] = reports;
  if (reports.length !== 1 || ![report.total, report.calls].every(n => Number.isSafeInteger(n) && n > 0)) return null;
  const deadline = Date.now() + 5000;
  do {
    const data = await graphql(
      "query($id:String!){getAgentRunTokenUsageSummary(runId:$id){grossInputTokens outputTokens modelCallCount}}", { id });
    const usage = data.getAgentRunTokenUsageSummary;
    const totalEqual = usage && usage.grossInputTokens + usage.outputTokens === report.total;
    if (totalEqual || Date.now() >= deadline) {
      return usage && { totalEqual, callsEqual: usage.modelCallCount === report.calls };
    }
    await pause(100);
  } while (true);
}

const label = (value: unknown) =>
  typeof value === "string" && /^[a-zA-Z0-9_.-]{1,80}$/.test(value) ? value : "unknown";

async function observe(socket: WebSocket, frames: AgentStreamFrame[], runId: string, denied: string[], timeout: number) {
  await waitConnected(frames);
  sendE2eSendMessageCommand(socket, { agent_run_id: runId, content: "Perform the agent check in your instructions." });
  const decisions = new Set<unknown>();
  const deadline = Date.now() + timeout;
  let index = 0;
  while (Date.now() < deadline) {
    while (index < frames.length) {
      const { type, payload } = frames[index++]!;
      if (["TURN_COMPLETED", "TURN_FAILED", "TURN_INTERRUPTED", "ERROR"].includes(type)) return type;
      if (type !== "TOOL_APPROVAL_REQUESTED" || decisions.has(payload.invocation_id)) continue;
      const allow = decisions.size === 0 && payload.tool_name === tool;
      decisions.add(payload.invocation_id);
      if (!allow) denied.push(label(payload.tool_name));
      socket.send(JSON.stringify({ type: allow ? "APPROVE_TOOL" : "DENY_TOOL", payload: { invocation_id: payload.invocation_id } }));
    }
    await pause(50);
  }
  return "TIMEOUT";
}

// Shared by the gated signed-in check and the no-account controls. Never print the reply, tool data,
// provider messages, session identifiers or ledger. Collect all three results before deciding.
export async function releaseTurn(host: string, runId: string, marker: string, graphql: Graphql, timeout: number) {
  const socket = new WebSocket("ws://" + host + "/ws/agent/" + runId);
  const frames: AgentStreamFrame[] = [];
  socket.on("message", data => frames.push(...agentStreamFramesOf(JSON.parse(String(data)))));
  socket.on("error", () => frames.push({ type: "ERROR", payload: {} }));
  const denied: string[] = [];
  const reports: Report[] = [];
  let stopReason = "unknown";
  const original = AcpAgentSession.prototype.onExtNotification;
  const spy = vi.spyOn(AcpAgentSession.prototype, "onExtNotification")
    .mockImplementation(function(this: AcpAgentSession, method, params) {
      const update = params.update as { sessionUpdate?: string; stop_reason?: string; usage?: { totalTokens?: number; modelCalls?: number } } | undefined;
      if (method === "_x.ai/session_notification" && update?.sessionUpdate === "turn_completed") {
        reports.push({ total: Number(update.usage?.totalTokens), calls: Number(update.usage?.modelCalls) });
        stopReason = label(update.stop_reason);
      }
      original.call(this, method, params);
    });
  try {
    const terminal = await observe(socket, frames, runId, denied, timeout).catch(() => "STREAM_ERROR");
    const reply = frames.filter(f => f.type === "SEGMENT_CONTENT" && f.payload.segment_type === "text")
      .map(f => String(f.payload.delta ?? "")).join("").trim();
    const pos = reply.indexOf(marker);
    const tools = frames.filter(f => f.type === "TOOL_EXECUTION_STARTED");
    const toolNames = tools.map(f => label(f.payload.tool_name));
    const toolPassed = denied.length === 0 && tools.length === 1 && toolNames[0] === tool
      && frames.some(f => f.type === "TOOL_EXECUTION_SUCCEEDED" && f.payload.invocation_id === tools[0]!.payload.invocation_id);
    const usage = await matchesLedger(graphql, runId, reports).catch(() => null);
    const totalEqual = usage?.totalEqual ?? null;
    const callsEqual = usage?.callsEqual ?? null;
    return {
      markerPresent: pos >= 0, textBefore: pos > 0, textAfter: pos >= 0 && pos + marker.length < reply.length,
      otherText: reply.replace(marker, "").trim().length > 0,
      toolNames, denied, toolPassed, totalEqual, callsEqual, terminal, stopReason,
      passed: terminal === "TURN_COMPLETED" && stopReason === "end_turn" && pos >= 0 && toolPassed
        && totalEqual === true && callsEqual === true,
    };
  } finally {
    spy.mockRestore();
    socket.close();
  }
}
