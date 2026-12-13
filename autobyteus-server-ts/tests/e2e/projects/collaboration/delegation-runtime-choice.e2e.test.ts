import "reflect-metadata";
import WebSocket from "ws";
import { sendE2eSendMessageCommand } from "../../helpers/websocket-command-helpers.js";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { until } from "../../helpers/agy-runtime-error-fixture.js";
import { callTool, startCollaborationHarness, type CollaborationHarness, type Rec } from "../../helpers/collaboration-root-harness.js";
import { delegatedRunsOf, readRunTree } from "../../helpers/run-tree-delegated.js";

// autobyteus-778: scoped MCP → real delegation, Settings tree and Codex turn/start. Both external CLIs scripted.
// env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" RUN_AGY_FAILURE_E2E=1 \
//   ANTIGRAVITY_CLI_COMMAND=$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs \
//   pnpm -C autobyteus-server-ts exec vitest run tests/e2e/projects/collaboration/delegation-runtime-choice.e2e.test.ts --no-watch
const choice = { runtime: "codex_app_server", model: "gpt-e2e" };
const high = { ...choice, settings: { reasoning_effort: "high" } };
const reset = new Date(Math.ceil((Date.now() + 3_600_000) / 60_000) * 60_000).toISOString();
const gate = process.env.RUN_AGY_FAILURE_E2E === "1" && !!process.env.ANTIGRAVITY_CLI_COMMAND;
describe.runIf(gate)("Local launch choices with a scripted Codex app-server", () => {
  let home: string, h: CollaborationHarness, manager: string;
  const mode = (value: string) => fs.writeFile(path.join(home, "state"), JSON.stringify({ mode: value }));
  const turns = async (): Promise<Rec[]> => (await fs.readFile(path.join(home, "turns"), "utf8"))
    .split("\n").filter(Boolean).map(line => JSON.parse(line));
  const firstTurn = async (label: string, effort: string | null) => {
    await until(async () => (await turns()).some(row => row.text.includes(label)), label, 60_000);
    const matches = (await turns()).filter(row => row.text.includes(label));
    expect(matches).toMatchObject([{ model: choice.model, effort }]);
    console.log("Codex turn/start", label, matches[0]!.model, matches[0]!.effort);
  };

  beforeAll(async () => {
    home = await fs.mkdtemp(path.join(os.tmpdir(), "choice-home-"));
    vi.stubEnv("HOME", home);
    vi.stubEnv("CODEX_APP_SERVER_COMMAND", path.resolve(__dirname, "../../../fixtures/codex-usage-limit-app-server.mjs"));
    vi.stubEnv("CODEX_FAKE_MODEL", choice.model);
    vi.stubEnv("CODEX_FAKE_LOG", path.join(home, "turns"));
    vi.stubEnv("CODEX_FAKE_STATE", path.join(home, "state"));
    vi.stubEnv("CODEX_FAKE_RESET_AT", reset);
    await fs.writeFile(path.join(home, "turns"), "");
    h = await startCollaborationHarness("choice-node");
    manager = await h.agentDefinition("Planner", { toolNames: ["list_available_agents", "list_available_agent_runtimes"] });
    const author = await h.agentDefinition("Author", { defaultLaunchConfig: {
      runtimeKind: choice.runtime, llmModelIdentifier: choice.model, llmConfig: { reasoning_effort: "low" },
    } });
    await h.teamDefinition("Editors", [["lead", await h.agentDefinition("Leader")], ["writer", author],
      ["review", await h.agentDefinition("Reviewer")]], "lead");
  }, 120_000);

  afterAll(async () => {
    try { await h?.close(); } finally {
      vi.unstubAllEnvs();
      if (home) await fs.rm(home, { recursive: true, force: true });
    }
  }, 120_000);

  it("refuses a live block with its reset, then honors high and omitted effort on the first turn with paid credits", async () => {
    const root = await h.startRoot("agent", { manager });
    const call = (name: string, args: object) => root.calls(root.managerRunId, "/", callTool(name, args));
    const delegate = (description: string, runtime_model: object) => call("delegate_task", {
      recipient_address: "/author", description, runtime_model,
    });
    await mode("limit");
    const report = await call("list_available_agent_runtimes", { runtime: choice.runtime });
    expect(report.agentRuntimes, JSON.stringify(report)).toMatchObject([{ runtime: choice.runtime, models: [{
      id: choice.model, blocked: { until: reset }, settings: [{ name: "reasoning_effort", default: "medium", values: ["low", "medium", "high"] }],
    }] }]);
    const refusal = await delegate("Draft the first chapter.", high);
    expect(refusal.delegated).toBe(false);
    expect(refusal.message).toContain(`blocked until ${reset.slice(0, 16).replace("T", " ")} UTC`);
    await mode("credits");
    for (const [field, value] of [["effort_typo", "high"], ["reasoning_effort", "impossible"]] as const) {
      const bad = await delegate("Draft the first chapter.", { ...choice, settings: { [field]: value } });
      expect(bad.delegated).toBe(false);
      expect(bad.message).toContain(`settings.${field}`);
    }
    expect(await root.taskAgents()).toEqual([]);
    expect(await turns()).toEqual([]);
    for (const [label, selected, effort] of [["First chapter.", high, "high"], ["Other chapter.", choice, null]] as const) {
      const result = await delegate(label, selected);
      expect(result.launches, JSON.stringify(result)).toMatchObject([{ ...selected, name: "author", chosen_by: "delegator", chooser: "planner" }]);
      await firstTurn(label, effort);
      const tree = await readRunTree(h.graphql, "agent", root.rootId);
      const row = tree.rows.find(item => item.openTarget?.agentRunId === result.target_agent_run_id);
      expect(row?.launch).toMatchObject({ runtimeKind: choice.runtime, llmModelIdentifier: choice.model,
        source: { origin: "delegator", chooser: "planner" } });
      expect(row?.launch.llmConfig ?? null).toEqual(effort ? high.settings : null);
    }
  }, 180_000);

  it.each(["whole only", "named exception"])("keeps the whole-team choice (%s) through restore and delayed first messages", async variant => {
    const exception = variant === "named exception";
    const reviewEffort = exception ? "low" : "high";
    const description = `Plan the book: ${variant}.`;
    await mode("ok");
    const root = await h.startRoot("agent", { manager });
    const result = await root.calls(root.managerRunId, "/", callTool("delegate_task", {
      recipient_address: "/editors", description,
      runtime_model: exception ? { ...high, members: [{ name: "review", ...choice, settings: { reasoning_effort: "low" } }] } : high,
    }));
    expect(result.launches, JSON.stringify(result)).toEqual(expect.arrayContaining(["lead", "writer", "review"].map(name =>
      expect.objectContaining({ name, ...choice, chosen_by: "delegator", chooser: "planner",
        settings: { reasoning_effort: name === "review" ? reviewEffort : "high" } }))));
    await firstTurn(description, "high");
    const tree = await readRunTree(h.graphql, "agent", root.rootId);
    const members = delegatedRunsOf(tree).taskExecutions[0]!.members as Rec[];
    expect(members).toHaveLength(3);
    for (const { address, launch } of members) {
      expect(launch).toMatchObject({ runtimeKind: choice.runtime, llmModelIdentifier: choice.model,
        llmConfig: { reasoning_effort: address.endsWith("/review") ? reviewEffort : "high" } });
    }
    const copy = await root.waitForTaskAgent(result.target_team_run_id);
    root.close();
    await h.terminate("agent", root.rootId);
    await h.reopenRoot(root);
    // A never-started member has no memory directory. Use its own team's stream, not the delegator's.
    const stream = new WebSocket(`ws://${h.url.host}/ws/agent-team/${result.target_team_run_id}`);
    let ready = false;
    stream.on("message", data => { if (JSON.parse(String(data)).type === "TEAM_EXECUTION_VIEW_SNAPSHOT") ready = true; });
    try {
      await until(() => ready, "delegated team view ready");
      for (const [member, effort] of [["writer", "high"], ["review", reviewEffort]] as const) {
        const id = copy.members.find(item => item.address.endsWith(`/${member}`))!.agentRunId;
        const label = `Begin ${member} work: ${variant}.`;
        sendE2eSendMessageCommand(stream, { agent_run_id: id, content: label });
        await firstTurn(label, effort);
      }
    } finally { stream.terminate(); }
  }, 180_000);
  it("uses a linked skill for a named choice, retaining each launch in the delegator's stored conversation", async () => {
    const policy = { team: "/editors", member: "writer", runtime: h.config().runtimeKind, model: h.config().llmModelIdentifier };
    await h.graphql("mutation($i: CreateSkillInput!) { createSkill(input: $i) { name } }",
      { i: { name: "choose-editor", description: "Choose an editor", content: `Editor policy: ${JSON.stringify(policy)}` } });
    const planner = await h.agentDefinition("Copy Planner", { skillScope: "CONFIGURED", skillNames: ["choose-editor"],
      toolNames: ["list_available_agents", "list_available_agent_runtimes"] });
    const root = await h.startRoot("agent", { manager: planner });
    const stream = new WebSocket(`ws://${h.url.host}/ws/agent/${root.managerRunId}`);
    const frames: Rec[] = [];
    stream.on("message", data => frames.push(JSON.parse(String(data))));
    const liveCall = () => frames.find(row => row.type === "TOOL_EXECUTION_SUCCEEDED" && row.payload.tool_name === "delegate_task");
    try {
      await until(() => frames.some(frame => frame.type === "CONNECTED"), "planner stream ready");
      await root.sendTo(root.managerRunId, "Please assign the copy edit. [proof-778]");
      await until(() => !!liveCall(), "live launch receipt", 60_000);
    } finally { stream.terminate(); }
    const calls = async () => (await root.conversationOf(root.managerRunId, "/")).filter((row: Rec) => row.kind === "tool_call");
    await until(async () => (await calls()).some((row: Rec) => row.toolName === "delegate_task" && !!row.toolResult),
      "stored delegation receipt", 60_000);
    const rows = await calls();
    expect(rows.map((row: Rec) => row.toolName)).toEqual(["list_available_agent_runtimes", "list_available_agents", "delegate_task"]);
    const stored = rows.at(-1)!.toolResult;
    console.log("Live skill receipt", JSON.stringify(liveCall()!.payload.result));
    console.log("Stored skill receipt", JSON.stringify(stored));
    expect(stored).toEqual(liveCall()!.payload.result);
    expect(stored).toMatchObject({ provider_state: "DONE", output: { delegated: true } });
    const receipt = stored.output;
    expect(receipt.launches).toEqual(expect.arrayContaining([
      expect.objectContaining({ name: "writer", chosen_by: "delegator", chooser: "copy_planner", runtime: policy.runtime, model: policy.model }),
      expect.objectContaining({ name: "lead", chosen_by: "inherited" }),
      expect.objectContaining({ name: "review", chosen_by: "inherited" }),
    ]));
  }, 120_000);
});
