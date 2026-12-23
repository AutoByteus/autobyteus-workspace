import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WorkspaceCollisionPolicy } from "../../../../../../src/agent-execution/backends/shared/workspace-skill-collision-policy.js";
import { WorkspaceSkillMaterializer, type WorkspaceSkillReconciliationRequest } from "../../../../../../src/agent-execution/backends/shared/workspace-skill-materializer.js";
import { FileShares, type SharesCall } from "../../../../../../src/file-shares/file-shares.js";
import { Skill } from "../../../../../../src/skills/domain/models.js";

/**
 * autobyteus-834 (AC-017; DS-010, DS-012): skills of agents in a shared folder. The workspace's entry points to a link
 * in the skill links folder, the same text on every computer; each computer's link there leads to its own skill. The
 * shared path is a link to the folder, as on the computer that stores it.
 */
const roots: string[] = [];
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
  vi.restoreAllMocks();
});

const setup = async (options: { shared?: boolean } = {}) => {
  const base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "shared-skills-")));
  roots.push(base);
  const folder = path.join(base, "disk");
  const sharedPath = path.join(base, "volumes", "projects");
  const skillLinksDir = path.join(base, "volumes", ".skills");
  await fs.mkdir(folder, { recursive: true });
  await fs.mkdir(path.dirname(sharedPath), { recursive: true });
  await fs.symlink(folder, sharedPath);
  const answerWith = (shares: readonly object[]) => ({ skillLinksDir, shares });
  const share = { from: null, name: "projects", path: sharedPath, folder, state: "ok" };
  let answer = answerWith(options.shared === false ? [] : [share]);
  let call: () => SharesCall = () => ({ answer });
  const fileShares = new FileShares({ shares: async () => call(), ownNodeId: async () => "srv_desktop", dataDir: path.join(base, "data") });
  const tell = async (shares: readonly object[]) => { answer = answerWith(shares); await fileShares.changed(answer); };
  await fileShares.changed(answer);
  const materializer = new WorkspaceSkillMaterializer({ runtimeLabel: "Test", workspaceSkillsRootSegments: [".test", "skills"] },
    { fileShares: () => fileShares, logger: { warn: () => undefined }, resolveManagedSkill: (sourceId) => managed.get(sourceId) ?? null });
  const managed = new Map<string, Skill>();
  const skill = async (name = "review", directory = "skills", managedSource?: Readonly<{ sourceId: string; generation: string }>) => {
    const rootPath = path.join(base, directory, name);
    await fs.mkdir(rootPath, { recursive: true });
    await fs.writeFile(path.join(rootPath, "SKILL.md"), `# ${name} of ${directory}\n`);
    const made = new Skill({ name, description: name, content: `# ${name}`, rootPath, fileCount: 1 });
    if (managedSource) {
      made.managedSource = { ...managedSource };
      managed.set(managedSource.sourceId, made);
    }
    return made;
  };
  const run = async (workspace: string, requests: WorkspaceSkillReconciliationRequest[], policy: WorkspaceCollisionPolicy = "fail") =>
    (await materializer.materializeConfiguredWorkspaceSkills({ runId: "run", workingDirectory: workspace, requests, workspaceCollisionPolicy: policy })).materializedSkills;
  const expose = (value: Skill) => [{ kind: "expose-resolved" as const, skill: value }];
  const entry = (workspace: string, name = "review") => path.join(workspace, ".test", "skills", name);
  /** The link's name: from the entry's shared path, so that every computer and both paths give the same one. */
  const linkFor = (relative: string) =>
    path.join(skillLinksDir, createHash("sha256").update(path.join(sharedPath, relative)).digest("hex").slice(0, 32));
  const link = linkFor(path.join(".test", "skills", "review"));
  const textOf = (target: string) => fs.readlink(target).catch(() => null);
  return { base, folder, sharedPath, skillLinksDir, share, tell, materializer, skill, run, expose, entry, link, textOf,
    cleanup: materializer.cleanupMaterializedWorkspaceSkills.bind(materializer), off: () => { call = () => ({ unavailable: "off" }); } };
};

describe("a skill in a shared workspace", () => {
  it("links the entry to a link of this computer in the skill links folder; release removes that link and never the entry", async () => {
    const t = await setup();
    const review = await t.skill();
    const [held] = await t.run(t.sharedPath, t.expose(review));
    expect(await t.textOf(t.entry(t.sharedPath))).toBe(t.link);
    expect(await t.textOf(t.link)).toBe(review.rootPath);
    expect(await fs.readFile(path.join(t.entry(t.folder), "SKILL.md"), "utf8")).toBe("# review of skills\n");
    await t.cleanup([held!]);
    expect(await t.textOf(t.entry(t.sharedPath))).toBe(t.link);
    expect(await t.textOf(t.link)).toBeNull();
  });

  it("gives the same link by the real folder, and keeps it while either path holds the skill", async () => {
    const t = await setup();
    const review = await t.skill();
    const [byShared] = await t.run(t.sharedPath, t.expose(review));
    const [byFolder] = await t.run(t.folder, t.expose(review));
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
    await t.cleanup([byShared!]);
    expect(await t.textOf(t.link)).toBe(review.rootPath);
    await t.cleanup([byFolder!]);
    expect(await t.textOf(t.link)).toBeNull();
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
  });

  it("takes an entry another computer made, and replaces one that is broken here", async () => {
    const t = await setup();
    const review = await t.skill();
    await fs.mkdir(path.dirname(t.entry(t.folder)), { recursive: true });
    // Another computer's run made the entry: the same text, and no link for it here yet.
    await fs.symlink(t.link, t.entry(t.folder));
    const [held] = await t.run(t.folder, t.expose(review));
    expect(await t.textOf(t.link)).toBe(review.rootPath);
    await t.cleanup([held!]);
    // Another computer's ordinary link, left by a crash: its skill is not on this computer.
    await fs.rm(t.entry(t.folder));
    await fs.symlink("/Users/someone-else/skills/review", t.entry(t.folder));
    await t.run(t.folder, t.expose(review));
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
  });

  it("replaces this computer's ordinary link to the same skill, and leaves the project's own relative one", async () => {
    const t = await setup();
    const review = await t.skill();
    await fs.mkdir(path.dirname(t.entry(t.folder)), { recursive: true });
    await fs.symlink(review.rootPath, t.entry(t.folder));
    const [held] = await t.run(t.folder, t.expose(review));
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
    await t.cleanup([held!]);
    const own = await t.skill("review", "disk/project-skills");
    const relative = path.relative(path.dirname(t.entry(t.folder)), own.rootPath);
    await fs.rm(t.entry(t.folder));
    await fs.symlink(relative, t.entry(t.folder));
    expect(await t.run(t.folder, t.expose(own))).toEqual([]);
    expect(await t.textOf(t.entry(t.folder))).toBe(relative);
    expect(await t.textOf(t.link)).toBeNull();
  });

  it("keeps today's rule for a folder of that name that the user made", async () => {
    const t = await setup();
    const review = await t.skill();
    await fs.mkdir(t.entry(t.folder), { recursive: true });
    await expect(t.run(t.folder, t.expose(review))).rejects.toThrow("Workspace skill path collision");
    expect(await t.run(t.folder, t.expose(review), "prefer_workspace")).toEqual([]);
    expect((await fs.lstat(t.entry(t.folder))).isDirectory()).toBe(true);
    expect(await t.textOf(t.link)).toBeNull();
  });

  it("is shared also while the extension is off: the folder is still a share", async () => {
    const t = await setup();
    t.off();
    await t.run(t.sharedPath, t.expose(await t.skill()));
    expect(await t.textOf(t.entry(t.sharedPath))).toBe(t.link);
  });

  it("of a skill that is not there any more: the entry stays, its link here goes", async () => {
    const t = await setup();
    const review = await t.skill();
    const [held] = await t.run(t.folder, t.expose(review));
    await t.cleanup([held!]);
    await fs.symlink(review.rootPath, t.link);
    await t.run(t.folder, [{ kind: "reconcile-unresolved", name: "review" }]);
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
    expect(await t.textOf(t.link)).toBeNull();
  });

  it("moves a managed skill to its new generation in the link, leaving the entry as it is", async () => {
    const t = await setup();
    const first = await t.skill("review", "generation-1", { sourceId: "source_1", generation: "1" });
    const [held] = await t.run(t.folder, t.expose(first));
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
    const second = await t.skill("review", "generation-2", { sourceId: "source_1", generation: "2" });
    const [later] = await t.run(t.folder, t.expose(second));
    expect(await t.textOf(t.link)).toBe(second.rootPath);
    await t.cleanup([held!, later!]);
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
    expect(await t.textOf(t.link)).toBeNull();
  });
});

describe("sharing begins or ends while agents work in the folder", () => {
  it("moves a held ordinary link into the skill links folder, and back, with the skill there at every moment", async () => {
    const t = await setup({ shared: false });
    const review = await t.skill();
    const [held] = await t.run(t.folder, t.expose(review));
    expect(await t.textOf(t.entry(t.folder))).toBe(review.rootPath);

    await t.tell([t.share]);
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
    expect(await t.textOf(t.link)).toBe(review.rootPath);

    await t.tell([]);
    expect(await t.textOf(t.entry(t.folder))).toBe(review.rootPath);
    expect(await t.textOf(t.link)).toBeNull();
    // Outside a share the release is today's: the link goes.
    await t.cleanup([held!]);
    expect(await t.textOf(t.entry(t.folder))).toBeNull();
  });

  it("only releases a link whose workspace is gone with the share", async () => {
    const t = await setup();
    const review = await t.skill();
    const [held] = await t.run(t.sharedPath, t.expose(review));
    await fs.rm(t.sharedPath);
    await t.tell([]);
    expect(await t.textOf(t.link)).toBeNull();
    await t.cleanup([held!]);
    expect(await t.textOf(t.entry(t.folder))).toBe(t.link);
  });

  it("an entry left pointing into the skill links folder is replaced by the next run outside a share", async () => {
    const t = await setup();
    const review = await t.skill();
    const [held] = await t.run(t.folder, t.expose(review));
    await t.cleanup([held!]);
    // A crash left the link; the folder is no longer shared.
    await fs.symlink((await t.skill("review", "older")).rootPath, t.link);
    await t.tell([]);
    await t.run(t.folder, t.expose(review));
    expect(await t.textOf(t.entry(t.folder))).toBe(review.rootPath);
    expect(await t.textOf(t.link)).toBeNull();
  });
});
