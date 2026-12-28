// The way through the network provider's relay, used by PeerConnector and by the carrier process (autobyteus-834). Only
// `node:` imports: the carrier is a process of its own.
import http from "node:http";
import type net from "node:net";
import tls from "node:tls";

/** The network program's local relay (role action `relay`): an HTTP CONNECT proxy on 127.0.0.1, its credential new at every start. */
export type NetworkRelay = Readonly<{ port: number; credential: string }>;

/** The user name of the relay's Basic proxy credential; the password is the relay's credential (the network provider's program). */
export const NETWORK_RELAY_USER = "autobyteus";
/** How long the relay may take to open a tunnel. */
export const NETWORK_RELAY_CONNECT_TIMEOUT_MS = 10_000;

export const networkRelayAuthorization = (credential: string): string =>
  `Basic ${Buffer.from(`${NETWORK_RELAY_USER}:${credential}`, "utf8").toString("base64")}`;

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
