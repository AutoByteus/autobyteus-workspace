import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { AgentOrgDefinition, AgentOrgDefinitionUpdate } from "../../../src/agent-org-definition/domain/agent-org-definition.js";
import { AgentTeamDefinition, AgentTeamDefinitionUpdate, TeamMember } from "../../../src/agent-team-definition/domain/agent-team-definition.js";
import { createDiskDefinitionServices } from "../../helpers/agent-package-definitions-test-support.js";

/** autobyteus-158: a refused save of an AgentOrg or Team leaves no folder behind and names the file that is broken. */
const cleanups: Array<() => Promise<void> | void> = [];
afterEach(async () => { for (const cleanup of cleanups.splice(0).reverse()) await cleanup(); });

const setup = async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "refused-saves-"));
  cleanups.push(() => fs.rm(root, { recursive: true, force: true }));
  const services = createDiskDefinitionServices({
    getAgentsDir: () => path.join(root, "agents"), getAgentTeamsDir: () => path.join(root, "agent-teams"), getAgentOrgsDir: () => path.join(root, "agent-orgs"),
  });
  cleanups.push(() => services.close());
  const agentDir = path.join(root, "agents", "worker");
  await fs.mkdir(agentDir, { recursive: true });
  await fs.writeFile(path.join(agentDir, "agent.md"), "---\nname: worker\ndescription: Works\ncategory: testing\nrole: Worker\n---\n\nWork.\n");
  await fs.writeFile(path.join(agentDir, "agent-config.json"), JSON.stringify({ toolNames: [], skillNames: [], defaultLaunchConfig: null }));
  return { root, ...services };
};
const org = (name: string) => new AgentOrgDefinition({ name, description: "d", instructions: "Run.", members: [], handoffs: [] });
const team = (name: string) => new AgentTeamDefinition({
  name, description: "d", instructions: "Run.", nodes: [new TeamMember({ memberName: "lead", ref: "worker", refScope: "shared" })],
  coordinatorMemberName: "lead", handoffs: [],
});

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
    const before = await fs.readFile(path.join(f.dir, "kept", f.files[0]), "utf8");
    await expect(f.update("kept", created.revision!, { name: "  " })).rejects.toThrow(/name/);
    expect(await fs.readdir(f.dir)).toEqual(["kept"]);
    expect(await fs.readFile(path.join(f.dir, "kept", f.files[0]), "utf8")).toBe(before);
  });

  it.each([0, 1] as const)("names the broken file and why, and overwrites nothing (file %i)", async (index) => {
    const f = await open();
    const created = await f.create("Kept");
    const broken = path.join(f.dir, "kept", f.files[index]);
    await fs.writeFile(broken, "{ broken");
    const error = await f.update("kept", created.revision!, { description: "Edited" }).catch((cause) => cause as Error & { code?: string });
    expect(error).toMatchObject({ code: "DEFINITION_CONTRACT_INVALID" });
    expect((error as Error).message).toContain(broken);
    expect(await fs.readFile(broken, "utf8")).toBe("{ broken");
  });

  it("still reports a conflict when the files changed and can be read", async () => {
    const f = await open();
    const created = await f.create("Kept");
    const md = path.join(f.dir, "kept", f.files[0]);
    await fs.writeFile(md, (await fs.readFile(md, "utf8")).replace("description: d", "description: elsewhere"));
    await expect(f.update("kept", created.revision!, { description: "Edited" })).rejects.toMatchObject({ code: "DEFINITION_REVISION_CONFLICT" });
  });
});
