import { fork, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import type { IncomingHttpHeaders } from "node:http";
import type { Socket } from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CarrierToNode, NodeToCarrier, StreamAcceptedFrame, StreamDecision, StreamOpenFailure, StreamOpening } from "./carrier-messages.js";

/** One stream as either side holds it. `ended` resolves once, with a word for the log; it never rejects. */
export type StreamConnection = Readonly<{ ended: Promise<string>; end(): void }>;

/** Whose stream it is, so that an unpaired node's or a turned-off extension's streams can be ended. */
export type StreamOwner = Readonly<{ peerNodeId: string; extensionId: string }>;

export type OpenedStream =
  | Readonly<{ ok: true; output: unknown; connection: StreamConnection }>
  | Readonly<{ ok: false }> & StreamOpenFailure;

export type AcceptedStream = Readonly<{
  /** The admitted upgrade request and its raw connection. */
  method: string;
  url: string;
  headers: IncomingHttpHeaders;
  socket: Socket;
  /** The first frame, signed for this carrier's certificate. */
  frame: StreamAcceptedFrame;
  /** The opener's certificate fingerprint, from the signed request. */
  pinned: string;
  /** What to do with the opening line. A throw ends the stream. */
  decide(input: unknown): Promise<StreamDecision>;
  /** Called when the bytes flow. */
  joined(connection: StreamConnection): void;
}>;

/** A carrier that does not say it is ready within this time counts as failed. */
const READY_TIMEOUT_MS = 10_000;
/** How long a closing node waits for the carrier to be gone. */
const EXIT_WAIT_MS = 2_000;

/** The carrier's compiled file, beside this one; run from the sources (tests), the built one of this package. */
const carrierEntrypoint = (): string => {
  const sibling = fileURLToPath(new URL("../carrier-process/carrier-process.js", import.meta.url));
  if (fs.existsSync(sibling)) return sibling;
  const built = sibling.replace(`${path.sep}src${path.sep}`, `${path.sep}dist${path.sep}`);
  if (built !== sibling && fs.existsSync(built)) return built;
  throw new Error(`The stream carrier is not built: ${sibling}`);
};

type Stream = {
  readonly id: number;
  readonly owner: StreamOwner;
  readonly connection: StreamConnection;
  settle(why: string): void;
  opened?: (result: OpenedStream) => void;
  accepting?: AcceptedStream;
};

type Carrier = Readonly<{ child: ChildProcess; certificate: Promise<string> }>;

/**
 * The node's side of its carrier process (autobyteus-834 DS-002, the carrier's life): started at the first stream, one for
 * all streams, kept until the node ends. When it dies, every stream's `ended` resolves and the next use starts a new one.
 * The node never touches a stream's bytes.
 */
export class StreamCarrier {
  private carrier: Carrier | null = null;
  private readonly streams = new Map<number, Stream>();
  private lastStream = 0;
  private closed = false;

  constructor(private readonly options: Readonly<{ entrypoint?: string }> = {}) {}

  /** The fingerprint of the carrier's certificate (it is started if it is not running). */
  certificate(): Promise<string> {
    return this.running().certificate;
  }

  async open(owner: StreamOwner, opening: StreamOpening): Promise<OpenedStream> {
    await this.certificate();
    return new Promise((resolve) => {
      const stream = this.add(owner);
      stream.opened = resolve;
      this.send({ type: "open", stream: stream.id, ...opening });
    });
  }

  /** Hands an admitted connection to the carrier; the upgrade request has not been answered. */
  async accept(owner: StreamOwner, accepting: AcceptedStream): Promise<StreamConnection> {
    await this.certificate();
    const stream = this.add(owner);
    stream.accepting = accepting;
    const { method, url, headers, frame, pinned, socket } = accepting;
    const message: NodeToCarrier = { type: "accept", stream: stream.id, method, url, headers, frame, pinned };
    // The connection leaves this process. `socket.server` may name the HTTP server for a connection another server
    // accepted (the private network's caller socket): handed over like that, Node would count it off the wrong server,
    // and the accepting one would never finish closing. So Node tracks it for neither.
    (socket as Socket & { server?: unknown }).server = null;
    this.running().child.send(message, socket, {}, (error) => {
      // Sent, the socket here is empty; destroying it gives the accepting server its count back.
      socket.destroy();
      if (error) this.finish(stream, "the connection could not be handed to the carrier");
    });
    return stream.connection;
  }

  /** Ends every stream the filter names (Unpair; an extension turned off, updated or removed). */
  endStreams(of: Partial<StreamOwner>): void {
    for (const stream of [...this.streams.values()]) {
      if (of.peerNodeId !== undefined && stream.owner.peerNodeId !== of.peerNodeId) continue;
      if (of.extensionId !== undefined && stream.owner.extensionId !== of.extensionId) continue;
      this.send({ type: "end", stream: stream.id, why: "ended by this node" });
      this.finish(stream, "ended by this node");
    }
  }

  /**
   * The node ends: every stream ends with the carrier, and none is started again. Resolves once the process is gone, so
   * that the shutdown's process sweep does not find it exited but not yet collected.
   */
  close(): Promise<void> {
    this.closed = true;
    const child = this.carrier?.child;
    this.carrier = null;
    this.finishAll("this node stops");
    if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = setTimeout(resolve, EXIT_WAIT_MS);
      child.once("exit", () => { clearTimeout(timer); resolve(); });
      if (child.connected) child.disconnect();
    });
  }

  private add(owner: StreamOwner): Stream {
    const id = ++this.lastStream;
    let resolveEnded!: (why: string) => void;
    const ended = new Promise<string>((resolve) => { resolveEnded = resolve; });
    const stream: Stream = {
      id,
      owner,
      connection: Object.freeze({
        ended,
        end: () => {
          if (!this.streams.has(id)) return;
          this.send({ type: "end", stream: id, why: "ended" });
          this.finish(stream, "ended");
        },
      }),
      settle: resolveEnded,
    };
    this.streams.set(id, stream);
    return stream;
  }

  private finish(stream: Stream, why: string): void {
    if (!this.streams.delete(stream.id)) return;
    stream.opened?.({ ok: false, kind: "failed", detail: why });
    stream.opened = undefined;
    stream.settle(why);
  }

  private finishAll(why: string): void {
    for (const stream of [...this.streams.values()]) this.finish(stream, why);
  }

  private send(message: NodeToCarrier): void {
    const child = this.carrier?.child;
    if (child?.connected) child.send(message, () => undefined);
  }

  private running(): Carrier {
    if (this.closed) throw new Error("This node stops; no stream is carried.");
    if (this.carrier) return this.carrier;
    const child = fork(this.options.entrypoint ?? carrierEntrypoint(), [], {
      // Only these two: the carrier holds nothing of the node.
      env: { PATH: process.env.PATH ?? "", ...(process.versions.electron ? { ELECTRON_RUN_AS_NODE: "1" } : {}) },
      execArgv: [],
      stdio: ["ignore", "ignore", "pipe", "ipc"],
    });
    let ready!: (certificate: string) => void;
    let failed!: (error: Error) => void;
    const certificate = new Promise<string>((resolve, reject) => { ready = resolve; failed = reject; });
    certificate.catch(() => undefined);
    const timer = setTimeout(() => { failed(new Error("The stream carrier did not start.")); child.kill("SIGKILL"); }, READY_TIMEOUT_MS);
    timer.unref?.();
    const carrier: Carrier = Object.freeze({ child, certificate });
    const gone = (why: string) => {
      clearTimeout(timer);
      failed(new Error(why));
      if (this.carrier !== carrier) return;
      this.carrier = null;
      console.warn(`STREAM_CARRIER_ENDED: ${why}`);
      this.finishAll("the carrier ended");
    };
    child.on("message", (message: CarrierToNode) => {
      if (message.type !== "ready") return this.heard(message);
      clearTimeout(timer);
      ready(message.certificate);
    });
    child.on("error", (error) => gone(error.message));
    child.on("exit", (code, signal) => gone(`it exited (${signal ?? code})`));
    child.stderr?.on("data", (chunk: Buffer) => console.warn(`STREAM_CARRIER: ${chunk.toString("utf8").trimEnd()}`));
    this.carrier = carrier;
    return carrier;
  }

  private heard(message: Exclude<CarrierToNode, { type: "ready" }>): void {
    const stream = this.streams.get(message.stream);
    if (!stream) return;
    switch (message.type) {
      case "opened": {
        const resolve = stream.opened;
        stream.opened = undefined;
        resolve?.(message.result.ok ? { ok: true, output: message.result.output, connection: stream.connection } : message.result);
        return;
      }
      case "opening":
        void stream.accepting!.decide(message.input).then(
          (decision) => this.send({ type: "decision", stream: stream.id, decision }),
          () => stream.connection.end(),
        );
        return;
      case "joined":
        stream.accepting!.joined(stream.connection);
        return;
      case "ended":
        this.finish(stream, message.why);
    }
  }
}
