import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { callTool, startCollaborationHarness, type CollaborationHarness, type Frame, type Rec } from "../../helpers/collaboration-root-harness.js";
import { buildE2eClientCommandIds } from "../../helpers/websocket-command-helpers.js";

// Stop on Antigravity ends the turn and the program, not the run (autobyteus-925 AC-016), through the real server and
// WebSocket with the scripted AGY CLI: what waits for the turn's end, from the user or a teammate, starts the next turns
// in order in the same conversation; ending the agent right after a Stop leaves no program and shows no error; a
// reopening that the CLI refuses says why.
// Run: RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<abs>/tests/fixtures/agy-failure-cli.mjs
const cli = process.env["ANTIGRAVITY_CLI_COMMAND"] ?? "";
const enabled = process.env["RUN_AGY_FAILURE_E2E"] === "1" && spawnSync(cli, ["--version"], { stdio: "ignore" }).status === 0;
const suite = enabled ? describe : describe.skip;

/** A stopped program keeps running this long (below the server's SIGKILL), so a second program could overlap it. */
const SLOW_EXIT_MS = 1_000;
type ProcessEvent = { event: "launch" | "sigterm" | "exit" | "turn_end"; pid: number; conversation_id: string; cwd?: string };
type Row = { kind: string; turn: string; text: string };
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };

suite("AGY Stop keeps the run and what waits for it", () => {
  let harness: CollaborationHarness;
  let manager = "";
  let mate = "";
  let team = "";
  const scratch = path.join(os.tmpdir(), `agy-stop-waiting-${randomUUID()}`);
  const processLog = `${scratch}-processes.jsonl`;
  const signedOut = `${scratch}-signed-out`;
  const sockets: WebSocket[] = [];

  beforeAll(async () => {
    process.env["AGY_FAKE_PROCESS_LOG"] = processLog;
    process.env["AGY_FAKE_SIGTERM_EXIT_DELAY_MS"] = String(SLOW_EXIT_MS);
    process.env["AGY_FAKE_SIGNED_OUT_FILE"] = signedOut;
    harness = await startCollaborationHarness("agy-stop-waiting");
    manager = await harness.agentDefinition("StopWaitingManager");
    mate = await harness.agentDefinition("StopWaitingMate");
    team = await harness.teamDefinition("StopWaitingTeam", [["manager", manager], ["mate", mate]], "manager");
  }, 120_000);

  afterAll(async () => {
    for (const socket of sockets) socket.terminate();
    await harness?.close();
    rmSync(processLog, { force: true });
    rmSync(signedOut, { force: true });
    delete process.env["AGY_FAKE_PROCESS_LOG"];
    delete process.env["AGY_FAKE_SIGTERM_EXIT_DELAY_MS"];
    delete process.env["AGY_FAKE_SIGNED_OUT_FILE"];
  }, 60_000);

  /**
   * A run's stream: the frames, the agent's statuses without repeats, and the user's two controls. A run's own stream
   * acknowledges each message it is sent; a Team's stream acknowledges none.
   */
  const open = async (route: string, agentRunId: string) => {
    const socket = new WebSocket(`ws://${harness.url.host}${route}`);
    sockets.push(socket);
    const frames: Frame[] = [];
    socket.on("message", (raw) => frames.push(JSON.parse(String(raw)) as Frame));
    await new Promise<void>((resolve, reject) => { socket.once("open", () => resolve()); socket.once("error", reject); });
    await until(() => frames.some((f) => f.type === "CONNECTED" || f.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"), `${route} ready`);
    return {
      frames,
      of: (type: string) => frames.filter((f) => f.type === type),
      statuses: () => frames.filter((f) => f.type === "AGENT_STATUS" && JSON.stringify(f.payload).includes(agentRunId))
        .map((f) => String((f.payload as Rec).status)).filter((status, i, all) => status !== all[i - 1]),
      acknowledgesSends: route.startsWith("/ws/agent/"),
      send: (content: string) => {
        const ids = buildE2eClientCommandIds();
        socket.send(JSON.stringify({ type: "SEND_MESSAGE",
          payload: { ...ids, content, agent_run_id: agentRunId, context_file_paths: [], image_urls: [] } }));
        return ids.message_id;
      },
      stop: () => socket.send(JSON.stringify({ type: "INTERRUPT_GENERATION",
        payload: { command_id: randomUUID(), agent_run_id: agentRunId } })),
    };
  };
  type Stream = Awaited<ReturnType<typeof open>>;
  /** A standalone run's stream names no agent in its status frames: it has only the one. */
  const openStandalone = async (runId: string) => {
    const stream = await open(`/ws/agent/${runId}`, runId);
    return { ...stream, statuses: () => stream.of("AGENT_STATUS").map((f) => String((f.payload as Rec).status))
      .filter((status, i, all) => status !== all[i - 1]) };
  };

  /** What a run stored: each message and reply with its turn. */
  const storedRows = async (agentRunId: string): Promise<Row[]> => {
    const file = (await fs.readdir(path.join(harness.dataDir, "memory"), { recursive: true }))
      .find((name) => name.endsWith(path.join(agentRunId, "raw_traces_active.jsonl")));
    if (!file) return [];
    return (await fs.readFile(path.join(harness.dataDir, "memory", file), "utf8")).split("\n").filter(Boolean)
      .map((line) => JSON.parse(line) as Rec).filter((r) => r.trace_type === "user" || r.trace_type === "assistant")
      .map((r) => ({ kind: String(r.trace_type), turn: String(r.turn_id), text: String(r.content) }));
  };
  const replies = async (agentRunId: string) => (await storedRows(agentRunId)).filter((row) => row.kind === "assistant");

  /** The programs of one run, in the order of the scripted CLI's own log. */
  const programsOf = (agentRunId: string) => {
    const events = existsSync(processLog)
      ? readFileSync(processLog, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as ProcessEvent) : [];
    const launches = events.filter((e) => e.event === "launch" && e.cwd!.includes(`${path.sep}${agentRunId}${path.sep}`));
    return { events, launches };
  };
  /** `count` programs on one conversation, each started only after the one before it had exited. */
  const expectOneProgramAtATime = (agentRunId: string, count: number) => {
    const { events, launches } = programsOf(agentRunId);
    expect(launches, JSON.stringify(events)).toHaveLength(count);
    expect(new Set(launches.map((l) => l.conversation_id)).size).toBe(1);
    for (let i = 1; i < launches.length; i += 1) {
      const exit = events.findIndex((e) => e.event === "exit" && e.pid === launches[i - 1]!.pid);
      expect(exit, `program ${i} exited`).toBeGreaterThanOrEqual(0);
      expect(exit, `program ${i + 1} started after program ${i} exited`).toBeLessThan(events.indexOf(launches[i]!));
    }
    expect(launches.slice(0, -1).filter((l) => alive(l.pid))).toEqual([]);
  };
  const running = (stream: Stream) => until(() => stream.statuses().at(-1) === "running", "the turn runs", 30_000);
  const idle = (stream: Stream) => until(() => stream.statuses().at(-1) === "idle", "the agent is idle", 30_000);
  /**
   * Sends messages into the running turn; they wait, so none is stored yet. The next one follows only when the one before
   * is acknowledged, as the product's senders do: two sent at once may be taken in either order (autobyteus-925 FU-021).
   */
  const sendWaiting = async (stream: Stream, agentRunId: string, messages: string[]) => {
    const before = (await storedRows(agentRunId)).length;
    // A Team's stream acknowledges no send, so a Team case sends one message here.
    expect(stream.acknowledgesSends || messages.length === 1).toBe(true);
    for (const message of messages) {
      const messageId = stream.send(message);
      if (stream.acknowledgesSends) await until(() => stream.of("AGENT_COMMAND_ACK")
        .some((f) => (f.payload as Rec).message_id === messageId && (f.payload as Rec).accepted === true), `"${message}" is accepted`, 30_000);
    }
    await wait(700);
    expect((await storedRows(agentRunId)).length, "the messages wait").toBe(before);
    expect(stream.statuses().at(-1)).toBe("running");
  };
  const expectNoFailureShown = (stream: Stream) => {
    expect(stream.of("ERROR")).toEqual([]);
    expect(stream.statuses()).not.toContain("offline");
    expect(stream.statuses()).not.toContain("error");
  };

  it("starts the waiting messages as turns, in order, in the same conversation; after a Stop with nothing waiting it is idle and works", async () => {
    const root = await harness.startRoot("agent", { manager });
    const run = root.rootId;
    const stream = await openStandalone(run);
    stream.send("HOLD_TURN first");
    await running(stream);
    await sendWaiting(stream, run, ["second waits ECHO_INPUT", "third waits ECHO_INPUT"]);

    stream.stop();
    await until(async () => (await replies(run)).length === 2, "both waiting messages are answered", 60_000);
    await idle(stream);
    const rows = await storedRows(run);
    expect(rows.map((row) => row.kind)).toEqual(["user", "user", "assistant", "user", "assistant"]);
    expect([rows[1]!.text, rows[3]!.text]).toEqual(["second waits ECHO_INPUT", "third waits ECHO_INPUT"]);
    expect(rows[2]!.text).toContain("second waits");
    expect(rows[4]!.text).toContain("third waits");
    expect(new Set([rows[0]!.turn, rows[1]!.turn, rows[3]!.turn]).size).toBe(3);
    expect([rows[2]!.turn, rows[4]!.turn]).toEqual([rows[1]!.turn, rows[3]!.turn]);
    expect(stream.of("TURN_INTERRUPTED")).toHaveLength(1);
    expectOneProgramAtATime(run, 2);

    // A Stop with nothing waiting: the run stays, idle, and the next message opens its conversation again.
    stream.send("HOLD_TURN again");
    await running(stream);
    stream.stop();
    await idle(stream);
    await wait(SLOW_EXIT_MS + 500);
    expect(stream.statuses().at(-1)).toBe("idle");
    expect(programsOf(run).launches.filter((l) => alive(l.pid))).toEqual([]);
    stream.send("fourth afterwards ECHO_INPUT");
    await until(async () => (await replies(run)).length === 3, "the next message is answered", 60_000);
    await idle(stream);
    expect((await replies(run))[2]!.text).toContain("fourth afterwards");
    expectOneProgramAtATime(run, 3);
    expectNoFailureShown(stream);
    await harness.terminate("agent", run);
  }, 180_000);

  it("keeps a Team member's waiting messages, the user's and a teammate's", async () => {
    const root = await harness.startRoot("team", { team, manager, mate });
    const member = root.members["/manager"]!;
    const stream = await open(`/ws/agent-team/${root.rootId}`, member);
    stream.send("HOLD_TURN first");
    await running(stream);
    await sendWaiting(stream, member, ["second from the user ECHO_INPUT"]);
    const sent = await root.calls(root.members["/mate"]!, "/mate",
      callTool("send_message_to", { recipient_address: "/manager", content: "third from the teammate ECHO_INPUT" }));
    expect(sent.isError, JSON.stringify(sent)).toBe(false);

    stream.stop();
    await until(async () => (await replies(member)).length === 2, "both waiting messages are answered", 60_000);
    await idle(stream);
    const rows = await storedRows(member);
    expect(rows.map((row) => row.kind)).toEqual(["user", "user", "assistant", "user", "assistant"]);
    expect(rows[1]!.text).toContain("second from the user");
    expect(rows[2]!.text).toContain("second from the user");
    expect(rows[3]!.text).toContain("third from the teammate");
    expect(rows[4]!.text).toContain("third from the teammate");
    expectOneProgramAtATime(member, 2);
    expectNoFailureShown(stream);
    await harness.terminate("team", root.rootId);
    expect(programsOf(member).launches.filter((l) => alive(l.pid))).toEqual([]);
  }, 180_000);

  // Terminate the Team itself (not INTERRUPT_GENERATION). Its stream has no send ACK, so either input can win.
  it("answers both messages sent while the Team is terminating, once each in the restored conversation", async () => {
    process.env["AGY_FAKE_SIGTERM_EXIT_DELAY_MS"] = "1500";
    const root = await harness.startRoot("team", { team, manager, mate });
    const member = root.members["/manager"]!;
    const stream = await open(`/ws/agent-team/${root.rootId}`, member);
    stream.send("first ECHO_INPUT");
    await until(async () => (await replies(member)).length === 1, "first answer", 30_000);
    await idle(stream);
    const pid = programsOf(member).launches[0]!.pid;
    const messages = ["revise the summary ECHO_INPUT", "include dates ECHO_INPUT"];
    try {
      const stopping = harness.terminate("team", root.rootId); // asserts GraphQL success
      await Promise.all([stopping, (async () => {
        await until(() => programsOf(member).events.some((e) => e.pid === pid && e.event === "sigterm"), "Team program stopping");
        await wait(300);
        for (const text of messages) stream.send(text);
        expect(programsOf(member).events.some((e) => e.pid === pid && e.event === "exit"), "sent before exit").toBe(false);
      })()]);

      await until(async () => stream.of("ERROR").length > 0 || (await replies(member)).length >= 3, "both answers", 60_000);
      expect(stream.of("ERROR")).toEqual([]);
      await idle(stream);
      const rows = await storedRows(member);
      expect(rows).toHaveLength(6);
      for (const text of messages) {
        const inputs = rows.filter((row) => row.kind === "user" && row.text === text);
        expect(inputs).toHaveLength(1);
        const answers = rows.filter((row) => row.kind === "assistant" && row.turn === inputs[0]!.turn);
        expect(answers).toHaveLength(1);
        expect(answers[0]!.text).toContain(text);
      }
      expectOneProgramAtATime(member, 2);
      const index = path.join(harness.dataDir, "memory", "team_run_history_index.json");
      await until(async () => (JSON.parse(await fs.readFile(index, "utf8")) as Rec[])
        .some((row) => row.teamRunId === root.rootId && row.terminatedAt === null), "restored Team history row");
      expect(stream.of("ERROR")).toEqual([]);
    } finally {
      process.env["AGY_FAKE_SIGTERM_EXIT_DELAY_MS"] = String(SLOW_EXIT_MS);
    }
    await harness.terminate("team", root.rootId);
  }, 120_000);

  it("leaves no program, and starts nothing, when the agent is ended right after a Stop", async () => {
    const root = await harness.startRoot("agent", { manager });
    const run = root.rootId;
    const stream = await openStandalone(run);
    stream.send("HOLD_TURN first");
    await running(stream);
    await sendWaiting(stream, run, ["second waits ECHO_INPUT"]);

    stream.stop();
    await until(() => stream.of("TURN_INTERRUPTED").length === 1, "the turn is stopped");
    await harness.terminate("agent", run);
    // Accepted means the old program, still on its slow way out at the Stop, is gone.
    expect(programsOf(run).launches.filter((l) => alive(l.pid))).toEqual([]);
    const programs = programsOf(run).launches.length;
    await wait(SLOW_EXIT_MS + 1_500);
    expect(programsOf(run).launches).toHaveLength(programs);
    expect(programsOf(run).launches.filter((l) => alive(l.pid))).toEqual([]);
    expect(await replies(run)).toEqual([]);
    expect(stream.statuses().at(-1)).toBe("offline");
    // The user asked for the end and got it: the message that waited ends without an error.
    expect(stream.of("ERROR")).toEqual([]);
    expect(stream.statuses()).not.toContain("error");
  }, 120_000);

  it("says why when the conversation cannot be opened again after a Stop, and works once that is put right", async () => {
    const root = await harness.startRoot("agent", { manager });
    const run = root.rootId;
    const stream = await openStandalone(run);
    stream.send("HOLD_TURN first");
    await running(stream);
    stream.stop();
    await idle(stream);

    writeFileSync(signedOut, "1");
    const from = stream.frames.length;
    stream.send("second while signed out ECHO_INPUT");
    await until(() => ["offline", "error"].includes(stream.statuses().at(-1)!), "the run ends", 30_000);
    await until(() => JSON.stringify(stream.frames.slice(from)).includes("authentication failed or timed out"),
      "the reason is shown", 30_000);
    expect(await replies(run)).toEqual([]);
    expect(programsOf(run).launches.filter((l) => alive(l.pid))).toEqual([]);

    rmSync(signedOut);
    stream.send("third after signing in ECHO_INPUT");
    await until(async () => (await replies(run)).length === 1, "the next message is answered", 60_000);
    expect((await replies(run))[0]!.text).toContain("third after signing in");
    expect(new Set(programsOf(run).launches.map((l) => l.conversation_id)).size).toBe(1);
    await harness.terminate("agent", run);
  }, 180_000);
});
