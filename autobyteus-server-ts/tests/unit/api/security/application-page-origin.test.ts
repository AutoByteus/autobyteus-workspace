import { describe, expect, it } from "vitest";
import { admitsApplicationPageOrigin, isApplicationPagePath } from "../../../../src/api/security/application-page-origin.js";

describe("application page origin rule", () => {
  it("admits a request by the page route pattern it matched, never by its path alone", () => {
    for (const route of [
      "/rest/application-pages/:applicationId/:pageToken/assets/*",
      "/rest/application-pages/:applicationId/:pageToken/backend/graphql",
      "/ws/application-pages/:applicationId/:pageToken/backend/notifications",
    ]) {
      expect(admitsApplicationPageOrigin({ method: "GET", route, path: "/graphql" }), route).toBe(true);
    }
    for (const route of [undefined, "/graphql", "/rest/applications/:applicationId/configuration", "/ws/terminal/:workspaceId/:sessionId", "/rest/applications/:applicationId/page"]) {
      expect(admitsApplicationPageOrigin({ method: "POST", route, path: "/rest/application-pages/a/b/backend/graphql" }), String(route)).toBe(false);
    }
  });

  it("decides an OPTIONS request (a preflight) by its path", () => {
    expect(admitsApplicationPageOrigin({ method: "OPTIONS", route: "*", path: "/rest/application-pages/a/b/backend/graphql" })).toBe(true);
    expect(admitsApplicationPageOrigin({ method: "options", route: "/rest/application-pages/:applicationId/:pageToken/backend/routes/*", path: "/rest/application-pages/a/b/backend/routes/x" })).toBe(true);
    expect(admitsApplicationPageOrigin({ method: "OPTIONS", route: "*", path: "/graphql" })).toBe(false);
    expect(admitsApplicationPageOrigin({ method: "OPTIONS", route: "*", path: "/rest/applications/a/configuration" })).toBe(false);
  });

  it("knows the REST and WebSocket page path prefixes only", () => {
    expect(isApplicationPagePath("/rest/application-pages/a/b")).toBe(true);
    expect(isApplicationPagePath("/ws/application-pages/a/b/backend/notifications")).toBe(true);
    expect(isApplicationPagePath("/rest/application-pagesx/a")).toBe(false);
    expect(isApplicationPagePath("/application-pages/a/b")).toBe(false);
  });
});
