import fs from "node:fs";
import path from "node:path";
import { initializePrisma, shutdownPrisma } from "repository_prisma";
import { getTestDatabasePath } from "../setup/prisma-test-config.js";

/**
 * A server's database is always its data folder's own (autobyteus-623). An in-process test that moves `AppConfig` to
 * its own data folder and opens the database through it (the secret vault, for example) gets a migrated database there:
 * a copy of the shared test data folder's migrated database at the config's location, with `repository_prisma` bound
 * to it. Call the returned function to bind `repository_prisma` back to the shared test database.
 */
export const useMigratedTestDatabase = async (
  location: Readonly<{ databasePath: string; databaseUrl: string }>,
): Promise<() => Promise<void>> => {
  if (!fs.existsSync(location.databasePath)) {
    fs.mkdirSync(path.dirname(location.databasePath), { recursive: true });
    fs.copyFileSync(getTestDatabasePath(), location.databasePath);
  }
  await shutdownPrisma();
  await initializePrisma({ datasourceUrl: location.databaseUrl });
  return async () => {
    await shutdownPrisma();
    await initializePrisma({ datasourceUrl: process.env.DATABASE_URL });
  };
};
