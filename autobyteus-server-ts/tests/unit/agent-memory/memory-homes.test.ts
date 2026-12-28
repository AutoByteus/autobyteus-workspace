import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoryHomesChanged, memoryHomesOf, MemoryHomes, runKindOfFolder } from "../../../src/agent-memory/store/memory-homes.js";

/**
 * Which memory home a folder is in (autobyteus-978): the platform's is `<data>/memory/`, an application's is
 * `<data>/applications/<folder>/memory/`. Where a run is, the folders say.
 */
const APP = "brief-studio__1a2b3c4d";
const OTHER = "lead-radar__9f8e7d6c";

describe("MemoryHomes", () => {
  let dataDir: string;
  let memoryDir: string;
  const appMemory = (folder: string, ...parts: string[]) => path.join(dataDir, "applications", folder, "memory", ...parts);
  const make = (...dirs: string[]) => { for (const dir of dirs) fs.mkdirSync(dir, { recursive: true }); };

  beforeEach(() => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "memory-homes-"));
    memoryDir = path.join(dataDir, "memory");
    make(memoryDir);
  });
  afterEach(() => {
    vi.restoreAllMocks();
    fs.rmSync(dataDir, { recursive: true, force: true });
  });

  it("lists the platform's home, then each application that has a memory folder, and finds a run by its folder", () => {
    make(appMemory(OTHER, "agent_teams", "team-9"), appMemory(APP, "agents", "run-1"), appMemory(APP, "agent_orgs", "org-1"));
    // An application without memory, and the platform's own application databases, are no home.
    make(path.join(dataDir, "applications", "no-memory", "db"), path.join(dataDir, "applications", "_global", "db"));
    const homes = new MemoryHomes(memoryDir);

    expect(homes.list().map((home) => [home.applicationFolderName, home.dir])).toEqual([
      [null, memoryDir], [APP, appMemory(APP)], [OTHER, appMemory(OTHER)],
    ]);
    expect(homes.ofRun("agent", "run-1").dir).toBe(appMemory(APP));
    expect(homes.ofRun("agent_org", "org-1").dir).toBe(appMemory(APP));
    expect(homes.ofRun("agent_team", "team-9").dir).toBe(appMemory(OTHER));
    // The same ID of another kind is another run.
    expect(homes.ofRun("agent_team", "run-1").dir).toBe(memoryDir);
    expect(homes.ofRun("agent", "never-seen").dir).toBe(memoryDir);
  });

  it("knows a run placed before its folder exists, and lists the folders again after they moved", () => {
    const homes = memoryHomesOf(memoryDir);
    expect(homes.list()).toHaveLength(1);
    homes.placeRun("agent", "new-run", homes.ofApplication(APP));
    expect(homes.ofRun("agent", "new-run").dir).toBe(appMemory(APP));
    expect(homes.list().map((home) => home.applicationFolderName)).toEqual([null, APP]);
    expect(memoryHomesOf(memoryDir)).toBe(homes);

    make(appMemory(OTHER, "agents", "moved-run"));
    expect(homes.ofRun("agent", "moved-run").dir).toBe(memoryDir);
    memoryHomesChanged(memoryDir);
    expect(homes.ofRun("agent", "moved-run").dir).toBe(appMemory(OTHER));
  });

  it("says which home a path is in, and none for a path outside every home", () => {
    const homes = new MemoryHomes(memoryDir);
    expect(homes.ofPath(memoryDir)?.applicationFolderName).toBeNull();
    expect(homes.ofPath(path.join(memoryDir, "agents", "a"))?.dir).toBe(memoryDir);
    expect(homes.ofPath(appMemory(APP))?.applicationFolderName).toBe(APP);
    expect(homes.ofPath(appMemory(APP, "agents", "a", "files"))?.dir).toBe(appMemory(APP));
    for (const outside of [
      dataDir,
      path.join(dataDir, "applications"),
      path.join(dataDir, "applications", APP),
      path.join(dataDir, "applications", APP, "db", "app.sqlite"),
      path.join(dataDir, "applications", APP, "memory-copy", "agents"),
      `${memoryDir}-old`,
      path.join(os.tmpdir(), "elsewhere"),
      appMemory(APP, "..", "..", "..", "logs"),
    ]) {
      expect(homes.ofPath(outside), outside).toBeNull();
    }
  });

  it("keys a folder by its path in its home, behind the application's prefix, and reads the key back", () => {
    const homes = new MemoryHomes(memoryDir);
    const platformRun = path.join(memoryDir, "agent_teams", "team-1", "member-1");
    const appRun = appMemory(APP, "agents", "run-1");

    expect(homes.runKeyOf(platformRun)).toBe("agent_teams/team-1/member-1");
    expect(homes.runKeyOf(appRun)).toBe(`applications/${APP}/agents/run-1`);
    expect(homes.runKeyOf(dataDir)).toBeNull();
    expect(homes.dirOfRunKey("agent_teams/team-1/member-1")).toBe(platformRun);
    expect(homes.dirOfRunKey(`applications/${APP}/agents/run-1`)).toBe(appRun);
    for (const bad of ["", "..", "../logs", "applications/", `applications/${APP}`, "applications/../agents/x", `applications/${APP}/../../secrets`]) {
      expect(homes.dirOfRunKey(bad), bad).toBeNull();
    }
    expect(() => homes.ofApplication("../x")).toThrow("is not an application folder name");
  });

  it("keeps every other home when one application's run folders cannot be listed (DESIGN.md rule 7)", () => {
    make(appMemory(APP, "agents", "run-1"), appMemory(OTHER, "agents", "run-2"));
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    fs.chmodSync(appMemory(APP, "agents"), 0o000);
    try {
      const homes = new MemoryHomes(memoryDir);
      expect(homes.ofRun("agent", "run-2").dir).toBe(appMemory(OTHER));
      expect(homes.list().map((home) => home.applicationFolderName)).toEqual([null, APP, OTHER]);
      if (process.getuid?.() !== 0) expect(warn).toHaveBeenCalledWith("MEMORY_HOME_UNREADABLE", expect.objectContaining({ folder: appMemory(APP) }));
    } finally {
      fs.chmodSync(appMemory(APP, "agents"), 0o755);
    }
  });

  it("names the three folders of root runs, and no other folder", () => {
    expect(["agents", "agent_teams", "agent_orgs", "semantic", "semantic-global", "episodic"].map(runKindOfFolder))
      .toEqual(["agent", "agent_team", "agent_org", null, null, null]);
  });
});
