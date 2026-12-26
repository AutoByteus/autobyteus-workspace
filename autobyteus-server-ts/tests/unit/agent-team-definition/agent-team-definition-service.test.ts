import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AgentTeamDefinition,
  AgentTeamDefinitionUpdate,
  TeamMember,
} from "../../../src/agent-team-definition/domain/agent-team-definition.js";
import { AgentTeamDefinitionService } from "../../../src/agent-team-definition/services/agent-team-definition-service.js";
import { createInMemoryPackageDefinitions } from "../../helpers/agent-package-definitions-test-support.js";
import { PersonalSettingsService } from "../../../src/personal-settings/services/personal-settings-service.js";
import { PersonalSettingsStore } from "../../../src/personal-settings/stores/personal-settings-store.js";

const agent = (memberName: string, ref = `agent-${memberName}`) => new TeamMember({
  memberName,
  ref,
  refScope: "shared",
});

const definition = (input: {
  id?: string | null;
  revision?: string | null;
  handoffs?: AgentTeamDefinition["handoffs"];
} = {}) => new AgentTeamDefinition({
  id: input.id,
  revision: input.revision,
  name: "Delivery Team",
  description: "Ships approved work.",
  instructions: "Coordinate carefully.",
  category: "coordination",
  nodes: [agent("coordinator"), agent("reviewer")],
  coordinatorMemberName: "coordinator",
  handoffs: input.handoffs ?? [{ from: "/coordinator", to: "/reviewer", rules: ["Review ready work."] }],
  defaultLaunchConfig: {
    runtimeKind: "autobyteus",
    llmModelIdentifier: "gpt-5.4-mini",
    llmConfig: { reasoning_effort: "medium" },
  },
});

describe("AgentTeamDefinitionService flat Team authority", () => {
  let stored: AgentTeamDefinition | null;
  let provider: {
    create: ReturnType<typeof vi.fn>;
    getById: ReturnType<typeof vi.fn>;
    getTemplates: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    listApplicationOwnedTeams: ReturnType<typeof vi.fn>;
  };
  let agents: { getAgentDefinitionById: ReturnType<typeof vi.fn> };
  let definitions: ReturnType<typeof createInMemoryPackageDefinitions>;
  /** The test's disk state applied to the store, as the reloader would after a write or a file event. */
  const reconcile = () => {
    if (stored) definitions.seed("agent_team", stored);
    else definitions.store.remove("agent_team", "team-1");
  };

  beforeEach(() => {
    stored = definition({ id: "team-1", revision: "rev-1" });
    provider = {
      create: vi.fn(async (candidate: AgentTeamDefinition) => definition({ id: "team-created", revision: "rev-created", handoffs: candidate.handoffs })),
      getById: vi.fn(async (id: string) => id === stored?.id ? stored : null),
      getTemplates: vi.fn(async () => []),
      update: vi.fn(async (candidate: AgentTeamDefinition) => {
        stored = new AgentTeamDefinition({ ...candidate, revision: "rev-2" });
        return stored;
      }),
      delete: vi.fn(async () => { stored = null; return true; }),
      listApplicationOwnedTeams: vi.fn(async () => []),
    };
    const lookup = vi.fn(async (id: string) => id.startsWith("agent-") ? { id } : null);
    agents = { getAgentDefinitionById: lookup };
    definitions = createInMemoryPackageDefinitions();
    definitions.reloader.reloadFoldersNow.mockImplementation(async () => reconcile());
  });

  const service = () => {
    reconcile();
    return new AgentTeamDefinitionService({ fileStore: provider as never, packageDefinitions: definitions.packageDefinitions, agentDefinitionService: agents });
  };

  it("creates an Agent-only Team after validating every referenced Agent", async () => {
    const candidate = definition();
    const created = await service().createDefinition(candidate);

    expect(provider.create).toHaveBeenCalledWith(candidate);
    expect(agents.getAgentDefinitionById).toHaveBeenCalledWith("agent-coordinator");
    expect(agents.getAgentDefinitionById).toHaveBeenCalledWith("agent-reviewer");
    expect(created.id).toBe("team-created");
    expect(definitions.reloader.reloadFoldersNow).toHaveBeenCalledWith("agent_team", ["team-created"]);
  });

  it("rejects create with an existing id, missing Agent, or invalid coordinator", async () => {
    await expect(service().createDefinition(definition({ id: "existing" })))
      .rejects.toThrow("already has an ID");

    const missing = definition();
    missing.nodes[1]!.ref = "missing";
    await expect(service().createDefinition(missing)).rejects.toThrow("references missing agent");

    const invalidCoordinator = definition();
    invalidCoordinator.coordinatorMemberName = "missing";
    await expect(service().createDefinition(invalidCoordinator)).rejects.toThrow("Coordinator member name");
    expect(provider.create).not.toHaveBeenCalled();
  });

  it("reads current definitions, lists them, and returns null for a miss", async () => {
    const current = await service().getDefinitionById("team-1");
    expect(current).toEqual(stored);
    expect(current).not.toBe(stored);
    expect(await service().getDefinitionById("missing")).toBeNull();
    expect(await service().getAllDefinitions()).toEqual([stored]);
  });

  it("requires compare-and-swap revision evidence before update", async () => {
    await expect(service().updateDefinition("team-1", new AgentTeamDefinitionUpdate({
      description: "Changed.",
    }))).rejects.toThrow("expectedRevision is required");

    await expect(service().updateDefinition("team-1", new AgentTeamDefinitionUpdate({
      description: "Changed.",
      expectedRevision: "stale",
    }))).rejects.toMatchObject({ code: "DEFINITION_REVISION_CONFLICT" });
    expect(provider.update).not.toHaveBeenCalled();
  });

  it("atomically validates, persists, and detaches a valid update", async () => {
    const previous = stored!;
    const handoffs = [{ from: "/reviewer", to: "/coordinator", rules: ["First.", "Second."] }];
    const updated = await service().updateDefinition("team-1", new AgentTeamDefinitionUpdate({
      description: "Updated description.",
      handoffs,
      expectedRevision: "rev-1",
    }));

    expect(updated.description).toBe("Updated description.");
    expect(updated.handoffs).toEqual(handoffs);
    expect(updated.revision).toBe("rev-2");
    expect(previous.description).toBe("Ships approved work.");
    expect(previous.handoffs).not.toEqual(handoffs);
    expect(provider.update).toHaveBeenCalledOnce();
  });

  it("preserves handoff/rule order and rejects invalid endpoints before persistence", async () => {
    const before = structuredClone(stored);
    await expect(service().updateDefinition("team-1", new AgentTeamDefinitionUpdate({
      handoffs: [{ from: "/coordinator", to: "/missing", rules: ["Do not persist."] }],
      expectedRevision: "rev-1",
    }))).rejects.toMatchObject({ code: "COLLABORATION_TARGET_NOT_FOUND" });

    expect(provider.update).not.toHaveBeenCalled();
    expect(stored).toEqual(before);
  });

  it("clears explicit launch defaults and preserves them when omitted", async () => {
    const cleared = await service().updateDefinition("team-1", new AgentTeamDefinitionUpdate({
      defaultLaunchConfig: null,
      expectedRevision: "rev-1",
    }));
    expect(cleared.defaultLaunchConfig).toBeNull();

    const preserved = await service().updateDefinition("team-1", new AgentTeamDefinitionUpdate({
      description: "Updated again.",
      expectedRevision: "rev-2",
    }));
    expect(preserved.defaultLaunchConfig).toBeNull();
  });

  // autobyteus-669 S-2 (SR-002 AR-001): the user's own Team's picture: absent keeps it; null, "" and a package-picture
  // address clear it.
  it("keeps the picture when the field is absent, and clears it for null, \"\" and a package-picture address", async () => {
    stored = new AgentTeamDefinition({ ...definition({ id: "team-1", revision: "rev-1" }), avatarUrl: "/rest/files/images/team.png" });
    const kept = await service().updateDefinition("team-1", new AgentTeamDefinitionUpdate({ description: "Edited.", expectedRevision: "rev-1" }));
    expect(kept.avatarUrl).toBe("/rest/files/images/team.png");
    for (const value of [null, "", "/rest/definition-avatars/agent_team/team-1?v=0123456789ab"]) {
      stored = new AgentTeamDefinition({ ...stored!, avatarUrl: "/rest/files/images/team.png", revision: "rev-1" });
      const cleared = await service().updateDefinition("team-1", new AgentTeamDefinitionUpdate({ avatarUrl: value, expectedRevision: "rev-1" }));
      expect(cleared.avatarUrl).toBeNull();
    }
  });

  // autobyteus-965: the Team's tools.
  it("keeps the Team's tools when the field is absent or null, and replaces them with a list, [] included", async () => {
    const teams = service();
    const save = (revision: string, toolNames?: string[] | null) => {
      stored = new AgentTeamDefinition({ ...stored!, revision });
      reconcile();
      return teams.updateDefinition("team-1", new AgentTeamDefinitionUpdate({ toolNames, expectedRevision: revision }));
    };
    expect((await save("rev-1", ["read_file", "cmr_echo"])).toolNames).toEqual(["read_file", "cmr_echo"]);
    expect((await save("rev-2")).toolNames).toEqual(["read_file", "cmr_echo"]);
    expect((await save("rev-2", null)).toolNames).toEqual(["read_file", "cmr_echo"]);
    expect((await save("rev-2", [])).toolNames).toEqual([]);
  });

  it("saves a package Team's tools as the user's own setting and leaves the package's files", async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "team-personal-tools-"));
    const file = path.join(dir, "personal-settings.json");
    try {
      const packaged = new AgentTeamDefinition({ ...definition({ id: "team-1", revision: "rev-1" }), toolNames: ["read_file"] });
      stored = packaged;
      definitions.seed("agent_team", packaged, [], "registered_package");
      (provider as Record<string, unknown>).rendersDifferently = vi.fn(() => false);
      const teams = new AgentTeamDefinitionService({
        fileStore: provider as never, packageDefinitions: definitions.packageDefinitions, agentDefinitionService: agents as never,
        personalSettings: new PersonalSettingsService({ store: new PersonalSettingsStore(() => file) }),
      });

      const saved = await teams.updateDefinition("team-1", new AgentTeamDefinitionUpdate({ toolNames: ["read_file", "cmr_echo"], expectedRevision: "rev-1" }));
      expect(saved.toolNames).toEqual(["read_file", "cmr_echo"]);
      expect(provider.update).not.toHaveBeenCalled();
      expect(JSON.parse(fs.readFileSync(file, "utf8"))).toEqual({ "agent_team:team-1": { toolsAdded: ["cmr_echo"] } });
      expect((await teams.getPersonalSettingsView("team-1")).settings).toEqual(["TOOLS"]);

      expect((await teams.resetPersonalSetting("team-1", "TOOLS")).toolNames).toEqual(["read_file"]);
      expect((await teams.getDefinitionById("team-1"))?.toolNames).toEqual(["read_file"]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("announces an application-owned Team's save, which no folder reload covers; a shared Team's save only reloads", async () => {
    const changeSignal = { notifyChanged: vi.fn() };
    const id = "bundle-team__pkg-1__brief-studio__launch-team";
    const applicationOwned = definition({ id, revision: "rev-1" });
    applicationOwned.ownershipScope = "application_owned";
    reconcile();
    const teams = new AgentTeamDefinitionService({
      fileStore: provider as never, packageDefinitions: definitions.packageDefinitions, agentDefinitionService: agents as never, changeSignal,
    });
    await teams.updateDefinition("team-1", new AgentTeamDefinitionUpdate({ description: "Shared edit.", expectedRevision: "rev-1" }));
    expect(changeSignal.notifyChanged).not.toHaveBeenCalled();
    expect(definitions.reloader.reloadFoldersNow).toHaveBeenCalledTimes(1);

    stored = applicationOwned;
    await teams.updateDefinition(id, new AgentTeamDefinitionUpdate({ toolNames: ["read_file"], expectedRevision: "rev-1" }));
    expect(changeSignal.notifyChanged).toHaveBeenCalledOnce();
    expect(definitions.reloader.reloadFoldersNow).toHaveBeenCalledTimes(1);
  });

  it("deletes only an existing shared Team", async () => {
    await expect(service().deleteDefinition("missing")).rejects.toThrow("not found");
    await expect(service().deleteDefinition("team-1")).resolves.toBe(true);
    expect(provider.delete).toHaveBeenCalledWith("team-1");
    expect(definitions.reloader.reloadFoldersNow).toHaveBeenCalledWith("agent_team", ["team-1"]);
  });

  it("rejects deletion of Org-owned and application-owned Team definitions", async () => {
    for (const ownershipScope of ["agent_org_owned", "application_owned"] as const) {
      stored = definition({ id: "team-1", revision: "rev-1" });
      stored.ownershipScope = ownershipScope;
      await expect(service().deleteDefinition("team-1")).rejects.toThrow("not supported");
    }
    expect(provider.delete).not.toHaveBeenCalled();
  });
});
