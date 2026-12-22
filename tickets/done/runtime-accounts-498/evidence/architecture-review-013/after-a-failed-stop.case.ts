// Append to the helpers of evidence/start-during-switch/handover-start.case.ts (everything before S1). ARCH-REV-013, U1.
const frameKinds = (frames: AgentStreamFrame[]) => frames.map(f => f.type + (/(code|message|status|reason)":"[^"]*"/.exec(JSON.stringify(f.payload))?.[0] ? "[" + (JSON.stringify(f.payload).match(/"(code|message|status|reason)":"[^"]*"/g) ?? []).join(",").slice(0, 200) + "]" : ""));
const limited = async <T>(p: Promise<T>, ms: number) => Promise.race([p.then(v => ({ v, ms: 0 })), rest(ms).then(() => "NO ANSWER in " + ms)]);
it.each([["single", "silent"], ["single", "recovers"], ["team", "silent"], ["team", "recovers"]])("S10 what is left of a run that could not be stopped: %s, program %s", async (shape, program) => {
  const action = actionsFor(kind), id = await account("inProgress"); const tag = shape + " " + program;
  await action("use", id);
  const a = shape === "single" ? await single() : await team();
  const send = (text: string) => shape === "single" ? (a as { send(t: string): void }).send(text) : (a as { send(m: string, t: string): void }).send("/lead", text);
  const runId = shape === "single" ? (a as { runId: string }).runId : (a as { idOf(x: string): string }).idOf("/lead");
  const stop = async () => shape === "single"
    ? JSON.stringify((await client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}", { id: runId })))
    : JSON.stringify((await client.post("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}", { id: (a as { teamRunId: string }).teamRunId })));
  const log = (what: string, value: unknown) => console.info("S10", tag, "|", what, "|", typeof value === "string" ? value : JSON.stringify(value));
  try {
    states.set("codex-interrupt", "hold"); states.set("release-interrupt", "wait");
    send(tag + " stuck"); await until(() => turnsWith(tag + " stuck").length === 1, "stuck", 10_000);
    const began = Date.now(); const used = await action("use", "default"); log("Switch", { ms: Date.now() - began, ...used });
    log("live", (await active()).includes(runId));
    let n = a.frames.length;
    if (program === "recovers") { states.set("codex-interrupt", ""); states.set("release-interrupt", "complete"); states.set("codex-turn", "complete"); await rest(1500); log("frames after it recovers", frameKinds(a.frames.slice(n))); log("live", (await active()).includes(runId)); }
    n = a.frames.length; states.set("codex-turn", "complete");
    send(tag + " after"); await rest(2500); log("message: turns", turnsWith(tag + " after").map(t => t.account === id ? "old" : "new")); log("message: frames", frameKinds(a.frames.slice(n)));
    log("Switch again/Remove old", await limited(action("remove", id), 25_000)); log("live", (await active()).includes(runId));
    let t = Date.now(); n = a.frames.length; log("user's Stop", await limited(stop(), 30_000)); log("Stop ms", Date.now() - t); log("live", (await active()).includes(runId)); log("Stop frames", frameKinds(a.frames.slice(n)));
    states.set("codex-interrupt", ""); states.set("release-interrupt", "complete"); await rest(500);
    if ((await active()).includes(runId)) { log("Stop after recovery", await limited(stop(), 30_000)); log("live", (await active()).includes(runId)); }
    n = a.frames.length; send(tag + " finally"); await rest(3000); log("next message", turnsWith(tag + " finally").map(t => [t.account === "default" ? "new" : "old", t.text.includes(HAND)])); log("frames", frameKinds(a.frames.slice(n)).slice(-12));
    log("Remove", await limited(action("remove", id), 25_000));
  } finally { a.socket.terminate(); release(); states.set("codex-interrupt", ""); states.set("release-interrupt", "complete"); states.set("codex-turn", "complete"); await action("use", "default"); await action("remove", id); }
}, 180_000);
