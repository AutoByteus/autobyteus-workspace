import { PassThrough } from "node:stream";
import { describe, expect, it, vi } from "vitest";
import { WorkerOutputRedactor } from "../../../src/application-engine/worker/application-worker-output-redactor.js";
import {
  APPLICATION_ENGINE_FRAME_BYTES_LIMIT,
  APPLICATION_ENGINE_FRAME_QUEUE_LIMIT,
} from "../../../src/application-engine/runtime/json-line-frame-writer.js";

const MARK = "<redacted-secret>";
const QUOTED_SECRET = 'tvly-dummy-"quoted"\\slash-7f3a9c';

const createRedactor = () => {
  const messages = new PassThrough();
  const stdout = new PassThrough();
  const stderr = new PassThrough();
  const sent: string[] = [];
  const out: string[] = [];
  const err: string[] = [];
  messages.on("data", (chunk: Buffer) => sent.push(chunk.toString("utf8")));
  stdout.on("data", (chunk: Buffer) => out.push(chunk.toString("utf8")));
  stderr.on("data", (chunk: Buffer) => err.push(chunk.toString("utf8")));
  let crashHandler: ((error: unknown) => void) | null = null;
  const exit = vi.fn();
  const redactor = new WorkerOutputRedactor({
    messages,
    stdout,
    stderr,
    onUncaughtException: (handler) => { crashHandler = handler; },
    exit,
  });
  const settled = () => new Promise((resolve) => setImmediate(resolve));
  return {
    redactor, messages, stdout, stderr, exit, settled,
    sent: () => sent.join(""), out: () => out.join(""), err: () => err.join(""),
    frames: () => sent.join("").split("\n").filter(Boolean).map((line) => JSON.parse(line) as any),
    crash: (error: unknown) => crashHandler!(error),
  };
};

describe("WorkerOutputRedactor", () => {
  it("writes frames unchanged while nothing is remembered", async () => {
    const t = createRedactor();
    await t.redactor.writeFrame({ jsonrpc: "2.0", id: 1, result: { text: "hello" } }, [["result"]]);
    await t.settled();
    expect(t.frames()).toEqual([{ jsonrpc: "2.0", id: 1, result: { text: "hello" } }]);
    t.stdout.write("plain line\n");
    await t.settled();
    expect(t.out()).toBe("plain line\n");
    expect(t.sent()).not.toContain("plain line");
  });

  it("redacts frame app data by value (strings, nested strings, keys, after toJSON) and keeps frames valid", async () => {
    const t = createRedactor();
    t.redactor.remember(QUOTED_SECRET);
    const wrapper = { toJSON: () => `wrapped ${QUOTED_SECRET}` };
    await t.redactor.writeFrame({ jsonrpc: "2.0", id: "q1", result: { leaked: QUOTED_SECRET, list: [QUOTED_SECRET, 3], [QUOTED_SECRET]: "k", wrapper, when: new Date(0) } }, [["result"]]);
    await t.redactor.writeFrame({ jsonrpc: "2.0", method: "application.notification", params: { topic: "t", payload: { k: QUOTED_SECRET }, publishedAt: "2026-11-30T00:00:00.000Z" } }, [["params", "topic"], ["params", "payload"]]);
    await t.redactor.writeFrame({ jsonrpc: "2.0", id: 9, error: { message: `failed with ${QUOTED_SECRET}`, code: "X" } }, [["error", "message"]]);
    await t.settled();

    expect(t.sent()).not.toContain("tvly-dummy");
    expect(t.out()).toBe("");
    const [first, second, third] = t.frames();
    expect(first.result).toEqual({ leaked: MARK, list: [MARK, 3], [MARK]: "k", wrapper: `wrapped ${MARK}`, when: "1970-01-01T00:00:00.000Z" });
    expect(second.params).toEqual({ topic: "t", payload: { k: MARK }, publishedAt: "2026-11-30T00:00:00.000Z" });
    expect(third.error).toEqual({ message: `failed with ${MARK}`, code: "X" });
  });

  it("redacts the JSON-escaped form inside a string value", async () => {
    const t = createRedactor();
    t.redactor.remember(QUOTED_SECRET);
    await t.redactor.writeFrame({ jsonrpc: "2.0", id: 1, result: { body: JSON.stringify({ key: QUOTED_SECRET }) } }, [["result"]]);
    await t.settled();
    expect(t.sent()).not.toContain("tvly-dummy");
    expect(t.frames()[0].result.body).toBe(`{"key":"${MARK}"}`);
  });

  it("never touches protocol members, numbers, booleans or null, whatever the secret (digits-only and one character)", async () => {
    for (const [secret, id, requestId] of [["1234", 1234, 12345], ["2", 2, 12]] as const) {
      const t = createRedactor();
      t.redactor.remember(secret);
      await t.redactor.writeFrame({ jsonrpc: "2.0", id, result: { count: 51234, pin: `pin ${secret}`, byKey: { [secret]: "k" }, flag: true, none: null } }, [["result"]]);
      await t.redactor.writeFrame({
        jsonrpc: "2.0", id: requestId, method: "invokeContextCapability",
        params: { capability: "agentExecution", operation: "sendInput", input: { bindingId: `b-${secret}`, text: `use ${secret}` } },
      }, [["params", "input"]]);
      await t.redactor.writeFrame({
        jsonrpc: "2.0", id: `host:${secret}`, method: "invokeApplicationWebSocketAction",
        params: { action: "send", sessionId: `s-${secret}`, frame: { kind: "text", text: `m ${secret}` }, code: 1000, reason: `r ${secret}` },
      }, [["params", "frame"], ["params", "reason"]]);
      await t.settled();
      const [result, request, action] = t.frames();
      expect(result).toEqual({ jsonrpc: "2.0", id, result: { count: 51234, pin: `pin ${MARK}`, byKey: { [MARK]: "k" }, flag: true, none: null } });
      expect(request).toMatchObject({ id: requestId, method: "invokeContextCapability", params: { capability: "agentExecution", operation: "sendInput", input: { bindingId: `b-${MARK}`, text: `use ${MARK}` } } });
      expect(action).toMatchObject({
        id: `host:${secret}`, method: "invokeApplicationWebSocketAction",
        params: { action: "send", sessionId: `s-${secret}`, frame: { kind: "text", text: `m ${MARK}` }, code: 1000, reason: `r ${MARK}` },
      });
    }
  });

  it("does not apply the text pass to frames", async () => {
    const t = createRedactor();
    t.redactor.remember("1234");
    await t.redactor.writeFrame({ jsonrpc: "2.0", id: 1234, result: null }, [["result"]]);
    await t.settled();
    expect(t.sent()).toBe('{"jsonrpc":"2.0","id":1234,"result":null}\n');
  });

  it("runs the text pass on every other write to stdout and stderr: strings, Buffers, escaped form", async () => {
    const t = createRedactor();
    t.redactor.remember(QUOTED_SECRET);
    t.stdout.write(`log ${QUOTED_SECRET}\n`);
    t.stdout.write(Buffer.from(`buffer ${QUOTED_SECRET}\n`));
    t.stdout.write(`json ${JSON.stringify({ k: QUOTED_SECRET })}\n`);
    t.stderr.write(`err ${QUOTED_SECRET}\n`);
    t.stderr.write(new Uint8Array(Buffer.from(`bytes ${QUOTED_SECRET}\n`)));
    await t.settled();
    expect(t.out()).toBe(`log ${MARK}\nbuffer ${MARK}\njson {"k":"${MARK}"}\n`);
    expect(t.err()).toBe(`err ${MARK}\nbytes ${MARK}\n`);
  });

  it("prefers the longer secret when one contains another", async () => {
    const t = createRedactor();
    t.redactor.remember("abc");
    t.redactor.remember("abcdef");
    t.stdout.write("x abcdef y abc\n");
    await t.settled();
    expect(t.out()).toBe(`x ${MARK} y ${MARK}\n`);
  });

  it("ignores an empty value", async () => {
    const t = createRedactor();
    t.redactor.remember("");
    t.stdout.write("untouched\n");
    await t.settled();
    expect(t.out()).toBe("untouched\n");
  });

  it("prints crashes through the text pass and exits 1 after the write", async () => {
    const t = createRedactor();
    t.redactor.installCrashHandlers();
    t.redactor.remember(QUOTED_SECRET);
    t.crash(new Error(`crash ${QUOTED_SECRET}`));
    await t.settled();
    expect(t.err()).toContain(`Error: crash ${MARK}`);
    expect(t.err()).not.toContain("tvly-dummy");
    expect(t.exit).toHaveBeenCalledWith(1);
  });

  it("drops output nobody can receive: a failed write to stdout or stderr is not an uncaught error", () => {
    const t = createRedactor();
    const closedPipe = () => Object.assign(new Error("write EPIPE"), { code: "EPIPE" });
    // An `error` event without a listener throws.
    expect(() => t.stdout.emit("error", closedPipe())).not.toThrow();
    expect(() => t.stderr.emit("error", closedPipe())).not.toThrow();
  });

  it("keeps the frame writer's queue limits for frames", async () => {
    const t = createRedactor();
    t.messages.cork();
    const writes = Array.from({ length: APPLICATION_ENGINE_FRAME_QUEUE_LIMIT + 8 }, (_, id) =>
      t.redactor.writeFrame({ jsonrpc: "2.0", id, result: "x".repeat(10) }, [["result"]]).then(() => "ok", (error: Error) => error.message));
    const huge = t.redactor.writeFrame({ jsonrpc: "2.0", id: "huge", result: "y".repeat(APPLICATION_ENGINE_FRAME_BYTES_LIMIT) }, [["result"]])
      .then(() => "ok", (error: Error) => error.message);
    t.messages.uncork();
    const outcomes = await Promise.all([...writes, huge]);
    expect(outcomes.filter((outcome) => outcome === "ok").length).toBeGreaterThan(0);
    expect(outcomes.some((outcome) => outcome.includes("backpressure limit"))).toBe(true);
  });
});
