/** The skills an agent gets from its ticked extensions, beside its own; they are in no installed-skill list. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentDefinition } from "../../../../src/agent-definition/domain/models.js";
import { EXTENSION_AGENT_KITS_NOT_SET, NO_EXTENSION_AGENT_KITS } from "../../../../src/extensions/agent-kits/extension-agent-kits.js";
import { setProcessExtensionAgentKits } from "../../../../src/extensions/agent-kits/extension-agent-kits-process-binding.js";
import { SkillService } from "../../../../src/skills/services/skill-service.js";
import { loadedExtensionAgentKits } from "../../../fixtures/loaded-extension-agent-kits.js";

let root: string;
let skillsDir: string;
let service: SkillService;
/** The skill folders of each extension, as its Agent Kit names them. */
let kitFolders: Record<string, string[]>;

const writeSkill = (dir: string, name: string, description = `The ${name} skill.`): string => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "SKILL.md"), `---\nname: ${name}\ndescription: ${description}\n---\n\nUse ${name}.\n`, "utf-8");
  return dir;
};
const installed = (name: string) => writeSkill(path.join(skillsDir, name), name);
const extensionSkill = (extensionId: string, folder: string, name = folder) => {
  const dir = writeSkill(path.join(root, "extensions", extensionId, "package", "skills", folder), name, `From ${extensionId}.`);
  (kitFolders[extensionId] ??= []).push(dir);
  return dir;
};
const agent = (overrides: Partial<ConstructorParameters<typeof AgentDefinition>[0]> = {}) => new AgentDefinition({
  id: "writer", name: "Writer", description: "d", instructions: "i", skillNames: ["own_skill"], extensionIds: ["probe"], ...overrides,
});
const names = (definition: AgentDefinition) => service.resolveConfiguredSkillsForAgent(definition, "general").map((skill) => skill.name);

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), "autobyteus-extension-skills-"));
  skillsDir = path.join(root, "skills");
  fs.mkdirSync(skillsDir, { recursive: true });
  kitFolders = {};
  service = new SkillService({ config: {
    getSkillsDir: () => skillsDir, getAdditionalSkillsDirs: () => [], getAdditionalAgentPackageRoots: () => [],
    getAppDataDir: () => root, getAgentOrgsDir: () => path.join(root, "agent-orgs"), get: (_key: string, value = "") => value,
  } });
  setProcessExtensionAgentKits({
    ...NO_EXTENSION_AGENT_KITS,
    skillFoldersFor: (ids) => ids.flatMap((extensionId) =>
      (kitFolders[extensionId] ?? []).map((folder) => ({ extensionId, name: path.basename(folder), path: folder }))),
  });
});

afterEach(() => {
  setProcessExtensionAgentKits(null);
  vi.restoreAllMocks();
  fs.rmSync(root, { recursive: true, force: true });
});

describe("SkillService and a ticked extension's skills", () => {
  it("adds them after the agent's own, read-only, and lists none of them as installed", () => {
    installed("own_skill");
    const folder = extensionSkill("probe", "probe-skill");

    const bindings = service.resolveConfiguredSkillsForAgent(agent(), "general");

    expect(bindings.map((skill) => [skill.name, skill.description])).toEqual([["own_skill", "The own_skill skill."], ["probe-skill", "From probe."]]);
    expect(bindings[1]).toMatchObject({ rootPath: folder, isReadonly: true });
    expect(service.resolveExtensionSkillsForAgent(agent(), "general").map((skill) => skill.name)).toEqual(["probe-skill"]);
    expect(service.listSkills().map((skill) => skill.name)).toEqual(["own_skill"]);
    expect(service.getSkill("probe-skill")).toBeNull();
  });

  it("gives an agent with all installed skills an extension's skill only when the extension is ticked for it", () => {
    installed("own_skill");
    extensionSkill("probe", "probe-skill");

    expect(names(agent({ skillScope: "ALL_INSTALLED" }))).toEqual(["own_skill", "probe-skill"]);
    expect(names(agent({ skillScope: "ALL_INSTALLED", extensionIds: [] }))).toEqual(["own_skill"]);
    expect(names(agent({ extensionIds: ["another"] }))).toEqual(["own_skill"]);
  });

  it("gives a name to the agent's own skill first, then to the extension ticked earlier, and logs the one left out", () => {
    installed("own_skill");
    installed("shared");
    extensionSkill("probe", "shared");
    const first = extensionSkill("first", "guide");
    extensionSkill("second", "guide");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    const skills = service.resolveConfiguredSkillsForAgent(agent({ skillNames: ["own_skill", "shared"], extensionIds: ["probe", "first", "second"] }), "general");

    expect(skills.map((skill) => skill.name)).toEqual(["own_skill", "shared", "guide"]);
    expect(skills[2]?.rootPath).toBe(first);
    expect(warn.mock.calls.map(([line]) => line)).toEqual(expect.arrayContaining([
      "Skill 'shared' of extension probe is left out: a skill of the agent's own has that name.",
      "Skill 'guide' of extension second is left out: extension first has that name.",
    ]));
  });

  it("answers a configured name that no installed skill has with the extension's skill of that name", () => {
    extensionSkill("probe", "own_skill");

    const bindings = service.resolveConfiguredSkillBindingsForAgent(agent(), "general");

    expect(bindings).toEqual([{ kind: "resolved", skill: expect.objectContaining({ name: "own_skill", description: "From probe." }) }]);
    expect(service.hasEffectiveSkills(agent(), "general")).toBe(true);
  });

  it("leaves out a skill whose SKILL.md names another skill than its folder, or cannot be read", () => {
    extensionSkill("probe", "renamed", "something-else");
    const gone = extensionSkill("probe", "gone");
    fs.rmSync(gone, { recursive: true, force: true });
    extensionSkill("probe", "good");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);

    expect(names(agent({ skillNames: [] }))).toEqual(["good"]);

    expect(warn.mock.calls.map(([line]) => String(line))).toEqual(expect.arrayContaining([
      expect.stringContaining("Skill 'renamed' of extension probe"),
      expect.stringContaining("Skill 'gone' of extension probe"),
    ]));
  });

  it("says an agent has skills when only a ticked extension gives them", () => {
    expect(service.hasEffectiveSkills(agent({ skillNames: [] }), "general")).toBe(false);
    extensionSkill("probe", "probe-skill");
    expect(service.hasEffectiveSkills(agent({ skillNames: [] }), "general")).toBe(true);
  });

  it("gives an application's run only the skills of an extension that serves applications", async () => {
    installed("own_skill");
    const probe = extensionSkill("probe", "probe-skill");
    const engine = extensionSkill("computer-engine", "engine-skill");
    setProcessExtensionAgentKits(await loadedExtensionAgentKits([
      { id: "probe", tools: [], skills: [probe] },
      { id: "computer-engine", tools: [], skills: [engine], provides: "computer-engine" },
    ]));
    const definition = agent({ extensionIds: ["probe", "computer-engine"] });
    const inApplication = (of: AgentDefinition) => service.resolveConfiguredSkillsForAgent(of, "application").map((skill) => skill.name);

    expect(names(definition)).toEqual(["own_skill", "probe-skill", "engine-skill"]);
    expect(inApplication(definition)).toEqual(["own_skill", "engine-skill"]);
    expect(service.resolveExtensionSkillsForAgent(definition, "application").map((skill) => skill.name)).toEqual(["engine-skill"]);
    expect(service.resolveConfiguredSkillBindingsForAgent(definition, "application").map((binding) => binding.kind === "resolved" && binding.skill.name))
      .toEqual(["own_skill", "engine-skill"]);
    const onlyProbe = agent({ skillNames: [] });
    expect([service.hasEffectiveSkills(onlyProbe, "general"), service.hasEffectiveSkills(onlyProbe, "application")]).toEqual([true, false]);
  });

  it("asks nothing for an agent without ticks, and fails for one with ticks before the kits are set", () => {
    installed("own_skill");
    setProcessExtensionAgentKits(null);

    expect(names(agent({ extensionIds: [] }))).toEqual(["own_skill"]);
    expect(() => names(agent())).toThrow(EXTENSION_AGENT_KITS_NOT_SET);
  });
});
