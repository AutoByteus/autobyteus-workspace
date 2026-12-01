/**
 * The envelope of every message an agent receives from another agent (wording §7.2): this module writes it and reads it
 * back (autobyteus-688 DEC-013), so its forms cannot drift apart. The header names the sender's address when it reaches
 * the sender (design T-5) and its run id; never a name. A sender on a peer node is named with its node (CM-11): the run
 * id is what the agent copies, the node tells it the run is remote. The message's text follows, then its reference
 * files, one path per line.
 */

export type ReceivedMessageSender = Readonly<{ runId: string; address: string | null; node?: string | null }>;

/** A received message read back: its sender (the address when the envelope gives one, else the run id or older name). */
export type TeammateMessage = Readonly<{ sender: string; text: string; files: readonly string[] }>;

const header = (sender: ReceivedMessageSender): string =>
  sender.node
    ? `You received a message from the agent with sender run id "${sender.runId}" on node "${sender.node}".`
    : sender.address
      ? `You received a message from the agent with sender address "${sender.address}" and sender run id "${sender.runId}".`
      : `You received a message from the agent with sender run id "${sender.runId}".`;

/** The text the receiving agent reads: the header, the message, and its reference files when it has any. */
export const receivedMessageEnvelope = (sender: ReceivedMessageSender, text: string, files: readonly string[] = []): string =>
  `${header(sender)}\nmessage:\n${text}${files.length ? `\n\nReference files:\n${files.map((file) => `- ${file}`).join("\n")}` : ""}`;

/** The form written above: an address and run id, a run id alone, or a run id on a peer node. */
const CURRENT_FORM = /^You received a message from the agent with (?:sender address "([^"]*)" and )?sender run id "([^"]*)"(?: on node "[^"]*")?\.\nmessage:\n/;
/** An older form, still in stored traces: `You received a message from sender name: <name>, [sender address: <addr>, ]sender id: <id>`. */
const OLDER_FORM = /^You received a message from sender name: ([^\n]*?), (?:sender address: ([^\n]*?), )?sender id: ([^\n]*)\nmessage:\n/;
const REFERENCE_FILES = /\n\nReference files:\n((?:- [^\n]*(?:\n|$))+)$/;

const splitReferenceFiles = (body: string): { text: string; files: string[] } => {
  const match = REFERENCE_FILES.exec(body);
  if (!match) return { text: body, files: [] };
  const files = match[1]!.split("\n").map((line) => line.replace(/^- /, "").trim()).filter(Boolean);
  return { text: body.slice(0, match.index), files };
};

/** A received message's envelope read back, or null when the text is not one (an ordinary user message). */
export const parseTeammateMessage = (content: string): TeammateMessage | null => {
  const current = CURRENT_FORM.exec(content);
  if (current) {
    const sender = current[1]?.trim() || current[2]!.trim();
    return { sender, ...splitReferenceFiles(content.slice(current[0].length)) };
  }
  const older = OLDER_FORM.exec(content);
  if (older) {
    const sender = older[2]?.trim() || older[1]!.trim();
    return { sender, ...splitReferenceFiles(content.slice(older[0].length)) };
  }
  return null;
};
