import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { buildInitialTeamRunExecutionTree } from "../../../src/agent-team-execution/services/team-run-execution-tree-builder.js";
import { EvaluationInstanceRunRecords } from "../../../src/evaluation-instances/evaluation-instance-run-records.js";
import { AgentRunMetadataStore } from "../../../src/run-history/store/agent-run-metadata-store.js";
import { TeamRunExecutionTreeStore } from "../../../src/run-history/store/team-run-execution-tree-store.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";
import { testAgentNode, testTeamRunConfig } from "../../fixtures/current-team-run-fixtures.js";

/** Reading an instance's run records, written by the app's own stores. */

let memory: string;
beforeEach(() => { memory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "evaluation-records-test-"))); });
afterEach(() => fs.rmSync(memory, { recursive: true, force: true }));

const writeAgentRun = (runId: string, runtimeKind: string, platformAgentRunId: string | null) =>
  new AgentRunMetadataStore(memory).writeMetadata(runId, {
    runId, agentDefinitionId: "checker", workspaceRootPath: "/w", memoryDir: "", llmModelIdentifier: "m",
    llmConfig: null, autoExecuteTools: true, runtimeKind, platformAgentRunId,
  } as never);

const writeTeamRun = async (teamRunId: string) => {
  const tree = buildInitialTeamRunExecutionTree({
    teamDefinitionName: "Team",
    config: testTeamRunConfig({
      rootTeamRunId: teamRunId, coordinatorAddress: "/lead",
      children: [
        testAgentNode("/lead", { runtimeKind: RuntimeKind.CODEX_APP_SERVER, platformAgentRunId: "codex-thread-of-lead" }),
        testAgentNode("/idle", { runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK }),
      ],
    }),
  });
  const [lead] = tree.rootTeam.members;
  await new TeamRunExecutionTreeStore().write(
    new AgentMemoryLayout(memory).getTeamDirPath({ rootTeamRunId: teamRunId, ancestorTeamRunIds: [] }),
    { ...tree, rootTeam: { ...tree.rootTeam, formerMembers: [{
      ...lead!, address: "/former" as never, agentRunId: "run-former",
      platformAgentRunId: "codex-thread-of-former",
    }] } });
};

describe("the vendor chats of an instance's runs", () => {
  it("are those of its agent runs and of its teams' members, former ones too", async () => {
    await writeAgentRun("run-claude", RuntimeKind.CLAUDE_AGENT_SDK, "claude-session-1");
    await writeAgentRun("run-native", RuntimeKind.AUTOBYTEUS, null);
    await writeTeamRun("team-1");

    const chats = await new EvaluationInstanceRunRecords().chats(memory);

    expect(chats).toEqual(expect.arrayContaining([
      { runtimeKind: "claude_agent_sdk", chatId: "claude-session-1" },
      { runtimeKind: "codex_app_server", chatId: "codex-thread-of-lead" },
      { runtimeKind: "codex_app_server", chatId: "codex-thread-of-former" },
    ]));
    expect(chats).toHaveLength(3);
  });

  it("leaves out a record that can't be read and keeps the others", async () => {
    await writeAgentRun("run-claude", RuntimeKind.CLAUDE_AGENT_SDK, "claude-session-1");
    await writeTeamRun("team-1");
    const broken = new AgentMemoryLayout(memory).getTeamDirPath({ rootTeamRunId: "team-broken", ancestorTeamRunIds: [] });
    fs.mkdirSync(broken, { recursive: true });
    fs.writeFileSync(path.join(broken, "team_run_execution_tree.json"), "{");
    fs.mkdirSync(path.join(memory, "agents", "run-empty"), { recursive: true });

    expect(await new EvaluationInstanceRunRecords().chats(memory)).toHaveLength(3);
  });

  it("are none when the instance has no run", async () => {
    expect(await new EvaluationInstanceRunRecords().chats(path.join(memory, "none"))).toEqual([]);
  });
});

describe("the newest change of an instance's run records", () => {
  const at = (relative: string, seconds: number) => {
    const file = path.join(memory, relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, "x");
    fs.utimesSync(file, seconds, seconds);
  };

  it("is the latest write below the run folders of agents, teams and organizations", async () => {
    const records = new EvaluationInstanceRunRecords();
    expect(await records.newestChange(memory)).toBe(0);
    at("agents/run/raw_traces.jsonl", 1_000);
    at("agent_teams/team/member/raw_traces.jsonl", 2_000);
    expect(await records.newestChange(memory)).toBe(2_000_000);
    at("agent_orgs/org/org_run.json", 3_000);
    expect(await records.newestChange(memory)).toBe(3_000_000);
  });

  it("does not move with writes that are no run records", async () => {
    at("agents/run/raw_traces.jsonl", 1_000);
    at("episodic/checker/index.md", 9_000);
    at("semantic-global/note.md", 9_000);
    expect(await new EvaluationInstanceRunRecords().newestChange(memory)).toBe(1_000_000);
  });
});
