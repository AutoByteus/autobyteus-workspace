/** The entry ID of the desktop's embedded local node. */
export const EMBEDDED_ENTRY_ID = 'embedded-local';
/** The window's node list in browser mode (no Electron API). */
export const NODE_REGISTRY_STORAGE_KEY = 'autobyteus.node_registry';

export type NodeType = 'embedded' | 'remote';

/** A node's ID (`srv_…`), as `/rest/remote-access/status` answers it. */
export const NODE_ID_PATTERN = /^srv_[A-Za-z0-9_-]{32,}$/;

export function isNodeId(value: unknown): value is string {
  return typeof value === 'string' && NODE_ID_PATTERN.test(value);
}

/**
 * An entry: this desktop's record of a node it can open. `id` is the entry's own ID (other records refer to it as
 * `entryId`); `nodeId` is the node's ID (`srv_…`), learned when this desktop reaches the node at `baseUrl` (absent:
 * not learned yet). The Nodes page joins the entries with this node's peers by it (one-nodes-tab DEC-701).
 */
export interface NodeEntry {
  id: string;
  name: string;
  baseUrl: string;
  nodeType: NodeType;
  nodeId?: string;
  /**
   * "Update automatically" for a remote node (autobyteus-356): the desktop updates it to the desktop's version. Absent
   * means off; never set on the embedded entry.
   */
  autoUpdate?: true;
  createdAt: string;
  updatedAt: string;
}

export interface NodeEndpoints {
  graphqlHttp: string;
  graphqlWs: string;
  rest: string;
  agentWs: string;
  teamWs: string;
  orgWs: string;
  /** Collaboration root of a standalone Agent run (its task children). */
  agentCollaborationWs: string;
  /** The node's Project and Task change feed. */
  projectsWs: string;
  /** autobyteus-732 (record F): the node's running applications. Owner windows only. */
  runningApplicationsWs: string;
  userActionRequestsWs: string;
  /** autobyteus-461 SR-083: each run's statuses by run ID, and its rows' change notice. */
  runStatusWs: string;
  /** autobyteus-461 G-D1: a peer's run, opened by its own identity, in the agent stream's protocol. */
  peerRunWs: string;
  /** The node's agent, team, org and package catalog change feed. */
  agentPackageDefinitionsWs: string;
  updateNotificationsWs: string;
  terminalWs: string;
  /** One viewer stream of the node desktop (the agent's virtual desktop of a Docker node). */
  nodeDesktopWs: string;
  /** One viewer stream of a computer's screen (autobyteus-739); owner windows only. */
  computerDesktopWs: string;
  fileExplorerWs: string;
  health: string;
}

export interface WindowNodeContext {
  nodeSharesThisComputer: boolean;
  windowId: number;
  /** The entry this window is bound to. */
  entryId: string;
}

export interface NodeRegistrySnapshot {
  version: number;
  nodes: NodeEntry[];
}

export interface AddNodeRegistryChange {
  type: 'add';
  node: NodeEntry;
}

export interface RemoveNodeRegistryChange {
  type: 'remove';
  entryId: string;
}

export interface RenameNodeRegistryChange {
  type: 'rename';
  entryId: string;
  name: string;
}

/**
 * Sets or replaces an entry's `nodeId` with the node ID its own address answered (one-nodes-tab AR-003); a no-op
 * when it is equal.
 */
export interface IdentifyNodeRegistryChange {
  type: 'identify';
  entryId: string;
  nodeId: string;
}

/**
 * Turns a remote entry's "Update automatically" on or off (autobyteus-356); `false` removes the field. Refused for the
 * embedded entry.
 */
export interface SetAutoUpdateNodeRegistryChange {
  type: 'set-auto-update';
  entryId: string;
  enabled: boolean;
}

export type NodeRegistryChange =
  | AddNodeRegistryChange
  | RemoveNodeRegistryChange
  | RenameNodeRegistryChange
  | IdentifyNodeRegistryChange
  | SetAutoUpdateNodeRegistryChange;

/**
 * The revocation of this app's owner credential on a node removed from the list (autobyteus-437 REQ-011), as the
 * desktop carried it out (autobyteus-685 E3-1): `revoked` (the node answered 204, or 404 or 401: nothing of it left
 * there), `noCredential` (this app held none for that entry), `refused` (the node answered otherwise, with its code and
 * message), `unreachable` (no answer). The list change itself is made whatever the revocation does.
 */
export type NodeCredentialRevocation =
  | { outcome: 'revoked' }
  | { outcome: 'noCredential' }
  | { outcome: 'refused'; code: string; message: string }
  | { outcome: 'unreachable'; message: string; reason?: 'timeout' | 'refused' | 'not_found' | 'unreachable' };

/** What the desktop answers a registry change with: the new list, and for a removal the credential's revocation. */
export interface NodeRegistryChangeResult {
  snapshot: NodeRegistrySnapshot;
  revocation?: NodeCredentialRevocation;
}
