import fastify from "fastify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../../src/config/fastify-runtime-config.js";
import { registerApplicationExecutionResourceRoutes } from "../../../../../src/api/rest/application-execution-resources.js";
import { ApplicationLaunchConfigurationError } from "../../../../../src/application-platform/launch-configuration/application-launch-configuration-diagnostics.js";

const orchestration = {
  getApplicationLaunchConfigurationView: vi.fn(),
  upsertApplicationLaunchOverride: vi.fn(),
  removeApplicationLaunchOverride: vi.fn(),
};

const buildRestApp = async () => {
  const app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
  await app.register(async (restApp) => {
    await registerApplicationExecutionResourceRoutes(restApp, orchestration as never);
  }, { prefix: "/rest" });
  return app;
};

const runnableView = {
  applicationId: "app-1",
  slots: [],
  readiness: { status: "RUNNABLE", issues: [] },
};

describe("application launch-configuration REST routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns the launch view through GET", async () => {
    const responseBody = {
      applicationId: "app-1",
      slots: [{
        slot: { slotKey: "draftingTeam" },
        resourceName: "Brief Studio Team",
        packageBaseline: { resourceDefinitionId: "package-team" },
        savedOverride: { slotKey: "draftingTeam" },
        savedOverrideState: "VALID",
        effectiveConfiguration: { resourceDefinitionId: "package-team" },
        issues: [],
        canResetToPackageDefaults: true,
        updatedAt: "2026-07-29T12:00:00.000Z",
      }],
      readiness: { status: "RUNNABLE", issues: [] },
    };
    orchestration.getApplicationLaunchConfigurationView.mockResolvedValueOnce(responseBody);
    const app = await buildRestApp();
    try {
      const response = await app.inject({
        method: "GET",
        url: "/rest/applications/app-1/execution-resource-configurations",
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(responseBody);
      expect(orchestration.getApplicationLaunchConfigurationView).toHaveBeenCalledWith("app-1");
    } finally {
      await app.close();
    }
  });

  it("no longer serves the chooser-era selection preview or available-resources routes (autobyteus-774)", async () => {
    const app = await buildRestApp();
    try {
      const preview = await app.inject({
        method: "POST",
        url: "/rest/applications/app-1/execution-resource-configurations/draftingTeam/selection-preview",
        payload: { executionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "team" } },
      });
      const available = await app.inject({ method: "GET", url: "/rest/applications/app-1/available-execution-resources" });
      expect(preview.statusCode).toBe(404);
      expect(available.statusCode).toBe(404);
    } finally {
      await app.close();
    }
  });

  it("forwards only the launch override through PUT; a stray resource choice is not passed on", async () => {
    const launchOverride = {
        kind: "AGENT_TEAM",
        defaults: null,
        memberProfiles: [{
          memberRouteKey: "writer",
          memberName: "writer",
          agentDefinitionId: "shared-writer",
          llmModelIdentifier: "host-writer-model",
        }],
    };
    const payload = {
      executionResourceRef: { source: "shared", kind: "AGENT_TEAM", definitionId: "shared-writing-team" },
      launchOverride,
    };
    orchestration.upsertApplicationLaunchOverride.mockResolvedValueOnce(runnableView);
    const app = await buildRestApp();
    try {
      const response = await app.inject({
        method: "PUT",
        url: "/rest/applications/app-1/execution-resource-configurations/draftingTeam",
        payload,
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(runnableView);
      expect(orchestration.upsertApplicationLaunchOverride).toHaveBeenCalledWith(
        "app-1",
        "draftingTeam",
        { launchOverride },
      );
    } finally {
      await app.close();
    }
  });

  it("maps a refused Save to the structured readiness conflict", async () => {
    const readiness = {
      status: "HOST_REQUIREMENT_MISSING" as const,
      issues: [{
        severity: "blocking" as const,
        scope: "HOST_OVERRIDE" as const,
        code: "SAVED_OVERRIDE_MALFORMED" as const,
        slotKey: "draftingTeam",
        message: "Application slot 'draftingTeam' has duplicate memberAddress '/writer'.",
      }],
    };
    orchestration.upsertApplicationLaunchOverride.mockRejectedValueOnce(
      new ApplicationLaunchConfigurationError(readiness),
    );
    const app = await buildRestApp();
    try {
      const response = await app.inject({
        method: "PUT",
        url: "/rest/applications/app-1/execution-resource-configurations/draftingTeam",
        payload: { launchOverride: null },
      });
      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({
        detail: "Application slot 'draftingTeam' has duplicate memberAddress '/writer'.",
        readiness,
      });
    } finally {
      await app.close();
    }
  });

  it("uses DELETE as the only package-default Reset action", async () => {
    orchestration.removeApplicationLaunchOverride.mockResolvedValueOnce(runnableView);
    const app = await buildRestApp();
    try {
      const response = await app.inject({
        method: "DELETE",
        url: "/rest/applications/app-1/execution-resource-configurations/draftingTeam",
      });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(runnableView);
      expect(orchestration.removeApplicationLaunchOverride).toHaveBeenCalledWith(
        "app-1",
        "draftingTeam",
      );
    } finally {
      await app.close();
    }
  });
});
