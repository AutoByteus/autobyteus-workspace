import { isReleasedTaskPacket, releasedPeerOwnerNode, SENDER_SHAPE_MARKERS } from "./released-sender-shapes.js";

/** The sender of a delegation's work packet as a notice (the current `system.task_delegation`, frozen here). */
export const TASK_DELEGATION_NOTICE_SENDER_ID = "system.task_delegation";

type TraceRecord = Record<string, unknown>;

export type TraceFileConversion =
  /** Nothing to convert: no released shape, or every one already converted (a retry). */
  | Readonly<{ kind: "current" }>
  | Readonly<{ kind: "converted"; text: string; packets: number; peerMessages: number }>
  /** A line is not a JSON object: the file is left exactly as it is. */
  | Readonly<{ kind: "unparseable"; reason: string }>;

const isEmptyMedia = (media: unknown): boolean => media === undefined || media === null
  || (typeof media === "object" && !Array.isArray(media)
    && Object.values(media as Record<string, unknown>).every((value) => Array.isArray(value) && value.length === 0));

/**
 * A stored `user` trace that is a delegation's work packet: its content is a released packet's full header, and it is no
 * other sender's (no `sender_id`), carries no file attachments and no media (a packet never does).
 */
const isPacketTrace = (record: TraceRecord): boolean => record.trace_type === "user" && typeof record.content === "string"
  && record.sender_id === undefined && (record.file_attachments === undefined || (Array.isArray(record.file_attachments) && record.file_attachments.length === 0))
  && isEmptyMedia(record.media) && isReleasedTaskPacket(record.content);

/** The packet as the notice trace the current recorders write: same id, time, turn, sequence, content and message id. */
const asNotice = (record: TraceRecord): TraceRecord => {
  const notice: TraceRecord = {};
  for (const [key, value] of Object.entries(record)) {
    if (key === "dedupe_key" || key === "media" || key === "file_attachments") continue;
    notice[key] = key === "trace_type" ? "system_task_notification" : value;
  }
  notice.sender_id = TASK_DELEGATION_NOTICE_SENDER_ID;
  return notice;
};

/** The peer owner's node a stored `user` trace needs, or null (not a peer heading, another sender's, or marked). */
const peerOwnerNodeToAdd = (record: TraceRecord): string | null => record.trace_type === "user" && typeof record.content === "string"
  && record.sender_id === undefined && record.peer_owner_node === undefined ? releasedPeerOwnerNode(record.content) : null;

/**
 * One raw trace file's conversion (design S-6): a packet `user` trace becomes a `system_task_notification` trace from
 * `system.task_delegation`; a peer owner's `user` trace gains `peer_owner_node`; every other line keeps its bytes. A
 * converted trace is no longer recognized (its type changed, or it has its node), so a retry finds the file current.
 */
export const convertTraceFile = (text: string): TraceFileConversion => {
  const lines = text.split("\n");
  let packets = 0, peerMessages = 0;
  const next = lines.map((line, index) => {
    if (!line.trim()) return line;
    let record: unknown;
    try { record = JSON.parse(line); } catch { throw new UnparseableTraceLine(index + 1); }
    if (!record || typeof record !== "object" || Array.isArray(record)) throw new UnparseableTraceLine(index + 1);
    const trace = record as TraceRecord;
    if (isPacketTrace(trace)) { packets += 1; return JSON.stringify(asNotice(trace)); }
    const node = peerOwnerNodeToAdd(trace);
    if (node) { peerMessages += 1; return JSON.stringify({ ...trace, peer_owner_node: node }); }
    return line;
  });
  return packets + peerMessages === 0 ? { kind: "current" } : { kind: "converted", text: next.join("\n"), packets, peerMessages };
};

class UnparseableTraceLine extends Error {
  constructor(readonly lineNumber: number) { super(`line ${lineNumber} is not a JSON object`); }
}

/** Whether a file's bytes can hold a released shape at all (the byte pre-check: most files are read, never decoded). */
export const mayHoldSenderShapes = (bytes: Buffer): boolean => SENDER_SHAPE_MARKERS.some((marker) => bytes.includes(marker));

/** `convertTraceFile` of a file's bytes, with an unparseable file as its own outcome. */
export const classifyTraceFile = (bytes: Buffer): TraceFileConversion => {
  if (!mayHoldSenderShapes(bytes)) return { kind: "current" };
  try {
    return convertTraceFile(bytes.toString("utf8"));
  } catch (error) {
    if (error instanceof UnparseableTraceLine) return { kind: "unparseable", reason: error.message };
    throw error;
  }
};
