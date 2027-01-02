// Reproduction (autobyteus-7): a skill link left from the old package location blocks the start with the new one.
// Run: copy to autobyteus-server-ts/tests/unit/agent-execution/backends/shared/skills/ and
//   pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-execution/backends/shared/skills/reproduction.test.ts --no-watch
// Before the fix both tests pass: they assert today's failure. Use trial.patch's tests as the target.
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { WorkspaceSkillMaterializer } from "../../../../../../src/agent-execution/backends/shared/workspace-skill-materializer.js";
import { Skill } from "../../../../../../src/skills/domain/models.js";
import { processFileShares } from "../../../../../../src/file-shares/file-shares.js";

const setup = async () => {
  const base = await fs.mkdtemp(path.join(os.tmpdir(), "a7-"));
  const workspace = path.join(base, "workspace");
  const skill = async (root: string) => {
    const rootPath = path.join(base, root, "skills", "alpha");
    await fs.mkdir(rootPath, { recursive: true });
    await fs.writeFile(path.join(rootPath, "SKILL.md"), "---\nname: alpha\n---\n");
    return new Skill({ name: "alpha", description: "", content: "", rootPath, fileCount: 1 });
  };
  const process = () => new WorkspaceSkillMaterializer({ runtimeLabel: "Test", workspaceSkillsRootSegments: [".test", "skills"] },
    { fileShares: processFileShares, logger: { warn: vi.fn() } });
  const start = (materializer: WorkspaceSkillMaterializer, source: Skill) => materializer.materializeConfiguredWorkspaceSkills({
    runId: "run", workingDirectory: workspace, requests: [{ kind: "expose-resolved", skill: source }], workspaceCollisionPolicy: "fail" });
  return { local: await skill("local-package"), github: await skill("github/owner__package"), process, start };
};

it("case 1: AutoByteus ended without releasing the link; the next start from the new location is refused", async () => {
  const t = await setup();
  await t.start(t.process(), t.local); // never released, and a new process knows nothing of it
  await expect(t.start(t.process(), t.github)).rejects.toThrow(/already points to live target/);
});

it("case 2: an agent still runs with the old copy; the start from the new location is refused", async () => {
  const t = await setup();
  const running = t.process();
  await t.start(running, t.local);
  await expect(t.start(running, t.github)).rejects.toThrow(/is being materialized from/);
});
