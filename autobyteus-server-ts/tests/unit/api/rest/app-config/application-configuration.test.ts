import fastify from "fastify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../../src/config/fastify-runtime-config.js";
import { registerApplicationConfigurationRoutes } from "../../../../../src/api/rest/application-configuration.js";
import { ApplicationConfigurationVaultError } from "../../../../../src/application-platform/configuration/application-configuration-secrets.js";
import {
  ApplicationConfigurationApplicationNotFoundError,
  ApplicationConfigurationChangeError,
  ApplicationSecretOwnerOnlyError,
} from "../../../../../src/application-platform/configuration/application-configuration-service.js";

const configuration = { getView: vi.fn(), saveChanges: vi.fn(), saveNonSecretChanges: vi.fn() };

const buildRestApp = async () => {
  const app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
  await app.register(async (restApp) => {
    await registerApplicationConfigurationRoutes(restApp, configuration as never);
  }, { prefix: "/rest" });
  return app;
};

const view = { fields: [], readiness: { status: "READY", issues: [] } };

describe("application configuration REST routes (autobyteus-37)", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("GET returns the value-free view for the route's application", async () => {
    configuration.getView.mockResolvedValueOnce(view);
    const app = await buildRestApp();
    try {
      const response = await app.inject({ method: "GET", url: "/rest/applications/pkg%3A%3Alead-radar/configuration" });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(view);
      expect(configuration.getView).toHaveBeenCalledExactlyOnceWith("pkg::lead-radar");
    } finally { await app.close(); }
  });

  it("PUT applies the changes to the route's application and returns the new view", async () => {
    configuration.saveChanges.mockResolvedValueOnce(view);
    const changes = [
      { key: "name", action: "SET_VALUE", value: "Ryan" },
      { key: "apiKey", action: "SET_SECRET", secret: "dummy-secret" },
    ];
    const app = await buildRestApp();
    try {
      const response = await app.inject({ method: "PUT", url: "/rest/applications/app-1/configuration", payload: { changes } });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual(view);
      expect(configuration.saveChanges).toHaveBeenCalledExactlyOnceWith("app-1", changes);
      expect(response.body).not.toContain("dummy-secret");
    } finally { await app.close(); }
  });

  it("PUT refuses a body without a changes array before calling the service", async () => {
    const app = await buildRestApp();
    try {
      const response = await app.inject({ method: "PUT", url: "/rest/applications/app-1/configuration", payload: {} });
      expect(response.statusCode).toBe(400);
      expect(configuration.saveChanges).not.toHaveBeenCalled();
    } finally { await app.close(); }
  });

  it("maps a refused change to 400 with the field issues, an unknown application to 404 and a vault refusal to 409", async () => {
    const app = await buildRestApp();
    try {
      configuration.saveChanges.mockRejectedValueOnce(new ApplicationConfigurationChangeError([{ fieldKey: "maxLeads", message: "Maximum leads must be at most 50." }]));
      const refused = await app.inject({ method: "PUT", url: "/rest/applications/app-1/configuration", payload: { changes: [] } });
      expect(refused.statusCode).toBe(400);
      expect(refused.json()).toEqual({ detail: "Maximum leads must be at most 50.", issues: [{ fieldKey: "maxLeads", message: "Maximum leads must be at most 50." }] });

      configuration.getView.mockRejectedValueOnce(new ApplicationConfigurationApplicationNotFoundError("nope"));
      const missing = await app.inject({ method: "GET", url: "/rest/applications/nope/configuration" });
      expect(missing.statusCode).toBe(404);

      configuration.saveChanges.mockRejectedValueOnce(new ApplicationConfigurationVaultError("VAULT_READ_ONLY"));
      const readOnly = await app.inject({ method: "PUT", url: "/rest/applications/app-1/configuration", payload: { changes: [] } });
      expect(readOnly.statusCode).toBe(409);
      expect(readOnly.json()).toMatchObject({ code: "VAULT_READ_ONLY" });
    } finally { await app.close(); }
  });

  it("autobyteus-781 maps a phone's secret change to 403 APPLICATION_SECRET_OWNER_ONLY", async () => {
    const app = await buildRestApp();
    try {
      configuration.saveChanges.mockRejectedValueOnce(new ApplicationSecretOwnerOnlyError());
      const refused = await app.inject({ method: "PUT", url: "/rest/applications/app-1/configuration", payload: { changes: [] } });
      expect(refused.statusCode).toBe(403);
      expect(refused.json()).toEqual({ code: "APPLICATION_SECRET_OWNER_ONLY", message: "Keys change in AutoByteus on the computer." });
    } finally { await app.close(); }
  });
});
