import type { TeamMemberExecutionCommand } from "../../../agent-team-execution/domain/team-member-execution-command.js";
import type { RemoteOwnerCommand } from "./remote-run-channel.js";
import { CollaborationMemberNotFoundError } from "../domain/collaboration-member-not-found-error.js";
import { peerAgentAddressOf } from "./peer-run-calls.js";
import type { PeerRun } from "./peer-runs.js";

const textMetadata = (metadata: Record<string, unknown>, key: string): string | null =>
  typeof metadata[key] === "string" && (metadata[key] as string).trim() ? metadata[key] as string : null;

/**
 * A root stream command for a remote child as the owner command its node applies (DS-004): a message keeps its
 * text and its window identity (`message_id`, `dedupe_key`), text only; an interrupt is an interrupt. Tool
 * approvals have none: remote runs auto-approve their tools (RSK-201).
 */
export const remoteOwnerCommandOf = (command: TeamMemberExecutionCommand): RemoteOwnerCommand | null => {
  if (command.kind === "interrupt") return { kind: "interrupt" };
  if (command.kind !== "post_message") return null;
  const metadata = command.message.metadata;
  const messageId = textMetadata(metadata, "message_id") ?? `remote-owner-${Date.now()}`;
  return { kind: "post_message", content: command.message.content, messageId, dedupeKey: textMetadata(metadata, "dedupe_key") ?? messageId };
};

