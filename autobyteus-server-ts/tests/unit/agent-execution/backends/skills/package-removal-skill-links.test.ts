import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CODEX_WORKSPACE_SKILL_MATERIALIZATION_PROFILE } from "../../../../../src/agent-execution/backends/codex/codex-workspace-skill-materializer.js";
import { removePackageSkillLinks } from "../../../../../src/agent-execution/backends/package-removal/package-skill-links.js";
import { getOldWorkspaceSkillLinks } from "../../../../../src/agent-execution/backends/shared/old-workspace-skill-links.js";
import {
  planExposedWorkspaceSkillRequests,
  RunWorkspaceSkills,
} from "../../../../../src/agent-execution/backends/shared/run-workspace-skills.js";
import { WorkspaceSkillMaterializer } from "../../../../../src/agent-execution/backends/shared/workspace-skill-materializer.js";
import { appConfigProvider } from "../../../../../src/config/app-config-provider.js";
import { processFileShares } from "../../../../../src/file-shares/file-shares.js";
import { Skill } from "../../../../../src/skills/domain/models.js";
import { getWorkspaceManager } from "../../../../../src/workspaces/workspace-manager.js";

const RUNTIME_FOLDERS = [".claude", ".codex", ".grok", ".dsh"] as const;

let base: string;
let packageRoot: string;
let workspace: string;
let temporaryWorkspace: string;
let sharedWorkspace: string;
let registered: string[];
const runs: RunWorkspaceSkills[] = [];

const writeSkill = async (name: string): Promise<Skill> => {
  const rootPath = path.join(packageRoot, "agents", `${name}-agent`, "skills", name);
  await fs.mkdir(rootPath, { recursive: true });
  await fs.writeFile(path.join(rootPath, "SKILL.md"), `---\nname: ${name}\ndescription: ${name}\n---\n${name}\n`);
  return new Skill({ name, description: name, content: name, rootPath, fileCount: 1 });
};

beforeEach(async () => {
  base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "package-removal links-")));
  packageRoot = path.join(base, "package");
  workspace = path.join(base, "workspace");
  temporaryWorkspace = path.join(base, "temp_workspace");
  sharedWorkspace = path.join(base, "shared");
  for (const folder of [workspace, temporaryWorkspace, sharedWorkspace]) await fs.mkdir(folder);
  registered = [workspace, path.join(base, "deleted-workspace"), sharedWorkspace];
  vi.spyOn(getWorkspaceManager(), "listRegisteredWorkspaceRootPaths").mockImplementation(async () => registered);
  vi.spyOn(appConfigProvider.config, "getTempWorkspaceDir").mockReturnValue(temporaryWorkspace);
  vi.spyOn(processFileShares(), "shareOf").mockImplementation(async (folder) => folder === sharedWorkspace
    ? { sharedFolder: { nodeId: "node", name: "shared" }, inside: "", sharedPath: sharedWorkspace }
    : null);
});

afterEach(async () => {
  for (const run of runs.splice(0)) await run.release();
  vi.restoreAllMocks();
  await fs.rm(base, { recursive: true, force: true });
});

const entry = (folder: string, runtime: string, name: string) => path.join(folder, runtime, "skills", name);
const link = async (at: string, target: string) => {
  await fs.mkdir(path.dirname(at), { recursive: true });
  await fs.symlink(target, at, "dir");
};
const stands = (target: string) => fs.lstat(target).then(() => true, () => false);

/** A running Codex run that holds, or found by itself, the package's skill in a workspace. */
const running = async (folder: string, skill: Skill, kind: "expose-resolved" | "reconcile-discoverable") => {
  const run = new RunWorkspaceSkills({
    runId: `run-${runs.length}-${path.basename(base)}`,
    runKind: "general",
    materializer: new WorkspaceSkillMaterializer(CODEX_WORKSPACE_SKILL_MATERIALIZATION_PROFILE,
      { fileShares: processFileShares, logger: { warn: vi.fn() } }),
    skillService: { resolveConfiguredSkillBindingsForAgent: () => [], resolveSkillScope: () => "CONFIGURED" },
    planRequests: planExposedWorkspaceSkillRequests,
    oldLinks: getOldWorkspaceSkillLinks(),
  });
  runs.push(run);
  await run.acquire({
    workingDirectory: folder,
    requests: [{ kind, skill }],
    workspaceCollisionPolicy: "fail",
    assertPreparing: () => undefined,
    agentName: "Codex agent",
  });
  return run;
};

describe("removing a package removes the unused links to its skills", () => {
  it("takes every runtime's link from the saved and the temporary workspaces, and leaves the package's files", async () => {
    const alpha = await writeSkill("alpha");
    const beta = await writeSkill("beta");
    const linked: string[] = [];
    for (const folder of [workspace, temporaryWorkspace]) {
      for (const runtime of RUNTIME_FOLDERS) {
        for (const skill of [alpha, beta]) {
          await link(entry(folder, runtime, skill.name), skill.rootPath);
          linked.push(entry(folder, runtime, skill.name));
        }
      }
    }

    await removePackageSkillLinks(packageRoot);

    expect(await Promise.all(linked.map(stands))).toEqual(linked.map(() => false));
    expect(await stands(path.join(alpha.rootPath, "SKILL.md"))).toBe(true);
    expect(await stands(path.join(beta.rootPath, "SKILL.md"))).toBe(true);
  });

  it("leaves files, folders, relative links, other names and targets, and a shared folder's workspace", async () => {
    const alpha = await writeSkill("alpha");
    const beta = await writeSkill("beta");
    const elsewhere = path.join(base, "elsewhere");
    await fs.mkdir(elsewhere);
    const folder = entry(workspace, ".claude", "alpha");
    await fs.mkdir(folder, { recursive: true });
    const file = entry(workspace, ".claude", "beta");
    await fs.writeFile(file, "mine");
    const relative = entry(workspace, ".codex", "alpha");
    await fs.mkdir(path.dirname(relative), { recursive: true });
    await fs.symlink(path.relative(path.dirname(relative), alpha.rootPath), relative, "dir");
    const otherName = entry(workspace, ".grok", "my-alpha");
    await link(otherName, alpha.rootPath);
    const otherTarget = entry(workspace, ".dsh", "alpha");
    await link(otherTarget, elsewhere);
    const otherSkillsTarget = entry(workspace, ".grok", "alpha");
    await link(otherSkillsTarget, beta.rootPath);
    const shared = entry(sharedWorkspace, ".claude", "alpha");
    await link(shared, alpha.rootPath);
    const plain = entry(workspace, ".codex", "beta");
    await link(plain, beta.rootPath);

    await removePackageSkillLinks(packageRoot);

    const kept = [folder, file, relative, otherName, otherTarget, otherSkillsTarget, shared];
    expect(await Promise.all(kept.map(stands))).toEqual(kept.map(() => true));
    expect(await stands(plain)).toBe(false);
  });

  it("leaves a link a running agent holds or found by itself, and takes it once that agent stopped", async () => {
    const alpha = await writeSkill("alpha");
    const holding = await running(workspace, alpha, "expose-resolved");
    const held = entry(workspace, ".codex", "alpha");
    const found = entry(temporaryWorkspace, ".codex", "alpha");
    await link(found, alpha.rootPath);
    const finding = await running(temporaryWorkspace, alpha, "reconcile-discoverable");

    await removePackageSkillLinks(packageRoot);
    expect([await stands(held), await stands(found)]).toEqual([true, true]);

    await finding.release();
    await removePackageSkillLinks(packageRoot);
    // The found copy has no holder, so its link was left by the run and goes now; the held one is still in use.
    expect([await stands(held), await stands(found)]).toEqual([true, false]);
    await holding.release();
    expect(await stands(held)).toBe(false);
  });

  it.skipIf(process.platform === "win32" || process.getuid?.() === 0)(
    "leaves a link that cannot be removed, says so, and removes the others",
    async () => {
      const alpha = await writeSkill("alpha");
      const stuck = entry(workspace, ".claude", "alpha");
      await link(stuck, alpha.rootPath);
      const other = entry(workspace, ".codex", "alpha");
      await link(other, alpha.rootPath);
      const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
      await fs.chmod(path.dirname(stuck), 0o500);
      try {
        await expect(removePackageSkillLinks(packageRoot)).resolves.toBeUndefined();
        expect([await stands(stuck), await stands(other)]).toEqual([true, false]);
        expect(warn).toHaveBeenCalledWith(expect.stringContaining(`Skill link '${stuck}' was not removed`));
      } finally {
        await fs.chmod(path.dirname(stuck), 0o700);
      }
    },
  );

  it("never fails the removal, and asks for no workspace when the package has no skill", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const list = vi.mocked(getWorkspaceManager().listRegisteredWorkspaceRootPaths);
    await fs.mkdir(packageRoot);
    await expect(removePackageSkillLinks(packageRoot)).resolves.toBeUndefined();
    expect(list).not.toHaveBeenCalled();

    await writeSkill("alpha");
    list.mockRejectedValue(new Error("workspace registry unreadable"));
    await expect(removePackageSkillLinks(packageRoot)).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("workspace registry unreadable"));
  });
});
