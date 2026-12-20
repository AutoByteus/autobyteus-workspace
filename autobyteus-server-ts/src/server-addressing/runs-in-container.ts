import fs from "node:fs";

let cached: boolean | null = null;

/**
 * Whether this server runs in a container (one-nodes-tab REQ-708): Docker creates `/.dockerenv` in every container.
 * Read once per process. It decides requests too: in a container, network admission admits every arrival (the node access
 * model's NA-4; `NodeNetworkService.readAdmissionFacts`), and it also shapes the node's network facts, the loopback
 * peer-address hint, the access-code address, the private-network role and which extensions are available.
 */
export const runsInContainer = (): boolean => {
  cached ??= fs.existsSync("/.dockerenv");
  return cached;
};
