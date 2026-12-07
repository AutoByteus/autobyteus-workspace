import { describe, expect, it, vi } from "vitest";
import {
  ApplicationDefinitionRuntimeReadiness,
} from "../../../src/application-platform/runtime/application-definition-runtime-readiness.js";

describe("ApplicationDefinitionRuntimeReadiness static adapter ownership", () => {
  it("rejects an unselected application open_tab declaration from the complete names snapshot", async () => {
    const reloadAgents = vi.fn(async () => undefined);
    const reloadTeams = vi.fn(async () => undefined);
    const readiness = new ApplicationDefinitionRuntimeReadiness({
      bundleService: {
        listApplications: vi.fn(async () => [{
          id: "app-a",
          localApplicationId: "app-a",
          bundleResources: [],
        }]),
      } as never,
      agentDefinitionService: { reloadAgentPackageDefinitions: reloadAgents } as never,
      agentTeamDefinitionService: { reloadAgentPackageDefinitions: reloadTeams } as never,
      configurationService: {
        getApplicationLaunchConfigurationView: vi.fn(async () => ({
          readiness: { status: "RUNNABLE", issues: [] },
          slots: [],
        })),
      } as never,
      executionResourceResolver: {} as never,
      skillService: {} as never,
      activeApplicationIds: new Set(["app-a"]),
      applicationAgentToolCatalog: {
        listToolNames: vi.fn(() => ["open_tab"]),
      } as never,
      staticAdapterToolNames: new Set(["open_tab"]),
    });

    await expect(readiness.prepare()).rejects.toMatchObject({
      name: "ApplicationSetupRequiredError",
      diagnostics: [
        "app-a: application tool 'open_tab' collides with a platform/static Agent Tools MCP adapter",
      ],
    });
    expect(readiness.isApplicationReady("app-a")).toBe(false);
    // autobyteus-296 (AC-006): one owner for the setup text; the quarantine detail is the startup error's message.
    expect(readiness.getSetupRequiredDetail("app-a")).toBe(
      "Application setup is required: app-a: application tool 'open_tab' collides with a platform/static Agent Tools MCP adapter",
    );
    expect(readiness.getSetupRequiredDetail("other-app")).toBeNull();
    // SR-009: application-package definitions are read on demand, so readiness does not reload the agent packages.
    expect(reloadAgents).not.toHaveBeenCalled();
    expect(reloadTeams).not.toHaveBeenCalled();
  });
});

describe("ApplicationDefinitionRuntimeReadiness: only definition errors quarantine (autobyteus-55)", () => {
  const issue = (scope: "PACKAGE" | "HOST_OVERRIDE" | "HOST_CAPABILITY", slotKey: string, message: string) => ({
    severity: "blocking", scope, code: "RUNTIME_AUTHENTICATION_UNAVAILABLE", slotKey, message,
  });
  const readinessFor = (
    issues: ReturnType<typeof issue>[],
    status: "INVALID_PACKAGE" | "HOST_REQUIREMENT_MISSING",
    options: { selected?: boolean } = {},
  ) => new ApplicationDefinitionRuntimeReadiness({
    bundleService: {
      listApplications: vi.fn(async () => [{ id: "app-a", localApplicationId: "app-a", bundleResources: [] }]),
    } as never,
    agentDefinitionService: {} as never,
    agentTeamDefinitionService: {} as never,
    configurationService: {
      getApplicationLaunchConfigurationView: vi.fn(async () => ({ readiness: { status, issues }, slots: [] })),
    } as never,
    executionResourceResolver: {} as never,
    skillService: {} as never,
    activeApplicationIds: options.selected ? new Set(["app-a"]) : null,
    applicationAgentToolCatalog: { listToolNames: vi.fn(() => []) } as never,
    staticAdapterToolNames: new Set(),
  });

  it.each(["HOST_CAPABILITY", "HOST_OVERRIDE"] as const)("keeps an application with a %s issue ready, so it stays available (AC-001)", async (scope) => {
    const readiness = readinessFor([issue(scope, "leadFinder", "Codex App Server authentication is unavailable: no logged-in account.")], "HOST_REQUIREMENT_MISSING");

    await expect(readiness.prepare()).resolves.toBeUndefined();

    expect(readiness.isApplicationReady("app-a")).toBe(true);
    expect(readiness.getSetupRequiredDetail("app-a")).toBeNull();
  });

  it("quarantines an application whose launch readiness has a package-scope issue (AC-010)", async () => {
    const readiness = readinessFor([issue("PACKAGE", "leadFinder", "The package default is incomplete.")], "INVALID_PACKAGE");

    await readiness.prepare();

    expect(readiness.isApplicationReady("app-a")).toBe(false);
    expect(readiness.getSetupRequiredDetail("app-a")).toBe(
      "Application setup is required: app-a/slot:leadFinder: The package default is incomplete.");
  });

  it("splits by each issue's scope, not by the readiness status: a package issue quarantines even beside a host issue", async () => {
    const readiness = readinessFor([
      issue("HOST_CAPABILITY", "a", "Codex App Server authentication is unavailable: no logged-in account."),
      issue("PACKAGE", "b", "The package default is incomplete."),
    ], "HOST_REQUIREMENT_MISSING");

    await readiness.prepare();

    expect(readiness.isApplicationReady("app-a")).toBe(false);
    expect(readiness.getSetupRequiredDetail("app-a")).toBe(
      "Application setup is required: app-a/slot:b: The package default is incomplete.");
  });

  it("a failed definition check still quarantines when the launch readiness only has a host issue (AC-010)", async () => {
    const readiness = new ApplicationDefinitionRuntimeReadiness({
      bundleService: { listApplications: vi.fn(async () => [{ id: "app-a", localApplicationId: "app-a", bundleResources: [] }]) } as never,
      agentDefinitionService: {} as never,
      agentTeamDefinitionService: {} as never,
      configurationService: {
        getApplicationLaunchConfigurationView: vi.fn(async () => { throw new Error("overrides unreadable"); }),
      } as never,
      executionResourceResolver: {} as never,
      skillService: {} as never,
      activeApplicationIds: null,
      applicationAgentToolCatalog: { listToolNames: vi.fn(() => []) } as never,
      staticAdapterToolNames: new Set(),
    });

    await readiness.prepare();

    expect(readiness.isApplicationReady("app-a")).toBe(false);
    expect(readiness.getSetupRequiredDetail("app-a")).toBe(
      "Application setup is required: app-a: execution-resource readiness failed: overrides unreadable");
  });

  it("the standalone host's selected mode still fails startup on a host issue, naming it (AC-011)", async () => {
    const readiness = readinessFor(
      [issue("HOST_CAPABILITY", "leadFinder", "Codex App Server authentication is unavailable: no logged-in account.")],
      "HOST_REQUIREMENT_MISSING",
      { selected: true },
    );

    await expect(readiness.prepare()).rejects.toMatchObject({
      name: "ApplicationSetupRequiredError",
      message: "Application setup is required: app-a/slot:leadFinder: Codex App Server authentication is unavailable: no logged-in account.",
      diagnostics: ["app-a/slot:leadFinder: Codex App Server authentication is unavailable: no logged-in account."],
    });
  });

  it("the selected mode names definition errors and host issues together", async () => {
    const readiness = readinessFor([
      issue("HOST_CAPABILITY", "a", "host text"),
      issue("PACKAGE", "b", "package text"),
    ], "HOST_REQUIREMENT_MISSING", { selected: true });

    await expect(readiness.prepare()).rejects.toMatchObject({
      diagnostics: ["app-a/slot:b: package text", "app-a/slot:a: host text"],
    });
  });

  it("a later prepare forgets what the earlier one found", async () => {
    let issues = [issue("PACKAGE", "b", "package text")];
    const readiness = new ApplicationDefinitionRuntimeReadiness({
      bundleService: { listApplications: vi.fn(async () => [{ id: "app-a", localApplicationId: "app-a", bundleResources: [] }]) } as never,
      agentDefinitionService: {} as never,
      agentTeamDefinitionService: {} as never,
      configurationService: {
        getApplicationLaunchConfigurationView: vi.fn(async () => ({ readiness: { status: "INVALID_PACKAGE", issues }, slots: [] })),
      } as never,
      executionResourceResolver: {} as never,
      skillService: {} as never,
      activeApplicationIds: null,
      applicationAgentToolCatalog: { listToolNames: vi.fn(() => []) } as never,
      staticAdapterToolNames: new Set(),
    });
    await readiness.prepare();
    expect(readiness.isApplicationReady("app-a")).toBe(false);

    issues = [];
    await readiness.prepare();
    expect(readiness.isApplicationReady("app-a")).toBe(true);
  });
});
