/**
 * The carrier (autobyteus-834, design part 3): a process of the node's own that carries every encrypted stream between
 * own nodes, so bytes keep flowing while the node's main thread is busy, even when the node itself waits for a file of a
 * shared folder. The node decides; this process only carries. It does the WebSocket, TLS 1.3 with both certificates
 * compared, the opening line inside TLS, the liveness pings and the joining of each stream to a local socket. It makes its
 * own certificate at its start and keeps it in memory; the node's signing key never comes here. It never logs what it
 * carries, and it ends when the channel to its node closes.
 *
 * `StreamCarrier` starts this file; nothing imports it, and it imports nothing else of the server than what is below.
 */
import { createPublicKey, verify, X509Certificate } from "node:crypto";
import type http from "node:http";
import net from "node:net";
import tls from "node:tls";
import type { Duplex } from "node:stream";
import { certificateFingerprint } from "autobyteus-ts/node-certificate/certificate-fingerprint.js";
import WebSocket, { createWebSocketStream, WebSocketServer, type ClientOptions } from "ws";
import { selfSignedCertificate } from "../../../node-https/self-signed-certificate.js";
import { openRelayTunnel } from "../relay-tunnel.js";
import {
  STREAM_OPENING_MAX_BYTES,
  streamAcceptedText,
  type CarrierRelay,
  type CarrierTarget,
  type CarrierToNode,
  type NodeToCarrier,
  type StreamAcceptedFrame,
  type StreamDecision,
  type StreamOpenFailure,
} from "../stream-carrier/carrier-messages.js";

/** A ping every 2 s; 6 s without a received byte ends a stream, looked at every second. */
const PING_MS = 2_000;
const SILENT_MS = 6_000;
const CHECK_MS = 1_000;
/** Connecting to the peer and its upgrade. */
const CONNECT_MS = 5_000;
/** From the start of a stream until its bytes flow. */
const OPENING_MS = 15_000;
/** After a stream ended, how long its last bytes get to leave. */
const FLUSH_MS = 1_000;
const HIGH_WATER = 1 << 20;
const MAX_MESSAGE_BYTES = 16 * 1024 * 1024;

const pem = selfSignedCertificate();
const certificate = certificateFingerprint(new X509Certificate(pem).raw);
const upgrades = new WebSocketServer({ noServer: true, perMessageDeflate: false, maxPayload: MAX_MESSAGE_BYTES });
const streams = new Map<number, CarriedStream>();

const say = (message: CarrierToNode): void => { process.send?.(message, undefined, undefined, () => undefined); };
const messageOf = (error: unknown): string => error instanceof Error ? error.message : String(error);

/** One stream of either side: what it holds, and its one end. */
class CarriedStream {
  /** The connection to the peer, its encryption and the local socket it is joined to. */
  private socket: net.Socket | null = null;
  private ws: WebSocket | null = null;
  private secure: tls.TLSSocket | null = null;
  private local: net.Socket | null = null;
  private heard = Date.now();
  private over = false;
  private decided: ((decision: StreamDecision) => void) | null = null;
  private ping: NodeJS.Timeout | null = null;
  private check: NodeJS.Timeout | null = null;
  private readonly deadline: NodeJS.Timeout;
  onEnd: (why: string) => void = () => undefined;

  constructor(readonly id: number) {
    streams.set(id, this);
    this.deadline = setTimeout(() => this.end("it was not opened in time"), OPENING_MS);
  }

  /** The raw connection, before there is a WebSocket on it. */
  holds(socket: net.Socket): void { this.socket = socket; }

  connects(ws: WebSocket): void {
    this.ws = ws;
    ws.on("error", (error) => this.end(error.message));
    ws.on("close", () => this.end("the connection closed"));
  }

  /** The WebSocket is open on `socket`: pings from here, and any byte that arrives counts as life. */
  opened(socket: net.Socket): void {
    this.socket = socket;
    socket.setNoDelay(true);
    this.heard = Date.now();
    socket.on("data", () => { this.heard = Date.now(); });
    this.ping = setInterval(() => { if (this.ws?.readyState === WebSocket.OPEN) this.ws.ping(); }, PING_MS);
    this.check = setInterval(() => { if (Date.now() - this.heard > SILENT_MS) this.end("the other node went silent"); }, CHECK_MS);
  }

  encrypts(secure: tls.TLSSocket, under: Duplex): void {
    this.secure = secure;
    under.on("error", (error) => this.end(error.message));
    secure.on("error", (error) => this.end(error.message));
    secure.on("close", () => this.end("the encrypted stream closed"));
  }

  /** Asks the node what to do with an accepted stream's opening line. */
  ask(input: unknown): Promise<StreamDecision> {
    return new Promise((resolve) => {
      this.decided = resolve;
      say({ type: "opening", stream: this.id, input });
    });
  }

  decide(decision: StreamDecision): void { this.decided?.(decision); }

  /** Joins the stream to its local socket; `before` writes or answers what precedes the first byte. */
  join(to: CarrierTarget, before: () => void): Promise<void> {
    const secure = this.secure!;
    return new Promise((resolve, reject) => {
      const local = net.connect(to.socketPath);
      this.local = local;
      local.once("error", (error) => { reject(error); this.end(`the local socket failed: ${error.message}`); });
      local.once("connect", () => {
        if (this.over) return reject(new Error("the stream ended"));
        clearTimeout(this.deadline);
        if (to.firstLine !== undefined) local.write(`${to.firstLine}\n`);
        before();
        // No half-closed stream: whichever end closes first ends it on both nodes.
        secure.pipe(local, { end: false });
        local.pipe(secure, { end: false });
        secure.once("end", () => this.end("closed by the other node"));
        local.once("end", () => this.end("the local socket closed"));
        local.once("close", () => this.end("the local socket closed"));
        resolve();
      });
    });
  }

  end(why: string): void {
    if (this.over) return;
    this.over = true;
    streams.delete(this.id);
    clearTimeout(this.deadline);
    if (this.ping) clearInterval(this.ping);
    if (this.check) clearInterval(this.check);
    this.local?.end();
    this.secure?.end();
    const { socket, ws, secure, local } = this;
    setTimeout(() => {
      secure?.destroy();
      local?.destroy();
      ws?.terminate();
      socket?.destroy();
    }, FLUSH_MS);
    this.onEnd(why);
    say({ type: "ended", stream: this.id, why });
  }
}

/** One line of JSON from the encrypted stream; what follows it stays there for the joined socket. */
const readLine = (stream: Duplex): Promise<unknown> => new Promise((resolve, reject) => {
  let have = Buffer.alloc(0);
  const stop = () => { stream.off("readable", read); stream.off("end", closed); stream.off("close", closed); };
  const fail = (text: string) => { stop(); reject(new Error(text)); };
  const closed = () => fail("the stream closed before its opening line");
  const read = () => {
    for (let chunk = stream.read() as Buffer | null; chunk !== null; chunk = stream.read() as Buffer | null) {
      have = Buffer.concat([have, chunk]);
      const at = have.indexOf("\n");
      if (at < 0) {
        if (have.length > STREAM_OPENING_MAX_BYTES) return fail("the opening line is too long");
        continue;
      }
      stop();
      if (have.length > at + 1) stream.unshift(have.subarray(at + 1));
      try { resolve(JSON.parse(have.subarray(0, at).toString("utf8"))); } catch { reject(new Error("the opening line is not JSON")); }
      return;
    }
  };
  stream.on("readable", read);
  stream.on("end", closed);
  stream.on("close", closed);
  read();
});

const fingerprintOfPeer = (secure: tls.TLSSocket): string | null => {
  const raw = secure.getPeerCertificate()?.raw;
  return raw ? certificateFingerprint(raw) : null;
};

const signedByPeer = (peerKey: string, signature: string, frame: StreamAcceptedFrame): boolean => {
  try {
    return verify(null, Buffer.from(streamAcceptedText(signature, frame.certificate), "utf8"),
      createPublicKey({ key: Buffer.from(peerKey, "base64"), format: "der", type: "spki" }), Buffer.from(frame.signature, "base64url"));
  } catch {
    return false;
  }
};

/** The connection to a peer behind the network provider's relay: a CONNECT tunnel, with TLS over it for `wss:`. */
const throughRelay = (relay: CarrierRelay, url: URL) => (_options: unknown, done: (error: Error | null, socket?: net.Socket) => void): void => {
  const secured = url.protocol === "wss:";
  openRelayTunnel(relay, { hostname: url.hostname.replace(/^\[|\]$/g, ""), port: Number(url.port) || (secured ? 443 : 80), tls: secured })
    .then((socket) => done(null, socket), (error: Error) => done(error));
};

const open = (message: Extract<NodeToCarrier, { type: "open" }>): void => {
  const stream = new CarriedStream(message.stream);
  let answered = false;
  const answer = (result: Extract<CarrierToNode, { type: "opened" }>["result"]) => {
    if (answered) return;
    answered = true;
    say({ type: "opened", stream: stream.id, result });
  };
  const fail = (failure: StreamOpenFailure) => {
    answer({ ok: false, ...failure });
    stream.end(failure.kind);
  };
  stream.onEnd = (why) => answer({ ok: false, kind: "failed", detail: why });

  const relayed = message.relay ? { createConnection: throughRelay(message.relay, new URL(message.url)) } as unknown as ClientOptions : {};
  const ws = new WebSocket(message.url, { headers: { ...message.headers }, handshakeTimeout: CONNECT_MS, perMessageDeflate: false,
    maxPayload: MAX_MESSAGE_BYTES, ...relayed });
  // Before the stream's own listeners: a failure to connect is "unreachable".
  ws.once("error", (error) => fail({ kind: "unreachable", detail: error.message }));
  stream.connects(ws);
  let socket: net.Socket | null = null;
  ws.once("upgrade", (response) => { socket = response.socket; });
  ws.once("unexpected-response", (_request, response) => {
    const chunks: Buffer[] = [];
    let size = 0;
    response.on("data", (chunk: Buffer) => { if ((size += chunk.length) <= STREAM_OPENING_MAX_BYTES) chunks.push(chunk); });
    response.on("end", () => fail({ kind: "answered", status: response.statusCode ?? 0, body: Buffer.concat(chunks).toString("utf8") }));
  });
  ws.once("open", () => {
    ws.removeAllListeners("error");
    ws.on("error", (error) => stream.end(error.message));
    stream.opened(socket!);
  });
  ws.once("message", (data) => {
    void (async () => {
      const frame = JSON.parse(data.toString()) as StreamAcceptedFrame;
      if (!signedByPeer(message.peerKey, message.signature, frame)) throw new Error("the answer is not signed by the peer");
      const under = createWebSocketStream(ws, { highWaterMark: HIGH_WATER });
      const secure = tls.connect({ socket: under, cert: pem, key: pem, minVersion: "TLSv1.3", rejectUnauthorized: false });
      stream.encrypts(secure, under);
      await new Promise<void>((resolve) => secure.once("secureConnect", resolve));
      if (fingerprintOfPeer(secure) !== frame.certificate) throw new Error("the peer presented another certificate");
      secure.write(`${JSON.stringify(message.input)}\n`);
      const reply = await readLine(secure) as Readonly<{ ok?: unknown; output?: unknown }>;
      if (reply.ok !== true) return fail({ kind: "refused", output: reply.output });
      await stream.join(message.to, () => answer({ ok: true, output: reply.output }));
    })().catch((error: unknown) => fail({ kind: "failed", detail: messageOf(error) }));
  });
};

const accept = (message: Extract<NodeToCarrier, { type: "accept" }>, socket: net.Socket | undefined): void => {
  const stream = new CarriedStream(message.stream);
  // A connection that broke while it was handed over must not stay open.
  if (!socket || socket.destroyed) return stream.end("the connection closed before it was handed over");
  stream.holds(socket);
  let upgraded = false;
  socket.on("error", () => undefined);
  socket.once("close", () => { if (!upgraded) stream.end("the connection closed before the upgrade"); });
  const request = { method: message.method, url: message.url, headers: message.headers } as http.IncomingMessage;
  upgrades.handleUpgrade(request, socket, Buffer.alloc(0), (ws) => {
    upgraded = true;
    stream.connects(ws);
    stream.opened(socket);
    const under = createWebSocketStream(ws, { highWaterMark: HIGH_WATER });
    const secure = new tls.TLSSocket(under, { isServer: true, cert: pem, key: pem, minVersion: "TLSv1.3", requestCert: true, rejectUnauthorized: false });
    stream.encrypts(secure, under);
    ws.send(JSON.stringify(message.frame));
    secure.once("secure", () => {
      void (async () => {
        if (fingerprintOfPeer(secure) !== message.pinned) throw new Error("the other node presented another certificate");
        const decision = await stream.ask(await readLine(secure));
        if (!decision.accepted) {
          secure.end(`${JSON.stringify({ ok: false, output: decision.output })}\n`);
          return stream.end("the extension refused it");
        }
        await stream.join(decision.to, () => secure.write(`${JSON.stringify({ ok: true, output: decision.output })}\n`));
        say({ type: "joined", stream: stream.id });
      })().catch((error: unknown) => stream.end(messageOf(error)));
    });
  });
};

process.on("message", (message: NodeToCarrier, handle: unknown) => {
  switch (message.type) {
    case "open": return open(message);
    case "accept": return accept(message, handle as net.Socket | undefined);
    case "decision": return streams.get(message.stream)?.decide(message.decision);
    case "end": return streams.get(message.stream)?.end(message.why);
  }
});
// The node ended, and with it every stream.
process.on("disconnect", () => process.exit(0));
say({ type: "ready", certificate });
