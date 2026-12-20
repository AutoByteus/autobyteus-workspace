import type { Socket } from "node:net";
import { createServer, type Server, type TLSSocket } from "node:tls";
import type { FastifyInstance } from "fastify";
import type { NodeCertificate } from "./node-certificate.js";

const WAIT_MS = 5_000;
const TLS_HANDSHAKE = 0x16;
const secureSockets = new WeakMap<Socket, Socket>();

/** Only sockets handed to HTTP by our own successful handshake have a transport socket here. */
export const nodeTlsTransport = (socket: Socket): Socket | undefined => secureSockets.get(socket);

/** Install last, after the HTTP/WebSocket and client-close listeners, before listen(). */
export const installNodeHttpsPort = (app: FastifyInstance, certificate: NodeCertificate): void => {
  const server = app.server;
  const listeners = server.listeners("connection");
  const waiting = new Set<Socket>();
  let closing = false;
  let tls: Server | undefined;

  const handOver = (socket: Socket, raw = socket) => {
    waiting.delete(raw);
    if (closing) { socket.destroy(); return; }
    for (const listener of listeners) listener.call(server, socket);
  };

  const acceptTls = (socket: TLSSocket) => {
    // Node's TLS server wraps the socket received on "connection". Keep that association for the
    // private-network caller and gate; neither a proxy header nor another TLS listener can set it.
    const raw = (socket as TLSSocket & { _parent?: Socket })._parent;
    if (!raw || !waiting.has(raw)) { socket.destroy(); return; }
    secureSockets.set(socket, raw);
    handOver(socket, raw);
  };

  server.removeAllListeners("connection");
  server.on("connection", (raw: Socket) => {
    if (closing) { raw.destroy(); return; }
    waiting.add(raw);
    const expire = () => raw.destroy();
    raw.on("error", expire);
    raw.once("close", () => waiting.delete(raw));
    raw.setTimeout(WAIT_MS, expire);
    raw.once("readable", () => {
      const first = raw.read(1) as Buffer | null;
      if (!first || closing) { raw.destroy(); return; }
      raw.setTimeout(0);
      raw.off("timeout", expire);
      raw.unshift(first);
      if (first[0] !== TLS_HANDSHAKE) { handOver(raw); return; }
      if (!certificate.tls) { raw.destroy(); return; }
      if (!tls) {
        tls = createServer({ ...certificate.tls, handshakeTimeout: WAIT_MS }, acceptTls);
        tls.on("tlsClientError", (_error, socket) => socket.destroy());
      }
      tls.emit("connection", raw);
    });
  });
  app.addHook("preClose", async () => {
    closing = true;
    for (const raw of waiting) raw.destroy();
  });
};
