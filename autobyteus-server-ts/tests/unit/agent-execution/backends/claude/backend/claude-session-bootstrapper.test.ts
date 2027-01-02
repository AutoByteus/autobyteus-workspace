import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { AgentRunConfig } from "../../../../../../src/agent-execution/domain/agent-run-config.js";
import { AgentRunContext } from "../../../../../../src/agent-execution/domain/agent-run-context.js";
import { ClaudeSessionBootstrapper } from "../../../../../../src/agent-execution/backends/claude/backend/claude-session-bootstrapper.js";
import { AgentSemanticMemory } from "../../../../../../src/agent-memory/services/agent-semantic-memory.js";
import { MemberExecutionContext } from "../../../../../../src/agent-collaboration/execution/domain/member-execution-context.js";
import { RuntimeKind } from "../../../../../../src/runtime-management/runtime-kind-enum.js";
import { Skill } from "../../../../../../src/skills/domain/models.js";
import type { ConfiguredAgentSkillBinding } from "../../../../../../src/skills/domain/configured-agent-skill-binding.js";
import { testMemberExecutionContext } from "../../../../../fixtures/current-team-run-fixtures.js";
import { testPreparationGuard } from "../../../../../fixtures/run-workspace-skills-fixtures.js";
import { applicationSemanticSections, prepareApplicationMemory } from "../../../../../helpers/application-memory-prompt.js";

// A test-owned workspace: preparation creates its `.claude/skills` folder (SR-004).
const WORKING_DIRECTORY = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "claude-bootstrapper-workspace-")));
// Every run creates its semantic folders (autobyteus-554): in a test-owned memory folder.
const MEMORY_DIR = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "claude-bootstrapper-memory-")));
afterAll(() => {
  fs.rmSync(WORKING_DIRECTORY, { recursive: true, force: true });
  fs.rmSync(MEMORY_DIR, { recursive: true, force: true });
});

const createMemberExecutionContext = () =>
  testMemberExecutionContext({
    teamRunId: "team-run-1",
    rootTeamRunId: "team-run-1",
    teamDefinitionId: "team-def-1",
    memberAddress: "/Professor",
    coordinatorAddress: "/Professor",
    agentRunId: "run-claude-team",
    runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
    deliverInterAgentMessage: vi.fn(async () => undefined) as any,
  });

const createRunContext = (input: {
  autoExecuteTools: boolean;
  memberExecutionContext?: MemberExecutionContext | null;
  project?: { projectId: string; name: string } | null;
  /** The memory folder of the semantic memory the bootstrapper was made with, or an application's. */
  memoryDir?: string;
}) =>
  new AgentRunContext({
    runId: input.memberExecutionContext?.agentRunId ?? "run-claude-standalone",
    config: new AgentRunConfig({
      runtimeKind: RuntimeKind.CLAUDE_AGENT_SDK,
      agentDefinitionId: "agent-def-claude",
      llmModelIdentifier: "haiku",
      autoExecuteTools: input.autoExecuteTools,
      workspaceId: "workspace-claude",
      // A run's own folder lies in a memory home; its semantic folders are that home's.
      memoryDir: path.join(input.memoryDir ?? MEMORY_DIR, "agents", "run-claude"),
      memberExecutionContext: input.memberExecutionContext ?? null,
      project: input.project ?? null,
    }),
    runtimeContext: null,
  });

const createBootstrapper = (bindings: ConfiguredAgentSkillBinding[] = [], skillScope: "CONFIGURED" | "ALL_INSTALLED" = "CONFIGURED",
  workingDirectory = WORKING_DIRECTORY, storedSemanticMemoryKey?: boolean, semanticMemory = new AgentSemanticMemory({ memoryDir: MEMORY_DIR })) => {
  const workspaceSkillMaterializer = { materializeConfiguredWorkspaceSkills: vi.fn(async (input: { requests?: unknown[] }) => ({ materializedSkills: [], effectiveRequests: input.requests ?? [] })),
    linkPath: (directory: string, skillName: string) => `${directory}/.claude/skills/${skillName}` };
  const bootstrapper = new ClaudeSessionBootstrapper(
    { resolveWorkingDirectory: vi.fn(async () => workingDirectory) } as any,
    workspaceSkillMaterializer as any,
    {
      getAgentDefinitionById: vi.fn(async () => ({
        name: "Professor agent",
        instructions: "Teach the class.",
        description: "Professor",
        skillNames: bindings.map((binding) => binding.kind === "resolved" ? binding.skill.name : binding.name),
        toolNames: [],
        ...(storedSemanticMemoryKey === undefined ? {} : { semanticMemoryEnabled: storedSemanticMemoryKey }),
      })),
    } as any,
    { resolveSkillScope: () => skillScope, resolveConfiguredSkillBindingsForAgent: vi.fn(() => bindings) } as any,
    semanticMemory,
  );
  return { bootstrapper, workspaceSkillMaterializer };
};

describe("ClaudeSessionBootstrapper", () => {
  it("keeps team autoExecuteTools as AutoByteus approval state while using default provider permission mode", async () => {
    const memberExecutionContext = createMemberExecutionContext();
    const { bootstrapper } = createBootstrapper();

    const runContext = await bootstrapper.bootstrapForCreate(
      createRunContext({
        autoExecuteTools: true,
        memberExecutionContext,
      }), testPreparationGuard(bootstrapper),
    );

    expect(runContext.runtimeContext.sessionConfig).toMatchObject({
      model: "haiku",
      workingDirectory: WORKING_DIRECTORY,
      permissionMode: "default",
      autoExecuteTools: true,
    });
    expect(runContext.runtimeContext.autoExecuteTools).toBe(true);
    expect(runContext.config.memberExecutionContext).toBe(memberExecutionContext);
    expect(runContext.runtimeContext.carpenterSystemPrompt).toContain("## Agent Identity");
    // autobyteus-649 AC-001: no Long-Running Commands section; the global semantic memory section ends the prompt.
    const prompt = runContext.runtimeContext.carpenterSystemPrompt;
    expect(prompt.slice(prompt.lastIndexOf("\n\n## ") + 5)).toMatch(/^Global Semantic Memory\n/);
    expect(prompt).not.toContain("Long-Running Commands");
    expect(runContext.runtimeContext.carpenterSystemPrompt).toContain("## AgentTeam Addressing");
    expect(runContext.runtimeContext.carpenterSystemPrompt).toContain("## Working With Other Agents");
    expect(runContext.runtimeContext.carpenterSystemPrompt.split("On receiving a request, follow your own instructions and skills.")).toHaveLength(2);
    expect(runContext.runtimeContext.carpenterSystemPrompt).not.toContain("## Team Runtime");
    expect(runContext.runtimeContext.carpenterSystemPrompt).not.toContain("## Working Environment");
    expect(runContext.runtimeContext.carpenterSystemPrompt).not.toContain("## Bash Operating Practice");
    expect(runContext.runtimeContext.carpenterSystemPrompt).not.toContain("## File And Directory Practice");
  });

  // autobyteus-965: a member's Team tools are part of the run's tools on this runtime.
  it("gives a Team member the tools set on its Team", async () => {
    const { bootstrapper } = createBootstrapper();
    const member = testMemberExecutionContext({ agentRunId: "run-claude-team", teamToolNames: async () => ["open_tab"] });
    const runContext = await bootstrapper.bootstrapForCreate(
      createRunContext({ autoExecuteTools: false, memberExecutionContext: member }), testPreparationGuard(bootstrapper));
    expect(runContext.runtimeContext.runtimeToolExposure.enabledBrowserToolNames).toEqual(["open_tab"]);
  });

  it.each([undefined, false, true])("gives every agent (stored key: %s) both semantic folders: the sections, the folders created, and both as additional directories (autobyteus-554 AC-001, AC-009)", async (storedKey) => {
    const { bootstrapper } = createBootstrapper([], "CONFIGURED", WORKING_DIRECTORY, storedKey);
    const runContext = await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false }), testPreparationGuard(bootstrapper));
    const agentFolder = path.join(MEMORY_DIR, "semantic", "agent-def-claude");
    const globalFolder = path.join(MEMORY_DIR, "semantic-global");
    expect(runContext.runtimeContext.carpenterSystemPrompt).toContain(`## Semantic Memory\n\nYour semantic memory is the folder \`${agentFolder}\`.`);
    expect(runContext.runtimeContext.carpenterSystemPrompt).toContain(`## Global Semantic Memory\n\nThe global semantic memory of this node is the folder \`${globalFolder}\`.`);
    expect(runContext.runtimeContext.sessionConfig.additionalDirectories).toEqual([agentFolder, globalFolder]);
    expect(fs.statSync(agentFolder).isDirectory()).toBe(true);
    expect(fs.statSync(globalFolder).isDirectory()).toBe(true);
  });

  it("starts a run whose own folder cannot be created: no section, only the global folder as an additional directory, logged (autobyteus-554 AC-014)", async () => {
    const memoryDir = fs.mkdtempSync(path.join(os.tmpdir(), "claude-unpreparable-memory-"));
    fs.writeFileSync(path.join(memoryDir, "semantic"), "a file where semantic/ belongs\n");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const { bootstrapper } = createBootstrapper([], "CONFIGURED", WORKING_DIRECTORY, undefined, new AgentSemanticMemory({ memoryDir }));
      const runContext = await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false, memoryDir }), testPreparationGuard(bootstrapper));
      const globalFolder = path.join(memoryDir, "semantic-global");
      expect(runContext.runtimeContext.carpenterSystemPrompt).not.toContain("## Semantic Memory\n");
      expect(runContext.runtimeContext.carpenterSystemPrompt).toContain(`## Global Semantic Memory\n\nThe global semantic memory of this node is the folder \`${globalFolder}\`.`);
      expect(runContext.runtimeContext.sessionConfig.additionalDirectories).toEqual([globalFolder]);
      expect(warn).toHaveBeenCalledWith("SEMANTIC_MEMORY_PREPARE_FAILED", expect.objectContaining({ definitionId: "agent-def-claude", folder: "agent" }));
    } finally {
      warn.mockRestore();
      fs.rmSync(memoryDir, { recursive: true, force: true });
    }
  });

  it.each([false, true])("uses only the application's memory folders and catalog (catalog present: %s)", async (withCatalog) => {
    const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "claude-application-memory-"));
    try {
      const { appMemory, expectCatalogIn } = await prepareApplicationMemory(dataDir, "agent-def-claude", withCatalog);
      const { bootstrapper } = createBootstrapper([], "CONFIGURED", WORKING_DIRECTORY, undefined, new AgentSemanticMemory({ memoryDir: path.join(dataDir, "memory") }));
      const runContext = await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false, memoryDir: appMemory }), testPreparationGuard(bootstrapper));
      const folders = [path.join(appMemory, "semantic", "agent-def-claude"), path.join(appMemory, "semantic-global")] as const;
      expectCatalogIn(runContext.runtimeContext.carpenterSystemPrompt);
      expect(runContext.runtimeContext.carpenterSystemPrompt).toContain(applicationSemanticSections(...folders));
      expect(runContext.runtimeContext.sessionConfig.additionalDirectories).toEqual([...folders]);
    } finally {
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  });

  it("tells a run started under a Project its Project (REQ-006, DS-005)", async () => {
    const { bootstrapper } = createBootstrapper();
    const runContext = await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false, project: { projectId: "project_a1", name: "AutoByteus" } }),
      testPreparationGuard(bootstrapper));
    expect(runContext.runtimeContext.carpenterSystemPrompt).toContain("## Project\n\nYou work in the Project AutoByteus (Project ID project_a1). Use this Project ID with the Project tools; ask the user before working on another Project.");
  });

  it("maps resolved and unresolved bindings to shared reconciliation requests in order", async () => {
    const skill = new Skill({
      name: "claude-skill",
      description: "test",
      content: "# Claude skill",
      rootPath: "/tmp/claude-skill",
    });
    const { bootstrapper, workspaceSkillMaterializer } = createBootstrapper([
      { kind: "resolved", skill },
      { kind: "unresolved", name: "missing-skill" },
    ]);

    const runContext = await bootstrapper.bootstrapForCreate(createRunContext({
      autoExecuteTools: false,
    }), testPreparationGuard(bootstrapper, "run-claude-standalone"));

    expect(workspaceSkillMaterializer.materializeConfiguredWorkspaceSkills).toHaveBeenCalledWith(expect.objectContaining({
      runId: "run-claude-standalone",
      workingDirectory: WORKING_DIRECTORY,
      requests: [
        { kind: "expose-resolved", skill },
        { kind: "reconcile-unresolved", name: "missing-skill" },
      ],
      workspaceCollisionPolicy: "fail",
    }));
  });

  it("prefers user-owned workspace entries for an ALL_INSTALLED definition (D-15 Rule 1)", async () => {
    const skill = new Skill({ name: "installed-skill", description: "d", content: "# c", rootPath: "/skills/installed-skill" });
    const { bootstrapper, workspaceSkillMaterializer } = createBootstrapper([
      { kind: "resolved", skill },
    ], "ALL_INSTALLED");

    await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false }), testPreparationGuard(bootstrapper));

    expect(workspaceSkillMaterializer.materializeConfiguredWorkspaceSkills).toHaveBeenCalledWith(
      expect.objectContaining({ workspaceCollisionPolicy: "prefer_workspace" }));
  });


  it("DI-001/SR-004: a run with no skills, new or restored, finds .claude/skills in its workspace when its session starts", async () => {
    for (const restore of [false, true]) {
      const workspace = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "claude-skills-folder-")));
      try {
        const { bootstrapper } = createBootstrapper([], "CONFIGURED", workspace);
        const context = createRunContext({ autoExecuteTools: false });
        if (restore) {
          await bootstrapper.bootstrapForRestore(new AgentRunContext({ runId: context.runId, config: context.config,
            runtimeContext: { sessionId: "existing-session", hasCompletedTurn: true, activeTurnId: null } as never }), testPreparationGuard(bootstrapper));
        } else {
          await bootstrapper.bootstrapForCreate(context, testPreparationGuard(bootstrapper));
        }
        expect(fs.statSync(path.join(workspace, ".claude", "skills")).isDirectory()).toBe(true);
        expect(fs.readdirSync(path.join(workspace, ".claude", "skills"))).toEqual([]);
      } finally {
        fs.rmSync(workspace, { recursive: true, force: true });
      }
    }
  });

  it("DI-001/SR-004: a folder that cannot be created is logged with the run and never fails the preparation", async () => {
    const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "claude-skills-folder-blocked-")));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      // `.claude` is a file: the folder cannot be created under it.
      fs.writeFileSync(path.join(root, ".claude"), "not a folder");
      const { bootstrapper } = createBootstrapper([], "CONFIGURED", root);
      const runContext = await bootstrapper.bootstrapForCreate(createRunContext({ autoExecuteTools: false }), testPreparationGuard(bootstrapper));
      expect(runContext.runtimeContext.sessionConfig.workingDirectory).toBe(root);
      expect(warn).toHaveBeenCalledWith(expect.stringContaining(
        `CLAUDE_WORKSPACE_SKILLS_FOLDER_FAILED: run=run-claude-standalone, folder=${path.join(root, ".claude", "skills")}:`));
    } finally {
      warn.mockRestore();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
