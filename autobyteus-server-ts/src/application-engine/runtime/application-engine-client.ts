import type { ChildProcessWithoutNullStreams } from "node:child_process";
import type { Readable } from "node:stream";
import {
  APPLICATION_ENGINE_NOTIFICATION_METHOD,
  APPLICATION_ENGINE_WORKER_FRAME_FD,
  type ApplicationWorkerNotificationParams,
} from "./protocol.js";
import { JsonLineFrameWriter } from "./json-line-frame-writer.js";
import {
  ApplicationAgentEventStreamSubscribeError,
  ApplicationAgentTargetError,
  ApplicationComputersError,
  ApplicationConfigurationError,
} from "@autobyteus/application-sdk-contracts";

type JsonRpcId = string | number;

type PendingRequest = {
  resolve: (value: unknown) => void;
  reject: (error: Error) => void;
};

type JsonRpcRequestHandler = (params: Record<string, unknown>) => Promise<unknown> | unknown;

export class ApplicationEngineResponseAfterWrite {
  constructor(
    readonly result: unknown,
    readonly afterWrite: () => void,
  ) {}
}

export type ApplicationEngineClientNotification = ApplicationWorkerNotificationParams;

export class ApplicationEngineClient {
  private readonly pendingRequests = new Map<JsonRpcId, PendingRequest>();
  private readonly notificationListeners = new Set<(message: ApplicationEngineClientNotification) => void>();
  private readonly closeListeners = new Set<(error: Error | null) => void>();
  private readonly requestHandlers = new Map<string, JsonRpcRequestHandler>();
  private process: ChildProcessWithoutNullStreams | null = null;
  private messageBuffer = "";
  private nextRequestId = 1;
  private closed = false;
  private frameWriter: JsonLineFrameWriter | null = null;

  attach(process: ChildProcessWithoutNullStreams): void {
    if (this.process) {
      throw new Error("Application engine client is already attached.");
    }

    this.process = process;
    this.frameWriter = new JsonLineFrameWriter(process.stdin);
    this.closed = false;
    // Messages come on their own pipe; stdout is the application's output and the supervisor's to drain.
    const messages = process.stdio[APPLICATION_ENGINE_WORKER_FRAME_FD] as Readable;
    // The stream's decoder keeps a character that two chunks share in one piece.
    messages.setEncoding("utf8");
    messages.on("data", (chunk: string) => {
      this.onMessageData(chunk);
    });
    process.on("error", (error) => {
      const engineError = new Error(`Application worker process error: ${String(error)}`);
      this.failAllPending(engineError);
      this.emitClose(engineError);
    });
    process.on("close", (code, signal) => {
      if (this.closed) {
        return;
      }
      const error = new Error(
        `Application worker process closed unexpectedly (code=${String(code)}, signal=${String(signal)}).`,
      );
      this.failAllPending(error);
      this.emitClose(error);
      this.process = null;
      this.closed = true;
    });
  }

  async close(): Promise<void> {
    const proc = this.process;
    if (!proc) {
      return;
    }
    this.closed = true;
    this.process = null;
    const closeError = new Error("Application engine client closed.");
    this.frameWriter?.fail(closeError);
    this.frameWriter = null;
    this.failAllPending(closeError);
    try {
      proc.kill("SIGTERM");
    } catch {
      // no-op
    }
    this.emitClose(null);
  }

  onNotification(listener: (message: ApplicationEngineClientNotification) => void): () => void {
    this.notificationListeners.add(listener);
    return () => {
      this.notificationListeners.delete(listener);
    };
  }

  onClose(listener: (error: Error | null) => void): () => void {
    this.closeListeners.add(listener);
    return () => {
      this.closeListeners.delete(listener);
    };
  }

  registerRequestHandler(method: string, handler: JsonRpcRequestHandler): () => void {
    this.requestHandlers.set(method, handler);
    return () => {
      if (this.requestHandlers.get(method) === handler) {
        this.requestHandlers.delete(method);
      }
    };
  }

  async request<T = unknown>(method: string, params?: Record<string, unknown>): Promise<T> {
    this.ensureAttached();
    const id = this.nextRequestId++;
    const promise = new Promise<T>((resolve, reject) => {
      this.pendingRequests.set(id, {
        resolve: (value) => resolve(value as T),
        reject,
      });
    });

    void this.writeFrame({
      jsonrpc: "2.0",
      id,
      method,
      params: params ?? {},
    }).catch((error) => {
      const pending = this.pendingRequests.get(id);
      if (!pending) return;
      this.pendingRequests.delete(id);
      pending.reject(error instanceof Error ? error : new Error(String(error)));
    });
    return promise;
  }

  notify(method: string, params: Record<string, unknown>): Promise<void> {
    this.ensureAttached();
    return this.writeFrame({ jsonrpc: "2.0", method, params });
  }

  private emitClose(error: Error | null): void {
    for (const listener of this.closeListeners) {
      try {
        listener(error);
      } catch {
        // no-op
      }
    }
  }

  private failAllPending(error: Error): void {
    for (const pending of this.pendingRequests.values()) {
      pending.reject(error);
    }
    this.pendingRequests.clear();
  }

  private ensureAttached(): void {
    if (!this.process) {
      throw new Error("Application engine client is not attached to a worker process.");
    }
  }

  private writeFrame(frame: Record<string, unknown>): Promise<void> {
    if (!this.process || !this.frameWriter) {
      throw new Error("Application engine client is not attached to a worker process.");
    }
    return this.frameWriter.write(frame);
  }

  private onMessageData(chunk: string): void {
    this.messageBuffer += chunk;
    while (true) {
      const newlineIndex = this.messageBuffer.indexOf("\n");
      if (newlineIndex < 0) {
        return;
      }
      const line = this.messageBuffer.slice(0, newlineIndex).trim();
      this.messageBuffer = this.messageBuffer.slice(newlineIndex + 1);
      if (!line) {
        continue;
      }
      this.handleLine(line);
    }
  }

  private handleLine(line: string): void {
    let payload: unknown;
    try {
      payload = JSON.parse(line);
    } catch {
      return;
    }

    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return;
    }
    const envelope = payload as Record<string, unknown>;
    const method = typeof envelope.method === "string" ? envelope.method : null;
    const id = typeof envelope.id === "number" || typeof envelope.id === "string" ? envelope.id : null;

    if (method === APPLICATION_ENGINE_NOTIFICATION_METHOD) {
      for (const listener of this.notificationListeners) {
        try {
          listener((envelope.params ?? {}) as ApplicationEngineClientNotification);
        } catch {
          // no-op
        }
      }
      return;
    }

    if (method && id !== null) {
      void this.handleWorkerRequest(id, method, (envelope.params ?? {}) as Record<string, unknown>);
      return;
    }

    if (id === null) {
      return;
    }

    const pending = this.pendingRequests.get(id);
    if (!pending) {
      return;
    }
    this.pendingRequests.delete(id);

    if (Object.prototype.hasOwnProperty.call(envelope, "error")) {
      const errorPayload = envelope.error as Record<string, unknown> | undefined;
      const message =
        errorPayload && typeof errorPayload.message === "string"
          ? errorPayload.message
          : "Application worker request failed.";
      pending.reject(new Error(message));
      return;
    }

    pending.resolve(envelope.result);
  }

  private async handleWorkerRequest(
    id: JsonRpcId,
    method: string,
    params: Record<string, unknown>,
  ): Promise<void> {
    const handler = this.requestHandlers.get(method);
    if (!handler) {
      await this.writeFrame({
        jsonrpc: "2.0",
        id,
        error: { message: `Unsupported worker request '${method}'.` },
      });
      return;
    }

    try {
      const handled = await handler(params);
      const result = handled instanceof ApplicationEngineResponseAfterWrite ? handled.result : handled;
      await this.writeFrame({ jsonrpc: "2.0", id, result });
      if (handled instanceof ApplicationEngineResponseAfterWrite) handled.afterWrite();
    } catch (error) {
      const streamError = error instanceof ApplicationAgentEventStreamSubscribeError ? error : null;
      const configurationError = error instanceof ApplicationConfigurationError ? error : null;
      const computersError = error instanceof ApplicationComputersError ? error : null;
      const targetError = error instanceof ApplicationAgentTargetError ? error : null;
      await this.writeFrame({
        jsonrpc: "2.0",
        id,
        error: {
          message: error instanceof Error ? error.message : String(error),
          ...(streamError ? { code: streamError.code, recoverable: streamError.recoverable } : {}),
          ...(configurationError ? { code: configurationError.code } : {}),
          ...(computersError ? { code: computersError.code } : {}),
          ...(targetError ? { code: targetError.code } : {}),
        },
      });
    }
  }
}
