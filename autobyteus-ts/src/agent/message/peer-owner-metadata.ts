/**
 * An input another node's owner wrote into a run on this node (autobyteus-677 REQ-003, DEC-003): the owner is a person,
 * not a notice, and not this node's person. The tag names the owner's node; memory records it on the input's user trace
 * (`peer_owner_node`), so a conversation shows the message as that node's owner, live and read back.
 */
export const PEER_OWNER_METADATA_KEY = 'peer_owner';

/** Metadata entries that mark a message as written by the owner of `nodeName`. */
export const peerOwnerMetadata = (owner: Readonly<{ nodeName: string }>): Record<string, unknown> => ({
  [PEER_OWNER_METADATA_KEY]: { node_name: owner.nodeName },
});

/** The node whose owner wrote the message, or null (this node's person, an agent, or a malformed tag). */
export const readPeerOwnerNode = (metadata: Readonly<Record<string, unknown>> | null | undefined): string | null => {
  const value = metadata?.[PEER_OWNER_METADATA_KEY];
  if (!value || typeof value !== 'object') return null;
  const nodeName = (value as Record<string, unknown>).node_name;
  return typeof nodeName === 'string' && nodeName.trim() ? nodeName.trim() : null;
};
