import { parseIpv4 } from '~/utils/privateNetwork/ipv4';
import type { PhoneNodeKind } from './phoneConnectionWays';

/**
 * D-5: true when the trimmed name is an address rather than a chosen name. It contains `://`; or, with an optional
 * `:<digits>` suffix removed, is an IPv4 address, `localhost`, or a bracketed or colon-containing IPv6 literal.
 */
export const isAddressLikeName = (name: string): boolean => {
  const trimmed = name.trim();
  if (trimmed.includes('://')) return true;
  const withoutPort = trimmed.replace(/:\d+$/, '');
  if (withoutPort.toLowerCase() === 'localhost') return true;
  if (parseIpv4(withoutPort) !== null) return true;
  return withoutPort.startsWith('[') || withoutPort.includes(':');
};

const dockerLabel = (nodePort: number): string => `Docker ${nodePort}`;

/**
 * D-5 (REQ-008): the phone-facing node name, never an address. `nodePort` is `portOfBaseUrl(registry baseUrl)`,
 * which always gives a number. `targetNetwork` is the node's own network report (`null` only when it could not be
 * read, in which case the registry name is kept, as today); `hostComputerName` is this computer's name, known only
 * for a `local_container` node (the embedded node's own report).
 */
export const phoneFacingNodeName = (input: {
  kind: PhoneNodeKind;
  registryName: string;
  nodePort: number;
  targetNetwork: { computerName: string; runsInContainer: boolean } | null;
  hostComputerName: string | null;
}): string => {
  const { kind, registryName, nodePort, targetNetwork, hostComputerName } = input;

  if (kind === 'embedded') {
    return targetNetwork?.computerName || registryName;
  }
  if (!targetNetwork || !isAddressLikeName(registryName)) {
    return registryName;
  }
  if (kind === 'local_container') {
    return hostComputerName ? `${hostComputerName} — ${dockerLabel(nodePort)}` : dockerLabel(nodePort);
  }
  // remote
  return targetNetwork.runsInContainer ? dockerLabel(nodePort) : (targetNetwork.computerName || registryName);
};
