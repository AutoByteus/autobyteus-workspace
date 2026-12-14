import net from "node:net";
import { RfbViewerInputFilter, type DesktopMode } from "./rfb-viewer-input-filter.js";

/** Where a desktop's RFB server listens: the node desktop's Xvnc, or a computer's published screen port. */
export type DesktopTarget = Readonly<{ host: string; port: number } | { path: string }>;

/** The viewer's WebSocket as the stream uses it (a `ws` WebSocket satisfies it). */
export type DesktopViewerSocket = {
  readonly bufferedAmount: number;
  send(data: Buffer, callback: (error?: Error) => void): void;
  close(code?: number, reason?: string): void;
  pause(): void;
  resume(): void;
  on(event: "message", listener: (data: Buffer) => void): unknown;
  on(event: "close", listener: () => void): unknown;
  on(event: "error", listener: (error: Error) => void): unknown;
};

/**
 * Pause reading the desktop once this many bytes wait for the viewer. One TCP read is at most
 * 64 KiB and a server WebSocket frame header at most 10 bytes, so the buffered amount stays below
 * 8 MiB per stream (REQ-010).
 */
export const VIEWER_HIGH_WATERMARK_BYTES = 8 * 1024 * 1024 - 64 * 1024 - 16;
/** Resume reading once the viewer has taken the buffered bytes down to this. */
export const VIEWER_LOW_WATERMARK_BYTES = 1024 * 1024;

export type DesktopClose = Readonly<{ code: number; reason: string }>;

/** The closes a stream ends with by itself; each route gives its own reasons (`NODE_DESKTOP_*`, `COMPUTER_DESKTOP_*`). */
export type DesktopStreamCloses = Readonly<{
  /** 4400: the viewer broke the RFB protocol or the input rules. */
  viewerProtocol: DesktopClose;
  /** 4502: the desktop went away while viewed. */
  disconnected: DesktopClose;
}>;

type EndCause = "viewer-closed" | "viewer-error" | "viewer-protocol" | "desktop-closed" | "desktop-error" | "node-closed";

export type DesktopStreamOptions = Readonly<{
  socket: DesktopViewerSocket;
  target: DesktopTarget;
  mode: DesktopMode;
  /** The client kind of the viewer (`owner`, `phone`), for the log line only. */
  viewerKind: string;
  closes: DesktopStreamCloses;
  /** The log line's label (`node-desktop`, `computer-desktop`) and the route's own fields (no secrets). */
  logLabel: string;
  logFields?: Readonly<Record<string, string>>;
  /** Called when forwarded viewer bytes held user input (a key or pointer event in Control). */
  onInput?: () => void;
}>;

/**
 * One viewer of a desktop: a WebSocket bridged to an RFB server's TCP or Unix socket. Viewer bytes pass the
 * RFB input filter for the stream's mode; the server's bytes go to the viewer unchanged. Whichever side
 * ends first, the other is closed and one metadata-only line is logged (REQ-011). Construction
 * opens nothing; `start()` connects to the desktop. The node can end the stream with `close()`, and
 * `onEnd` tells whoever admitted it (the viewer registry) that it has ended.
 */
export class DesktopStream {
  private readonly filter: RfbViewerInputFilter;
  private tcp: net.Socket | null = null;
  private desktopPaused = false;
  private ended = false;
  private startedAt = 0;
  private bytesToViewer = 0;
  private bytesFromViewer = 0;
  private readonly endListeners: Array<() => void> = [];

  constructor(private readonly options: DesktopStreamOptions) {
    this.filter = new RfbViewerInputFilter(options.mode);
  }

  start(): void {
    const { socket, target } = this.options;
    this.startedAt = Date.now();
    const tcp = net.connect(target);
    this.tcp = tcp;
    if ("port" in target) tcp.setNoDelay(true);
    tcp.on("data", (chunk: Buffer) => this.toViewer(chunk));
    tcp.on("drain", () => socket.resume());
    tcp.on("end", () => this.end("desktop-closed"));
    tcp.on("close", () => this.end("desktop-closed"));
    tcp.on("error", () => this.end("desktop-error"));
    socket.on("message", (data: Buffer) => this.fromViewer(data));
    socket.on("close", () => this.end("viewer-closed"));
    socket.on("error", () => this.end("viewer-error"));
  }

  /** Ends the stream from the node's side (for example a revoked phone), closing the viewer with `close`. */
  close(close: DesktopClose): void {
    this.end("node-closed", close);
  }

  /** Calls `listener` once when the stream has ended, whichever side ended it. */
  onEnd(listener: () => void): void {
    if (this.ended) listener();
    else this.endListeners.push(listener);
  }

  private toViewer(chunk: Buffer): void {
    if (this.ended) return;
    const { socket } = this.options;
    this.bytesToViewer += chunk.length;
    socket.send(chunk, () => {
      if (this.desktopPaused && !this.ended && socket.bufferedAmount < VIEWER_LOW_WATERMARK_BYTES) {
        this.desktopPaused = false;
        this.tcp?.resume();
      }
    });
    if (!this.desktopPaused && socket.bufferedAmount >= VIEWER_HIGH_WATERMARK_BYTES) {
      this.desktopPaused = true;
      this.tcp?.pause();
    }
  }

  private fromViewer(data: Buffer): void {
    if (this.ended || !this.tcp) return;
    const result = this.filter.accept(data);
    if ("reject" in result) {
      this.end("viewer-protocol");
      return;
    }
    if (result.forward.length === 0) return;
    if (result.input) this.options.onInput?.();
    this.bytesFromViewer += result.forward.length;
    if (!this.tcp.write(result.forward)) this.options.socket.pause();
  }

  private end(cause: EndCause, nodeClose?: DesktopClose): void {
    if (this.ended) return;
    this.ended = true;
    this.tcp?.destroy();
    const close = cause === "node-closed"
      ? nodeClose ?? null
      : cause === "viewer-protocol"
        ? this.options.closes.viewerProtocol
        : cause === "desktop-closed" || cause === "desktop-error"
          ? this.options.closes.disconnected
          : null;
    if (close) {
      try {
        this.options.socket.close(close.code, close.reason);
      } catch {
        // The viewer socket is already gone.
      }
    }
    const fields = Object.entries(this.options.logFields ?? {}).map(([key, value]) => ` ${key}=${value}`).join("");
    console.info(
      `[${this.options.logLabel}] stream ended mode=${this.options.mode} viewer=${this.options.viewerKind}`
      + ` durationMs=${Date.now() - this.startedAt} toViewer=${this.bytesToViewer}`
      + ` fromViewer=${this.bytesFromViewer} reason=${cause}${nodeClose ? ` close=${nodeClose.reason}` : ""}${fields}`,
    );
    for (const listener of this.endListeners.splice(0)) listener();
  }
}
