import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AgentOrgDefinition, AgentOrgDefinitionUpdate } from "../../../src/agent-org-definition/domain/agent-org-definition.js";
import { FileAgentOrgDefinitionProvider } from "../../../src/agent-org-definition/providers/file-agent-org-definition-provider.js";
import { AgentOrgDefinitionService } from "../../../src/agent-org-definition/services/agent-org-definition-service.js";
import { AgentTeamDefinition, AgentTeamDefinitionUpdate, TeamMember } from "../../../src/agent-team-definition/domain/agent-team-definition.js";
import type { ApplicationBundleService } from "../../../src/application-bundles/services/application-bundle-service.js";
import { createBundleBackedDefinitionServices } from "../../../src/application-platform/definitions/create-bundle-backed-definition-services.js";
import type { AppConfig } from "../../../src/config/app-config.js";
import type { DefaultLaunchConfig } from "../../../src/launch-preferences/default-launch-config.js";
import { createDiskDefinitionServices } from "../../helpers/agent-package-definitions-test-support.js";

/** autobyteus-158: a refused save of an AgentOrg or Team leaves no folder behind and names the file that is broken. */
const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => { for (const cleanup of cleanups.splice(0).reverse()) await cleanup(); });

const writeFile = async (file: string, text: string) => {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, text);
};
/** A temporary folder with the shared Agent every Team here has as its member. */
const temporaryRoot = async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "refused-saves-"));
  cleanups.push(() => fs.rm(root, { recursive: true, force: true }));
  await writeFile(path.join(root, "agents", "worker", "agent.md"), "---\nname: worker\ndescription: Works\ncategory: testing\nrole: Worker\n---\n\nWork.\n");
  await writeFile(path.join(root, "agents", "worker", "agent-config.json"), JSON.stringify({ toolNames: [], skillNames: [], defaultLaunchConfig: null }));
  return root;
};
const setup = async () => {
  const root = await temporaryRoot();
  const services = createDiskDefinitionServices({
    getAgentsDir: () => path.join(root, "agents"), getAgentTeamsDir: () => path.join(root, "agent-teams"), getAgentOrgsDir: () => path.join(root, "agent-orgs"),
  });
  cleanups.push(() => services.close());
  return { root, ...services };
};
const org = (name: string) => new AgentOrgDefinition({ name, description: "d", instructions: "Run.", members: [], handoffs: [] });
const team = (name: string) => new AgentTeamDefinition({
  name, description: "d", instructions: "Run.", nodes: [new TeamMember({ memberName: "lead", ref: "worker", refScope: "shared" })],
  coordinatorMemberName: "lead", handoffs: [],
});
const DAMAGE = { broken: (file: string) => fs.writeFile(file, "{ broken"), missing: (file: string) => fs.rm(file) };
const contentsOf = (files: readonly string[]) => Promise.all(files.map((file) => fs.readFile(file, "utf8").catch(() => null)));

describe.each(["org", "team"] as const)("a refused %s save", (kind) => {
  const open = async () => {
    const f = await setup();
    const dir = path.join(f.root, kind === "org" ? "agent-orgs" : "agent-teams");
    const files = [`${kind}.md`, `${kind}-config.json`] as const;
    return {
      dir, files,
      create: async (name: string) => (kind === "org" ? f.orgs.createDefinition(org(name)) : f.teams.createDefinition(team(name))),
      update: async (id: string, expectedRevision: string, change: { name?: string; description?: string }) => (kind === "org"
        ? f.orgs.updateDefinition(id, new AgentOrgDefinitionUpdate({ ...change, expectedRevision }))
        : f.teams.updateDefinition(id, new AgentTeamDefinitionUpdate({ ...change, expectedRevision }))),
      /** Why the app says the definition cannot be read (the badge on its card). */
      shownIssues: async (id: string) => (kind === "org" ? f.orgs.getFolderLoadIssues(id) : f.teams.getFolderLoadIssues(id)),
    };
  };

  it("leaves no folder for a new definition with a blank name", async () => {
    const f = await open();
    await expect(f.create("  ")).rejects.toThrow(/name/);
    expect(await fs.readdir(f.dir).catch(() => [])).toEqual([]);
  });

  it("leaves only the saved folder, unchanged, for an edit to a blank name", async () => {
    const f = await open();
    const created = await f.create("Kept");
    const files = f.files.map((file) => path.join(f.dir, "kept", file));
    const before = await contentsOf(files);
    await expect(f.update("kept", created.revision!, { name: "  " })).rejects.toThrow(/name/);
    expect(await fs.readdir(f.dir)).toEqual(["kept"]);
    expect(await contentsOf(files)).toEqual(before);
  });

  it.each([["broken", 0], ["broken", 1], ["missing", 0], ["missing", 1]] as const)(
    "names the file that is %s and why, and overwrites nothing (file %i)",
    async (damage, index) => {
      const f = await open();
      const created = await f.create("Kept");
      const files = f.files.map((file) => path.join(f.dir, "kept", file));
      await DAMAGE[damage](files[index]!);
      const before = await contentsOf(files);
      const error = await f.update("kept", created.revision!, { description: "Edited" }).catch((cause) => cause as Error & { code?: string });
      const [shown] = await f.shownIssues("kept");
      expect(shown?.issue.definitionPath).toBe(files[index]);
      expect(error).toMatchObject({ code: "DEFINITION_CONTRACT_INVALID" });
      expect((error as Error).message).toContain(`${files[index]}: ${shown!.issue.reason}`);
      expect(await contentsOf(files)).toEqual(before);
      expect(await fs.readdir(f.dir)).toEqual(["kept"]);
    },
  );

  it("still reports a conflict when the files changed and can be read", async () => {
    const f = await open();
    const created = await f.create("Kept");
    const md = path.join(f.dir, "kept", f.files[0]);
    await fs.writeFile(md, (await fs.readFile(md, "utf8")).replace("description: d", "description: elsewhere"));
    await expect(f.update("kept", created.revision!, { description: "Edited" })).rejects.toMatchObject({ code: "DEFINITION_REVISION_CONFLICT" });
  });
});

describe.each(["org", "team"] as const)("a save of a package %s whose file is broken", (kind) => {
  const open = async () => {
    const root = await temporaryRoot();
    const dir = path.join(root, "package", kind === "org" ? "agent-orgs" : "agent-teams", "shipped");
    const md = path.join(dir, `${kind}.md`);
    await writeFile(md, "---\nname: Shipped\ndescription: d\n---\n\nRun.\n");
    await writeFile(path.join(dir, `${kind}-config.json`), JSON.stringify({
      ...(kind === "org" ? { members: [] } : { coordinatorMemberName: "lead", members: [{ memberName: "lead", ref: "worker", refScope: "shared" }] }),
      handoffs: [], avatarUrl: null, defaultLaunchConfig: null,
    }));
    const config = {
      getAppDataDir: () => path.join(root, "data"),
      getAgentsDir: () => path.join(root, "agents"),
      getAgentMdPath: (id: string) => path.join(root, "agents", id, "agent.md"),
      getAgentConfigPath: (id: string) => path.join(root, "agents", id, "agent-config.json"),
      getAgentTeamsDir: () => path.join(root, "agent-teams"),
      getAgentOrgsDir: () => path.join(root, "agent-orgs"),
      getAdditionalAgentPackageRoots: () => [path.join(root, "package")],
      getRegisteredAgentPackageRoots: () => [path.join(root, "package")],
    } as unknown as AppConfig;
    const bundleService = {
      listApplicationOwnedAgentSources: async () => [], listApplicationOwnedTeamSources: async () => [],
      getApplicationOwnedAgentSourceById: async () => null, getApplicationOwnedTeamSourceById: async () => null,
    } as unknown as ApplicationBundleService;
    const services = createBundleBackedDefinitionServices({ appConfig: config, bundleService });
    cleanups.push(() => services.packageDefinitions.reloader.close());
    const orgs = new AgentOrgDefinitionService(new FileAgentOrgDefinitionProvider(config), services.agentDefinitionService,
      services.agentTeamDefinitionService, services.packageDefinitions, services.personalSettings);
    const teams = services.agentTeamDefinitionService;
    return {
      md,
      read: async () => (kind === "org" ? orgs.getDefinitionById("shipped") : teams.getDefinitionById("shipped")),
      update: async (expectedRevision: string, change: { description?: string; defaultLaunchConfig?: DefaultLaunchConfig }) => (kind === "org"
        ? orgs.updateDefinition("shipped", new AgentOrgDefinitionUpdate({ ...change, expectedRevision }))
        : teams.updateDefinition("shipped", new AgentTeamDefinitionUpdate({ ...change, expectedRevision }))),
    };
  };

  it("keeps a runtime and model change as a personal setting, and refuses an edit of its files by naming the broken one", async () => {
    const f = await open();
    const revision = (await f.read())!.revision!;
    await fs.writeFile(f.md, "{ broken");
    const launch = { runtimeKind: "codex_app_server", llmModelIdentifier: "gpt-5.5", llmConfig: null };
    expect((await f.update(revision, { defaultLaunchConfig: launch })).defaultLaunchConfig).toMatchObject(launch);
    await expect(f.update(revision, { description: "Edited" })).rejects.toMatchObject({
      code: "DEFINITION_CONTRACT_INVALID", message: expect.stringContaining(f.md),
    });
    expect(await fs.readFile(f.md, "utf8")).toBe("{ broken");
  });
});
