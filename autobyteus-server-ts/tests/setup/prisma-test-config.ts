import { serverDatabasePath } from "../../src/config/server-database-location.js";
import fs from "node:fs";
import path from "node:path";

/**
 * The shared data folder of in-process server tests (autobyteus-623 DS-2). A server's database is always its data
 * folder's own (`<data dir>/db/test.db` with `APP_ENV=test`), so the in-process tests share this folder: the global
 * setup migrates its database once, `prisma-env.ts` points the config provider and `repository_prisma` at it.
 */
export const getTestDataDir = (): string => path.resolve(process.cwd(), "tests", ".tmp", "server-data");

/** Creates the shared test data folder and its `.env` when missing. */
export const ensureTestDataDir = (): string => {
  const dataDir = getTestDataDir();
  fs.mkdirSync(path.join(dataDir, "db"), { recursive: true });
  const envPath = path.join(dataDir, ".env");
  if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath, "APP_ENV=test\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:8000\n", { mode: 0o600 });
  }
  return dataDir;
};

export const getTestDatabasePath = (): string => serverDatabasePath(getTestDataDir(), "test");

export const getTestDatabaseUrl = (): string => `file:${getTestDatabasePath().replace(/\\/g, "/")}`;
