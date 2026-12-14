import type { NodeEndpoints } from '~/types/node';
import { authorizedFetch } from '~/utils/remoteAccess/authorizedTransport';

/**
 * The client contract of the node's computers and Shared folders for the app (autobyteus-808 C-E), owner actions:
 * - `GET|POST <rest>/computers`, `POST <rest>/computers/<id>/start|stop|restart|close|access-code`,
 *   `PATCH|DELETE <rest>/computers/<id>`, `POST <rest>/computer-engine/restart`;
 * - `GET <rest>/shared-folders`, `POST <rest>/shared-folders/added`, `PATCH|DELETE <rest>/shared-folders/added/<name>`,
 *   `PUT <rest>/shared-folders/autobyteus-shared`.
 * A refusal is `{ code, message, … }` with a 4xx status; it is thrown as `NodeRefusal`. Only this file knows the routes.
 */
export type ComputerKind = 'plain' | 'autobyteus';
export type ComputerState = 'starting' | 'ready' | 'stopping' | 'stopped';
export type ComputerProgress = Readonly<{ what: 'desktop' | 'autobyteus' | 'release'; version: string | null; doneBytes: number; totalBytes: number }>;
export type ComputerNote =
  | Readonly<{ code: 'createdStopped' }>
  | Readonly<{ code: 'foldersLeftOut'; names: readonly string[] }>
  | Readonly<{ code: 'startFailed'; message: string }>;
export type ComputerOwner =
  | Readonly<{ kind: 'user'; name: string }>
  | Readonly<{
    kind: 'run'; runId: string; agentName: string | null; conversation: string | null;
    application: Readonly<{ applicationId: string; name: string }> | null;
  }>;

/** One computer of the node (kept by the user, or a run's temporary one). */
export type NodeComputer = Readonly<{
  computerId: string;
  kind: ComputerKind;
  state: ComputerState;
  owner: ComputerOwner;
  /** The list names it was given; `appliedFolders` are the ones its container has (they differ until its next start). */
  folders: readonly string[];
  appliedFolders: readonly string[];
  nodeId: string | null;
  nodeAddress: string | null;
  newRelease: string | null;
  progress: ComputerProgress | null;
  note: ComputerNote | null;
}>;

export type NodeComputers = Readonly<{
  computers: readonly NodeComputer[];
  limits: Readonly<{ running: number; kept: number }>;
  firstDownload: Readonly<{ plain: boolean; autobyteus: boolean }>;
}>;

export type FolderWaiting = 'add' | 'access' | null;
export type AddedFolder = Readonly<{ name: string; path: string; writable: boolean; canBeWritable: boolean; missing: boolean; waiting: FolderWaiting }>;
export type SharedRoot = Readonly<{ path: string; writable: boolean; canBeWritable: boolean; missing: boolean }>;
export type SharedFoldersList = Readonly<{ sharedRoot: SharedRoot; added: readonly AddedFolder[]; maxAdded: number }>;

/** Why a folder cannot be added (C-E `SHARED_FOLDER_REFUSED` `reason`, and `listed` for one already in the list). */
export type FolderRefusalReason =
  | 'home' | 'containsHome' | 'credentials' | 'library' | 'appData' | 'system'
  | 'insideShared' | 'insideAdded' | 'containsAdded' | 'notAFolder' | 'listed';

/** A refusal the node answered: its code, its message and its details. */
export class NodeRefusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Readonly<{ reason?: FolderRefusalReason; entry?: string | null; suggestedName?: string | null }> = {},
  ) {
    super(message);
    this.name = 'NodeRefusal';
  }
}

const call = async <T>(endpoints: NodeEndpoints, method: string, route: string, body?: Record<string, unknown>): Promise<T> => {
  const response = await authorizedFetch(`${endpoints.rest}${route}`, {
    method,
    ...(body ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
  });
  if (response.status === 204) return undefined as T;
  const answer = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (response.ok) return answer as T;
  if (answer && typeof answer.code === 'string') {
    const { code, message, reason, entry, suggestedName } = answer as Record<string, never>;
    throw new NodeRefusal(response.status, code, typeof message === 'string' ? message : code, { reason, entry, suggestedName });
  }
  throw new Error(`The node answered ${response.status} for ${method} ${route}.`);
};

const computer = (computerId: string) => `/computers/${encodeURIComponent(computerId)}`;
const added = (name: string) => `/shared-folders/added/${encodeURIComponent(name)}`;

export const computersClient = {
  list: (endpoints: NodeEndpoints) => call<NodeComputers>(endpoints, 'GET', '/computers'),
  create: (endpoints: NodeEndpoints, input: { name: string; kind: ComputerKind; folders: string[] }) =>
    call<NodeComputer>(endpoints, 'POST', '/computers', input),
  act: (endpoints: NodeEndpoints, computerId: string, action: 'start' | 'stop' | 'restart') =>
    call<NodeComputer>(endpoints, 'POST', `${computer(computerId)}/${action}`),
  close: (endpoints: NodeEndpoints, computerId: string) => call<void>(endpoints, 'POST', `${computer(computerId)}/close`),
  edit: (endpoints: NodeEndpoints, computerId: string, change: { name?: string; folders?: string[] }) =>
    call<NodeComputer>(endpoints, 'PATCH', computer(computerId), change),
  remove: (endpoints: NodeEndpoints, computerId: string) => call<void>(endpoints, 'DELETE', computer(computerId)),
  accessCode: async (endpoints: NodeEndpoints, computerId: string) =>
    (await call<{ accessCode: string }>(endpoints, 'POST', `${computer(computerId)}/access-code`)).accessCode,
  restartEngine: (endpoints: NodeEndpoints) => call<void>(endpoints, 'POST', '/computer-engine/restart'),
};

export const sharedFoldersClient = {
  list: (endpoints: NodeEndpoints) => call<SharedFoldersList>(endpoints, 'GET', '/shared-folders'),
  add: (endpoints: NodeEndpoints, path: string, name?: string) =>
    call<AddedFolder>(endpoints, 'POST', '/shared-folders/added', name === undefined ? { path } : { path, name }),
  setAccess: (endpoints: NodeEndpoints, name: string, writable: boolean) => call<AddedFolder>(endpoints, 'PATCH', added(name), { writable }),
  remove: (endpoints: NodeEndpoints, name: string) => call<void>(endpoints, 'DELETE', added(name)),
  setSharedRootAccess: (endpoints: NodeEndpoints, writable: boolean) =>
    call<SharedRoot>(endpoints, 'PUT', '/shared-folders/autobyteus-shared', { writable }),
};
