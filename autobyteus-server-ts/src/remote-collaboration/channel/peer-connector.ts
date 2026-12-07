import http from "node:http";
import type net from "node:net";
import tls from "node:tls";
import { Agent, type Dispatcher } from "undici";

/**
 * Where a peer is reached: its record's `address`, and its `machine` and the network `provider` it is on when it was
 * paired over the private network (both `null` when paired by plain address). A `provider` without a `machine` is the
 * routed provider whose VPN the pair was made over (autobyteus-736 C-4).
 */
export type PeerRoute = Readonly<{ address: string; machine: string | null; provider: string | null }>;

/** A machine on a network provider's network: where a found node or a pairing probe is asked through the relay. */
export type NetworkMachine = Readonly<{ provider: string; machine: string }>;
/** The route to `address` on that machine, or directly without one. */
export const routeOf = (address: string, on: NetworkMachine | null): PeerRoute =>
  Object.freeze({ address, machine: on?.machine ?? null, provider: on?.provider ?? null });

/** Which network provider is on here, and the name a provider is shown by (`PrivateNetworkRole`). */
export type NetworkProviderLookup = Readonly<{
  providerId(): Promise<string | null>;
  providerName(id: string): Promise<string>;
  /** autobyteus-736: `routed` for a provider whose peers are reached at their plain VPN address; `null` when not installed. */
  kindOf(id: string): Promise<"routed" | "overlay" | null>;
}>;

/**
 * A request's way to the peer: the URL to call, the path with query it signs (as the receiving node sees it), and the
 * dispatcher that carries it (directly, on a new connection each time; or through this node's network relay). Every
 * sender passes the dispatcher to `fetch` or `WebSocket` as given.
 */
export type PeerTarget =
  | Readonly<{ kind: "direct"; url: URL; pathWithQuery: string; dispatcher: Dispatcher }>
  | Readonly<{ kind: "relayed"; url: URL; pathWithQuery: string; dispatcher: Dispatcher }>
  | Readonly<{ kind: "unavailable"; detail: string }>;

/** The `fetch` option that carries a request the way its target says. */
export const fetchOptionsOf = (target: Readonly<{ dispatcher: Dispatcher | null }>): RequestInit =>
  (target.dispatcher ? { dispatcher: target.dispatcher } : {}) as RequestInit;

/** The network program's local relay (role action `relay`): an HTTP CONNECT proxy on 127.0.0.1, its credential new at every start. */
export type NetworkRelay = Readonly<{ port: number; credential: string }>;

/** The user name of the relay's Basic proxy credential; the password is the relay's credential (the network provider's program). */
export const NETWORK_RELAY_USER = "autobyteus";
/** How long the relay may take to open a tunnel. */
export const NETWORK_RELAY_CONNECT_TIMEOUT_MS = 10_000;

export const networkRelayAuthorization = (credential: string): string =>
  `Basic ${Buffer.from(`${NETWORK_RELAY_USER}:${credential}`, "utf8").toString("base64")}`;

/**
 * A request's URL and signed path at a peer (NA-9): the URL is the peer's address plus the node route; the signed path
 * is the node route with its query, as the receiving node sees it. A peer behind a gateway at a base path
 * (`https://gateway.example.com/autobyteus`) receives the route without that base path, so the base path is never
 * signed: one rule on both sides.
 */
export const peerRequestTarget = (address: string, routePath: string): Readonly<{ url: URL; pathWithQuery: string }> => {
  const url = new URL(`${address.replace(/\/+$/, "")}${routePath}`);
  const basePath = new URL(address).pathname.replace(/\/+$/, "");
  const nodePath = basePath && url.pathname.startsWith(`${basePath}/`) ? url.pathname.slice(basePath.length) : url.pathname;
  return Object.freeze({ url, pathWithQuery: `${nodePath}${url.search}` });
};

/** Opens a tunnel to `host:port` through the relay (HTTP CONNECT with the relay's credential); TLS over it for `https:`. */
export const openRelayTunnel = (relay: NetworkRelay, target: Readonly<{ hostname: string; port: number; tls: boolean; servername?: string }>): Promise<net.Socket> =>
  new Promise((resolve, reject) => {
    const host = target.hostname.includes(":") && !target.hostname.startsWith("[") ? `[${target.hostname}]` : target.hostname;
    const request = http.request({
      host: "127.0.0.1", port: relay.port, method: "CONNECT", path: `${host}:${target.port}`,
      headers: { host: `${host}:${target.port}`, "proxy-authorization": networkRelayAuthorization(relay.credential) },
    });
    request.setTimeout(NETWORK_RELAY_CONNECT_TIMEOUT_MS, () => request.destroy(Object.assign(new Error("the network relay did not open the tunnel in time"), { code: "ETIMEDOUT" })));
    request.once("connect", (response, socket, head) => {
      request.setTimeout(0);
      if (response.statusCode !== 200) {
        socket.destroy();
        reject(Object.assign(new Error(`the network relay answered HTTP ${response.statusCode}`), { relayStatus: response.statusCode }));
        return;
      }
      if (head.length) socket.unshift(head);
      if (!target.tls) return resolve(socket);
      const secure = tls.connect({ socket, servername: target.servername ?? target.hostname });
      secure.once("secureConnect", () => resolve(secure));
      secure.once("error", reject);
    });
    request.once("error", reject);
    request.end();
  });

const relayKey = (relay: NetworkRelay): string => `${relay.port}\n${relay.credential}`;
const NOT_ON = "it is on the private network, and this node's private network is not on";

/**
 * The only owner of the route to a peer (autobyteus-661 AR-003), used by every peer sender. A record paired by plain
 * address is reached directly at its `address`. A record with a `machine` was paired over the private network and is
 * reached only through this node's network relay (the network program's CONNECT relay): never around it, and only
 * while its own provider is the one on (autobyteus-737 REQ-016: "Tailscale is not on" otherwise). Without the relay
 * (no private network here, or it is not running) such a peer is unavailable, with the reason. A record with a routed
 * provider and no machine (autobyteus-736) is reached directly, only while that provider is on.
 */
export class PeerConnector {
  private relayed: Readonly<{ key: string; dispatcher: Agent }> | null = null;
  /**
   * Direct peers' dispatcher: no keep-alive (`pipelining: 0`), so every direct request opens its own connection
   * (autobyteus-685 E-9, FU-A4). A pooled socket to a peer process that was restarted on the same address can be reused
   * before its close is read, and the request then fails (`fetch failed`, ECONNRESET; reproduced by the E-4 trace). No
   * retry instead: not every peer request is deduplicated by its receiver (pieces, owner commands). Peer traffic is
   * low-rate and the WebSockets are long-lived, so a connection per request costs little.
   */
  private readonly direct = new Agent({ pipelining: 0 });

  constructor(private readonly dependencies: Readonly<{ networkRelay?(): Promise<NetworkRelay>; networkProvider?: NetworkProviderLookup }> = {}) {}

  async target(route: PeerRoute, routePath: string, options: Readonly<{ webSocket?: boolean }> = {}): Promise<PeerTarget> {
    let target: Readonly<{ url: URL; pathWithQuery: string }>;
    try {
      target = peerRequestTarget(options.webSocket ? route.address.replace(/^http/, "ws") : route.address, routePath);
    } catch {
      return Object.freeze({ kind: "unavailable", detail: `its address ${route.address} is not valid` });
    }
    if (route.machine === null && route.provider === null) return Object.freeze({ kind: "direct", ...target, dispatcher: this.direct });
    const { networkRelay, networkProvider } = this.dependencies;
    if (!networkProvider || route.provider === null) return Object.freeze({ kind: "unavailable", detail: NOT_ON });
    const on = await networkProvider.providerId().catch(() => null);
    if (on !== route.provider) {
      const name = await networkProvider.providerName(route.provider).catch(() => route.provider!);
      return Object.freeze({ kind: "unavailable", detail: `${name} is not on` });
    }
    // autobyteus-736 C-4: a peer paired over a routed provider's VPN is reached directly while that provider is on.
    if (route.machine === null) {
      return await networkProvider.kindOf(route.provider).catch(() => null) === "routed"
        ? Object.freeze({ kind: "direct", ...target, dispatcher: this.direct })
        : Object.freeze({ kind: "unavailable", detail: NOT_ON });
    }
    if (!networkRelay) return Object.freeze({ kind: "unavailable", detail: NOT_ON });
    let relay: NetworkRelay;
    try {
      relay = await networkRelay();
    } catch (error) {
      const code = (error as { code?: unknown } | null)?.code;
      return Object.freeze({ kind: "unavailable", detail: code === "PRIVATE_NETWORK_NOT_SET_UP" ? NOT_ON
        : `this node's network relay is not available (${error instanceof Error ? error.message : String(error)})` });
    }
    return Object.freeze({ kind: "relayed", ...target, dispatcher: this.dispatcherFor(relay) });
  }

  /** Closes the direct and the relay's connections (the server closes). */
  async close(): Promise<void> {
    const relayed = this.relayed;
    this.relayed = null;
    await Promise.all([this.direct.close().catch(() => undefined), relayed?.dispatcher.close().catch(() => undefined)]);
  }

  /** One dispatcher per relay start (port and credential); a new start replaces it and closes the old one's connections. */
  private dispatcherFor(relay: NetworkRelay): Dispatcher {
    const key = relayKey(relay);
    if (this.relayed?.key === key) return this.relayed.dispatcher;
    const previous = this.relayed;
    const dispatcher = new Agent({
      connect: (options, callback) => {
        const tlsWanted = options.protocol === "https:" || options.protocol === "wss:";
        const port = Number(options.port) || (tlsWanted ? 443 : 80);
        openRelayTunnel(relay, { hostname: options.hostname, port, tls: tlsWanted, servername: options.servername ?? undefined })
          .then((socket) => callback(null, socket), (error: Error) => callback(error, null));
      },
    });
    this.relayed = Object.freeze({ key, dispatcher });
    void previous?.dispatcher.close().catch(() => undefined);
    return dispatcher;
  }
}
