// API-10 (AC-004, 005, 006, 012, 014): one conversation of a REAL program through Switch, Switch back and Remove, with a scripted model on loopback.
// Follows API-probe-prelude.ts; one of API-10-codex-claude.ts, API-10-grok1.ts, API-10-grok2.ts follows. Synthetic accounts and words only.
import { execFileSync as run } from "node:child_process";
type Reply = { text: string } | { read: string } | { command: string } | { hold: string };
type Step = (request: string) => Reply;
/** What the real program asked its model, and what the model answers next. */
type LocalModel = { requests: string[]; push: (...steps: Step[]) => void; closed: () => number | null };
type Real = { cli: string; kind: string; model: string; added: string; local: LocalModel; processLog: string; personal: string[] };
const HANDOVER = "[System: runtime hand-over]";
const say = (what: string, data: unknown = "") => console.log("API-10", what, typeof data === "string" ? data : JSON.stringify(data));
const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const commandRuns = (seconds: number) => {
  try { return run("/usr/bin/pgrep", ["-f", "sleep " + seconds], { encoding: "utf8" }).trim().split("\n").length; } catch { return 0; }
};

const journey = async ({ cli, kind, model, added, local, processLog, personal }: Real) => {
  const action = node.actionsFor(kind);
  const own = (await node.row(kind)).accounts.find(({ id }) => id === "default");
  expect(own?.state).toBe("SIGNED_IN");
  const programs = () => fs.readFileSync(processLog, "utf8").trim().split("\n").map((line) => { const [slot, pid] = line.split(" "); return { slot: slot!, pid: Number(pid) }; });
  expect(await action("use", added)).toMatchObject({ code: null });
  const workspaceRootPath = node.newFolder();
  const agentDefinitionId = (await node.client.post("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
    { input: { name: "Real " + cli, role: "assistant", description: "local", instructions: "Remember INSTRUCTION_498", toolNames: ["list_available_agents"] } })).data.createAgentDefinition.id;
  const made = (await node.client.post("mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}",
    { input: { agentDefinitionId, workspaceRootPath, runtimeKind: kind, llmModelIdentifier: model, autoExecuteTools: true } })).data.createAgentRun;
  expect(made.success, made.message).toBe(true);
  const runId = made.runId as string;
  const { socket, frames, send } = await openRun(runId);
  const status = () => frames.filter((f) => f.type === "AGENT_STATUS").at(-1)?.payload.status;
  const chat = async () => JSON.stringify((await node.client.post("query($id:String!){agentRunHistoryPage(agentRunId:$id){frames}}", { id: runId })).data.agentRunHistoryPage.frames);
  const stop = async () => (await node.client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}", { id: runId })).data.terminateAgentRun;
  const ended = (from: number) => frames.slice(from).filter((f) => ["TURN_FAILED", "TURN_COMPLETED", "ERROR"].includes(f.type));
  /** Sends the words, and answers the requests the program made for them. */
  const turn = async (words: string, ...steps: Step[]) => {
    const from = frames.length, asked = local.requests.length;
    local.push(...steps);
    send(words);
    await until(() => ended(from).length > 0 && status() === "idle", words + " answered", 60_000);
    const failure = ended(from).find((f) => f.type !== "TURN_COMPLETED");
    expect(failure?.payload, words).toBeUndefined();
    const requests = local.requests.slice(asked);
    expect(requests, words).toHaveLength(steps.length);
    expect(requests[0], words).toContain(words);
    return requests;
  };
  const text = (value: string): Step => () => ({ text: value });
  /** The model does what the hand-over says: it reads the file it names, with the program's own tool. */
  const readTheJournal: Step = (request) => {
    const file = /read (\/[^"]*?\/work_journal\/[\w.-]+\.md) completely/.exec(request)?.[1];
    return file ? { read: file } : { text: "NO JOURNAL NAMED" };
  };
  const handovers = (request: string) => request.split(HANDOVER).length - 1;
  const switchTo = async (id: string, expected: object) => {
    const from = Date.now();
    expect(await action("use", id)).toMatchObject({ code: null, agentsNotStopped: 0, ...expected });
    return Date.now() - from;
  };
  try {
    // UC-003: a new agent works on the added account, with the person's own instructions, skill and settings.
    const first = await turn("KIWI_ONE", text("ANSWER_ONE"));
    for (const part of ["INSTRUCTION_498", ...personal]) expect(first[0], part).toContain(part);
    expect(programs().map(({ slot }) => slot)).toEqual(expect.arrayContaining(["added"]));
    expect(programs().every(({ slot }) => slot === "added")).toBe(true);

    // UC-004 / 006: Switch while the real program waits for the rest of an answer.
    const from = frames.length;
    local.push(() => ({ hold: "PARTIAL_TWO" }));
    const asked = local.requests.length;
    send("MANGO_TWO");
    await until(() => local.requests.length > asked && status() === "running", "the model is being asked", 60_000);
    const working = programs().at(-1)!.pid;
    expect(alive(working)).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 1000)); // the partial words reach the program
    const stopMs = await switchTo("default", { workingAgentsStopped: 1 });
    expect(status()).toBe("offline");
    await until(() => !alive(working), "the real program is gone", 2_000);
    expect(frames.slice(from).filter((f) => f.type === "TURN_INTERRUPTED")).toHaveLength(1);
    expect(frames.slice(from).some((f) => f.type === "ERROR" || f.type === "TURN_FAILED")).toBe(false);
    say("stopped while the model answered", { stopMs, programGone: true, modelConnectionsClosedByProgram: local.closed() });

    // The next message: a new conversation on the own account, which reads the journal with the program's own tool.
    const [opening, afterReading] = await turn("PLUM_THREE", readTheJournal, text("ANSWER_THREE"));
    expect(programs().at(-1)!.slot).toBe("own");
    expect(handovers(opening!)).toBe(1);
    for (const old of ["KIWI_ONE", "ANSWER_ONE", "MANGO_TWO"]) expect(opening, old + " is not in the new conversation").not.toContain(old);
    for (const old of ["KIWI_ONE", "ANSWER_ONE", "MANGO_TWO"]) expect(afterReading, old + " is read from the journal").toContain(old);
    say("handed over", { newConversation: true, journalReadByRealTool: true, partialReplyInJournal: afterReading!.includes("PARTIAL_TWO") });

    // Same account: the same conversation, and no second hand-over; also after a stop and a new program.
    const [second] = await turn("PEAR_FOUR", text("ANSWER_FOUR"));
    expect(second).toContain("ANSWER_THREE");
    expect(handovers(second!)).toBe(1);
    const before = programs().length;
    expect(await stop()).toMatchObject({ success: true });
    const [resumed] = await turn("GRAPE_FIVE", text("ANSWER_FIVE"));
    expect(programs().length).toBeGreaterThan(before);
    expect(programs().at(-1)!.slot).toBe("own");
    for (const old of ["PLUM_THREE", "ANSWER_THREE", "ANSWER_FOUR"]) expect(resumed).toContain(old);
    expect(handovers(resumed!)).toBe(1);
    say("same account", { secondMessageContinues: true, resumedAfterStop: true });

    // Switch back while the real program runs a command of its own.
    const seconds = 7000 + (process.pid % 900);
    // First the person's own Stop on such a command, to compare what the chat then says about it.
    const toolEnds = (start: number) => [...new Set(frames.slice(start).map((f) => f.type).filter((type) => /^TOOL_EXECUTION_(FAILED|INTERRUPTED|SUCCEEDED|DENIED)$/.test(type)))];
    let start = frames.length;
    local.push(() => ({ command: "sleep " + seconds }));
    send("OLIVE_STOP");
    await until(() => commandRuns(seconds) > 0 && status() === "running", "the real command runs", 60_000);
    socket.send(JSON.stringify({ type: "INTERRUPT_GENERATION", payload: { command_id: "stop-498" } }));
    await until(() => frames.slice(start).some((f) => f.type === "TURN_INTERRUPTED") && status() !== "running" && commandRuns(seconds) === 0, "stopped by the person", 60_000);
    const byThePerson = toolEnds(start);
    start = frames.length;
    local.push(() => ({ command: "sleep " + seconds }));
    send("LEMON_SIX");
    await until(() => commandRuns(seconds) > 0 && status() === "running", "the real command runs", 60_000);
    const busy = programs().at(-1)!.pid;
    const commandStopMs = await switchTo(added, { workingAgentsStopped: 1 });
    expect(status()).toBe("offline");
    await until(() => !alive(busy), "the real program is gone", 2_000);
    let gone = true;
    await until(() => commandRuns(seconds) === 0, "the command is gone", 10_000).catch(() => { gone = false; });
    say("stopped while a command ran", { commandStopMs, programGone: true, commandGone: gone });
    if (!gone) run("/usr/bin/pkill", ["-f", "sleep " + seconds]);
    // What the chat keeps of the stopped work: the partial words, and the open tool call as interrupted (AC-006).
    const kept = await chat();
    const bySwitch = toolEnds(start);
    const said = (JSON.parse(kept) as Array<{ type: string; payload: Record<string, unknown> }>).filter((f) => /^TOOL_EXECUTION_(FAILED|INTERRUPTED)$/.test(f.type)).at(-1);
    expect(said, "the open call is closed in the reopened chat").toBeDefined();
    say("the stopped work in the chat", { partialWordsKept: kept.includes("PARTIAL_TWO"), openCallEndsLive: { byThePerson, bySwitch }, reopenedAs: said?.type, reason: JSON.stringify(said?.payload.error ?? said?.payload.reason ?? null).slice(0, 200) });
    expect(bySwitch).toEqual(byThePerson); // a Switch interrupts as the person's Stop does

    const [back, backRead] = await turn("MELON_SEVEN", readTheJournal, text("ANSWER_SEVEN"));
    expect(programs().at(-1)!.slot).toBe("added");
    expect(handovers(back!)).toBe(1);
    for (const old of ["KIWI_ONE", "ANSWER_ONE", "ANSWER_FOUR"]) expect(back, "the added account's first conversation is not reopened").not.toContain(old);
    for (const old of ["ANSWER_FOUR", "GRAPE_FIVE", "LEMON_SIX"]) expect(backRead).toContain(old);

    // UC-008: the added account is removed, and the chat goes on.
    await switchTo("default", { workingAgentsStopped: 0 });
    expect((await action("remove", added)).code).toBeNull();
    expect(fs.existsSync(path.join(fake.dataDir, "agent-runtime-accounts", kind, added))).toBe(false);
    const [last] = await turn("CHERRY_EIGHT", text("ANSWER_EIGHT"));
    expect(handovers(last!)).toBe(1);
    expect(programs().at(-1)!.slot).toBe("own");
    const whole = await chat();
    for (const words of ["KIWI_ONE", "ANSWER_ONE", "MANGO_TWO", "PLUM_THREE", "ANSWER_THREE", "PEAR_FOUR", "GRAPE_FIVE", "LEMON_SIX", "MELON_SEVEN", "ANSWER_SEVEN", "CHERRY_EIGHT", "ANSWER_EIGHT"]) {
      expect(whole, words).toContain(words);
    }
    // One line for each of the three changes; the journal the agent read also holds such a line, inside a tool's result.
    const marked = (JSON.parse(whole) as Array<{ type: string }>).filter((f) => JSON.stringify(f).includes("account changed, so a new session continues")).map((f) => f.type);
    say("frames with the account line", marked);
    expect(marked.filter((type) => !type.startsWith("TOOL_"))).toHaveLength(3);
    expect(gone, "the real command ended with its agent").toBe(true);
    say("switched back, removed, chat complete", { requests: local.requests.length, programs: programs().map(({ slot }) => slot) });
  } catch (error) {
    say("state at the failure", { status: status(), frames: frames.map((f) => f.type).slice(-15), requests: local.requests.length, programs: fs.existsSync(processLog) ? programs() : [] });
    say("last request", (local.requests.at(-1) ?? "").slice(-3000));
    throw error;
  } finally {
    socket.terminate();
    await stop();
  }
};
