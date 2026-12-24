import { readPeerOwnerNode } from "autobyteus-ts/agent/message/peer-owner-metadata.js";
import type { AgentPendingInputDto } from "@autobyteus/agent-presentation-contracts";
import type { AgentInputUserMessage } from "autobyteus-ts/agent/message/agent-input-user-message.js";
import type {
  AgentRunBackendInputDispatch,
  AgentRunInputLifecycleObserver,
} from "./agent-run-input-contract.js";

/**
 * `waiting_in_turn`: the running turn holds the message and has not said yet whether it takes it
 * (the entry's `associatedTurnId` is that turn). It no longer holds the dispatch claim.
 */
export type EntryState =
  | "reserved" | "committed" | "queued" | "claimed" | "waiting_in_turn" | "forwarded" | "held" | "terminal";

export type InputTerminal =
  | { kind: "completed"; turnId: string | null }
  | { kind: "interrupted"; turnId: string | null }
  | { kind: "failed"; code: string; message: string; turnId: string | null };

/** One submitted input, from its admission until its turn ends it. */
export type InputEntry = {
  readonly sequence: number;
  readonly message: AgentInputUserMessage;
  readonly observer: AgentRunInputLifecycleObserver | null;
  /** When the node admitted the input, ISO 8601 (autobyteus-628 D-3): the time the app shows for its message. */
  readonly acceptedAt: string;
  state: EntryState;
  dispatchKind: AgentRunBackendInputDispatch["kind"] | null;
  associatedTurnId: string | null;
  observedTurnId: string | null;
  pendingTerminal: InputTerminal | null;
  heldTurnId: string | null;
  /** A turn this entry was proven undeliverable into; it is never appended into it again. */
  notInto: string | null;
};

export const requiredString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value : null;

/** The entry as the window shows it among the run's pending inputs. */
export const toPendingInputDto = (entry: InputEntry): AgentPendingInputDto => ({
  sequence: entry.sequence, message_id: requiredString(entry.message.metadata.message_id),
  dedupe_key: requiredString(entry.message.metadata.dedupe_key),
  turn_id: entry.associatedTurnId ?? entry.observedTurnId,
  state: entry.heldTurnId ? "held" : entry.state === "forwarded" ? "forwarded" : "queued",
  content: entry.message.content, sender_type: entry.message.senderType as AgentPendingInputDto["sender_type"],
  // autobyteus-677 S-7: another node's owner wrote it; the window never shows it as its own person's.
  sender_peer_node: readPeerOwnerNode(entry.message.metadata),
  file_attachments: (entry.message.recordingFileAttachments ?? entry.message.contextFiles ?? []).map(file => ({
    uri: file.uri, file_type: file.fileType, file_name: file.fileName,
  })),
  accepted_at: entry.acceptedAt,
});
