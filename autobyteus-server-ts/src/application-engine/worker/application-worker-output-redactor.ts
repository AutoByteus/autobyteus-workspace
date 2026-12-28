import type { Writable } from "node:stream";
import { APPLICATION_CONFIGURATION_REDACTION_MARKER } from "@autobyteus/application-sdk-contracts";
import { JsonLineFrameWriter } from "../runtime/json-line-frame-writer.js";

/** A path to one member of a frame, from the frame's top level (`["params", "payload"]`). */
export type WorkerFrameMemberPath = readonly string[];

/** Writes a protocol frame; the members named by `appDataMembers` carry application data and are redacted by value. */
export type WorkerFrameWriter = (
  frame: Record<string, unknown>,
  appDataMembers: readonly WorkerFrameMemberPath[],
) => Promise<void>;

type OutputStream = Pick<Writable, "write" | "on">;

type WorkerProcessHooks = {
  /** Where protocol frames go; nothing else writes to it, and it is in no log. */
  messages: Writable;
  stdout: OutputStream;
  stderr: OutputStream;
  onUncaughtException: (handler: (error: unknown) => void) => void;
  exit: (code: number) => void;
};

const MARKER = APPLICATION_CONFIGURATION_REDACTION_MARKER;

const jsonEscaped = (value: string): string => JSON.stringify(value).slice(1, -1);

/**
 * The worker's one choke point for everything it writes: its messages to the host (their own stream) and its stdout
 * and stderr (which the supervisor appends to the worker log files), for every secret value the worker has resolved.
 *
 * - Frames (`writeFrame`): the members the frame builder names as application data are redacted at the value level
 *   (every string value and object key, after `toJSON`; numbers, booleans and null are untouched), the protocol
 *   members never, and the frame goes through the frame writer to the message stream. A frame is valid JSON and
 *   routable whatever the secret.
 * - Everything else (console, direct writes, stderr, crash output) goes through the patched `write` of stdout and
 *   stderr and gets the text pass: every remembered value and its JSON-escaped form becomes the marker. Output that
 *   nobody can receive any more (the host is gone) is dropped; a failed write never ends the worker.
 * - Crash handlers print through the text pass: Node's own uncaught-exception printing bypasses the patched write.
 *
 * Created once by the worker entry before anything writes. Exact values only; transformed copies are not covered.
 */
export class WorkerOutputRedactor {
  private readonly remembered = new Set<string>();
  /** Every form that is replaced, longest first (so a secret that contains another is replaced whole). */
  private forms: string[] = [];
  private readonly frameWriter: JsonLineFrameWriter;
  private readonly hooks: WorkerProcessHooks;

  /** Replaces `stdout.write` and `stderr.write` with the text pass. */
  constructor(hooks: WorkerProcessHooks) {
    this.hooks = hooks;
    this.frameWriter = new JsonLineFrameWriter(hooks.messages);
    this.patch(hooks.stdout);
    this.patch(hooks.stderr);
  }

  /** From now on this exact value is redacted everywhere. Empty values are ignored. */
  remember(value: string): void {
    if (!value || this.remembered.has(value)) return;
    this.remembered.add(value);
    this.forms = [...new Set([...this.remembered].flatMap((entry) => [entry, jsonEscaped(entry)]))]
      .filter((form) => form.length > 0)
      .sort((left, right) => right.length - left.length);
  }

  writeFrame: WorkerFrameWriter = (frame, appDataMembers) => {
    let redacted: Record<string, unknown>;
    try {
      redacted = this.redactMembers(frame, appDataMembers);
    } catch (error) {
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
    }
    return this.frameWriter.write(redacted);
  };

  /** Uncaught errors and unhandled rejections print through the text pass, then the worker exits with code 1. */
  installCrashHandlers(): void {
    this.hooks.onUncaughtException((error) => {
      const text = error instanceof Error ? (error.stack ?? `${error.name}: ${error.message}`) : String(error);
      this.hooks.stderr.write(`${text}\n`, () => this.hooks.exit(1));
    });
  }

  private patch(stream: OutputStream): void {
    // Without a listener, the error of a write to a closed pipe is uncaught and would end the worker mid-`onStop`.
    stream.on("error", () => undefined);
    const write = stream.write.bind(stream) as (chunk: unknown, ...rest: unknown[]) => boolean;
    (stream as { write: unknown }).write = (chunk: unknown, ...rest: unknown[]): boolean => {
      if (this.forms.length === 0) return write(chunk, ...rest);
      if (typeof chunk === "string") return write(this.redactText(chunk), ...rest);
      if (chunk instanceof Uint8Array) {
        return write(Buffer.from(this.redactText(Buffer.from(chunk).toString("utf8"))), ...rest);
      }
      return write(chunk, ...rest);
    };
  }

  private redactText(text: string): string {
    let out = text;
    for (const form of this.forms) out = out.split(form).join(MARKER);
    return out;
  }

  /** Redacts the string values and object keys of one app-data value, after `toJSON`. */
  private redactData(value: unknown): unknown {
    if (value === undefined) return undefined;
    const serialized = JSON.stringify(value, (_key, candidate: unknown) => {
      if (typeof candidate === "string") return this.redactText(candidate);
      if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
        const renamed: Record<string, unknown> = {};
        for (const [key, member] of Object.entries(candidate)) renamed[this.redactText(key)] = member;
        return renamed;
      }
      return candidate;
    });
    return serialized === undefined ? undefined : JSON.parse(serialized);
  }

  private redactMembers(
    frame: Record<string, unknown>,
    appDataMembers: readonly WorkerFrameMemberPath[],
  ): Record<string, unknown> {
    if (this.remembered.size === 0) return frame;
    let redacted = frame;
    for (const path of appDataMembers) redacted = this.redactMember(redacted, path);
    return redacted;
  }

  private redactMember(node: Record<string, unknown>, path: WorkerFrameMemberPath): Record<string, unknown> {
    const [head, ...tail] = path;
    if (head === undefined || !Object.prototype.hasOwnProperty.call(node, head)) return node;
    if (tail.length === 0) return { ...node, [head]: this.redactData(node[head]) };
    const child = node[head];
    if (!child || typeof child !== "object" || Array.isArray(child)) return node;
    return { ...node, [head]: this.redactMember(child as Record<string, unknown>, tail) };
  }
}
