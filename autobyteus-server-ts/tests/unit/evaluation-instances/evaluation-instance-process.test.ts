import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  endLeftInstanceProcess, EvaluationInstanceProcess, freeLocalPort,
} from "../../../src/evaluation-instances/evaluation-instance-process.js";
import { SHUTDOWN_WIRE } from "../../../src/shutdown/server-process-shutdown.js";

/** The instance's process, with a small server standing in for ours: it answers the health route and obeys a stop. */

const standIn = (behaviour: string) => `
import http from "node:http";
import fs from "node:fs";
import { spawn } from "node:child_process";
const args = process.argv.slice(2);
const port = Number(args[args.indexOf("--port") + 1]);
const dataFolder = args[args.indexOf("--data-dir") + 1];
fs.writeFileSync(dataFolder + "/args.json", JSON.stringify({ args, cwd: process.cwd(), marker: process.env.MARKER }));
${behaviour}
http.createServer((request, response) => { response.statusCode = request.url === "/rest/health" ? 200 : 404; response.end(); })
  .listen(port, "127.0.0.1");
`;

const OBEYS = `
process.on("message", (message) => { if (message === ${JSON.stringify(SHUTDOWN_WIRE.request)}) process.exit(0); });
process.on("disconnect", () => process.exit(0));
`;
/** Ignores every request to stop, and has started a program of its own. */
const STUBBORN = `
process.on("message", () => undefined);
process.on("SIGTERM", () => undefined);
const program = spawn(process.execPath, ["-e", "setInterval(() => undefined, 1000)"], { stdio: "ignore" });
fs.writeFileSync(dataFolder + "/program.pid", String(program.pid));
`;

let folder: string;
const others: ChildProcess[] = [];

const alive = (pid: number): boolean => {
  try { process.kill(pid, 0); return true; } catch { return false; }
};

const start = async (behaviour: string, stopMs = 5_000, launcher: string | null = null) => {
  const serverFile = path.join(folder, "dist", "app.mjs");
  fs.mkdirSync(path.dirname(serverFile), { recursive: true });
  fs.writeFileSync(serverFile, standIn(behaviour));
  const dataFolder = path.join(folder, "server-data");
  fs.mkdirSync(dataFolder, { recursive: true });
  return EvaluationInstanceProcess.start({
    program: { execPath: process.execPath, serverFile, electron: false }, launcher,
    port: await freeLocalPort(), dataFolder, logFile: path.join(folder, "server.log"),
    env: { PATH: process.env.PATH, MARKER: "given" }, stopMs,
  });
};

beforeEach(() => { folder = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "evaluation-process-test-"))); });
afterEach(() => {
  for (const child of others.splice(0)) child.kill("SIGKILL");
  fs.rmSync(folder, { recursive: true, force: true });
});

describe("the process of an evaluation instance", () => {
  it("is this node's program and server file on 127.0.0.1, with the given data folder and environment only", async () => {
    const server = await start(OBEYS);
    await server.healthy(Date.now() + 10_000);
    const given = JSON.parse(fs.readFileSync(path.join(folder, "server-data", "args.json"), "utf8"));
    expect(given).toEqual({
      args: ["--host", "127.0.0.1", "--port", new URL(server.address).port, "--data-dir", path.join(folder, "server-data")],
      cwd: folder, marker: "given",
    });
    await server.stop();
    await server.ended;
    expect(alive(server.pid!)).toBe(false);
  });

  it("is started through the launch file when one is given, which gets the program and its arguments", async () => {
    const launcher = path.join(folder, "launch");
    fs.writeFileSync(launcher, '#!/bin/sh\nMARKER="through the launch file" exec "$@"\n', { mode: 0o700 });
    const server = await start(OBEYS, 5_000, launcher);
    await server.healthy(Date.now() + 10_000);
    const given = JSON.parse(fs.readFileSync(path.join(folder, "server-data", "args.json"), "utf8"));
    expect(given.marker).toBe("through the launch file");
    expect(given.args.slice(-2)).toEqual(["--data-dir", path.join(folder, "server-data")]);
    await server.stop();
    await server.ended;
    expect(alive(server.pid!)).toBe(false);
  });

  it("says so when the server ends before it answers", async () => {
    const server = await start("process.exit(3);");
    await expect(server.healthy(Date.now() + 10_000)).rejects.toThrow("ended while starting");
  });

  it("gives up at the deadline", async () => {
    const server = await start(`${OBEYS}\nawait new Promise(() => undefined);`);
    await expect(server.healthy(Date.now() + 300)).rejects.toThrow("did not answer in time");
    await server.stop();
  });

  it("ends a server that does not stop by itself, with what it started", async () => {
    const server = await start(STUBBORN, 200);
    await server.healthy(Date.now() + 10_000);
    const program = Number(fs.readFileSync(path.join(folder, "server-data", "program.pid"), "utf8"));
    expect(alive(program)).toBe(true);
    await server.stop();
    await vi.waitFor(() => expect([alive(server.pid!), alive(program)]).toEqual([false, false]));
  }, 20_000);
});

describe("a process an earlier run of this server left", () => {
  const leftProcess = async (args: string[]) => {
    const child = spawn(process.execPath, ["-e", "setInterval(() => undefined, 1000)", "--", ...args], { stdio: "ignore" });
    others.push(child);
    await new Promise<void>((resolve) => child.once("spawn", () => resolve()));
    return child;
  };

  it("is ended when its command shows the instance's folder", async () => {
    const child = await leftProcess(["--data-dir", path.join(folder, "server-data")]);
    await endLeftInstanceProcess(child.pid!, folder, 5_000);
    await vi.waitFor(() => expect(alive(child.pid!)).toBe(false));
  });

  it("is left alone when the process of that ID is another one", async () => {
    const child = await leftProcess(["--data-dir", "/somewhere/else"]);
    await endLeftInstanceProcess(child.pid!, folder, 200);
    expect(alive(child.pid!)).toBe(true);
  });
});
