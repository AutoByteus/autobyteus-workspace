import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { configureApplicationMemoryCapability } from "../../../src/agent-memory/application-memory-capability.js";
import { bindMemoryHomeRule, MemoryHomeRule, memoryHomeRule } from "../../../src/agent-memory/services/memory-home-rule.js";
import { AgentMemoryLayout } from "../../../src/agent-memory/store/agent-memory-layout.js";
import { memoryHomesOf } from "../../../src/agent-memory/store/memory-homes.js";
import { buildTeamLocalAgentDefinitionId } from "../../../src/agent-team-definition/utils/team-local-definition-id.js";
import {
  buildCanonicalApplicationId,
  buildCanonicalApplicationOwnedAgentId,
  buildCanonicalApplicationOwnedTeamId,
} from "../../../src/application-bundles/utils/application-bundle-identity.js";
import { applicationIdOfDefinition } from "../../../src/application-bundles/utils/application-of-definition.js";
import { ApplicationFolderStore } from "../../../src/application-storage/stores/application-folder-store.js";
import { ApplicationGlobalPlatformStateStore } from "../../../src/application-storage/stores/application-global-platform-state-store.js";
import { bindApplicationMemory } from "../../../src/compositions/application-memory-composition.js";
import { bindMemorySyncFolders, memorySyncFolders } from "../../../src/memory-sync/source/memory-sync-folders.js";

/**
 * Where a new run's memory goes (autobyteus-978 REQ-001, REQ-002): the application that started it, else the
 * application its definition belongs to, else the platform.
 */
const PACKAGE = "test-package";
const STARTER = buildCanonicalApplicationId(PACKAGE, "brief-studio");
const OWNER = buildCanonicalApplicationId(PACKAGE, "lead-radar");
const OWNED_AGENT = buildCanonicalApplicationOwnedAgentId(PACKAGE, "lead-radar", "scout");
const OWNED_TEAM = buildCanonicalApplicationOwnedTeamId(PACKAGE, "lead-radar", "crew");
const TEAM_LOCAL_AGENT = buildTeamLocalAgentDefinitionId(OWNED_TEAM, "writer");
const SHARED_AGENT = "article-writer";
const SHARED_TEAM_LOCAL = buildTeamLocalAgentDefinitionId("content-team", "editor");

let dataDir: string;
let memoryDir: string;
const appMemory = (folder: string) => path.join(dataDir, "applications", folder, "memory");

beforeEach(() => {
  dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "memory-home-rule-"));
  memoryDir = path.join(dataDir, "memory");
});
afterEach(() => {
  configureApplicationMemoryCapability(false);
  fs.rmSync(dataDir, { recursive: true, force: true });
});

describe("the application of a definition, read from its ID", () => {
  it.each([
    ["an application's own Agent", OWNED_AGENT, OWNER],
    ["an application's own Team", OWNED_TEAM, OWNER],
    ["an Agent local to an application's Team", TEAM_LOCAL_AGENT, OWNER],
    ["a shared Agent", SHARED_AGENT, null],
    ["an Agent local to a shared Team", SHARED_TEAM_LOCAL, null],
    ["a blank ID", "", null],
  ])("%s", (_label, definitionId, applicationId) => {
    expect(applicationIdOfDefinition(definitionId)).toBe(applicationId);
  });
});

describe("MemoryHomeRule", () => {
  const folderOfApplication = vi.fn((applicationId: string) => (applicationId === STARTER ? "brief-studio__1a2b" : "lead-radar__3c4d"));
  const rule = () => new MemoryHomeRule({ folderOfApplication, applicationOfDefinition: applicationIdOfDefinition });
  const place = (instance: MemoryHomeRule, runId: string, applicationId: string | null, definitionId: string, kind: "agent" | "agent_team" = "agent") =>
    instance.placeNewRun(memoryHomesOf(memoryDir), { kind, runId, applicationId, definitionId });

  beforeEach(() => {
    folderOfApplication.mockClear();
    configureApplicationMemoryCapability(true);
  });

  it.each([
    ["a shared Agent an application started", STARTER, SHARED_AGENT, "brief-studio__1a2b"],
    ["an application's own Agent started by hand", null, OWNED_AGENT, "lead-radar__3c4d"],
    ["an application's own Team started by hand", null, OWNED_TEAM, "lead-radar__3c4d"],
    ["an Agent local to an application's Team started by hand", null, TEAM_LOCAL_AGENT, "lead-radar__3c4d"],
    ["another application's Agent: the application that started it wins", STARTER, OWNED_AGENT, "brief-studio__1a2b"],
  ])("puts %s in the application's home", (_label, applicationId, definitionId, folder) => {
    const home = place(rule(), "run-1", applicationId, definitionId);

    expect(home.dir).toBe(appMemory(folder));
    // Placed: its path is known before any folder is made.
    expect(new AgentMemoryLayout(memoryDir).getStandaloneRunDirPath("run-1")).toBe(path.join(appMemory(folder), "agents", "run-1"));
    expect(fs.existsSync(appMemory(folder))).toBe(false);
  });

  it("puts a shared Agent or Team that no application started in the platform's home, asking for no folder", () => {
    const instance = rule();
    expect(place(instance, "run-2", null, SHARED_AGENT).dir).toBe(memoryDir);
    expect(place(instance, "team-2", null, "content-team", "agent_team").dir).toBe(memoryDir);
    expect(folderOfApplication).not.toHaveBeenCalled();
  });

  it("puts every run in the platform's home while the application_memory capability is off (DEC-006)", () => {
    configureApplicationMemoryCapability(false);
    const instance = rule();
    expect(place(instance, "run-3", STARTER, SHARED_AGENT).dir).toBe(memoryDir);
    expect(place(instance, "run-4", null, OWNED_AGENT).dir).toBe(memoryDir);
    expect(instance.homeOfDefinition(memoryHomesOf(memoryDir), OWNED_AGENT).dir).toBe(memoryDir);
    expect(folderOfApplication).not.toHaveBeenCalled();
  });

  it("gives a definition's own memory the home of the application it belongs to", () => {
    const instance = rule();
    const homes = memoryHomesOf(memoryDir);
    expect(instance.homeOfDefinition(homes, TEAM_LOCAL_AGENT).dir).toBe(appMemory("lead-radar__3c4d"));
    expect(instance.homeOfDefinition(homes, SHARED_AGENT).dir).toBe(memoryDir);
  });

  it("asks for an application's folder once", () => {
    const instance = rule();
    place(instance, "run-5", STARTER, SHARED_AGENT);
    place(instance, "run-6", STARTER, SHARED_AGENT);
    expect(folderOfApplication).toHaveBeenCalledTimes(1);
  });
});

describe("the composition of the rule (record A)", () => {
  const appConfig = () => ({ getAppDataDir: () => dataDir, getMemoryDir: () => memoryDir }) as never;
  const recorded = (applicationId: string) =>
    new ApplicationFolderStore({ appConfig: appConfig(), globalPlatformStateStore: new ApplicationGlobalPlatformStateStore(appConfig()) }).find(applicationId);

  it("gives an application its recorded folder, allocating one when it has none", () => {
    configureApplicationMemoryCapability(true);
    bindApplicationMemory(appConfig());

    const home = memoryHomeRule().placeNewRun(memoryHomesOf(memoryDir), { kind: "agent", runId: "run-7", applicationId: STARTER, definitionId: SHARED_AGENT });

    const folder = recorded(STARTER);
    expect(folder).toBe("brief-studio");
    expect(home.dir).toBe(appMemory(folder!));
  });

  it("refuses an application ID it cannot read, and never gives such a run the platform's home", () => {
    configureApplicationMemoryCapability(true);
    bindApplicationMemory(appConfig());

    expect(() => memoryHomeRule().placeNewRun(memoryHomesOf(memoryDir), { kind: "agent", runId: "run-8", applicationId: "not-an-application-id", definitionId: SHARED_AGENT }))
      .toThrow("'not-an-application-id' is not an application ID, so it has no memory folder.");
  });
});

describe("a process that was given no rule or folders", () => {
  it("refuses to place a run by a guess", () => {
    bindMemoryHomeRule(null);
    expect(() => memoryHomeRule()).toThrow("The memory home rule is not bound.");
  });

  it("refuses to scan a guessed folder", () => {
    bindMemorySyncFolders(null);
    expect(() => memorySyncFolders()).toThrow("The Memory Sync folders are not bound.");
  });
});
