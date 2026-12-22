import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { getCommandSessionFactory, type CommandSession } from "autobyteus-ts";
import { everyGroupMemberEnded, processGroupsInactive, signalProcessGroups } from "../../utils/process-tree.js";
import { OPERATION_TIMEOUT_MS } from "./runtime-process-operation.js";

type Window = { output(data: Buffer): void; ended(): void };
type Reason = "exited" | "closed" | "timeout" | "failed";
export type SignInTerminal = Pick<RuntimeSignInTerminal, "finished" | "end" | "attach" | "write" | "resize">;
const MAX_OUTPUT = 64 * 1024;

async function waitForGroup(pid: number, ms: number) {
  const end = Date.now() + ms;
  while (true) {
    // macOS may report EPERM while reaping. It is never proof of absence.
    try { if (processGroupsInactive([pid])) return true; } catch { /* still there */ }
    if (Date.now() >= end) return false;
    await sleep(50);
  }
}

/** The PTY's program leads the group. Never signal the browser, bridge or a guessed group. */
async function stopGroup(pid: number) {
  if (!Number.isSafeInteger(pid) || pid <= 1) return false;
  try {
    if (processGroupsInactive([pid])) return true;
    signalProcessGroups([pid], "SIGHUP");
    try { signalProcessGroups([pid], "SIGTERM"); } catch { /* verify independently */ }
    if (await waitForGroup(pid, 3000)) return true;
    signalProcessGroups([pid], "SIGKILL");
    return await waitForGroup(pid, 2000) || everyGroupMemberEnded(pid);
  } catch { return false; }
}

/** In-memory broadcast only. No shell, transcript, input history or interpretation of vendor output. */
export class RuntimeSignInTerminal {
  readonly finished: Promise<{ reason: Reason; gone: boolean }>;
  private readonly windows = new Set<Window>();
  private readonly session: CommandSession;
  private history = Buffer.alloc(0);
  private ended = false;
  private stop!: (reason: Reason) => void;

  constructor(argv: readonly string[], cwd: string, env: NodeJS.ProcessEnv, timeout = OPERATION_TIMEOUT_MS) {
    const Factory = getCommandSessionFactory();
    const [file, ...args] = argv;
    if (!Factory || !file) throw new Error("No sign-in program available.");
    this.session = new Factory("runtime-sign-in");
    this.emit(Buffer.from("$ " + [path.basename(file), ...args].join(" ") + "\r\n"));
    const request = new Promise<Reason>(resolve => { this.stop = resolve; });
    this.finished = this.run(this.session.start(cwd, env, { file, args }), request, timeout);
  }

  attach(window: Window) {
    window.output(this.history);
    if (this.ended) window.ended();
    else this.windows.add(window);
    return () => { this.windows.delete(window); };
  }

  end() { this.stop("closed"); }
  resize(rows: number, cols: number) { if (!this.ended) this.session.resize(rows, cols); }
  async write(data: Buffer) { if (!this.ended) await this.session.write(data); }

  private emit(data: Buffer) {
    const recent = Buffer.concat([this.history, data]);
    this.history = Buffer.from(recent.subarray(-MAX_OUTPUT));
    for (const window of this.windows) {
      try { window.output(data); } catch { this.windows.delete(window); }
    }
  }

  private async drain() {
    while (this.session.isAlive) {
      const data = await this.session.read();
      if (data) this.emit(data);
    }
    await this.session.whenEnded();
  }

  private async run(start: Promise<void>, request: Promise<Reason>, timeout: number) {
    const timer = setTimeout(() => this.stop("timeout"), timeout);
    let reason: Reason = "failed";
    let drain: Promise<Reason> | undefined;
    try {
      await start;
      drain = this.drain().then(() => "exited" as const, () => "failed" as const);
      reason = await Promise.race([request, drain]);
    } catch { /* No startup error or program output can leave this terminal. */ }
    clearTimeout(timer);
    const pid = this.session.programPid;
    const gone = pid == null ? reason === "failed" : await stopGroup(pid);
    if (gone && drain && reason !== "exited") {
      // Allow the slave to close and both output streams to flush before closing the session.
      await Promise.race([drain, sleep(2000, undefined, { ref: false })]);
    }
    await this.session.close().catch(() => undefined);
    this.ended = true;
    for (const window of this.windows) {
      try { window.ended(); } catch { /* already disconnected */ }
    }
    this.windows.clear();
    return { reason, gone };
  }
}
