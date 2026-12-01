import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CodexAppServerClient } from "../../../../../src/runtime-management/codex/client/codex-app-server-client.js";
import { processGroupsInactive } from "../../../../../src/utils/process-tree.js";
import {
  normalizeSandboxMode,
  resolveApprovalPolicyForAutoExecuteTools,
} from "../../../../../src/agent-execution/backends/codex/backend/codex-thread-bootstrapper.js";
import {
  resolveThreadId,
} from "../../../../../src/agent-execution/backends/codex/thread/codex-thread-id-resolver.js";

const codexBinaryReady = spawnSync("codex", ["--version"], {
  stdio: "ignore",
}).status === 0;
const liveCodexTestsEnabled = process.env.RUN_CODEX_E2E === "1";
const describeCodexClientIntegration =
  codexBinaryReady && liveCodexTestsEnabled ? describe : describe.skip;

const createWorkspace = async (label: string): Promise<string> =>
  fs.mkdtemp(path.join(os.tmpdir(), `${label}-`));

const startThread = async (
  client: CodexAppServerClient,
  workspaceRoot: string,
): Promise<string> => {
  const response = await client.request<unknown>("thread/start", {
    model: null,
    modelProvider: null,
    cwd: workspaceRoot,
    approvalPolicy: resolveApprovalPolicyForAutoExecuteTools(false),
    sandbox: normalizeSandboxMode(),
    config: null,
    baseInstructions: null,
    developerInstructions: null,
    personality: null,
    ephemeral: false,
    dynamicTools: null,
    experimentalRawEvents: true,
    persistExtendedHistory: true,
  });
  const threadId = resolveThreadId(response);
  if (!threadId) {
    throw new Error("Codex app server did not return a thread id.");
  }
  return threadId;
};

describeCodexClientIntegration("CodexAppServerClient integration (live transport)", () => {
  let client: CodexAppServerClient | null = null;

  afterEach(async () => {
    if (client) {
      await client.close();
      client = null;
    }
  });

  it("spawns the app-server process and round-trips JSON-RPC requests", async () => {
    const workspaceRoot = await createWorkspace("codex-client");
    client = new CodexAppServerClient({
      command: "codex",
      args: ["app-server"],
      cwd: workspaceRoot,
      requestTimeoutMs: 30_000,
    });

    await client.start();
    const initializeResult = await client.request<Record<string, unknown>>("initialize", {
      clientInfo: {
        name: "autobyteus-server-ts-test",
        version: "0.1.1",
      },
      capabilities: {
        experimentalApi: true,
      },
    });
    client.notify("initialized", {});

    expect(initializeResult).toBeTruthy();

    const threadId = await startThread(client, workspaceRoot);
    expect(threadId).toBeTruthy();
  });

  it("emits a clean close event when the spawned process is closed intentionally", async () => {
    const workspaceRoot = await createWorkspace("codex-client-close");
    client = new CodexAppServerClient({
      command: "codex",
      args: ["app-server"],
      cwd: workspaceRoot,
      requestTimeoutMs: 30_000,
    });

    await client.start();
    await client.request("initialize", {
      clientInfo: {
        name: "autobyteus-server-ts-test",
        version: "0.1.1",
      },
      capabilities: {
        experimentalApi: true,
      },
    });
    client.notify("initialized", {});

    const onClose = vi.fn();
    client.onClose(onClose);

    await client.close();

    expect(onClose).toHaveBeenCalledWith(null);
  });
});

// AC-006 (autobyteus-43): the stop reaches the whole app-server and resolves only when it is gone. Small Node scripts
// stand in for Codex: each records its pids, and some ignore SIGTERM and stdin EOF.
/** A child records its own pid only after it installed its handlers, so a stop never meets it half-started. */
const READY = "require('node:fs').appendFileSync(process.env.PIDS_FILE, process.pid + require('node:os').EOL);";
const STAND_INS: Record<string, string> = {
  "ignores-term-and-eof": `
    import { appendFileSync } from "node:fs";
    process.on("SIGTERM", () => {}); process.stdin.on("data", () => {}); process.stdin.on("end", () => {});
    appendFileSync(process.env.PIDS_FILE, process.pid + "\\n");
    setInterval(() => {}, 1000);`,
  "grandchild-holds-stdout": `
    import { appendFileSync } from "node:fs"; import { spawn } from "node:child_process";
    spawn(process.execPath, ["-e", "process.on('SIGTERM', () => {}); ${READY} setInterval(() => {}, 1000)"],
      { stdio: ["ignore", "inherit", "inherit"] });
    appendFileSync(process.env.PIDS_FILE, process.pid + "\\n");
    setInterval(() => {}, 1000);`,
  "forwarding-wrapper": `
    import { appendFileSync } from "node:fs"; import { spawn } from "node:child_process";
    const native = spawn(process.execPath, ["-e",
      "process.on('SIGTERM', () => {}); process.stdin.on('data', () => {}); process.stdin.on('end', () => {}); ${READY} setInterval(() => {}, 1000)"],
      { stdio: "inherit" });
    for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => { try { native.kill(signal); } catch {} });
    native.on("exit", (code) => { process.exitCode = code ?? 1; process.exit(); });
    appendFileSync(process.env.PIDS_FILE, process.pid + "\\n");`,
  "leader-exits-child-stays": `
    import { appendFileSync, readFileSync } from "node:fs"; import { spawn } from "node:child_process";
    spawn(process.execPath, ["-e", "process.on('SIGTERM', () => {}); ${READY} setInterval(() => {}, 1000)"], { stdio: "ignore" });
    appendFileSync(process.env.PIDS_FILE, process.pid + "\\n");
    setInterval(() => { if (readFileSync(process.env.PIDS_FILE, "utf8").trim().split("\\n").length >= 2) process.exit(1); }, 20);`,
};

const isAlive = (pid: number): boolean => {
  try { process.kill(pid, 0); return true; } catch (error) { return (error as NodeJS.ErrnoException).code !== "ESRCH"; }
};

describe.skipIf(process.platform === "win32")("CodexAppServerClient stop against real processes (AC-006)", () => {
  let directory = "";
  let client: CodexAppServerClient | null = null;
  beforeAll(async () => {
    directory = await fs.mkdtemp(path.join(os.tmpdir(), "codex-stop-"));
    for (const [name, source] of Object.entries(STAND_INS)) await fs.writeFile(path.join(directory, `${name}.mjs`), source);
  });
  afterEach(async () => { await client?.close().catch(() => undefined); client = null; });
  afterAll(async () => { await fs.rm(directory, { recursive: true, force: true }); });

  const start = async (name: string, expectedPids: number) => {
    const pidsFile = path.join(directory, `${name}.pids`);
    client = new CodexAppServerClient({
      command: process.execPath, args: [path.join(directory, `${name}.mjs`)], cwd: directory,
      env: { ...process.env, PIDS_FILE: pidsFile },
    });
    await client.start();
    let pids: number[] = [];
    await vi.waitFor(async () => {
      pids = (await fs.readFile(pidsFile, "utf8").catch(() => "")).split("\n").filter(Boolean).map(Number);
      expect(pids).toHaveLength(expectedPids);
    }, { timeout: 10_000 }); // Node start-up of the stand-ins, slow on a loaded host
    expect(pids).toHaveLength(expectedPids); // every stand-in process is up, its handlers installed
    return { client, pids };
  };

  const closeAndProveGone = async (client: CodexAppServerClient, pids: number[]) => {
    const startedAt = Date.now();
    await client.close();
    const elapsed = Date.now() - startedAt;
    expect(elapsed).toBeLessThan(5_000);
    expect(client.isGone).toBe(true);
    expect(processGroupsInactive([client.processId!])).toBe(true);
    expect(pids.filter(isAlive)).toEqual([]);
    return elapsed;
  };

  it("(a) ends a process that ignores SIGTERM and stdin EOF with the forced stop", async () => {
    const { client, pids } = await start("ignores-term-and-eof", 1);
    expect(await closeAndProveGone(client, pids)).toBeGreaterThanOrEqual(2_000);
  }, 20_000);

  it("(b) resolves only when a grandchild that holds stdout and ignores SIGTERM is gone too", async () => {
    const { client, pids } = await start("grandchild-holds-stdout", 2);
    expect(await closeAndProveGone(client, pids)).toBeGreaterThanOrEqual(2_000);
  }, 20_000);

  it("(c) reaches the native child behind a forwarding wrapper whose child ignores SIGTERM", async () => {
    const { client, pids } = await start("forwarding-wrapper", 2);
    expect(await closeAndProveGone(client, pids)).toBeGreaterThanOrEqual(2_000);
  }, 20_000);

  it("(d) stops the remembered group after its leader exited on its own while a child in it ignores SIGTERM", async () => {
    const { client, pids } = await start("leader-exits-child-stays", 2);
    await vi.waitFor(() => expect(client.exitStatus).toEqual({ code: 1, signal: null }), { timeout: 5_000 });
    expect(isAlive(pids[1]!)).toBe(true);
    expect(client.isGone).toBe(false);
    await closeAndProveGone(client, pids);
  }, 20_000);
});
