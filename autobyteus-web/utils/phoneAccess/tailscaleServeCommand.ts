import type { NodeEntry } from '~/types/node';
import type { TailscaleServeStatus } from '~/types/remoteAccess';

const MACOS_TAILSCALE_EXECUTABLE = '/Applications/Tailscale.app/Contents/MacOS/Tailscale';
/** The first HTTPS port given to a node on this computer other than the desktop's own (which uses 443). */
export const FIRST_EXTRA_SERVE_HTTPS_PORT = 8443;
/** Room for 100 nodes on one computer: 8443…8542 (Technically Possible but Unsupported/Contrived beyond that). */
const EXTRA_SERVE_HTTPS_PORT_COUNT = 100;
const LAST_EXTRA_SERVE_HTTPS_PORT = FIRST_EXTRA_SERVE_HTTPS_PORT + EXTRA_SERVE_HTTPS_PORT_COUNT - 1;

const isLoopbackBaseUrl = (baseUrl: string): boolean => {
  try {
    const host = new URL(baseUrl).hostname.toLowerCase();
    return host === 'localhost' || host === '[::1]' || host.startsWith('127.');
  } catch {
    return false;
  }
};

/**
 * D-4 step 1: the Tailscale Serve HTTPS port a node on this computer would keep if it is free. `embedded` is the
 * desktop's own node (443). A `local_container` node registered at a loopback address gets `8443 + k`, where `k` is
 * its position among this desktop's non-embedded loopback entries ordered by when they were added, so adding a node
 * never changes another node's command. A `local_container` node registered at this computer's non-loopback address
 * (MP-001: added with its access code) has no preferred port. Never called for `remote`.
 */
export const preferredTailscaleServePort = (
  kind: 'embedded' | 'local_container',
  entryId: string,
  entries: readonly NodeEntry[],
): number | null => {
  if (kind === 'embedded') return 443;
  const onThisComputerLoopback = entries
    .filter((entry) => entry.nodeType !== 'embedded' && isLoopbackBaseUrl(entry.baseUrl))
    .sort((left, right) => left.createdAt.localeCompare(right.createdAt) || left.id.localeCompare(right.id));
  const position = onThisComputerLoopback.findIndex((entry) => entry.id === entryId);
  return position < 0 || position >= EXTRA_SERVE_HTTPS_PORT_COUNT ? null : FIRST_EXTRA_SERVE_HTTPS_PORT + position;
};

/**
 * D-4 step 2 (REQ-004…006, DEC-010): the Serve HTTPS port to use or propose, and whether it could not be confirmed
 * free. Always returns a port; the caller never falls back to a placeholder.
 */
export const chooseTailscaleServePort = (input: {
  preferredPort: number | null;
  nodePort: number;
  serve: TailscaleServeStatus;
}): { port: number; portUnconfirmed: boolean } => {
  const { preferredPort, nodePort, serve } = input;
  if (serve.status === 'unreadable') {
    return { port: preferredPort ?? FIRST_EXTRA_SERVE_HTTPS_PORT, portUnconfirmed: true };
  }

  const mappedToNode = serve.servedPorts.filter((served) => served.localPort === nodePort).map((served) => served.port);
  if (mappedToNode.length > 0) {
    const port = preferredPort !== null && mappedToNode.includes(preferredPort) ? preferredPort : Math.min(...mappedToNode);
    return { port, portUnconfirmed: false };
  }

  const usedPorts = new Set(serve.servedPorts.map((served) => served.port));
  if (preferredPort !== null && !usedPorts.has(preferredPort)) {
    return { port: preferredPort, portUnconfirmed: false };
  }
  for (let port = FIRST_EXTRA_SERVE_HTTPS_PORT; port <= LAST_EXTRA_SERVE_HTTPS_PORT; port += 1) {
    if (!usedPorts.has(port)) {
      return { port, portUnconfirmed: false };
    }
  }
  // Technically Possible but Unsupported/Contrived (100 Serve ports already used): the pure function stays total.
  return { port: preferredPort ?? FIRST_EXTRA_SERVE_HTTPS_PORT, portUnconfirmed: true };
};

/** The `tailscale` program on this computer: the app's binary on macOS, the command elsewhere. */
export const tailscaleExecutable = (platform: string): string =>
  /mac/i.test(platform) ? MACOS_TAILSCALE_EXECUTABLE : 'tailscale';

/**
 * The one optional command that gives a node an `https://` name on the user's Tailscale network (REQ-008).
 * AutoByteus shows it and never runs it. No `serve reset`: it would remove the user's other Serve mappings.
 */
export const buildTailscaleServeCommand = (input: {
  platform: string;
  nodePort: number;
  /** `443` for the desktop's own node. */
  httpsPort: number;
}): string => {
  const executable = tailscaleExecutable(input.platform);
  const quoted = executable.includes(' ') ? `"${executable}"` : executable;
  return input.httpsPort === 443
    ? `${quoted} serve --bg ${input.nodePort}`
    : `${quoted} serve --bg --https=${input.httpsPort} ${input.nodePort}`;
};
