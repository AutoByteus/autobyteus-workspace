import "reflect-metadata";
import { promises as fs } from "node:fs";
import path from "node:path";
import os from "node:os";
import { createRequire } from "node:module";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { graphql as graphqlFn, GraphQLSchema } from "graphql";
import { buildGraphqlSchema } from "../../../../src/api/graphql/schema.js";
import { appConfigProvider } from "../../../../src/config/app-config-provider.js";
import { configureE2eStudioApplicationApiServices } from "../../helpers/studio-application-api-services.js";

function slugify(value: string, fallback: string): string {
  const normalized = value
    .toLowerCase()
    .trim()
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized || fallback;
}

function buildAgentMd(input: {
  name: string;
  description: string;
  category?: string;
  role?: string;
  instructions: string;
}): string {
  const lines = ["---", `name: ${input.name}`, `description: ${input.description}`];
  if (input.category) {
    lines.push(`category: ${input.category}`);
  }
  if (input.role) {
    lines.push(`role: ${input.role}`);
  }
  lines.push("---", "", input.instructions);
  return lines.join("\n");
}

function buildTeamMd(input: {
  name: string;
  description: string;
  category?: string;
  instructions: string;
}): string {
  const lines = ["---", `name: ${input.name}`, `description: ${input.description}`];
  if (input.category) {
    lines.push(`category: ${input.category}`);
  }
  lines.push("---", "", input.instructions);
  return lines.join("\n");
}

describe("JSON file persistence contract e2e (md-centric, no mocks)", () => {
  let schema: GraphQLSchema;
  let graphql: typeof graphqlFn;
  let closeStudioServices: (() => void) | null = null;
  let suiteRoot: string;
  const cleanupPaths = new Set<string>();

  beforeAll(async () => {
    suiteRoot = await fs.mkdtemp(path.join(os.tmpdir(), "json-file-persistence-suite-"));
    vi.stubEnv("AUTOBYTEUS_AGENT_PACKAGE_ROOTS", "");
    appConfigProvider.resetForTests();
    appConfigProvider.initialize({ appDataDir: suiteRoot });
    closeStudioServices = configureE2eStudioApplicationApiServices().close;
    schema = await buildGraphqlSchema();
    const require = createRequire(import.meta.url);
    const typeGraphqlRoot = path.dirname(require.resolve("type-graphql"));
    const graphqlPath = require.resolve("graphql", { paths: [typeGraphqlRoot] });
    const graphqlModule = await import(graphqlPath);
    graphql = graphqlModule.graphql as typeof graphqlFn;
  });

  afterAll(async () => {
    closeStudioServices?.();
    appConfigProvider.resetForTests();
    vi.unstubAllEnvs();
    await fs.rm(suiteRoot, { recursive: true, force: true });
  });

  afterEach(async () => {
    for (const filePath of cleanupPaths) {
      await fs.rm(filePath, { recursive: true, force: true }).catch(() => undefined);
    }
    cleanupPaths.clear();
  });

  const execGraphql = async <T>(
    query: string,
    variables?: Record<string, unknown>,
  ): Promise<T> => {
    const result = await graphql({
      schema,
      source: query,
      variableValues: variables,
    });
    if (result.errors?.length) {
      throw result.errors[0];
    }
    return result.data as T;
  };

  it("persists agent/team/mcp contracts with agent.md+agent-config.json and team.md+team-config.json", async () => {
    const unique = `ac_${Date.now()}_${Math.random().toString(16).slice(2, 8)}`;
    const dataDir = appConfigProvider.config.getAppDataDir();

    const agentName = `Professor Agent ${unique}`;
    const expectedAgentId = slugify(agentName, "agent");
    const agentDir = path.join(dataDir, "agents", expectedAgentId);
    cleanupPaths.add(agentDir);

    const createAgentMutation = `
      mutation CreateAgentDefinition($input: CreateAgentDefinitionInput!) {
        createAgentDefinition(input: $input) {
          id
          name
          role
          description
          category
          instructions
          toolNames
          skillNames
        }
      }
    `;
    const createdAgent = await execGraphql<{
      createAgentDefinition: {
        id: string;
        name: string;
        role: string | null;
        description: string;
        category: string | null;
        instructions: string;
        toolNames: string[];
        skillNames: string[];
      };
    }>(createAgentMutation, {
      input: {
        name: agentName,
        role: "assistant",
        description: "Agent contract test description",
        category: "contract",
        instructions: "Contract agent instructions",
        toolNames: ["send_message_to"],
        skillNames: ["skill_contract"],
      },
    });

    expect(createdAgent.createAgentDefinition.id).toBe(expectedAgentId);

    const agentMdPath = path.join(agentDir, "agent.md");
    const agentConfigPath = path.join(agentDir, "agent-config.json");
    const [agentMdRaw, agentConfigRaw, agentFiles] = await Promise.all([
      fs.readFile(agentMdPath, "utf-8"),
      fs.readFile(agentConfigPath, "utf-8"),
      fs.readdir(agentDir),
    ]);

    expect(agentMdRaw).toContain(`name: ${agentName}`);
    expect(agentMdRaw).toContain("description: Agent contract test description");
    expect(agentMdRaw).toContain("category: contract");
    expect(agentMdRaw).toContain("Contract agent instructions");

    const agentConfig = JSON.parse(agentConfigRaw) as Record<string, unknown>;
    expect(agentConfig).toMatchObject({
      toolNames: ["send_message_to"],
      skillNames: ["skill_contract"],
      avatarUrl: null,
    });
    expect(Array.isArray(agentConfig.inputProcessorNames)).toBe(true);
    expect(Array.isArray(agentConfig.llmResponseProcessorNames)).toBe(true);
    expect(agentConfig).not.toHaveProperty("systemPromptProcessorNames");
    expect(Array.isArray(agentConfig.toolExecutionResultProcessorNames)).toBe(true);
    expect(Array.isArray(agentConfig.toolInvocationPreprocessorNames)).toBe(true);
    expect(Array.isArray(agentConfig.lifecycleProcessorNames)).toBe(true);
    expect(agentFiles.some((name) => /^prompt-v\d+\.md$/.test(name))).toBe(false);
    expect(agentFiles.some((name) => name.endsWith(".yaml") || name.endsWith(".yml"))).toBe(false);

    const updateAgentMutation = `
      mutation UpdateAgentDefinition($input: UpdateAgentDefinitionInput!) {
        updateAgentDefinition(input: $input) {
          id
          name
          description
          instructions
        }
      }
    `;
    const unchangedMd = await fs.readFile(agentMdPath, "utf-8");
    await execGraphql(updateAgentMutation, {
      input: {
        id: createdAgent.createAgentDefinition.id,
        name: agentName,
        description: "Agent contract test description",
        instructions: "Contract agent instructions",
      },
    });
    const unchangedMdAfterNoop = await fs.readFile(agentMdPath, "utf-8");
    expect(unchangedMdAfterNoop).toBe(unchangedMd);

    await execGraphql(updateAgentMutation, {
      input: {
        id: createdAgent.createAgentDefinition.id,
        name: `${agentName} renamed`,
      },
    });
    const renamedAgentMd = await fs.readFile(agentMdPath, "utf-8");
    expect(renamedAgentMd).toContain(`name: ${agentName} renamed`);

    const teamName = `Professor Team ${unique}`;
    const expectedTeamId = slugify(teamName, "team");
    const teamDir = path.join(dataDir, "agent-teams", expectedTeamId);
    cleanupPaths.add(teamDir);

    const createTeamMutation = `
      mutation CreateAgentTeamDefinition($input: CreateAgentTeamDefinitionInput!) {
        createAgentTeamDefinition(input: $input) {
          id
          name
          description
          category
          instructions
          coordinatorMemberName
          revision
          nodes {
            memberName
            ref
            refScope
          }
        }
      }
    `;
    const createdTeam = await execGraphql<{
      createAgentTeamDefinition: {
        id: string;
        name: string;
        description: string;
        category: string | null;
        instructions: string;
        coordinatorMemberName: string;
        revision: string;
        nodes: Array<{
          memberName: string;
          ref: string;
          refScope?: "SHARED" | "TEAM_LOCAL" | null;
        }>;
      };
    }>(createTeamMutation, {
      input: {
        name: teamName,
        description: "Team contract test description",
        category: "contract",
        instructions: "Team contract instructions",
        coordinatorMemberName: "leader",
        nodes: [
          {
            memberName: "leader",
            ref: createdAgent.createAgentDefinition.id,
            refScope: "SHARED",
          },
        ],
      },
    });

    expect(createdTeam.createAgentTeamDefinition.id).toBe(expectedTeamId);
    expect(createdTeam.createAgentTeamDefinition.revision).toEqual(expect.any(String));
    expect(createdTeam.createAgentTeamDefinition.revision.length).toBeGreaterThan(0);
    expect(createdTeam.createAgentTeamDefinition.nodes).toEqual([
      { memberName: "leader", ref: expectedAgentId, refScope: "SHARED" },
    ]);

    const teamMdPath = path.join(teamDir, "team.md");
    const teamConfigPath = path.join(teamDir, "team-config.json");
    const [teamMdRaw, teamConfigRaw, teamFiles] = await Promise.all([
      fs.readFile(teamMdPath, "utf-8"),
      fs.readFile(teamConfigPath, "utf-8"),
      fs.readdir(teamDir),
    ]);

    expect(teamMdRaw).toContain(`name: ${teamName}`);
    expect(teamMdRaw).toContain("description: Team contract test description");
    expect(teamMdRaw).toContain("category: contract");
    expect(teamMdRaw).toContain("Team contract instructions");

    const teamConfig = JSON.parse(teamConfigRaw) as Record<string, unknown>;
    expect(teamConfig).toEqual({
      coordinatorMemberName: "leader",
      members: [
        { memberName: "leader", ref: expectedAgentId, refScope: "shared" },
      ],
      handoffs: [],
      toolNames: [],
      avatarUrl: null,
      defaultLaunchConfig: null,
    });
    expect(teamFiles.some((name) => name.endsWith(".yaml") || name.endsWith(".yml"))).toBe(false);

    const updateTeamMutation = `
      mutation UpdateAgentTeamDefinition($input: UpdateAgentTeamDefinitionInput!) {
        updateAgentTeamDefinition(input: $input) {
          id
          name
          revision
        }
      }
    `;
    const updatedTeam = await execGraphql<{
      updateAgentTeamDefinition: { id: string; name: string; revision: string };
    }>(updateTeamMutation, {
      input: {
        id: createdTeam.createAgentTeamDefinition.id,
        expectedRevision: createdTeam.createAgentTeamDefinition.revision,
        name: `${teamName} renamed`,
      },
    });
    const renamedTeamMd = await fs.readFile(teamMdPath, "utf-8");
    expect(renamedTeamMd).toContain(`name: ${teamName} renamed`);
    expect(updatedTeam.updateAgentTeamDefinition).toMatchObject({
      id: expectedTeamId, name: `${teamName} renamed`, revision: expect.any(String),
    });
    expect(updatedTeam.updateAgentTeamDefinition.revision).not.toBe(createdTeam.createAgentTeamDefinition.revision);
    expect(JSON.parse(await fs.readFile(teamConfigPath, "utf8"))).toEqual(teamConfig);

    const serverId = `stdio_${unique}`;
    const mcpsJsonPath = path.join(dataDir, "mcps.json");
    cleanupPaths.add(mcpsJsonPath);

    const configureMcpMutation = `
      mutation ConfigureMcpServer($input: McpServerInput!) {
        configureMcpServer(input: $input) {
          savedConfig {
            ... on StdioMcpServerConfig {
              serverId
              command
            }
          }
        }
      }
    `;
    await execGraphql(configureMcpMutation, {
      input: {
        serverId,
        transportType: "STDIO",
        enabled: true,
        stdioConfig: {
          command: "node",
          args: ["-e", "console.log('ok')"],
          env: [{ name: "TEST_ENV", secret: false, value: "1" }],
        },
      },
    });

    const mcpFile = JSON.parse(await fs.readFile(mcpsJsonPath, "utf-8")) as Record<string, unknown>;
    const mcpServers = (mcpFile.mcpServers ?? {}) as Record<string, Record<string, unknown>>;
    expect(mcpServers[serverId]).toMatchObject({
      command: "node",
      args: ["-e", "console.log('ok')"],
      env: { TEST_ENV: "1" },
    });
    expect(mcpServers[serverId]).not.toHaveProperty("transport_type");
  });

});
