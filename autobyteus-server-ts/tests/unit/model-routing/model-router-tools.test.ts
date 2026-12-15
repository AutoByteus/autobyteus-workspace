import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildRuntimeAgentToolExposure } from "../../../src/agent-execution/shared/runtime-agent-tool-exposure.js";
import { resolveClaudeSessionToolingOptions } from "../../../src/agent-execution/backends/claude/session/claude-session-tooling-options.js";
import { isCollaborationEligibleStandaloneRun } from "../../../src/agent-execution/services/standalone-agent-run-eligibility.js";
import { AgentRunMetadataStore } from "../../../src/run-history/store/agent-run-metadata-store.js";
import type { AgentRunMetadata } from "../../../src/run-history/store/agent-run-metadata-types.js";
import { RuntimeKind } from "../../../src/runtime-management/runtime-kind-enum.js";

/**
 * autobyteus-32 AC-011, REQ-003, AR-001: the Model Router agent's run has exactly its template's tools (no collaboration
 * tools: it is system-owned, so it has no member context) plus its runtime's normal tools under auto-approve, like any
 * auto-approved agent (no router-specific sandbox, SR-018). The template is the shipped one.
 */
const templateDir = path.resolve(import.meta.dirname, "../../../src/built-in-agents/templates/model-router");
const templateTools = async (): Promise<string[]> =>
  (JSON.parse(await fs.readFile(path.join(templateDir, "agent-config.json"), "utf8")) as { toolNames: string[] }).toolNames;

const dirs: string[] = [];
afterEach(async () => { await Promise.all(dirs.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true }))); });

const metadata = (overrides: Partial<AgentRunMetadata> = {}): AgentRunMetadata => ({
  runId: "router_1", agentDefinitionId: "autobyteus-model-router", workspaceRootPath: "/tmp/router", memoryDir: "/tmp/memory/agents/router_1",
  llmModelIdentifier: "gpt-sol", llmConfig: null, autoExecuteTools: true, runtimeKind: RuntimeKind.CODEX_APP_SERVER,
  platformAgentRunId: null, preparedAt: null, preparedExpiresAt: null, startedAt: null, applicationExecutionContext: null, ...overrides,
});

describe("The Model Router agent's tools per runtime (AC-011)", () => {
  it("the shipped template is internal, lists exactly its tools (shell included, no collaboration tools) and its two skills", async () => {
    const config = JSON.parse(await fs.readFile(path.join(templateDir, "agent-config.json"), "utf8")) as { internal?: boolean; toolNames: string[]; skillNames: string[]; skillScope: string };
    expect(config.internal).toBe(true);
    expect(config.toolNames).toEqual([
      "list_available_agent_runtimes", "propose_runtime_and_model", "search_memory", "search_web", "read_url", "read_file", "write_file", "edit_file", "run_bash",
    ]);
    expect(config.skillNames).toEqual(["answer-runtime-request", "learn-routing-knowledge"]);
    expect(config.skillScope).toBe("CONFIGURED");
    for (const skill of config.skillNames) {
      const text = await fs.readFile(path.join(templateDir, "skills", skill, "SKILL.md"), "utf8");
      expect(text).toMatch(new RegExp(`^---\\nname: ${skill}\\ndescription: .+\\n---`));
    }
  });

  it("a small agent.md names the two jobs and their skills; the skills hold the procedures (founder, 2026-12-15)", async () => {
    const instructions = await fs.readFile(path.join(templateDir, "agent.md"), "utf8");
    expect(instructions).toMatch(/^description: .*delegation start.*usage limit/m);
    expect(instructions).toContain('starts with "Runtime request <id>"');
    expect(instructions).toContain("Use your skill `answer-runtime-request`");
    expect(instructions).toContain("Use your skill `learn-routing-knowledge`");
    expect(instructions).toContain("Answer every request in one turn");
    expect(instructions).toContain("do not ask questions in it");
    expect(instructions).toContain("Do not study after answering");
    expect(instructions).toContain("`model-routing-knowledge.md`");
    expect(instructions).toContain("with your file tools and the terminal");
    expect(instructions).not.toMatch(/40 seconds|last 30 days|Usable now|submit_runtime_switch|submit_launch_choices|ask before recording/);
    expect(instructions.split("\n").length).toBeLessThan(30);

    const answer = await fs.readFile(path.join(templateDir, "skills", "answer-runtime-request", "SKILL.md"), "utf8");
    const procedure = answer.split("For each request:")[1]!;
    expect(procedure).toMatch(/^\s*1\. Read `model-routing-knowledge\.md` in your semantic memory folder with your file tool\./);
    expect(procedure).not.toContain("first tool call");
    expect(procedure).toContain("already read it in this conversation and it has not changed");
    expect(procedure).toContain("If the file does not exist, go to step 2 and learn.");
    expect(procedure).toMatch(/2\. Learn\. If the file is missing, empty or has no lesson for a listed agent or this kind of work, you must call `search_memory` next and read the matching journal lines/);
    expect(procedure).toContain("3. Record. After step 2, you must write `model-routing-knowledge.md` with your file tool before calling `list_available_agent_runtimes`");
    expect(procedure).toMatch(/If the search found nothing useful, still write one line.*journals searched/);
    expect(procedure).toContain("Skip this step when you did not search in step 2.");
    expect(procedure).toContain("4. Call `list_available_agent_runtimes` without arguments");
    expect(procedure).toMatch(/`blocked`.*`exhausted`.*not usable now/);
    expect(procedure).toMatch(/full list omits settings.*5\. .*must call `list_available_agent_runtimes` with `runtime`/s);
    expect(procedure).toMatch(/Use `\{\}` only if the focused report shows no settings.*Answer with `propose_runtime_and_model`/s);
    expect(procedure).toContain("`agent` (as listed), `runtime`, `model`, `settings`, `taskKind` and `reason`");
    expect(procedure).toContain("what you learned from that file");
    expect(procedure).toContain("propose in that same turn");

    const learn = await fs.readFile(path.join(templateDir, "skills", "learn-routing-knowledge", "SKILL.md"), "utf8");
    expect(learn).toContain("with `search_memory`");
    expect(learn).toMatch(/Create the file if it is missing; otherwise merge/);
    expect(learn).toContain("Remove what no longer holds");
    expect(learn).toContain("When the user teaches you something, record it and say what you recorded.");
    expect(learn).toContain("they can ask you to change or remove any of it");
    expect(learn).toContain("record before you answer it");
  });

  it("AR-001: a system-owned run is never a collaboration member (no member context), and the marker survives a restore", async () => {
    expect(isCollaborationEligibleStandaloneRun(metadata({ systemRunOwner: "model_router" }))).toBe(false);
    expect(isCollaborationEligibleStandaloneRun(metadata())).toBe(true);
    const memoryDir = await fs.mkdtemp(path.join(os.tmpdir(), "router-metadata-")); dirs.push(memoryDir);
    const store = new AgentRunMetadataStore(memoryDir);
    await store.writeMetadata("router_1", metadata({ memoryDir: path.join(memoryDir, "agents", "router_1"), systemRunOwner: "model_router" }));
    await expect(store.readMetadata("router_1")).resolves.toMatchObject({ systemRunOwner: "model_router" });
    // Runs recorded before this change read as ordinary runs.
    await store.writeMetadata("ordinary", metadata({ runId: "ordinary", memoryDir: path.join(memoryDir, "agents", "ordinary") }));
    const ordinary = await store.readMetadata("ordinary");
    expect(ordinary).not.toHaveProperty("systemRunOwner");
  });

  it("all runtimes: without a member context the requested tools are the template list with search_memory only once (no send_message_to, delegate_task, get_handoff_rules)", async () => {
    const exposure = buildRuntimeAgentToolExposure(await templateTools(), null);
    expect(exposure.requestedToolNames).toEqual(await templateTools());
    expect(exposure.sendMessageToEnabled).toBe(false);
    expect(exposure.enabledTaskDelegationToolNames).toEqual([]);
    expect(exposure.getHandoffRulesEnabled).toBe(false);
  });


  it("Claude: our tools are the template's MCP tools (no collaboration tools)", async () => {
    const tooling = resolveClaudeSessionToolingOptions({
      runtimeToolExposure: buildRuntimeAgentToolExposure(await templateTools(), null),
      hasMaterializedSkills: false,
      memberExecutionContext: null,
      agentToolsMcpEnabledToolNames: ["list_available_agent_runtimes", "propose_runtime_and_model"],
    });
    expect(tooling.sendMessageToToolingEnabled).toBe(false);
    expect(tooling.taskDelegationToolingEnabled).toBe(false);
    expect(tooling.agentToolsMcpEnabledToolNames).toEqual(["list_available_agent_runtimes", "propose_runtime_and_model"]);
    // Agent Tools are allowed per call from the run's current descriptor, never through allowedTools (autobyteus-324).
    expect(tooling.allowedTools).toEqual([]);
  });

});
