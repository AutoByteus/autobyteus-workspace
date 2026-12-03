import path from "node:path";
import { describe, expect, it } from "vitest";
import { serverDatabasePath } from "../../../src/config/server-database-location.js";

// autobyteus-707: the one naming rule of a server's database (autobyteus-623 SR-004), shared by AppConfig and the tests.
describe("serverDatabasePath", () => {
  it.each([
    ["development", "development.db"],
    ["test", "test.db"],
    ["production", "production.db"],
    [undefined, "production.db"],
    ["staging", "production.db"],
  ])("APP_ENV %s → %s under <data dir>/db", (appEnv, file) => {
    expect(serverDatabasePath("/made-up/data", appEnv)).toBe(path.resolve("/made-up/data", "db", file));
  });
});
