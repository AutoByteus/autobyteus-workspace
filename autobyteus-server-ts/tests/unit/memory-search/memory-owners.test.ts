import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildAgentOrgOwnedDefinitionId } from "../../../src/agent-org-definition/utils/agent-org-owned-definition-id.js";
import { AgentSemanticMemory } from "../../../src/agent-memory/services/agent-semantic-memory.js";
import { buildTeamLocalAgentDefinitionId } from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import type { ApplicationBundleService } from "../../../src/application-bundles/services/application-bundle-service.js";
import {
  buildCanonicalApplicationId,
  buildCanonicalApplicationOwnedAgentId,
  buildCanonicalApplicationOwnedTeamId,
} from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { memoryHomesOf } from "../../../src/agent-memory/store/memory-homes.js";
import { MemoryOwners } from "../../../src/memory-search/semantic/memory-owners.js";
import { createDiskDefinitionServices } from "../../helpers/agent-package-definitions-test-support.js";

// autobyteus-512 AC-002: whose a semantic memory folder is, in words, from the definition records the server reads.

const EVERYONE = "Everyone (shared by all agents)";
const PACKAGE_ID = "pkg";
const APP_ID = "studio";
// A locally installed application package is identified by its path, which makes its team agents' folder names too long.
const LOCAL_PACKAGE_ID = `application-local:${encodeURIComponent("/Users/someone/Documents/AutoByteus/application-packages/lead-radar")}`;

const appTeamId = buildCanonicalApplicationOwnedTeamId(LOCAL_PACKAGE_ID, APP_ID, "squad");
const orgTeamId = buildAgentOrgOwnedDefinitionId("agent_team", "northstar", "outreach");
const IDS = {
  standalone: "article-writer",
  teamAgent: buildTeamLocalAgentDefinitionId("content", "editor"),
  orgAgent: buildAgentOrgOwnedDefinitionId("agent", "northstar", "planner"),
  orgTeamAgent: buildTeamLocalAgentDefinitionId(orgTeamId, "scout"),
  applicationAgent: buildCanonicalApplicationOwnedAgentId(PACKAGE_ID, APP_ID, "helper"),
  applicationTeamAgent: buildTeamLocalAgentDefinitionId(appTeamId, "worker"),
};

let root: string;
let services: ReturnType<typeof createDiskDefinitionServices>;
let folders: AgentSemanticMemory;
let owners: MemoryOwners;

const write = async (file: string, content: string) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, content, "utf8");
};
const definition = async (dir: string, kind: "agent" | "team" | "org", name: string, config: unknown) => {
  await write(path.join(dir, `${kind}.md`), `---\nname: ${name}\ndescription: ${name} description\n---\n\nWork.\n`);
  await write(path.join(dir, `${kind}-config.json`), JSON.stringify(config));
};
const agent = (dir: string, name: string) => definition(dir, "agent", name, { toolNames: [], skillNames: [] });
const team = (dir: string, name: string) => definition(dir, "team", name, {
  coordinatorMemberName: "lead", members: [{ memberName: "lead", ref: "lead", refScope: "team_local" }],
  handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
});

beforeEach(async () => {
  root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "memory-owners-")));
  const data = path.join(root, "data");
  const appRoot = path.join(root, "app-package", "applications", APP_ID);
  await agent(path.join(data, "agents", "article-writer"), "Article Writer");
  await team(path.join(data, "agent-teams", "content"), "Content Team");
  await agent(path.join(data, "agent-teams", "content", "agents", "editor"), "Editor");
  const org = path.join(data, "agent-orgs", "northstar");
  await definition(org, "org", "Northstar", {
    members: [
      { memberName: "planner", ref: IDS.orgAgent, refType: "agent", refScope: "org_local" },
      { memberName: "outreach", ref: orgTeamId, refType: "agent_team", refScope: "org_local" },
    ],
    handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
  });
  await agent(path.join(org, "agents", "planner"), "Planner");
  await team(path.join(org, "agent-teams", "outreach"), "Outreach");
  await agent(path.join(org, "agent-teams", "outreach", "agents", "scout"), "Scout");
  await agent(path.join(appRoot, "agents", "helper"), "Helper");
  await team(path.join(appRoot, "agent-teams", "squad"), "Lead Radar");
  await agent(path.join(appRoot, "agent-teams", "squad", "agents", "worker"), "Worker");

  const source = (packageId: string, definitionId: string, localDefinitionId: string) => ({
    definitionId, localDefinitionId, applicationRootPath: appRoot, packageRootPath: path.dirname(appRoot),
    applicationId: buildCanonicalApplicationId(packageId, APP_ID), applicationName: "Studio",
    packageId, localApplicationId: APP_ID, writable: false,
  });
  const helper = source(PACKAGE_ID, IDS.applicationAgent, "helper");
  const squad = source(LOCAL_PACKAGE_ID, appTeamId, "squad");
  services = createDiskDefinitionServices({
    getAgentsDir: () => path.join(data, "agents"),
    getAgentTeamsDir: () => path.join(data, "agent-teams"),
    getAgentOrgsDir: () => path.join(data, "agent-orgs"),
  }, {
    listApplicationOwnedAgentSources: async () => [helper],
    getApplicationOwnedAgentSourceById: async (id: string) => (id === helper.definitionId ? helper : null),
    listApplicationOwnedTeamSources: async () => [squad],
    getApplicationOwnedTeamSourceById: async (id: string) => (id === squad.definitionId ? squad : null),
  } as unknown as Partial<ApplicationBundleService>);
  folders = new AgentSemanticMemory({ memoryDir: path.join(root, "memory") });
  owners = new MemoryOwners(folders, () => services.agents);
});

afterEach(async () => {
  services.close();
  vi.restoreAllMocks();
  await fs.rm(root, { recursive: true, force: true });
});

const platformHome = () => memoryHomesOf(path.join(root, "memory")).platform;
const ownerOfAgent = (definitionId: string) => owners.ownerOf(platformHome(), folders.folderOf(definitionId));

describe("MemoryOwners", () => {
  it("names everyone for the global folder", async () => {
    expect(await owners.ownerOf(platformHome(), folders.globalFolder())).toBe(EVERYONE);
  });

  it("names every kind of agent, with the team or org it belongs to", async () => {
    expect(await ownerOfAgent(IDS.standalone)).toBe("Article Writer");
    expect(await ownerOfAgent(IDS.teamAgent)).toBe("Editor (Content Team)");
    // The list of definitions leaves an Org's direct agent out: it is found by its ID.
    expect(await ownerOfAgent(IDS.orgAgent)).toBe("Planner (Northstar)");
    expect((await services.agents.getAgentDefinitionsWithTeamLocal()).map((each) => each.id)).not.toContain(IDS.orgAgent);
    expect(await ownerOfAgent(IDS.orgTeamAgent)).toBe("Scout (Outreach)");
    expect(await ownerOfAgent(IDS.applicationAgent)).toBe("Helper");
    expect(await ownerOfAgent(IDS.applicationTeamAgent)).toBe("Worker (Lead Radar)");
  });

  it("finds an application team agent, whose shortened folder name says no ID, through the list", async () => {
    const folder = folders.folderOf(IDS.applicationTeamAgent);
    expect(folders.definitionIdOf(folder)).toBeNull();
    const listed = vi.spyOn(services.agents, "getAgentDefinitionsWithTeamLocal");
    const byId = vi.spyOn(services.agents, "getAgentDefinitionById");

    expect(await owners.ownerOf(platformHome(), folder)).toBe("Worker (Lead Radar)");
    expect(listed).toHaveBeenCalledTimes(1);
    expect(byId).not.toHaveBeenCalled();
    // Every other folder is read back to its ID: the list is not asked for it.
    await ownerOfAgent(IDS.standalone);
    expect(listed).toHaveBeenCalledTimes(1);
  });

  it("gives the definition ID of an agent that is gone, and a folder's own name when it says no ID", async () => {
    expect(await ownerOfAgent("removed-agent")).toBe("removed-agent");
    expect(await ownerOfAgent(buildTeamLocalAgentDefinitionId("gone-team", "writer"))).toBe(buildTeamLocalAgentDefinitionId("gone-team", "writer"));
    const unlisted = folders.folderOf(`gone-${"long".repeat(100)}`);
    expect(await owners.ownerOf(platformHome(), unlisted)).toBe(path.basename(unlisted));
    // A folder no rule of ours made.
    expect(await owners.ownerOf(platformHome(), path.join(path.dirname(unlisted), "100%"))).toBe("100%");
  });

  it("logs a definition that cannot be read, with its ID and the reason, and gives the ID", async () => {
    await write(path.join(root, "app-package", "applications", APP_ID, "agents", "helper", "agent-config.json"), "{ not json");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    expect(await ownerOfAgent(IDS.applicationAgent)).toBe(IDS.applicationAgent);
    expect(warn).toHaveBeenCalledWith("MEMORY_OWNER_DEFINITION_UNREADABLE", { definitionId: IDS.applicationAgent, reason: expect.any(String) });
  });
});
