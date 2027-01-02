import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AgentDefinition } from "../../../../../../src/agent-definition/domain/models.js";
import {
  OldSkillLinksError,
  OldWorkspaceSkillLinks,
} from "../../../../../../src/agent-execution/backends/shared/old-workspace-skill-links.js";
import {
  planExposedWorkspaceSkillRequests,
  RunWorkspaceSkills,
} from "../../../../../../src/agent-execution/backends/shared/run-workspace-skills.js";
import type { WorkspaceCollisionPolicy } from "../../../../../../src/agent-execution/backends/shared/workspace-skill-collision-policy.js";
import {
  WorkspaceSkillMaterializer,
  type WorkspaceSkillReconciliationRequest,
} from "../../../../../../src/agent-execution/backends/shared/workspace-skill-materializer.js";
import { FileShares, processFileShares } from "../../../../../../src/file-shares/file-shares.js";
import type { ConfiguredAgentSkillBinding } from "../../../../../../src/skills/domain/configured-agent-skill-binding.js";
import { Skill } from "../../../../../../src/skills/domain/models.js";

const PROFILE = { runtimeLabel: "Test runtime", workspaceSkillsRootSegments: [".test", "skills"] };
const NAMES = ["alpha", "beta", "gamma", "delta"] as const;

/** One package at two places, as after moving it from a local folder to GitHub, and one workspace. */
let base: string;
let workspace: string;
let oldCopy: Skill[];
let newCopy: Skill[];
let managed: Map<string, Skill>;
let materializer: WorkspaceSkillMaterializer;
let oldLinks: OldWorkspaceSkillLinks;

const skillAt = async (folder: string, name: string): Promise<Skill> => {
  const rootPath = path.join(folder, "agents", `${name}-agent`, "skills", name);
  await fs.mkdir(rootPath, { recursive: true });
  await fs.writeFile(path.join(rootPath, "SKILL.md"), `---\nname: ${name}\n---\n`);
  return new Skill({ name, description: name, content: name, rootPath, fileCount: 1 });
};

beforeEach(async () => {
  base = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "old-skill links-")));
  workspace = path.join(base, "workspace");
  await fs.mkdir(workspace);
  oldCopy = await Promise.all(NAMES.map((name) => skillAt(path.join(base, "local-package"), name)));
  newCopy = await Promise.all(NAMES.map((name) => skillAt(path.join(base, "github", "owner__package"), name)));
  managed = new Map();
  materializer = new WorkspaceSkillMaterializer(PROFILE, { fileShares: processFileShares, logger: { warn: vi.fn() },
    resolveManagedSkill: (sourceId) => managed.get(sourceId) ?? null });
  oldLinks = new OldWorkspaceSkillLinks();
});

afterEach(async () => {
  await fs.rm(base, { recursive: true, force: true });
});

const entry = (name: string) => path.join(workspace, ".test", "skills", name);
const textOf = (name: string) => fs.readlink(entry(name)).catch(() => null);
const texts = (...names: string[]) => Promise.all(names.map(textOf));

/** Links as an ended AutoByteus left them: no run holds them. */
const leave = async (...skills: Skill[]) => {
  await fs.mkdir(path.dirname(entry("x")), { recursive: true });
  for (const skill of skills) await fs.symlink(skill.rootPath, entry(skill.name), "dir");
};

type StartOptions = Readonly<{
  kind?: "expose-resolved" | "reconcile-discoverable";
  policy?: WorkspaceCollisionPolicy;
  /** The definition's skills at a mid-run add. */
  added?: Skill[];
}>;

/** One run's preparation, as a runtime's bootstrapper does it; resolves to the run's holder. */
const start = async (runId: string, skills: Skill[], options: StartOptions = {}): Promise<RunWorkspaceSkills> => {
  const run = new RunWorkspaceSkills({
    runId, runKind: "general", materializer, planRequests: planExposedWorkspaceSkillRequests, oldLinks,
    skillService: {
      resolveConfiguredSkillBindingsForAgent: () =>
        (options.added ?? []).map((skill): ConfiguredAgentSkillBinding => ({ kind: "resolved", skill })),
      resolveSkillScope: () => "CONFIGURED",
    },
    logger: { warn: vi.fn() },
  });
  await run.acquire({
    workingDirectory: workspace,
    requests: skills.map((skill): WorkspaceSkillReconciliationRequest => ({ kind: options.kind ?? "expose-resolved", skill })),
    workspaceCollisionPolicy: options.policy ?? "fail",
    assertPreparing: () => undefined,
    agentName: `Agent ${runId}`,
  });
  return run;
};

const refusalOf = (promise: Promise<unknown>) => promise.then(
  () => { throw new Error("The start was not refused."); },
  (error: unknown) => error as Error & { code?: string },
);

describe("a start refused by old skill links", () => {
  it("says the old and the new location and the skills, and offers every link from the old one that the new one has", async () => {
    await leave(...oldCopy);

    const refusal = await refusalOf(start("new", [newCopy[1]!]));

    expect(refusal).toBeInstanceOf(OldSkillLinksError);
    expect(refusal.code).toBe("OLD_SKILL_LINKS");
    expect(refusal.message).toBe([
      "This workspace still gets 4 skills from an old location, so the agent could not start.",
      `Old location: ${path.join(base, "local-package")}`,
      `New location: ${path.join(base, "github", "owner__package")}`,
      "Skills: alpha, beta, delta, … and 1 more",
      "Choose Use new location on this message in AutoByteus, or delete the old links, and send the message again.",
    ].join("\n"));
    // Nothing is replaced without the confirmation.
    expect(await texts(...NAMES)).toEqual(oldCopy.map((skill) => skill.rootPath));
  });

  it("lets the next start through after one confirmation, and removes nothing a second time", async () => {
    await leave(...oldCopy);
    await refusalOf(start("new", [newCopy[0]!]));

    expect(oldLinks.replace("new")).toBe(4);
    expect(oldLinks.replace("new")).toBe(0);
    await start("new", newCopy);

    expect(await texts(...NAMES)).toEqual(newCopy.map((skill) => skill.rootPath));
  });

  it("offers only what comes from the same old location and exists at the new one", async () => {
    const elsewhere = await skillAt(path.join(base, "another-package"), "beta");
    const onlyOld = await skillAt(path.join(base, "local-package"), "retired");
    await leave(oldCopy[0]!, elsewhere, onlyOld, oldCopy[2]!);
    await fs.mkdir(entry("own"));

    const refusal = await refusalOf(start("new", [newCopy[0]!]));

    expect(refusal.message).toContain("still gets 2 skills");
    expect(refusal.message).toContain("Skills: alpha, gamma\n");
    expect(oldLinks.replace("new")).toBe(2);
    expect(await texts("alpha", "beta", "retired", "gamma"))
      .toEqual([null, elsewhere.rootPath, onlyOld.rootPath, null]);
    expect((await fs.lstat(entry("own"))).isDirectory()).toBe(true);
  });

  it("names one skill in the singular", async () => {
    await leave(oldCopy[0]!);
    const refusal = await refusalOf(start("new", [newCopy[0]!]));
    expect(refusal.message).toContain("This workspace still gets 1 skill from an old location");
    expect(refusal.message).toContain("Skills: alpha\n");
  });

  it("leaves a link that was changed since the question", async () => {
    await leave(oldCopy[0]!, oldCopy[1]!);
    await refusalOf(start("new", [newCopy[0]!]));
    await fs.unlink(entry("alpha"));
    await fs.symlink(oldCopy[3]!.rootPath, entry("alpha"), "dir");

    expect(oldLinks.replace("new")).toBe(1);
    expect(await texts("alpha", "beta")).toEqual([oldCopy[3]!.rootPath, null]);
  });

  it("has nothing to replace after a restart, and the next start offers anew", async () => {
    await leave(...oldCopy);
    await refusalOf(start("new", [newCopy[0]!]));
    oldLinks = new OldWorkspaceSkillLinks();

    expect(oldLinks.replace("new")).toBe(0);
    await refusalOf(start("new", [newCopy[0]!]));
    expect(oldLinks.replace("new")).toBe(4);
  });

  it("drops the offer at the run's next start", async () => {
    await leave(oldCopy[0]!);
    await refusalOf(start("new", [newCopy[0]!]));
    await start("new", []);
    expect(oldLinks.replace("new")).toBe(0);
    expect(await textOf("alpha")).toBe(oldCopy[0]!.rootPath);
  });

  it.each([
    ["a folder of the user", /already exists as a directory/, async () => { await fs.mkdir(entry("alpha"), { recursive: true }); }],
    ["a file of the user", /already exists as a file/, async () => {
      await fs.mkdir(path.dirname(entry("alpha")), { recursive: true });
      await fs.writeFile(entry("alpha"), "mine");
    }],
    ["the project's own relative link", /already points to live target/, async () => {
      await fs.mkdir(path.dirname(entry("alpha")), { recursive: true });
      await fs.symlink(path.relative(path.dirname(entry("alpha")), oldCopy[0]!.rootPath), entry("alpha"), "dir");
    }],
  ])("keeps today's refusal and offers nothing for %s", async (_name, text, arrange) => {
    await arrange();
    const before = await fs.lstat(entry("alpha"));

    const refusal = await refusalOf(start("new", [newCopy[0]!]));

    expect(refusal.message).toMatch(text);
    expect(refusal.code).toBeUndefined();
    expect(oldLinks.replace("new")).toBe(0);
    expect((await fs.lstat(entry("alpha"))).ino).toBe(before.ino);
  });

  it("keeps today's refusal for the project's own relative link in a shared folder too", async () => {
    // The workspace is a folder this computer shares: the shared-folder linking, which only sees the link's own text,
    // must pass that text on, or a project's relative link would be offered for replacement (REQ-006, AC-006).
    const sharedPath = path.join(base, "volumes", "projects");
    await fs.mkdir(path.dirname(sharedPath));
    await fs.symlink(workspace, sharedPath);
    const answer = { skillLinksDir: path.join(base, "volumes", ".skills"),
      shares: [{ from: null, name: "projects", path: sharedPath, folder: workspace, state: "ok" as const }] };
    const fileShares = new FileShares({ shares: async () => ({ answer }) as never, ownNodeId: async () => "node",
      dataDir: path.join(base, "data") });
    await fileShares.changed(answer as never);
    materializer = new WorkspaceSkillMaterializer(PROFILE, { fileShares: () => fileShares, logger: { warn: vi.fn() } });
    const relative = path.relative(path.dirname(entry("alpha")), oldCopy[0]!.rootPath);
    await fs.mkdir(path.dirname(entry("alpha")), { recursive: true });
    await fs.symlink(relative, entry("alpha"), "dir");

    const refusal = await refusalOf(start("new", [newCopy[0]!]));

    expect(refusal.message).toMatch(/already points to live target/);
    expect(refusal.code).toBeUndefined();
    expect(oldLinks.replace("new")).toBe(0);
    expect(await textOf("alpha")).toBe(relative);
  });

  it("does not offer a link that is not a link any more at confirmation time", async () => {
    await leave(oldCopy[0]!);
    await refusalOf(start("new", [newCopy[0]!]));
    await fs.unlink(entry("alpha"));
    await fs.mkdir(entry("alpha"));

    expect(oldLinks.replace("new")).toBe(0);
    expect((await fs.lstat(entry("alpha"))).isDirectory()).toBe(true);
  });

  it("offers a managed skill source's old link too, and reports a folder in its place as a folder", async () => {
    const managedCopy = await skillAt(path.join(base, "managed", "generation-2"), "alpha");
    managedCopy.managedSource = { sourceId: "source-1", generation: "generation-2" };
    managed.set("source-1", managedCopy);
    await leave(oldCopy[0]!);

    const refusal = await refusalOf(start("new", [managedCopy]));
    expect(refusal.code).toBe("OLD_SKILL_LINKS");
    expect(oldLinks.replace("new")).toBe(1);
    await fs.mkdir(entry("alpha"));

    const again = await refusalOf(start("new", [managedCopy]));
    expect(again.message).toContain("already exists as a directory");
    expect(again.code).toBeUndefined();
  });
});

describe("a start refused while an agent uses the old copy", () => {
  it("names the agent that holds the link, and starts after that agent stopped", async () => {
    const running = await start("old", oldCopy);

    const refusal = await refusalOf(start("new", newCopy));

    expect(refusal.message).toBe([
      "The skill 'alpha' is still used from its old location by Agent old. Stop that agent, then send your message again.",
      `Old location: ${path.join(base, "local-package")}`,
      `New location: ${path.join(base, "github", "owner__package")}`,
    ].join("\n"));
    expect(refusal.code).toBeUndefined();
    expect(oldLinks.replace("new")).toBe(0);
    expect(await textOf("alpha")).toBe(oldCopy[0]!.rootPath);
    await running.release();
    await start("new", newCopy);
    expect(await textOf("alpha")).toBe(newCopy[0]!.rootPath);
  });

  it("names several agents", async () => {
    await start("one", [oldCopy[0]!]);
    await start("two", [oldCopy[0]!]);
    const refusal = await refusalOf(start("new", [newCopy[0]!]));
    expect(refusal.message).toContain("by Agent one, Agent two. Stop those agents, then");
  });

  it("names an agent whose copy it found itself, which holds no link", async () => {
    await leave(oldCopy[0]!);
    const running = await start("old", [oldCopy[0]!], { kind: "reconcile-discoverable" });

    expect((await refusalOf(start("new", [newCopy[0]!]))).message).toContain("by Agent old.");
    await running.release();
    expect((await refusalOf(start("new", [newCopy[0]!]))).code).toBe("OLD_SKILL_LINKS");
  });

  it("names an all-installed agent left with an old link, and keeps its links out of another run's offer", async () => {
    await leave(oldCopy[0]!, oldCopy[1]!);
    const assistant = await start("assistant", [newCopy[0]!], { policy: "prefer_workspace" });

    expect((await refusalOf(start("new", [newCopy[0]!]))).message).toContain("by Agent assistant.");
    const other = await refusalOf(start("other", [newCopy[1]!]));
    expect(other.message).toContain("Skills: beta\n");
    expect(oldLinks.replace("other")).toBe(1);
    expect(await textOf("alpha")).toBe(oldCopy[0]!.rootPath);

    await assistant.release();
    expect((await refusalOf(start("new", [newCopy[0]!]))).code).toBe("OLD_SKILL_LINKS");
  });

  it("removes nothing when an agent began to use an offered link meanwhile, and keeps the offer", async () => {
    await leave(...oldCopy);
    await refusalOf(start("new", newCopy));
    const assistant = await start("assistant", [newCopy[1]!], { policy: "prefer_workspace" });

    expect(() => oldLinks.replace("new")).toThrow(
      "The skill 'beta' is still used from its old location by Agent assistant. Stop that agent, then try again.",
    );
    expect(await texts(...NAMES)).toEqual(oldCopy.map((skill) => skill.rootPath));

    await assistant.release();
    expect(oldLinks.replace("new")).toBe(4);
  });

  it("does not let starts refused at the same time name each other", async () => {
    await leave(...oldCopy);

    const refusals = await Promise.all(["one", "two", "three"].map((runId) => refusalOf(start(runId, newCopy))));

    expect(refusals.map((refusal) => refusal.code)).toEqual(["OLD_SKILL_LINKS", "OLD_SKILL_LINKS", "OLD_SKILL_LINKS"]);
    expect(["one", "two", "three"].map((runId) => oldLinks.replace(runId))).toEqual([4, 0, 0]);
  });

  it("counts a skill added mid-run by what the running agent reads there, and not where there is nothing", async () => {
    await leave(oldCopy[1]!);
    // beta is refused mid-run (the old link stands there), gamma is linked, delta finds nothing to link.
    const noManifest = await skillAt(path.join(base, "github", "owner__package"), "delta");
    await fs.rm(path.join(noManifest.rootPath, "SKILL.md"));
    const running = await start("running", [newCopy[0]!], { added: [newCopy[1]!, newCopy[2]!, noManifest] });
    await running.addFrom({} as AgentDefinition);
    expect(await textOf("gamma")).toBe(newCopy[2]!.rootPath);
    expect(await textOf("delta")).toBe(null);

    // It reads the old copy of beta, so a start that needs the new one names it.
    expect((await refusalOf(start("new", [newCopy[1]!]))).message).toContain("by Agent running.");
    // Nothing stands at delta for it, so a link another left there is not counted as its own.
    await leave(oldCopy[3]!);
    expect((await refusalOf(start("new", [newCopy[3]!]))).code).toBe("OLD_SKILL_LINKS");

    await running.release();
    expect((await refusalOf(start("new", [newCopy[1]!]))).code).toBe("OLD_SKILL_LINKS");
  });
});
