import { afterAll, describe, expect, it } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn, type ChildProcess } from "node:child_process";
import { SHUTDOWN_WIRE } from "../../../src/shutdown/server-process-shutdown.js";
import { builtServerLaunchEnvironment } from "../helpers/built-server-launch-credential.js";

/**
 * The BUILT server (`dist/app.js`) launched with a parent channel (`--port`, `--data-dir`, stdio `ignore, pipe, pipe,
 * ipc`), as an evaluation instance is (autobyteus-927), so the server's shutdown owner sends its IPC `ready`, takes a
 * stop request over the real channel (autobyteus-790) and stops when that channel breaks. Other suites start the server
 * without an IPC channel, where the owner sends nothing.
 * The Windows-only ordering (the pipe's confirmation after the timers due during the synchronous migrations) is
 * reproduced by the unit test `tests/unit/shutdown/server-process-shutdown.test.ts`; this suite proves the real wire.
 */

type Launched = { child: ChildProcess; messages: unknown[]; output: () => string; exit: Promise<number | null> };
const children: ChildProcess[] = [];
const roots: string[] = [];
const serverDir = path.resolve(__dirname, "../../..");

const launchWithParentChannel = async (): Promise<Launched> => {
  await fs.access(path.join(serverDir, "dist", "app.js"));
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "embedded-ipc-shutdown-")));
  roots.push(root);
  await fs.mkdir(path.join(root, "home"));
  await fs.writeFile(path.join(root, ".env"), "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n");
  const env: NodeJS.ProcessEnv = Object.fromEntries(["PATH", "USER", "LANG", "TMPDIR", "SHELL"].flatMap((key) => process.env[key] === undefined ? [] : [[key, process.env[key]]]));
  Object.assign(env, { HOME: path.join(root, "home"), ...builtServerLaunchEnvironment() });
  const child = spawn(process.execPath, [path.join(serverDir, "dist", "app.js"), "--port", "0", "--data-dir", root],
    { cwd: serverDir, env, stdio: ["ignore", "pipe", "pipe", "ipc"] });
  children.push(child);
  let output = "";
  const messages: unknown[] = [];
  child.stdout!.on("data", (chunk) => { output += String(chunk); });
  child.stderr!.on("data", (chunk) => { output += String(chunk); });
  child.on("message", (message) => { messages.push(message); });
  child.on("error", () => { /* a send to a closed channel; the assertions read the exit and the output */ });
  const exit = new Promise<number | null>((resolve) => child.once("exit", (code) => resolve(code)));
  return { child, messages, output: () => output, exit };
};

const until = async (check: () => boolean, label: string, launched: Launched, timeout: number): Promise<void> => {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (check()) return;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw new Error(`Timed out: ${label}\n${launched.output().slice(-3000)}`);
};
const readinessLines = (output: string) => output.split("\n").filter((line) => line.includes("Shutdown IPC readiness"));

describe("built server with a parent channel", () => {
  afterAll(async () => {
    for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
    for (const root of roots) await fs.rm(root, { recursive: true, force: true });
  });

  it("EIS-1 announces readiness, starts and listens, and a stop request of the parent ends it with complete and exit 0", async () => {
    const server = await launchWithParentChannel();
    await until(() => server.output().includes("Server listening on") || server.child.exitCode !== null, "server listening", server, 180_000);
    expect(server.child.exitCode, server.output().slice(-3000)).toBeNull();
    expect(server.messages).toEqual([SHUTDOWN_WIRE.ready]);
    const url = [...server.output().matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)].map((match) => match[1]!);
    const health = await Promise.all(url.map((candidate) => fetch(`${candidate}/rest/health`).then((response) => response.ok, () => false)));
    expect(health, url.join(", ")).toContain(true);

    const stopStarted = Date.now();
    server.child.send(SHUTDOWN_WIRE.request);
    const code = await server.exit;
    const stopMs = Date.now() - stopStarted;
    expect(code, server.output().slice(-3000)).toBe(0);
    expect(server.messages).toEqual([SHUTDOWN_WIRE.ready, SHUTDOWN_WIRE.complete]);
    expect(stopMs).toBeLessThan(20_000);
    expect(readinessLines(server.output())).toEqual([]);
  }, 240_000);

  it("EIS-2 a channel the parent closes during start-up ends the server with exit 1 and one readiness failure line", async () => {
    const server = await launchWithParentChannel();
    server.child.disconnect();
    const code = await Promise.race([server.exit, new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 180_000))]);
    expect(code, server.output().slice(-3000)).toBe(1);
    const lines = readinessLines(server.output());
    expect(lines, server.output().slice(-3000)).toHaveLength(1);
    expect(lines[0]).toMatch(/^Shutdown IPC readiness failed: Error/);
    expect(server.output()).not.toContain("Server listening on");
  }, 240_000);

  it("EIS-3 a channel that breaks after the server listens stops it with exit 0, sending no result", async () => {
    const server = await launchWithParentChannel();
    await until(() => server.output().includes("Server listening on") || server.child.exitCode !== null, "server listening", server, 180_000);
    expect(server.child.exitCode, server.output().slice(-3000)).toBeNull();
    const url = [...server.output().matchAll(/Server listening at (http:\/\/127\.0\.0\.1:\d+)/g)].map((match) => match[1]!);
    const answers = () => Promise.all(url.map((candidate) => fetch(`${candidate}/rest/health`).then((response) => response.ok, () => false)));
    expect(await answers(), url.join(", ")).toContain(true);

    const stopStarted = Date.now();
    server.child.disconnect();
    const code = await Promise.race([server.exit, new Promise<"timeout">((resolve) => setTimeout(() => resolve("timeout"), 30_000))]);
    expect(code, server.output().slice(-3000)).toBe(0);
    expect(Date.now() - stopStarted).toBeLessThan(20_000);
    expect(server.messages).toEqual([SHUTDOWN_WIRE.ready]);
    expect(await answers()).not.toContain(true);
    expect(readinessLines(server.output())).toEqual([]);
  }, 240_000);
});
