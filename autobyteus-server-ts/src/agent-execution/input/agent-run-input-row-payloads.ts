import type { ContextFileReference } from "autobyteus-ts/agent/message/context-file-reference.js";
import type { RawTraceMedia } from "autobyteus-ts/memory/models/raw-trace-item.js";
import { parseTeammateMessage } from "../../agent-collaboration/execution/communication/received-message-envelope.js";

/**
 * autobyteus-688 C-3: the one shape of an input's row event, built from a live input (the run's row step) and from a
 * stored user trace (the history converter, C-2), so history and live cannot drift.
 */

/** Every context file of the input, with its type (media included), and the images on their own for display. */
const attachmentsOf = (fileAttachments: readonly ContextFileReference[], media: RawTraceMedia | null) => ({
  context_file_paths: [
    ...fileAttachments.map((file) => ({ uri: file.uri, file_type: file.fileType, file_name: file.fileName ?? null })),
    ...(media?.images ?? []).map((uri) => ({ uri, file_type: "image", file_name: null })),
    ...(media?.audio ?? []).map((uri) => ({ uri, file_type: "audio", file_name: null })),
    ...(media?.video ?? []).map((uri) => ({ uri, file_type: "video", file_name: null })),
  ],
  image_urls: [...(media?.images ?? [])],
});

/** The shown preface, on a row that has one (autobyteus-83 REQ-011); no key on the rest. */
export const prefaceOf = (preface: string | null | undefined): { preface?: string } => preface ? { preface } : {};

/** Notice display data is opaque to both live and history. Omit the key on notices that have none. */
export const detailsOf = (details: Readonly<Record<string, unknown>> | null | undefined) => details ? { details } : {};

/** `USER_MESSAGE`: a person's input, in its turn. */
export const userMessageRowPayload = (input: Readonly<{
  /** Null only for an old stored row with no turn: it is then its own unit (C-5). */
  turnId: string | null;
  messageId: string | null;
  dedupeKey: string | null;
  content: string;
  fileAttachments: readonly ContextFileReference[];
  media: RawTraceMedia | null;
  senderPeerNode: string | null;
  /** The platform notice the runtime read in front of this input, shown with it (autobyteus-83 REQ-011). */
  preface?: string | null;
}>): Record<string, unknown> => ({
  turn_id: input.turnId,
  message_id: input.messageId,
  dedupe_key: input.dedupeKey,
  content: input.content,
  ...attachmentsOf(input.fileAttachments, input.media),
  sender_peer_node: input.senderPeerNode,
  ...prefaceOf(input.preface),
});

/**
 * `INTER_AGENT_MESSAGE`: an agent's input, in its turn. `content` is what the runtime read (the platform's delivery
 * envelope around the message); the row shows the message, unwrapped by the node's one envelope reader (V-3).
 */
export const interAgentMessageRowPayload = (input: Readonly<{
  /** Null only for an old stored row with no turn: it is then its own unit (C-5). */
  turnId: string | null;
  messageId: string | null;
  senderAgentRunId: string;
  senderAgentName: string | null;
  senderRuntimeKind: string | null;
  receiverRunId: string;
  content: string;
  messageType: string | null;
  createdAt: string | null;
  preface?: string | null;
}>): Record<string, unknown> => {
  const envelope = parseTeammateMessage(input.content);
  return {
    turn_id: input.turnId,
    message_id: input.messageId,
    sender_agent_id: input.senderAgentRunId,
    sender_agent_name: input.senderAgentName ?? envelope?.sender ?? input.senderAgentRunId,
    sender_runtime_kind: input.senderRuntimeKind,
    receiver_run_id: input.receiverRunId,
    recipient_role_name: "",
    content: envelope?.text ?? input.content,
    message_type: input.messageType ?? "agent_message",
    reference_files: [...(envelope?.files ?? [])],
    created_at: input.createdAt,
    ...prefaceOf(input.preface),
    // What the runtime read, for the run's memory recorder only: the live mapper does not send it.
    recorded_content: input.content,
  };
};
