// check: IMP-06, commit 07cd5913bd. Ran inside a temporary copy of
// autobyteus-server-ts/tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts, whose helpers it uses. Not a test file by itself.
  it("P998: a delegated team's failed member and a failed agent, live, stopped, worked again", async () => {
    const root = await startRoot("team");
    const ask = (name: string, input: object) => root.managerCalls(callTool(name, input));
    const log = (label: string, value: unknown) => fs.appendFile("/tmp/check-998/answers.txt", label + ": " + JSON.stringify(value) + "\n");
    const failing = "Please fail. " + "CALL_TOOL" + ":{broken}";
    const copy = await ask("delegate_task", { recipient_address: `/${segment(names.duo!)}`, description: "Review these notes." });
    const teamRunId = copy.target_team_run_id as string; const lead = copy.target_team_coordinator_agent_run_id as string;
    const status = () => ask("get_agent_status", { target_team_run_id: teamRunId });
    await until(async () => (await status()).status === "idle", "team idle", 60_000);
    log("team idle", await status());
    const view = await connect("agent-team", teamRunId, frames => frames.some(frame => frame.type === "TEAM_EXECUTION_VIEW_SNAPSHOT"));
    sendE2eSendMessageCommand(view.socket, { agent_run_id: lead, content: failing });
    await until(async () => (await status()).status === "error", "lead failed", 60_000);
    const live = await status(); log("team live failed", live);
    const by = (answer: Rec, name: string) => answer.members.find((m: Rec) => m.name === name);
    expect(by(live, "lead")).toMatchObject({ status: "error", reason: expect.stringContaining("JSON") });
    await stop("", "", { teamRunId });
    const stopped = await status(); log("team stopped", stopped);
    expect(Object.keys(stopped).sort()).toEqual(["members", "name", "status", "target_team_run_id"]);
    expect(stopped.status).toBe("stopped");
    expect(by(stopped, "lead")).toEqual({ ...by(live, "lead"), status: "stopped" });
    expect(by(stopped, "helper")).toEqual({ name: "helper", target_agent_run_id: expect.any(String), status: "stopped" });
    expect(await isRunActive({ teamRunId })).toBe(false);

    const one = await ask("delegate_task", { recipient_address: `/${segment(names.writer!)}`, description: "Write." });
    const id = one.target_agent_run_id as string; const ofAgent = () => ask("get_agent_status", { target_agent_run_id: id });
    await until(async () => (await ofAgent()).status === "idle", "agent idle", 60_000);
    const own = await connect("agent", id, frames => frames.some(frame => frame.type === "CONNECTED"));
    sendE2eSendMessageCommand(own.socket, { agent_run_id: id, content: failing });
    await until(async () => (await ofAgent()).status === "error", "agent failed", 60_000);
    log("agent live failed", await ofAgent());
    await stop("", "", { agentRunId: id });
    const agentStopped = await ofAgent(); log("agent stopped", agentStopped);
    expect(agentStopped).toEqual({ target_agent_run_id: id, name: expect.any(String), status: "stopped", reason: expect.stringContaining("JSON") });
    await messageCopy(root, id, "Try once more.");
    await until(async () => (await ofAgent()).status === "idle", "agent works again", 60_000);
    log("agent worked again", await ofAgent());
    await stop("", "", { agentRunId: id });
    log("agent stopped after work", await ofAgent());
    expect(await ofAgent()).toEqual(expect.not.objectContaining({ reason: expect.anything() }));
    expect((await ofAgent()).status).toBe("stopped");
    await terminate("team", root.rootId);
  }, 240_000);
