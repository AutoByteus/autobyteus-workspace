// Architecture review ARCH-REV-001 (autobyteus-7): what the trial's rules do in two cases the trial did not test.
// Run: git apply evidence/trial.patch in a scratch copy of the base, copy this file beside the trial test, and
//   pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-execution/backends/shared/skills/architecture-review-probe.test.ts --no-watch
// Both tests pass: they assert the trial's wrong result. The fixed design turns each marked line around.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { WorkspaceSkillMaterializer } from "../../../../../../src/agent-execution/backends/shared/workspace-skill-materializer.js";
import { RunWorkspaceSkills } from "../../../../../../src/agent-execution/backends/shared/run-workspace-skills.js";
import { OldWorkspaceSkillLinks } from "../../../../../../src/agent-execution/backends/shared/old-workspace-skill-links.js";
import type { WorkspaceCollisionPolicy } from "../../../../../../src/agent-execution/backends/shared/workspace-skill-collision-policy.js";
import { Skill } from "../../../../../../src/skills/domain/models.js";
import { processFileShares } from "../../../../../../src/file-shares/file-shares.js";

const setup = async () => {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "a7-review-")));
  const workspace = path.join(base, "workspace");
  const entry = path.join(workspace, ".test", "skills", "alpha");
  await fs.mkdir(path.dirname(entry), { recursive: true });
  const skill = async (root: string) => {
    const rootPath = path.join(root, "agents", "x", "skills", "alpha");
    await fs.mkdir(rootPath, { recursive: true });
    await fs.writeFile(path.join(rootPath, "SKILL.md"), "---\nname: alpha\n---\n");
    return new Skill({ name: "alpha", description: "", content: "", rootPath, fileCount: 1 });
  };
  const materializer = new WorkspaceSkillMaterializer({ runtimeLabel: "Test", workspaceSkillsRootSegments: [".test", "skills"] },
    { fileShares: processFileShares, logger: { warn: vi.fn() } });
  const oldLinks = new OldWorkspaceSkillLinks();
  const start = (runId: string, source: Skill, workspaceCollisionPolicy: WorkspaceCollisionPolicy) =>
    new RunWorkspaceSkills({ runId, runKind: "general" as never, materializer, skillService: {} as never, planRequests: vi.fn(), oldLinks })
      .acquire({ workingDirectory: workspace, requests: [{ kind: "expose-resolved", skill: source }], workspaceCollisionPolicy,
        assertPreparing: () => undefined, agentName: `Agent ${runId}` });
  return { base, workspace, entry, skill, oldLinks, start, github: await skill(path.join(base, "github")) };
};
const isThere = (target: string) => fs.lstat(target).then(() => true, () => false);

it("AR-001: the project's own relative link is called an old location, and the button removes it", async () => {
  const t = await setup();
  const own = await t.skill(path.join(t.workspace, "own"));
  await fs.symlink(path.relative(path.dirname(t.entry), own.rootPath), t.entry);
  await expect(t.start("new", t.github, "fail")).rejects.toMatchObject({ code: "OLD_SKILL_LINKS" }); // must be today's refusal
  expect(t.oldLinks.replace("new")).toBe(1); // must be 0
  expect(await isThere(t.entry)).toBe(false); // must be true
});

it("AR-002: an ALL_INSTALLED agent reads the old copy through the link, and the button takes the link from it", async () => {
  const t = await setup();
  const old = await t.skill(path.join(t.base, "local"));
  await fs.symlink(old.rootPath, t.entry, "dir");
  await t.start("assistant", t.github, "prefer_workspace"); // keeps running
  expect(await fs.realpath(t.entry)).toBe(old.rootPath); // it works with the old copy
  await expect(t.start("new", t.github, "fail")).rejects.toMatchObject({ code: "OLD_SKILL_LINKS" }); // must name Agent assistant
  expect(t.oldLinks.replace("new")).toBe(1); // must refuse
  expect(await isThere(t.entry)).toBe(false); // must be true
});
