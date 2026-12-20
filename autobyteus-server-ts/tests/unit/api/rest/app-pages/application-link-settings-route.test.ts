import fastify from "fastify";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SERVER_ROUTE_PARAM_MAX_LENGTH } from "../../../../../src/config/fastify-runtime-config.js";
import { registerApplicationAvailabilityRoutes } from "../../../../../src/api/rest/application-availability.js";

const linkSettings = { getLinkSettings: vi.fn(), setLinkSettings: vi.fn() };

const buildRestApp = async () => {
  const app = fastify({ routerOptions: { maxParamLength: SERVER_ROUTE_PARAM_MAX_LENGTH } });
  await app.register(async (restApp) => {
    await registerApplicationAvailabilityRoutes(restApp, {
      gateway: {} as never,
      availabilityService: {} as never,
      lifecycle: { awaitReady: async () => undefined } as never,
      linkSettings,
    });
  }, { prefix: "/rest" });
  return app;
};

/** T-API (autobyteus-749): `GET/PUT /rest/applications/:applicationId/link-settings`. */
describe("application link-settings REST routes", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("GET answers whether AutoByteus asks before the application's links open", async () => {
    linkSettings.getLinkSettings.mockResolvedValueOnce({ askBeforeOpening: true });
    const app = await buildRestApp();
    try {
      const response = await app.inject({ method: "GET", url: "/rest/applications/pkg%3A%3Asignal-desk/link-settings" });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ askBeforeOpening: true });
      expect(linkSettings.getLinkSettings).toHaveBeenCalledExactlyOnceWith("pkg::signal-desk");
    } finally { await app.close(); }
  });

  it("PUT keeps the choice for the route's application", async () => {
    linkSettings.setLinkSettings.mockResolvedValueOnce({ askBeforeOpening: false });
    const app = await buildRestApp();
    try {
      const response = await app.inject({ method: "PUT", url: "/rest/applications/app-1/link-settings", payload: { askBeforeOpening: false } });
      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ askBeforeOpening: false });
      expect(linkSettings.setLinkSettings).toHaveBeenCalledExactlyOnceWith("app-1", { askBeforeOpening: false });
    } finally { await app.close(); }
  });

  it("PUT refuses any other body before calling the service", async () => {
    const app = await buildRestApp();
    try {
      for (const payload of [{}, { askBeforeOpening: "no" }, { askBeforeOpening: false, extra: 1 }]) {
        const response = await app.inject({ method: "PUT", url: "/rest/applications/app-1/link-settings", payload });
        expect(response.statusCode).toBe(400);
      }
      expect(linkSettings.setLinkSettings).not.toHaveBeenCalled();
    } finally { await app.close(); }
  });

  it("answers 404 for an application that is not installed", async () => {
    linkSettings.getLinkSettings.mockRejectedValueOnce(new Error("Application 'gone' was not found."));
    const app = await buildRestApp();
    try {
      const response = await app.inject({ method: "GET", url: "/rest/applications/gone/link-settings" });
      expect(response.statusCode).toBe(404);
    } finally { await app.close(); }
  });
});
