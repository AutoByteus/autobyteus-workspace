import { describe, expect, it, vi } from "vitest";
import {
  ApplicationDefinitionRuntimeReadiness,
} from "../../../src/application-platform/runtime/application-definition-runtime-readiness.js";

describe("ApplicationDefinitionRuntimeReadiness static adapter ownership", () => {
  it("rejects an unselected application open_tab declaration from the complete names snapshot", async () => {
    const reloadAgents = vi.fn(async () => undefined);
    const readiness = new ApplicationDefinitionRuntimeReadiness({
      bundleService: {
        listApplications: vi.fn(async () => [{
          id: "app-a",
          localApplicationId: "app-a",
          bundleResources: [],
        }]),
      } as never,
      agentDefinitionService: { reloadAgentPackageDefinitions: reloadAgents } as never,
      agentTeamDefinitionService: {} as never,
      configurationService: {
        getApplicationLaunchConfigurationView: vi.fn(async () => ({
          readiness: { status: "RUNNABLE", issues: [] },
          slots: [],
        })),
      } as never,
      hostCapabilityValidator: { validate: vi.fn(async () => []) },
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
  });
});

describe("ApplicationDefinitionRuntimeReadiness: only definition errors quarantine (autobyteus-55)", () => {
  const issue = (scope: "PACKAGE" | "HOST_OVERRIDE" | "HOST_CAPABILITY", slotKey: string, message: string) => ({
    severity: "blocking" as const, scope, code: "RUNTIME_AUTHENTICATION_UNAVAILABLE" as const, slotKey, message,
  });
  /** An entry as the view shows it: with its configuration, or without one and with the reason. */
  const entry = (slotKey: string, issues: ReturnType<typeof issue>[] = []) => ({
    slot: { slotKey },
    issues,
    effectiveConfiguration: issues.length > 0 ? null : {
      slotKey, resourceKind: "AGENT" as const, executionResourceRef: { source: "bundle", kind: "AGENT", localId: slotKey },
      leaves: [{ memberAddress: null, agentDefinitionId: slotKey, runtimeKind: "codex_app_server" }],
    },
  });
  const readinessFor = (input: {
    status?: "RUNNABLE" | "INVALID_PACKAGE" | "HOST_REQUIREMENT_MISSING";
    issues?: ReturnType<typeof issue>[];
    slots?: ReturnType<typeof entry>[];
    selected?: boolean;
    view?: () => Promise<unknown>;
    /** What the runtimes say when asked: the message of each agent's runtime that cannot run it. */
    hostSays?: Record<string, string>;
  }) => {
    const validate = vi.fn(async (configuration: { slotKey: string }) => {
      const message = input.hostSays?.[configuration.slotKey];
      return message ? [issue("HOST_CAPABILITY", configuration.slotKey, message)] : [];
    });
    const readiness = new ApplicationDefinitionRuntimeReadiness({
      bundleService: {
        listApplications: vi.fn(async () => [{ id: "app-a", localApplicationId: "app-a", bundleResources: [] }]),
      } as never,
      agentDefinitionService: {
        getAgentDefinitionById: vi.fn(async () => ({ toolNames: [], skillNames: [] })),
      } as never,
      agentTeamDefinitionService: {} as never,
      configurationService: {
        getApplicationLaunchConfigurationView: vi.fn(input.view ?? (async () => ({
          readiness: { status: input.status ?? "RUNNABLE", issues: input.issues ?? [] }, slots: input.slots ?? [],
        }))),
      } as never,
      hostCapabilityValidator: { validate: validate as never },
      executionResourceResolver: {
        resolveExecutionResource: vi.fn(async () => ({ kind: "AGENT", definitionId: "agent-a" })),
      } as never,
      skillService: { resolveConfiguredSkillsForAgent: vi.fn(() => []) },
      activeApplicationIds: input.selected ? new Set(["app-a"]) : null,
      applicationAgentToolCatalog: { listToolNames: vi.fn(() => []) } as never,
      staticAdapterToolNames: new Set(),
    });
    return { readiness, validate };
  };

  it("keeps an application with an invalid saved choice ready, so it stays available (AC-001)", async () => {
    const saved = issue("HOST_OVERRIDE", "leadFinder", "Saved launch override contains malformed JSON.");
    const { readiness } = readinessFor({ status: "HOST_REQUIREMENT_MISSING", issues: [saved], slots: [entry("leadFinder", [saved])] });

    await expect(readiness.prepare()).resolves.toBeUndefined();

    expect(readiness.isApplicationReady("app-a")).toBe(true);
    expect(readiness.getSetupRequiredDetail("app-a")).toBeNull();
  });

  // autobyteus-68 (REQ-001): a start of AutoByteus, an install, an update and a reload ask no agent runtime.
  it("asks no runtime without a selection, whatever the runtimes would say", async () => {
    const { readiness, validate } = readinessFor({ slots: [entry("leadFinder")], hostSays: { leadFinder: "signed out" } });

    await readiness.prepare();

    expect(validate).not.toHaveBeenCalled();
    expect(readiness.isApplicationReady("app-a")).toBe(true);
  });

  it("quarantines an application whose launch readiness has a package-scope issue (AC-010)", async () => {
    const { readiness } = readinessFor({
      status: "INVALID_PACKAGE", issues: [issue("PACKAGE", "leadFinder", "The package default is incomplete.")],
    });

    await readiness.prepare();

    expect(readiness.isApplicationReady("app-a")).toBe(false);
    expect(readiness.getSetupRequiredDetail("app-a")).toBe(
      "Application setup is required: app-a/slot:leadFinder: The package default is incomplete.");
  });

  it("splits by each issue's scope, not by the readiness status: a package issue quarantines even beside a host issue", async () => {
    const { readiness } = readinessFor({ status: "HOST_REQUIREMENT_MISSING", issues: [
      issue("HOST_OVERRIDE", "a", "saved text"),
      issue("PACKAGE", "b", "The package default is incomplete."),
    ] });

    await readiness.prepare();

    expect(readiness.isApplicationReady("app-a")).toBe(false);
    expect(readiness.getSetupRequiredDetail("app-a")).toBe(
      "Application setup is required: app-a/slot:b: The package default is incomplete.");
  });

  it("a failed definition check still quarantines, whatever the saved choice says (AC-010)", async () => {
    const { readiness } = readinessFor({ view: async () => { throw new Error("overrides unreadable"); } });

    await readiness.prepare();

    expect(readiness.isApplicationReady("app-a")).toBe(false);
    expect(readiness.getSetupRequiredDetail("app-a")).toBe(
      "Application setup is required: app-a: execution-resource readiness failed: overrides unreadable");
  });

  // The standalone host (autobyteus-68, REQ-008): no setup page there, so its start asks the runtimes itself.
  it("the standalone host's selected mode asks the runtimes and fails startup, naming the entry (AC-008)", async () => {
    const message = "Codex App Server authentication is unavailable: no logged-in account.";
    const { readiness, validate } = readinessFor({ slots: [entry("leadFinder")], selected: true, hostSays: { leadFinder: message } });

    await expect(readiness.prepare()).rejects.toMatchObject({
      name: "ApplicationSetupRequiredError",
      message: `Application setup is required: app-a/slot:leadFinder: ${message}`,
      diagnostics: [`app-a/slot:leadFinder: ${message}`],
    });
    expect(validate).toHaveBeenCalledOnce();
    // It is not a definition error: the application is not quarantined by it.
    expect(readiness.isApplicationReady("app-a")).toBe(true);
  });

  it("the selected mode starts when the runtimes can run every entry", async () => {
    const { readiness, validate } = readinessFor({ slots: [entry("a"), entry("b")], selected: true });

    await expect(readiness.prepare()).resolves.toBeUndefined();

    expect(validate).toHaveBeenCalledTimes(2);
  });

  it("the selected mode names definition errors, saved choices and runtime issues together, asking only for usable entries", async () => {
    const saved = issue("HOST_OVERRIDE", "a", "saved text");
    const { readiness, validate } = readinessFor({
      status: "HOST_REQUIREMENT_MISSING",
      issues: [saved, issue("PACKAGE", "b", "package text")],
      slots: [entry("a", [saved]), entry("c")],
      selected: true,
      hostSays: { a: "never asked", c: "runtime text" },
    });

    await expect(readiness.prepare()).rejects.toMatchObject({
      diagnostics: ["app-a/slot:b: package text", "app-a/slot:a: saved text", "app-a/slot:c: runtime text"],
    });
    expect(validate).toHaveBeenCalledOnce();
  });

  it("a later prepare forgets what the earlier one found", async () => {
    let issues = [issue("PACKAGE", "b", "package text")];
    const { readiness } = readinessFor({ view: async () => ({ readiness: { status: "INVALID_PACKAGE", issues }, slots: [] }) });
    await readiness.prepare();
    expect(readiness.isApplicationReady("app-a")).toBe(false);

    issues = [];
    await readiness.prepare();
    expect(readiness.isApplicationReady("app-a")).toBe(true);
  });
});
