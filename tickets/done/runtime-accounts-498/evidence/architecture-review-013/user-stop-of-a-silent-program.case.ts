// The same place. ARCH-REV-013, U2 (U3 = the same with a message and/or a Remove in between).
const limited = async <T>(p: Promise<T>, ms: number) => { const t = Date.now(); return Promise.race([p.then(v => ({ v, ms: Date.now() - t })), rest(ms).then(() => "NO ANSWER in " + ms)]); };
it.each([["single", false], ["single", true], ["team", false], ["team", true]])("S11 the user's Stop of an agent whose program is silent: %s, after Switch's failed stop: %s", async (shape, switched) => {
  const action = actionsFor(kind), id = await account("inProgress"); const tag = shape + (switched ? " switched" : " plain");
  await action("use", id);
  const a = shape === "single" ? await single() : await team();
  const send = (text: string) => shape === "single" ? (a as { send(t: string): void }).send(text) : (a as { send(m: string, t: string): void }).send("/lead", text);
  const runId = shape === "single" ? (a as { runId: string }).runId : (a as { idOf(x: string): string }).idOf("/lead");
  const stop = async () => JSON.stringify(shape === "single"
    ? await client.post("mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}", { id: runId })
    : await client.post("mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}", { id: (a as { teamRunId: string }).teamRunId }));
  const log = (what: string, value: unknown) => console.info("S11", tag, "|", what, "|", typeof value === "string" ? value : JSON.stringify(value));
  try {
    states.set("codex-interrupt", "hold"); states.set("release-interrupt", "wait");
    send(tag + " stuck"); await until(() => turnsWith(tag + " stuck").length === 1, "stuck", 10_000);
    if (switched) log("Switch", await limited(action("use", "default"), 30_000));
    const first = stop(); log("Stop while silent", await limited(first, 25_000)); log("live", (await active()).includes(runId));
    states.set("codex-interrupt", ""); states.set("release-interrupt", "complete"); states.set("codex-turn", "complete");
    log("the same Stop once the program answers", await limited(first, 25_000)); log("live", (await active()).includes(runId));
    log("Stop again", await limited(stop(), 15_000)); log("live", (await active()).includes(runId));
    send(tag + " finally"); await rest(4000); log("next message", turnsWith(tag + " finally").map(t => t.account === "default" ? "default" : "added"));
  } finally { a.socket.terminate(); states.set("codex-interrupt", ""); states.set("release-interrupt", "complete"); states.set("codex-turn", "complete"); await action("use", "default"); await action("remove", id); }
}, 180_000);
