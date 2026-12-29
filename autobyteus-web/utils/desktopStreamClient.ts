import type { NodeEndpoints } from '~/types/node';
import { authorizedFetch } from '~/utils/remoteAccess/authorizedTransport';
import { buildAuthenticatedWebSocketUrl } from '~/utils/remoteAccess/websocketAuth';
import { isNeedsConnectingClose } from '~/utils/nodeCredentialRefusal';

/**
 * The client contract of the node's desktop streams, one viewer each:
 * - the node desktop (the agent's virtual desktop inside a Docker node): `GET <rest>/node-desktop` → `{ available }`,
 *   stream `<nodeDesktopWs>?mode=view|control[&access_token=]`;
 * - a computer's screen (its list is `utils/computersClient.ts`'s), stream
 *   `<computerDesktopWs>?computerId=<id>&mode=view|control[&access_token=]`;
 * - a computer of an open application, through its page: `<the page's stream address>?mode=view|control`. The address is
 *   under the page's path (`utils/application/applicationHostTransport.ts` builds it) and holds the page pass, which is
 *   the credential: no `access_token` goes beside it, and the address is never logged (autobyteus-986).
 * Only this file knows the queries and close codes of these streams, and the routes of the first two.
 */
export type DesktopMode = 'view' | 'control';

/** A desktop of the node itself: its node desktop or one of its computers. */
export type NodeDesktopTarget =
  | Readonly<{ kind: 'node' }>
  | Readonly<{ kind: 'computer'; computerId: string }>;

/** Which screen a viewer shows: a desktop of the node, or an application's computer at its page's address. */
export type DesktopTarget =
  | NodeDesktopTarget
  | Readonly<{ kind: 'application-computer'; streamUrl: string }>;

/** `gone`: the computer was removed (or is not ready); its tile has nothing more to show. */
export type DesktopViewerState = 'not-allowed' | 'unavailable' | 'gone' | 'too-many' | 'disconnected' | 'unreachable' | 'closed';

/** How a stream ended: the viewer state and the localization key of the text the viewer shows. */
export type DesktopStreamEnd = Readonly<{ state: DesktopViewerState; messageKey: string }>;

export const NODE_DESKTOP_TARGET: NodeDesktopTarget = Object.freeze({ kind: 'node' });

const MESSAGE_KEY_PREFIX = 'workspace.components.workspace.tools.DesktopTile';

const ended = (state: DesktopViewerState, message: string): DesktopStreamEnd => ({
  state,
  messageKey: `${MESSAGE_KEY_PREFIX}.${message}`,
});

export async function fetchNodeDesktop(endpoints: NodeEndpoints): Promise<{ available: boolean }> {
  const response = await authorizedFetch(`${endpoints.rest}/node-desktop`);
  if (!response.ok) {
    throw new Error(`The node answered ${response.status} for its node desktop.`);
  }
  const body = (await response.json()) as { available?: unknown };
  return { available: body.available === true };
}

export function desktopStreamUrl(
  endpoints: NodeEndpoints,
  target: DesktopTarget,
  mode: DesktopMode,
  credential: string | null,
): string {
  if (target.kind === 'application-computer') {
    const pageStream = new URL(target.streamUrl);
    pageStream.searchParams.set('mode', mode);
    return pageStream.toString();
  }
  const url = new URL(target.kind === 'node' ? endpoints.nodeDesktopWs : endpoints.computerDesktopWs);
  if (target.kind === 'computer') url.searchParams.set('computerId', target.computerId);
  url.searchParams.set('mode', mode);
  return credential ? buildAuthenticatedWebSocketUrl(url.toString(), credential) : url.toString();
}

/**
 * Maps the WebSocket close of a stream the viewer did not end itself to what the viewer shows.
 * 1005 (no status code) is a server shutdown (the WebSocket plugin closes its clients without a
 * code), so it reads as a disconnect with Reconnect. A code this table does not list also offers
 * Reconnect.
 */
export function viewerStateForClose(
  close: Readonly<{ code: number; reason: string }>,
  options: Readonly<{ desktopOwnerWindow?: boolean }> = {},
): DesktopStreamEnd {
  // autobyteus-437 (NA-11): this desktop's owner credential was revoked (Disconnect): the node needs connecting again.
  // Phones are revoked with their own code (REMOTE_ACCESS_DEVICE_REVOKED), so this wording never reaches a phone.
  if (close.code === 4403 && close.reason === 'NODE_CREDENTIAL_REVOKED') return ended('not-allowed', 'needs_connecting');
  // autobyteus-661 CR-T6-005: in a desktop window on a remote node, a credential refused or missing (4401 INVALID or
  // REQUIRED) means the same: this desktop needs connecting. A phone or a browser keeps "not allowed".
  if (options.desktopOwnerWindow && isNeedsConnectingClose(close)) return ended('not-allowed', 'needs_connecting');
  switch (close.code) {
    case 4401:
    case 4403:
      return ended('not-allowed', 'not_allowed');
    case 4404:
      if (close.reason === 'NODE_DESKTOP_UNAVAILABLE') return ended('unavailable', 'no_shared_desktop');
      // The computer is not on this node any more (removed, idle, or not ready).
      if (close.reason === 'COMPUTER_DESKTOP_UNAVAILABLE') return ended('gone', 'computer_gone');
      return ended('not-allowed', 'not_allowed');
    case 4429:
      // NODE_/COMPUTER_DESKTOP_TOO_MANY_VIEWERS: the node already serves its maximum of viewers (one count for both).
      return ended('too-many', 'too_many_viewers');
    case 4400:
      return ended('disconnected', 'connection_refused');
    case 1006:
      return ended('unreachable', 'cannot_reach_node');
    case 1000:
    case 1001:
      return ended('closed', 'disconnected');
    case 4502:
      return close.reason === 'COMPUTER_DESKTOP_DISCONNECTED'
        ? ended('disconnected', 'computer_disconnected')
        : ended('disconnected', 'desktop_disconnected');
    default:
      // 1005 (server shutdown) and any unlisted code.
      return ended('disconnected', 'desktop_disconnected');
  }
}
