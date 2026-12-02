import path from "node:path";

/**
 * The database a server opens (autobyteus-623 SR-004): `<data folder>/db/<name>.db`, named by `APP_ENV`:
 * `development.db`, `test.db`, otherwise `production.db`. The one owner of the rule; `AppConfig` and the tests that
 * read or place a server's database file use it (autobyteus-707).
 */
export const serverDatabasePath = (dataDir: string, appEnv: string | undefined): string => {
  const name = appEnv === "development" || appEnv === "test" ? appEnv : "production";
  return path.resolve(dataDir, "db", `${name}.db`);
};
