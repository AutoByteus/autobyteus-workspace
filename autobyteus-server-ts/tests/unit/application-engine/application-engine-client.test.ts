import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import type { ChildProcessWithoutNullStreams } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApplicationAgentTargetError, ApplicationComputersError, ApplicationConfigurationError } from "@autobyteus/application-sdk-contracts";
import { ApplicationEngineClient } from "../../../src/application-engine/runtime/application-engine-client.js";

const createProcess = () => {
  const emitter = new EventEmitter();
  const stdin = new PassThrough();
  const stdout = new PassThrough();
  const stderr = new PassThrough();
  const messages = new PassThrough();
  const kill = vi.fn(() => true);
  const process = Object.assign(emitter, {
    stdin,
    stdout,
    stderr,
    stdio: [stdin, stdout, stderr, messages],
    kill,
    killed: false,
  }) as unknown as ChildProcessWithoutNullStreams;
  return { process, stdin, stdout, messages, kill };
};

const responseLine = (response: Record<string, unknown>): string => `${JSON.stringify({ jsonrpc: "2.0", ...response })}\n`;

const writeResponse = (
  messages: PassThrough,
  response: Record<string, unknown>,
): void => {
  messages.write(responseLine(response));
};

afterEach(() => {
  vi.useRealTimers();
});

describe("ApplicationEngineClient", () => {
  it("keeps live correlation beyond 30 seconds and resolves the exact late response", async () => {
    vi.useFakeTimers();
    const harness = createProcess();
    const client = new ApplicationEngineClient();
    client.attach(harness.process);
    const settled = vi.fn();

    const request = client.request("executeApplicationGraphql", { operationName: "RequestHint" });
    void request.then(settled, settled);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(settled).not.toHaveBeenCalled();

    writeResponse(harness.messages, { id: 1, result: { accepted: true } });
    await expect(request).resolves.toEqual({ accepted: true });
    expect(settled).toHaveBeenCalledOnce();
  });

  it("reads messages from the message pipe only, and keeps a character that two chunks share", async () => {
    const harness = createProcess();
    const client = new ApplicationEngineClient();
    client.attach(harness.process);
    const settled = vi.fn();
    const request = client.request("invokeApplicationQuery", {});
    void request.then(settled, settled);

    // A line the application printed that looks like the answer.
    harness.stdout.write(responseLine({ id: 1, result: { text: "printed" } }));
    await new Promise((resolve) => setImmediate(resolve));
    expect(settled).not.toHaveBeenCalled();

    const bytes = Buffer.from(responseLine({ id: 1, result: { text: "a𝄞b" } }), "utf8");
    const insideCharacter = bytes.indexOf(Buffer.from("𝄞", "utf8")) + 2;
    harness.messages.write(bytes.subarray(0, insideCharacter));
    harness.messages.write(bytes.subarray(insideCharacter));
    await expect(request).resolves.toEqual({ text: "a𝄞b" });
  });

  it("preserves remote errors and removes the exact completed correlation", async () => {
    const harness = createProcess();
    const client = new ApplicationEngineClient();
    client.attach(harness.process);

    const request = client.request("invokeApplicationCommand", {});
    writeResponse(harness.messages, { id: 1, error: { message: "domain rejected" } });
    await expect(request).rejects.toThrow("domain rejected");

    writeResponse(harness.messages, { id: 1, result: { tooLate: true } });
    const nextRequest = client.request("invokeApplicationQuery", {});
    writeResponse(harness.messages, { id: 2, result: undefined });
    await expect(nextRequest).resolves.toBeUndefined();
  });

  it("rejects and removes only the exact correlation when frame writing fails", async () => {
    const harness = createProcess();
    const writeError = new Error("stdin write failed");
    harness.stdin.write = vi.fn(() => { throw writeError; }) as never;
    const client = new ApplicationEngineClient();
    client.attach(harness.process);

    await expect(client.request("executeApplicationGraphql", {})).rejects.toBe(writeError);
    expect(harness.stdin.write).toHaveBeenCalledOnce();
    writeResponse(harness.messages, { id: 1, result: { tooLate: true } });
  });

  it("closes idempotently and rejects every pending request exactly once", async () => {
    const harness = createProcess();
    const client = new ApplicationEngineClient();
    client.attach(harness.process);
    const first = client.request("invokeApplicationQuery", {});
    const second = client.request("invokeApplicationCommand", {});

    await client.close();
    await expect(first).rejects.toThrow("Application engine client closed.");
    await expect(second).rejects.toThrow("Application engine client closed.");
    await client.close();

    expect(harness.kill).toHaveBeenCalledOnce();
    await expect(client.request("afterClose", {})).rejects.toThrow(
      "Application engine client is not attached",
    );
  });

  it("rejects pending work on a real child-process failure", async () => {
    const harness = createProcess();
    const client = new ApplicationEngineClient();
    client.attach(harness.process);
    const request = client.request("invokeApplicationQuery", {});

    harness.process.emit("error", new Error("worker spawn failed"));
    await expect(request).rejects.toThrow("Application worker process error");
  });

  it("answers a worker request that failed with a configuration error with its typed code", async () => {
    const harness = createProcess();
    const client = new ApplicationEngineClient();
    client.attach(harness.process);
    client.registerRequestHandler("invokeContextCapability", async () => {
      throw new ApplicationConfigurationError("NOT_SET", "The secret is not set.");
    });
    const written: Record<string, unknown>[] = [];
    harness.stdin.on("data", (chunk: Buffer) => {
      for (const line of chunk.toString("utf8").split("\n").filter(Boolean)) written.push(JSON.parse(line));
    });

    writeResponse(harness.messages, { id: "host:1", method: "invokeContextCapability", params: {} });

    await vi.waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toEqual({ jsonrpc: "2.0", id: "host:1", error: { message: "The secret is not set.", code: "NOT_SET" } });
  });

  it("answers a worker request that failed with a computers error with its typed code (autobyteus-752)", async () => {
    const harness = createProcess();
    const client = new ApplicationEngineClient();
    client.attach(harness.process);
    client.registerRequestHandler("invokeContextCapability", async () => {
      throw new ApplicationComputersError("COMPUTERS_NEED_STUDIO", "Computers need AutoByteus Studio.");
    });
    const written: Record<string, unknown>[] = [];
    harness.stdin.on("data", (chunk: Buffer) => {
      for (const line of chunk.toString("utf8").split("\n").filter(Boolean)) written.push(JSON.parse(line));
    });

    writeResponse(harness.messages, { id: "host:1", method: "invokeContextCapability", params: {} });

    await vi.waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toEqual({ jsonrpc: "2.0", id: "host:1", error: { message: "Computers need AutoByteus Studio.", code: "COMPUTERS_NEED_STUDIO" } });
  });

  it("answers a worker request that failed with a target error with its typed code (autobyteus-789 reopen)", async () => {
    const harness = createProcess();
    const client = new ApplicationEngineClient();
    client.attach(harness.process);
    client.registerRequestHandler("invokeContextCapability", async () => {
      throw new ApplicationAgentTargetError("RUN_NOT_RESTORED", "Codex isn't signed in.");
    });
    const written: Record<string, unknown>[] = [];
    harness.stdin.on("data", (chunk: Buffer) => {
      for (const line of chunk.toString("utf8").split("\n").filter(Boolean)) written.push(JSON.parse(line));
    });

    writeResponse(harness.messages, { id: "host:1", method: "invokeContextCapability", params: {} });

    await vi.waitFor(() => expect(written).toHaveLength(1));
    expect(written[0]).toEqual({ jsonrpc: "2.0", id: "host:1", error: { message: "Codex isn't signed in.", code: "RUN_NOT_RESTORED" } });
  });
});
