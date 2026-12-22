import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildTeamLocalAgentDefinitionId,
} from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import { AgentDefinition } from "../../../src/agent-definition/domain/models.js";
import type { AppConfig } from "../../../src/config/app-config.js";
import type { ApplicationBundleService } from "../../../src/application-bundles/services/application-bundle-service.js";
import { FileAgentDefinitionProvider } from "../../../src/agent-definition/providers/file-agent-definition-provider.js";
import { findAgentSourcePaths } from "../../../src/agent-definition/providers/agent-definition-source-paths.js";
import { listTeamLocalAgentDefinitions } from "../../../src/agent-definition/providers/team-local-agent-discovery.js";

const writeTeam = async (teamDir: string, name: string): Promise<void> => {
  await fs.mkdir(teamDir, { recursive: true });
  await fs.writeFile(
    path.join(teamDir, "team.md"),
    [
      "---",
      `name: ${name}`,
      "description: Test team",
      "---",
      "",
      "Coordinate work.",
    ].join("\n"),
    "utf-8",
  );
  await fs.writeFile(
    path.join(teamDir, "team-config.json"),
    JSON.stringify({ coordinatorMemberName: "", members: [] }, null, 2),
    "utf-8",
  );
};

const writeAgent = async (agentDir: string, name: string): Promise<void> => {
  await fs.mkdir(agentDir, { recursive: true });
  await fs.writeFile(
    path.join(agentDir, "agent.md"),
    [
      "---",
      `name: ${name}`,
      "description: Test agent",
      "---",
      "",
      "Do work.",
    ].join("\n"),
    "utf-8",
  );
  await fs.writeFile(path.join(agentDir, "agent-config.json"), "{}\n", "utf-8");
};

describe("team-local-agent-discovery", () => {
  const cleanupPaths = new Set<string>();

  afterEach(async () => {
    vi.restoreAllMocks();
    for (const targetPath of cleanupPaths) {
      await fs.rm(targetPath, { recursive: true, force: true }).catch(() => undefined);
    }
    cleanupPaths.clear();
  });

  it("resolves and lists local agents owned by team-local subteams", async () => {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-local-agent-"));
    cleanupPaths.add(tempRoot);
    const teamRoot = path.join(tempRoot, "agent-teams");
    const parentTeamDir = path.join(teamRoot, "company");
    const localAgentDir = path.join(parentTeamDir, "agents", "planner");
    await writeTeam(parentTeamDir, "Company Team");
    await writeAgent(localAgentDir, "Planner");

    const localAgentId = buildTeamLocalAgentDefinitionId("company", "planner");
    const applicationBundleService = {
      getApplicationOwnedAgentSourceById: vi.fn(async () => null),
      getApplicationOwnedTeamSourceById: vi.fn(async () => null),
    };

    const sourcePaths = await findAgentSourcePaths({
      agentId: localAgentId,
      readAgentRoots: [],
      readTeamRoots: [teamRoot],
      applicationBundleService,
      warn: vi.fn(),
    });

    expect(sourcePaths).toMatchObject({
      mdPath: path.join(localAgentDir, "agent.md"),
    });

    const listed = await listTeamLocalAgentDefinitions({
      sharedTeamRoots: [teamRoot],
      applicationOwnedTeamSources: [],
      existingDefinitions: [],
      warn: vi.fn(),
      readAgentFromPaths: async (_mdPath, _configPath, resolvedAgentDefinitionId, ownership) =>
        new AgentDefinition({
          id: resolvedAgentDefinitionId,
          name: "Planner",
          description: "Test agent",
          instructions: "Do work.",
          ownershipScope: ownership.ownershipScope,
          ownerTeamId: ownership.ownerTeamId,
          ownerTeamName: ownership.ownerTeamName,
          sourceInfo: ownership.sourceInfo,
        }),
    });

    expect(listed).toEqual([
      expect.objectContaining({
        id: localAgentId,
        ownershipScope: "team_local",
        ownerTeamId: "company",
        ownerTeamName: "Company Team",
        sourceInfo: {
          agentDirPath: localAgentDir,
          teamDirPath: parentTeamDir,
        },
      }),
    ]);
  });

  it("does not write a local agent's files when its team.md cannot be read", async () => {
    const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "autobyteus-local-agent-"));
    cleanupPaths.add(tempRoot);
    const teamDir = path.join(tempRoot, "agent-teams", "company");
    const localAgentDir = path.join(teamDir, "agents", "planner");
    await writeTeam(teamDir, "Company Team");
    await writeAgent(localAgentDir, "Planner");
    const provider = new FileAgentDefinitionProvider({
      appConfig: {
        getAgentsDir: () => path.join(tempRoot, "agents"),
        getAgentTeamsDir: () => path.join(tempRoot, "agent-teams"),
        getAgentOrgsDir: () => path.join(tempRoot, "agent-orgs"),
        getAdditionalAgentPackageRoots: () => [],
      } as unknown as AppConfig,
      applicationBundleService: {} as ApplicationBundleService,
    });
    const agent = await provider.getById(buildTeamLocalAgentDefinitionId("company", "planner"));
    agent!.instructions = "Changed.";
    const agentMd = path.join(localAgentDir, "agent.md");
    const before = await fs.readFile(agentMd, "utf-8");
    // A folder in the file's place cannot be read as a file, also not by root.
    await fs.rm(path.join(teamDir, "team.md"));
    await fs.mkdir(path.join(teamDir, "team.md"));

    await expect(provider.update(agent!)).rejects.toMatchObject({ code: "EISDIR" });
    expect(await fs.readFile(agentMd, "utf-8")).toBe(before);
  });
});
