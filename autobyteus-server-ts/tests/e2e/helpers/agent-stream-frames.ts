import { historyEntriesOfFrames, type HistoryFrame } from "../../helpers/history-entries.js";
// A test client's reading of a run's own stream (`/ws/agent/<id>`), as the web's `AgentStreamingService` applies it
// (autobyteus-461 SR-085, SR-087; autobyteus-688 C-1):
//   - the stream opens with `AGENT_STREAM_SNAPSHOT`: `frames`, the history frames of the stored window's turns followed by
//     the unconfirmed turn's frames, and `earlier`, the cursor of the history before it;
//   - then numbered frames; coalesced content leaves as one `SEGMENT_CONTENT_BATCH` whose `items` are `SEGMENT_CONTENT`
//     payloads, in order.
// A client that reads content frames takes each batch as its items (`agentStreamFramesOf`); one that reads a turn's frames
// takes those after the latest snapshot (`liveFramesOf`), or the snapshot's stored part and turn frames (`shownText`).

type Rec = Record<string, any>;
export type AgentStreamFrame = { type: string; payload: Rec };

/**
 * The path of a Team's or an Org's member's own stream. Only this stream carries the member's turns, segments, tools, file
 * changes and errors; the root's stream answers the commands and shows the member's status and usage (autobyteus-688 C-6).
 */
export const memberStreamPath = (agentRunId: string, rootKind: "agent_team" | "agent_org", rootRunId: string): string =>
  `/ws/agent/${encodeURIComponent(agentRunId)}?root_kind=${rootKind}&root_run_id=${encodeURIComponent(rootRunId)}`;

/** The frames a client applies for one received message: a `SEGMENT_CONTENT_BATCH` is its items, each a `SEGMENT_CONTENT`. */
export const agentStreamFramesOf = (message: { type?: unknown; payload?: unknown }): AgentStreamFrame[] => {
  if (typeof message.type !== "string") return [];
  const payload = message.payload && typeof message.payload === "object" ? message.payload as Rec : {};
  if (message.type === "SEGMENT_CONTENT_BATCH") return ((payload.items ?? []) as Rec[]).map((item) => ({ type: "SEGMENT_CONTENT", payload: item }));
  return [{ type: message.type, payload }];
};

/** The frames after the latest snapshot: what happened live since the session's view was taken. */
export const liveFramesOf = <T extends { type: string }>(frames: readonly T[]): T[] =>
  frames.slice(frames.map((frame) => frame.type).lastIndexOf("AGENT_STREAM_SNAPSHOT") + 1);

/** The content text of frames (each content frame's `delta`), batches taken as their items. */
export const contentTextOf = (frames: ReadonlyArray<{ type: string; payload?: Rec }>): string =>
  frames.flatMap((frame) => agentStreamFramesOf(frame)).filter((frame) => frame.type === "SEGMENT_CONTENT")
    .map((frame) => String(frame.payload.delta ?? "")).join("");

/**
 * The text the session shows (autobyteus-688 C-1, C-2): its latest snapshot's frames and every frame after it, folded as one
 * sequence (stored and live frames have one shape), as rows: each row's text (a person's or an agent's message, a notice,
 * the agent's text). A row shown twice (stored, then echoed live) counts twice.
 */
export const shownText = (frames: ReadonlyArray<{ type: string; payload?: Rec }>): string => {
  const at = frames.map((frame) => frame.type).lastIndexOf("AGENT_STREAM_SNAPSHOT");
  if (at < 0) return contentTextOf(frames);
  const snapshot = frames[at]!.payload ?? {};
  const sequence = [...((snapshot.frames ?? []) as AgentStreamFrame[]), ...frames.slice(at + 1).flatMap((frame) => agentStreamFramesOf(frame))];
  return historyEntriesOfFrames(sequence as HistoryFrame[]).map((entry) => String(entry.content ?? "")).join("\n");
};

/** The protocol's rule for a client: commands wait for the session, which `CONNECTED` announces (refused SESSION_NOT_READY before). */
export const waitConnected = async (frames: ReadonlyArray<{ type: string }>, timeoutMs = 30_000): Promise<void> => {
  const deadline = Date.now() + timeoutMs;
  while (!frames.some((frame) => frame.type === "CONNECTED")) {
    if (Date.now() > deadline) throw new Error(`CONNECTED not received within ${timeoutMs} ms (frames: ${frames.map((frame) => frame.type).join(", ")})`);
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};
