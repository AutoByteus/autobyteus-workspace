import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentOrgExecutionTreeLocationService } from "../../../src/agent-org-execution/services/agent-org-execution-tree-location-service.js";
import { createRunFailureFacts } from "../../../src/compositions/run-failure-facts.js";
import { TeamRunExecutionTreeLocationService } from "../../../src/run-history/services/team-run-execution-tree-location-service.js";
import { AgentRunMetadataStore } from "../../../src/run-history/store/agent-run-metadata-store.js";

describe("run failure facts use the same execution root as Continue", () => {
  let data: string;
  let memory: string;
  beforeEach(async () => {
    data = await fs.mkdtemp(path.join(os.tmpdir(), "failure-facts-"));
    memory = path.join(data, "memory");
  });
  afterEach(async () => {
    vi.restoreAllMocks();
    await fs.rm(data, { recursive: true, force: true });
  });

  it("reads a task agent's own run folder, not its delegator's; ownership comes from the live run when present", async () => {
    const memoryDir = path.join(memory, "agents", "worker");
    await new AgentRunMetadataStore(memory).writeMetadata("worker", {
      runId: "worker", agentDefinitionId: "writer", address: "/worker", workspaceRootPath: "/work",
      memoryDir: path.join(memory, "where-it-was"), llmModelIdentifier: "m", llmConfig: null, autoExecuteTools: true, runtimeKind: "autobyteus",
      platformAgentRunId: null,
    } as never);
    const root = { kind: "agent", runId: "worker" } as const;
    const stopped = createRunFailureFacts(memory, () => null);
    await expect(stopped.of(root, "worker")).resolves.toEqual({
      memoryDir, agentDefinitionId: "writer", workspaceRootPath: "/work", applicationOwned: false,
    });
    await expect(stopped.of({ kind: "agent", runId: "parent" }, "worker")).resolves.toBeNull();
    const active = createRunFailureFacts(memory, id => id === "worker");
    await expect(active.of(root, "worker")).resolves.toMatchObject({ applicationOwned: true });
  });

  it("looks up the exact Team or Org root and member, including stopped application Teams", async () => {
    const located = {
      configuredPlacement: { agentDefinitionId: "reviewer", launchConfiguration: { workspaceRootPath: "/src" } },
      memoryDir: "/team/member", tree: { applicationBinding: {} },
    };
    vi.spyOn(TeamRunExecutionTreeLocationService.prototype, "findAgent").mockImplementation(async input =>
      input.rootTeamRunId === "task-team" && input.agentRunId === "worker" ? located as never : null);
    vi.spyOn(AgentOrgExecutionTreeLocationService.prototype, "findAgent").mockImplementation(async input =>
      input.rootRunId === "org" && input.agentRunId === "manager"
        ? { ...located, memoryDir: "/org/manager", tree: {} } as never : null);
    const facts = createRunFailureFacts(memory, () => null);
    const team = { kind: "agent_team", runId: "task-team" } as const;
    const org = { kind: "agent_org", runId: "org" } as const;
    await expect(facts.of(team, "worker")).resolves.toEqual({
      memoryDir: "/team/member", agentDefinitionId: "reviewer", workspaceRootPath: "/src", applicationOwned: true,
    });
    await expect(facts.of(org, "manager")).resolves.toEqual({
      memoryDir: "/org/manager", agentDefinitionId: "reviewer", workspaceRootPath: "/src", applicationOwned: false,
    });
    await expect(facts.of(org, "worker")).resolves.toBeNull();
    await expect(facts.of(team, "manager")).resolves.toBeNull();
    await expect(createRunFailureFacts(memory, () => false).of(team, "worker")).resolves.toMatchObject({ applicationOwned: false });
  });
});
