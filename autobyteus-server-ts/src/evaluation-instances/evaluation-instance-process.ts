import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { SHUTDOWN_WIRE } from "../shutdown/server-process-shutdown.js";
import { terminateServerProcessTree } from "../shutdown/server-process-tree-sweep.js";

/**
 * The process of an evaluation instance (autobyteus-927): this node's own program and server file, on 127.0.0.1, with a
 * parent channel, so it ends itself when this server is gone. It is asked to stop; one that does not is ended with
 * everything it started. A sandbox is a program file it is started through (autobyteus-1050): that file replaces itself,
 * so the process and its channel stay the same.
 */

/** What runs this node, and so also an instance. */
export type InstanceProgram = Readonly<{ execPath: string; serverFile: string; electron: boolean }>;

const HOST = "127.0.0.1";
const POLL_MS = 200;
const HEALTH_REQUEST_MS = 1_000;
/** After a kill by force, how long the end is waited for. */
const KILLED_MS = 2_000;

const pause = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** Whether `work` settled within the time. */
const settledWithin = (work: Promise<unknown>, ms: number): Promise<boolean> => new Promise((resolve) => {
  const timer = setTimeout(() => resolve(false), ms);
  void work.finally(() => { clearTimeout(timer); resolve(true); });
});

/** A port that is free now, for an instance that has to know its address before it starts. */
export const freeLocalPort = (): Promise<number> => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.once("error", reject);
  server.listen(0, HOST, () => {
    const { port } = server.address() as net.AddressInfo;
    server.close(() => resolve(port));
  });
});

export const localAddress = (port: number): string => `http://${HOST}:${port}`;

export class EvaluationInstanceProcess {
  /** Settles when the process has ended or could not be started. */
  readonly ended: Promise<void>;
  private running = true;

  private constructor(private readonly child: ChildProcess, readonly address: string, private readonly stopMs: number) {
    this.ended = new Promise((resolve) => {
      const end = () => { this.running = false; resolve(); };
      child.once("exit", end);
      child.on("error", () => { if (child.pid === undefined) end(); });
    });
  }

  static start(input: Readonly<{
    program: InstanceProgram;
    /** The program file to start the server through; `null` starts it directly. */
    launcher: string | null;
    port: number;
    dataFolder: string;
    logFile: string;
    env: NodeJS.ProcessEnv;
    stopMs: number;
  }>): EvaluationInstanceProcess {
    const { program, launcher, port, dataFolder, logFile, env, stopMs } = input;
    const serve = [program.serverFile, "--host", HOST, "--port", String(port), "--data-dir", dataFolder];
    const log = fs.openSync(logFile, "a", 0o600);
    try {
      const child = spawn(launcher ?? program.execPath, launcher ? [program.execPath, ...serve] : serve,
        { cwd: path.dirname(path.dirname(program.serverFile)), env, stdio: ["ignore", log, log, "ipc"] });
      return new EvaluationInstanceProcess(child, localAddress(port), stopMs);
    } finally {
      fs.closeSync(log);
    }
  }

  get pid(): number | undefined { return this.child.pid; }

  /** Resolves when the instance answers; rejects when it ends first or is not up at `deadline` (epoch ms). */
  async healthy(deadline: number): Promise<void> {
    while (this.running) {
      const answered = await fetch(`${this.address}/rest/health`, { signal: AbortSignal.timeout(HEALTH_REQUEST_MS) })
        .then((response) => response.ok, () => false);
      if (answered && this.running) return;
      if (Date.now() >= deadline) throw new Error("The instance's server did not answer in time.");
      await pause(POLL_MS);
    }
    throw new Error("The instance's server ended while starting.");
  }

  async stop(): Promise<void> {
    if (!this.running) return;
    if (this.child.connected) this.child.send(SHUTDOWN_WIRE.request, () => undefined);
    else this.child.kill("SIGTERM");
    if (await settledWithin(this.ended, this.stopMs)) return;
    if (this.child.pid !== undefined) await terminateServerProcessTree({ rootPid: this.child.pid });
    this.child.kill("SIGKILL");
    await settledWithin(this.ended, KILLED_MS);
  }
}

/** Whether `pid` still runs with this folder in its command, so that it is the instance and not a later process. */
const runsIn = (pid: number, folder: string): boolean => {
  const listed = spawnSync("ps", ["-ww", "-o", "args=", "-p", String(pid)], { encoding: "utf8", timeout: 2_000 });
  return listed.status === 0 && listed.stdout.includes(folder);
};

const goneWithin = async (pid: number, folder: string, ms: number): Promise<boolean> => {
  const deadline = Date.now() + ms;
  while (runsIn(pid, folder)) {
    if (Date.now() >= deadline) return false;
    await pause(POLL_MS);
  }
  return true;
};

const signal = (pid: number, name: NodeJS.Signals): void => {
  try { process.kill(pid, name); } catch { /* it has ended meanwhile */ }
};

/** Ends an instance that an earlier run of this server left, the same way as a running one. */
export const endLeftInstanceProcess = async (pid: number, folder: string, stopMs: number): Promise<void> => {
  if (!runsIn(pid, folder)) return;
  signal(pid, "SIGTERM");
  if (await goneWithin(pid, folder, stopMs)) return;
  await terminateServerProcessTree({ rootPid: pid });
  signal(pid, "SIGKILL");
  await goneWithin(pid, folder, KILLED_MS);
};
