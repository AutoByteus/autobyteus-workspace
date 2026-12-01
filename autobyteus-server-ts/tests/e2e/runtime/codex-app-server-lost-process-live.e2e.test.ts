import fs from "node:fs/promises";
import { existsSync, realpathSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  executeGraphql,
  removeOwnedTestRuntime,
  resolveTestDatabaseLocation,
  startBuiltTestServer,
  testRuntimeRoot,
} from "../../../../test-support/live-e2e/test-runtime-bootstrap.mjs";
import { sendE2eSendMessageCommand } from "../helpers/websocket-command-helpers.js";
import { agentStreamFramesOf } from "../helpers/agent-stream-frames.js";

// A Codex app-server that dies under two runs sharing one folder, with REAL Codex on the BUILT server (autobyteus-43;
// AC-007, AC-008, REQ-002, REQ-005; AC-006 with the real codex.js wrapper). Test-owned data root and CODEX_HOME (a link
// to the host auth.json); every process the cases signal is a child of this suite's own server.
//   LP-01 (execve form, the default on Node >= 22.15): runs A and B share the folder's app-server; B is busy in a shell
//         command; `kill -9` of the app-server leader. A answers; B, stopped and resumed (restore with the crash-time
//         leftover), answers; one new app-server serves the folder; no "unresolved cleanup", no "still owns preparation";
//         the log names the exit, and nothing of the old process group is left. (Real Codex runs its commands in their own
//         groups, so the old group held only the leader: the immediate close of a surviving group, N-1, is proven by the
//         manager unit tests, not here.) Stopping both runs
//         closes the new app-server (one generation per folder, closed by its last holder).
//   LP-02 (wrapper form: the real codex.js under a Node without `process.execve`, the path codex.js takes on older Node
//         and on Windows): the native app-server dies (crash, OOM killer) and codex.js mirrors it; the same recovery.
//         Then only the wrapper leader is killed. Codex 0.171.0's native app-server ends itself when its wrapper dies
//         (~150 ms, probe in the autobyteus-43 API/E2E evidence), so this too is a lost process: logged, the group
//         empties, both runs answer again on a third app-server, which their release closes.
//   LP-03 (an input in flight, REQ-005): the app-server dies while B's `turn/start` is still unanswered, so B's input
//         outcome is unknown and its old cleanup cannot prove it (the incident's lock on the base code: "unresolved
//         cleanup", then "still owns preparation"). The crash is made deterministic by a fault-injecting launch command
//         that runs the real Codex unchanged and SIGKILLs it and itself when a `turn/start` carrying a marker arrives.
//         Both runs answer again; B, stopped and resumed, answers.
// Paid inference: a few short turns per case, Codex gpt-6.1-terra (TESTING.md) unless CODEX_E2E_MODEL.
// Gate: RUN_CODEX_E2E=1 (the host's ~/.codex/auth.json and the `codex` CLI on PATH). Built server first:
//   pnpm -C autobyteus-server-ts build
//   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR="$TMPDIR" RUN_CODEX_E2E=1 \
//     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/codex-app-server-lost-process-live.e2e.test.ts --no-watch
// CODEX_LOST_PROCESS_E2E_EVIDENCE_DIR (optional) keeps each case's summary. POSIX only (process groups, `ps`, /proc).

type Json = Record<string, any>;
type Wire = { type: string; payload: Json };
type Proc = { pid: number; pgid: number; ppid: number; args: string };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const which = (command: string): string => {
  const found = spawnSync("/bin/sh", ["-c", `command -v ${command}`], { encoding: "utf8" }).stdout.trim();
  return found && path.isAbsolute(found) ? found : "";
};
const CODEX_CLI = which("codex");
const CODEX_AUTH = path.join(os.homedir(), ".codex", "auth.json");
const ENABLED = process.env.RUN_CODEX_E2E === "1" && process.platform !== "win32" && existsSync(path.resolve("dist/app.js"))
  && CODEX_CLI !== "" && existsSync(CODEX_AUTH);
const EVIDENCE_DIR = process.env.CODEX_LOST_PROCESS_E2E_EVIDENCE_DIR?.trim() || "";
const MODEL_PIN = process.env.CODEX_E2E_MODEL?.trim() || "gpt-6.1-terra";
const MANAGER_LINE = "[CodexAppServerClientManager]";
// The two refusals of the incident (autobyteus-43): neither may appear anywhere after a lost process.
const INCIDENT_REFUSALS = ["unresolved cleanup", "still owns preparation"];
const BUSY_SECONDS = 127; // a recognizable `sleep` in the process table

const until = async (check: () => boolean | Promise<boolean>, label: string, ms = 180_000) => {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) { if (await check()) return; await wait(200); }
  throw new Error(`Timed out: ${label}`);
};
const processTable = (): Proc[] => spawnSync("ps", ["-eo", "pid=,pgid=,ppid=,args="], { encoding: "utf8" }).stdout.split("\n")
  .flatMap((line) => {
    const match = /^\s*(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/.exec(line);
    return match ? [{ pid: Number(match[1]), pgid: Number(match[2]), ppid: Number(match[3]), args: match[4]! }] : [];
  });
const cwdOf = (pid: number): string | null => { try { return realpathSync(`/proc/${pid}/cwd`); } catch { return null; } };
const alive = (pid: number): boolean => processTable().some((proc) => proc.pid === pid);
/** The app-servers this server started for a folder: its direct children running `app-server` with the folder as cwd. */
const appServerLeaders = (serverPid: number, folder: string): Proc[] => processTable()
  .filter((proc) => proc.ppid === serverPid && proc.args.includes("app-server") && cwdOf(proc.pid) === folder);
const groupOf = (pgid: number): Proc[] => processTable().filter((proc) => proc.pgid === pgid);
const descendantsOf = (pid: number): Proc[] => {
  const table = processTable();
  const found: Proc[] = [];
  const queue = [pid];
  while (queue.length) {
    const parent = queue.shift()!;
    for (const proc of table.filter((candidate) => candidate.ppid === parent)) { found.push(proc); queue.push(proc.pid); }
  }
  return found;
};
/** This suite's busy commands only: Codex runs them in the run's workspace folder, which belongs to this suite. */
const busyCommands = (folder: string): Proc[] => processTable()
  .filter((proc) => new RegExp(`(^|\\s|/)sleep ${BUSY_SECONDS}(\\s|$)`).test(proc.args) && cwdOf(proc.pid) === folder);
const kill9 = (pid: number) => { process.kill(pid, "SIGKILL"); };

/** The wrapper form: the real codex.js with `process.execve` removed, so it spawns the native binary and forwards signals. */
const wrapperFormCommand = async (root: string): Promise<string> => {
  const codexJs = realpathSync(CODEX_CLI);
  const preload = path.join(root, "bin", "no-execve.cjs");
  await fs.writeFile(preload, "Object.defineProperty(process, \"execve\", { value: undefined, configurable: true });\n");
  const command = path.join(root, "bin", "codex-wrapper-form");
  await fs.writeFile(command, `#!/bin/sh\nexec ${JSON.stringify(process.execPath)} -r ${JSON.stringify(preload)} ${JSON.stringify(codexJs)} "$@"\n`, { mode: 0o755 });
  return command;
};

const CRASH_MARKER = "CRASH-APP-SERVER-WITH-THIS-INPUT";
/** Real Codex behind a launch command that dies, with Codex, when the marked `turn/start` arrives (input in flight). */
const crashOnMarkedTurnCommand = async (root: string): Promise<string> => {
  const command = path.join(root, "bin", "codex-crash-on-marked-turn.cjs");
  await fs.writeFile(command, `#!${process.execPath}
const { spawn } = require("node:child_process");
const child = spawn(${JSON.stringify(CODEX_CLI)}, process.argv.slice(2), { stdio: ["pipe", "inherit", "inherit"] });
let pending = "";
process.stdin.on("data", (chunk) => {
  pending += chunk.toString("utf8");
  let end;
  while ((end = pending.indexOf("\\n")) >= 0) {
    const line = pending.slice(0, end + 1);
    pending = pending.slice(end + 1);
    if (line.includes('"turn/start"') && line.includes(${JSON.stringify(CRASH_MARKER)})) {
      try { process.kill(child.pid, "SIGKILL"); } catch {}
      process.kill(process.pid, "SIGKILL");
      return;
    }
    child.stdin.write(line);
  }
});
process.stdin.on("end", () => child.stdin.end());
child.stdin.on("error", () => {});
for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"]) process.on(signal, () => child.kill(signal));
child.on("exit", (code, signal) => { if (signal) process.kill(process.pid, signal); else process.exit(code ?? 1); });
`, { mode: 0o755 });
  return command;
};

const liveServer = (label: string, extraEnvironment: (root: string) => Promise<Record<string, string>>) => {
  const suffix = `codex-lost-process-${label}-${process.pid}-${Date.now()}`;
  const runtimeRoot = path.join(testRuntimeRoot, suffix);
  const database = resolveTestDatabaseLocation(`file:./db/${suffix}.db`);
  const folder = path.join(runtimeRoot, "shared-workspace");
  let server: Awaited<ReturnType<typeof startBuiltTestServer>> | null = null;
  const sockets: WebSocket[] = [];
  const gql = async <T = any>(query: string, variables: Record<string, unknown> = {}): Promise<T> => executeGraphql<T>(server!.serverUrl, query, variables);
  const failed = (message: Wire) => message.type === "ERROR" || (message.type === "AGENT_COMMAND_ACK" && message.payload.state !== "accepted");
  const turnEnded = (message: Wire) => message.type === "TURN_COMPLETED" || message.type === "TURN_INTERRUPTED";
  const open = async (runId: string, content: string, label: string, stopWhen: (messages: Wire[]) => boolean) => {
    const messages: Wire[] = [];
    let closed = false;
    const socket = new WebSocket(`ws://127.0.0.1:${server!.port}/ws/agent/${runId}`);
    sockets.push(socket);
    socket.on("message", (raw: unknown) => {
      try {
        for (const frame of agentStreamFramesOf(JSON.parse(String(raw)) as never) as unknown as Array<{ type?: string; payload?: Json }>) {
          if (typeof frame.type === "string") messages.push({ type: frame.type, payload: frame.payload && typeof frame.payload === "object" ? frame.payload : {} });
        }
      } catch { /* diagnostic rows only */ }
    });
    socket.on("close", () => { closed = true; });
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => messages.some((m) => m.type === "CONNECTED" || m.type === "ERROR") || closed, `${label}: CONNECTED`, 120_000);
    sendE2eSendMessageCommand(socket, { agent_run_id: runId, content });
    await until(() => stopWhen(messages) || messages.some(failed) || closed, `${label}: outcome`, 300_000);
    return { socket, messages };
  };
  const talk = async (runId: string, content: string, label: string) => {
    const { socket, messages } = await open(runId, content, label, (all) => all.some(turnEnded));
    socket.close();
    const failures = messages.filter(failed).map((m) => m.payload);
    expect(failures, `${label}: errors`).toEqual([]);
    expect(messages.some((m) => m.type === "TURN_COMPLETED"), `${label}: the turn completed`).toBe(true);
    return messages.filter((m) => m.type === "SEGMENT_CONTENT").map((m) => String(m.payload.delta ?? "")).join("");
  };
  const createRun = async (model: string, name: string) => {
    const definitionId = (await gql("mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }",
      { input: { name: `${name} ${randomUUID().slice(0, 6)}`, role: "assistant", description: "codex lost process live E2E",
        instructions: "Do what the user asks. Keep replies short.", category: "runtime-e2e", toolNames: [] } })).createAgentDefinition.id as string;
    const created = (await gql("mutation($input: CreateAgentRunInput!) { createAgentRun(input: $input) { success message runId } }",
      { input: { agentDefinitionId: definitionId, runtimeKind: "codex_app_server", llmModelIdentifier: model,
        llmConfig: { reasoning_effort: "medium" }, autoExecuteTools: true, workspaceRootPath: folder } })).createAgentRun as Json;
    expect(created.success, created.message).toBe(true);
    return created.runId as string;
  };
  const terminate = async (runId: string) =>
    expect((await gql("mutation($id: String!) { terminateAgentRun(agentRunId: $id) { success } }", { id: runId })).terminateAgentRun.success).toBe(true);
  const pickModel = async () => {
    const snapshots = (await gql("query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }",
      { runtimeKind: "codex_app_server" })).providerModelCatalogSnapshots as Json[];
    const available = snapshots.flatMap((snapshot) => (snapshot.llmModels as Json[]).map((model) => model.modelIdentifier as string));
    const chosen = available.find((id) => id.includes(MODEL_PIN)) ?? available[0];
    expect(chosen, `codex models: ${available.join(", ")}`).toBeTruthy();
    return chosen!;
  };
  const serverLog = () => server?.output() ?? "";
  const managerLines = () => serverLog().split("\n").filter((line) => line.includes(MANAGER_LINE)).map((line) => line.trim());
  const leaders = () => appServerLeaders(server!.child.pid!, realpathSync(folder));
  const keep = async (name: string, value: unknown) => {
    if (!EVIDENCE_DIR) return;
    await fs.mkdir(EVIDENCE_DIR, { recursive: true });
    await fs.writeFile(path.join(EVIDENCE_DIR, name), JSON.stringify(value, null, 2).replaceAll(runtimeRoot, "<RUNTIME_ROOT>"));
  };
  return {
    runtimeRoot, folder: () => realpathSync(folder), open, talk, createRun, terminate, pickModel, serverLog, managerLines, leaders, keep,
    serverPid: () => server!.child.pid!,
    setUp: async () => {
      const codexHome = path.join(runtimeRoot, "codex-home");
      await fs.mkdir(codexHome, { recursive: true });
      await fs.mkdir(path.join(runtimeRoot, "bin"), { recursive: true });
      await fs.mkdir(folder, { recursive: true });
      await fs.symlink(CODEX_AUTH, path.join(codexHome, "auth.json"));
      server = await startBuiltTestServer({ runtimeRoot, databaseUrlOverride: database.databaseUrl,
        environment: { CODEX_HOME: codexHome, ...(await extraEnvironment(runtimeRoot)) } });
    },
    tearDown: async () => {
      for (const socket of sockets.splice(0)) if (socket.readyState === WebSocket.OPEN) socket.close();
      const serverPid = server?.child.pid ?? null;
      const owned = serverPid ? descendantsOf(serverPid) : [];
      try { if (server) await server.stop(); } finally {
        server = null;
        // Anything this suite's server started that outlived it (none expected) is ended here, never anything else.
        for (const proc of [...owned, ...(existsSync(folder) ? busyCommands(realpathSync(folder)) : [])]) { try { process.kill(proc.pid, "SIGKILL"); } catch { /* gone */ } }
        await removeOwnedTestRuntime(runtimeRoot, database);
      }
    },
  };
};

type Live = ReturnType<typeof liveServer>;

/** Both runs on the folder's one app-server, B busy in its shell command; returns the app-server leader and its group. */
const twoRunsOneBusy = async (live: Live, model: string, label: string) => {
  const runA = await live.createRun(model, `${label}-a`);
  const runB = await live.createRun(model, `${label}-b`);
  await live.talk(runA, "Reply only OK.", `${label} A first`);
  await live.talk(runB, "Reply only OK.", `${label} B first`);
  const [leader, ...others] = live.leaders();
  expect(others, "one app-server serves the folder's runs").toEqual([]);
  expect(leader, "the folder's app-server").toBeTruthy();
  const busy = await live.open(runB, `Run the shell command \`sleep ${BUSY_SECONDS}\` in the foreground with your shell tool, then reply DONE.`,
    `${label} B busy`, () => busyCommands(live.folder()).length > 0);
  await until(() => busyCommands(live.folder()).length > 0, `${label}: B's command runs`, 60_000);
  return { runA, runB, leader: leader!, busy, groupBefore: groupOf(leader!.pgid), commandsBefore: busyCommands(live.folder()) };
};

/** After the folder's app-server died, the busy run's turn ends (it stays failed: Non-Goal). */
const expectBusyTurnEnds = async (busy: { messages: Wire[] }, label: string) => {
  await until(() => busy.messages.some((m) => m.type === "ERROR" || m.type === "TURN_INTERRUPTED" || m.type === "TURN_COMPLETED"),
    `${label}: B's busy turn ends`, 60_000);
};

/** The lost process is logged; the app-server led its own group, and nothing of that group is left. */
const expectLostProcessLogged = async (live: Live, leader: Proc, label: string) => {
  const exitLine = new RegExp(`generation-exited-unexpectedly runtime=codex_app_server cwd=${JSON.stringify(live.folder()).replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")} pid=${leader.pid} `);
  await until(() => live.managerLines().some((line) => exitLine.test(line)), `${label}: the exit is logged`, 30_000);
  expect(leader.pgid, `${label}: the app-server leads its own process group`).toBe(leader.pid);
  // Nothing of the old group is left (checked after the recovery in LP-01/LP-03, so it does not isolate N-1's immediate
  // close; with real Codex the group held only the leader). 5 s client bound + margin.
  await until(() => groupOf(leader.pgid).length === 0, `${label}: the old process group is empty`, 15_000);
  return live.managerLines().find((line) => exitLine.test(line))!;
};

const expectNoIncidentRefusal = (live: Live, label: string) => {
  for (const refusal of INCIDENT_REFUSALS) expect(live.serverLog().includes(refusal), `${label}: no "${refusal}"`).toBe(false);
  expect(live.managerLines().filter((line) => line.includes(" start-refused ")), `${label}: no refused start`).toEqual([]);
};

/** A answers on its own; B is stopped and resumed (restore with the crash-time leftover) and answers; one new app-server. */
const expectBothRunsAnswer = async (live: Live, runA: string, runB: string, oldLeader: number, label: string) => {
  const answerA = await live.talk(runA, "Reply only OK.", `${label} A after the loss`);
  await live.terminate(runB);
  const answerB = await live.talk(runB, "Reply only OK.", `${label} B resumed after the loss`);
  const [leader, ...others] = live.leaders();
  expect(others, "still one app-server for the folder").toEqual([]);
  expect(leader!.pid, "a new app-server").not.toBe(oldLeader);
  return { answerA, answerB, newLeader: leader! };
};

/** The last holder's release closes the folder's app-server (preserved), and its whole group is gone. */
const expectLastHolderCloses = async (live: Live, runs: string[], leader: Proc, label: string) => {
  for (const runId of runs) await live.terminate(runId);
  await until(() => groupOf(leader.pgid).length === 0, `${label}: the app-server closes when its last run stops`, 15_000);
  expect(live.leaders(), `${label}: no app-server left for the folder`).toEqual([]);
};

describe.runIf(ENABLED)("a Codex app-server that dies under two runs in one folder (autobyteus-43, AC-007, AC-008)", () => {
  describe("execve form (the default on this Node)", () => {
    const live = liveServer("execve", async () => ({}));
    let model = "";
    beforeAll(async () => { await live.setUp(); model = await live.pickModel(); }, 300_000);
    afterAll(async () => { await live.tearDown(); }, 180_000);

    it("LP-01: after `kill -9` of the app-server, both runs answer again on a new app-server; the exit is logged (AC-007, REQ-005, AC-008)", async () => {
      const { runA, runB, leader, busy, groupBefore, commandsBefore } = await twoRunsOneBusy(live, model, "LP-01");
      expect(leader.args, "execve form: the leader is the native codex binary").not.toMatch(/codex\.js/);
      kill9(leader.pid);
      await expectBusyTurnEnds(busy, "LP-01");
      busy.socket.close();
      const { answerA, answerB, newLeader } = await expectBothRunsAnswer(live, runA, runB, leader.pid, "LP-01");
      expectNoIncidentRefusal(live, "LP-01");
      const exitLine = await expectLostProcessLogged(live, leader, "LP-01");
      expect(exitLine).toMatch(/ signal=SIGKILL /);
      await live.keep("LP-01-execve.json", { model, leader, groupBefore, commandsBefore, commandsAfter: busyCommands(live.folder()),
        busyTurn: busy.messages.filter((m) => ["ERROR", "TURN_INTERRUPTED", "TURN_COMPLETED", "TOOL_EXECUTION_STARTED"].includes(m.type)),
        answerA, answerB, newLeader, managerLines: live.managerLines() });
      await expectLastHolderCloses(live, [runA, runB], newLeader, "LP-01");
    }, 1_200_000);
  });

  describe("wrapper form (the real codex.js spawning the native binary)", () => {
    const live = liveServer("wrapper", async (root) => ({ CODEX_APP_SERVER_COMMAND: await wrapperFormCommand(root) }));
    let model = "";
    beforeAll(async () => { await live.setUp(); model = await live.pickModel(); }, 300_000);
    afterAll(async () => { await live.tearDown(); }, 180_000);

    it("LP-02: the native app-server dies behind codex.js, then the wrapper alone dies: each time both runs answer again on a new app-server (AC-007, AC-008)", async () => {
      const { runA, runB, leader, busy, groupBefore, commandsBefore } = await twoRunsOneBusy(live, model, "LP-02");
      expect(leader.args, "wrapper form: the leader is codex.js").toMatch(/codex\.js/);
      const native = groupBefore.find((proc) => proc.ppid === leader.pid && proc.args.includes("app-server") && !proc.args.includes("codex.js"));
      expect(native, "the native app-server is the wrapper's child, in its group").toBeTruthy();
      kill9(native!.pid);
      await expectBusyTurnEnds(busy, "LP-02 native");
      busy.socket.close();
      const { answerA, answerB, newLeader } = await expectBothRunsAnswer(live, runA, runB, leader.pid, "LP-02");
      expectNoIncidentRefusal(live, "LP-02");
      const exitLine = await expectLostProcessLogged(live, leader, "LP-02 native");
      expect(exitLine, "codex.js mirrors the native process's signal").toMatch(/ signal=SIGKILL /);

      // The wrapper alone dies; the native app-server, orphaned, ends itself: one more lost process for the folder.
      const newNative = groupOf(newLeader.pgid).find((proc) => proc.ppid === newLeader.pid && !proc.args.includes("codex.js"));
      expect(newNative, "the new generation's native app-server").toBeTruthy();
      kill9(newLeader.pid);
      const wrapperExitLine = await expectLostProcessLogged(live, newLeader, "LP-02 wrapper");
      expect(alive(newNative!.pid), "the orphaned native app-server ended").toBe(false);
      const answerA2 = await live.talk(runA, "Reply only OK.", "LP-02 A after the wrapper's loss");
      const answerB2 = await live.talk(runB, "Reply only OK.", "LP-02 B after the wrapper's loss");
      expectNoIncidentRefusal(live, "LP-02 wrapper");
      const [thirdLeader, ...others] = live.leaders();
      expect(others).toEqual([]);
      expect(thirdLeader!.pid, "a third app-server").not.toBe(newLeader.pid);
      await live.keep("LP-02-wrapper.json", { model, leader, native, groupBefore, commandsBefore, commandsAfter: busyCommands(live.folder()),
        busyTurn: busy.messages.filter((m) => ["ERROR", "TURN_INTERRUPTED", "TURN_COMPLETED", "TOOL_EXECUTION_STARTED"].includes(m.type)),
        answerA, answerB, newLeader, newNative, wrapperExitLine, answerA2, answerB2, thirdLeader, managerLines: live.managerLines() });
      await expectLastHolderCloses(live, [runA, runB], thirdLeader!, "LP-02");
    }, 1_200_000);
  });

  describe("an input in flight when the app-server dies (fault-injecting launch command)", () => {
    const live = liveServer("in-flight", async (root) => ({ CODEX_APP_SERVER_COMMAND: await crashOnMarkedTurnCommand(root) }));
    let model = "";
    beforeAll(async () => { await live.setUp(); model = await live.pickModel(); }, 300_000);
    afterAll(async () => { await live.tearDown(); }, 180_000);

    it("LP-03: the app-server dies while B's input is unanswered: both runs answer again, B after a resume (REQ-005, AC-007, AC-008)", async () => {
      const runA = await live.createRun(model, "LP-03-a");
      const runB = await live.createRun(model, "LP-03-b");
      await live.talk(runA, "Reply only OK.", "LP-03 A first");
      await live.talk(runB, "Reply only OK.", "LP-03 B first");
      const [leader, ...others] = live.leaders();
      expect(others, "one app-server serves the folder's runs").toEqual([]);
      const lost = await live.open(runB, `Reply only OK. ${CRASH_MARKER}`, "LP-03 B input in flight",
        (all) => all.some((m) => m.type === "ERROR" || m.type === "TURN_COMPLETED"));
      lost.socket.close();
      const lostOutcome = lost.messages.filter((m) => ["ERROR", "AGENT_COMMAND_ACK", "TURN_STARTED", "TURN_COMPLETED"].includes(m.type));
      expect(lost.messages.some((m) => m.type === "TURN_COMPLETED"), "the marked input is never answered").toBe(false);
      const { answerA, answerB, newLeader } = await expectBothRunsAnswer(live, runA, runB, leader!.pid, "LP-03");
      expectNoIncidentRefusal(live, "LP-03");
      const exitLine = await expectLostProcessLogged(live, leader!, "LP-03");
      expect(exitLine).toMatch(/ signal=SIGKILL /);
      await live.keep("LP-03-input-in-flight.json", { model, leader, lostOutcome, answerA, answerB, newLeader, exitLine,
        managerLines: live.managerLines() });
      await expectLastHolderCloses(live, [runA, runB], newLeader, "LP-03");
    }, 1_200_000);
  });
});
