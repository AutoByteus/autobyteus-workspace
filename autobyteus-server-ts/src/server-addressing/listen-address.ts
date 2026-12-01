import { normalizeClientAddress } from "../node-access/domain/client-address.js";

/** Where the node's HTTP server listens: the `--host` and `--port` it was started with. */
export type ListenAddress = Readonly<{ host: string; port: number }>;

const WILDCARD_IPV4 = new Set(["", "0.0.0.0"]);
const WILDCARD_ANY = new Set(["::", "[::]"]);

/**
 * Whether a server listening on `listenHost` accepts connections to the interface address `address` (autobyteus-661,
 * access codes: an address goes into a code only when the node really listens there, not merely when network admission
 * would let a caller from it in). `0.0.0.0` listens on every IPv4 address; `::` on every address (Node opens it dual
 * stack); a specific address only on itself. Loopback or a host name listens on no interface address another computer
 * can reach.
 */
export const listensOn = (listenHost: string, address: string): boolean => {
  const host = listenHost.trim().toLowerCase();
  const target = normalizeClientAddress(address);
  if (!target) return false;
  if (WILDCARD_ANY.has(host)) return true;
  if (WILDCARD_IPV4.has(host)) return target.family === "ipv4";
  const listened = normalizeClientAddress(host);
  return listened !== null && listened.normalized === target.normalized;
};

/** `host:port` for an access code, with an IPv6 host in brackets. */
export const hostPort = (address: string, port: number): string =>
  `${address.includes(":") ? `[${address}]` : address}:${port}`;
