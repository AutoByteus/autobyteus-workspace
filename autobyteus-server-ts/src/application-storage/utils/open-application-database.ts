import { DatabaseSync } from "node:sqlite";

/**
 * How long an application storage database waits for another connection's lock: the same bound Prisma uses for the
 * data dir's own database (autobyteus-39 CR-006, SD-04). A lock held longer means something is stuck; the open or the
 * statement then fails with SQLITE_BUSY as before.
 */
export const APPLICATION_DATABASE_BUSY_TIMEOUT_MS = 5000;

/**
 * The one way application storage opens its SQLite files (`platform.sqlite`, the app database, the global platform
 * database, the run-binding and journal stores). Every open waits up to the bound for a lock another connection holds,
 * in the host and in the standalone `config` command alike, so neither side's short writes fail the other.
 * `node:sqlite` honours `timeout` from Node 22.16 (23.10); earlier releases ignore it.
 */
export const openApplicationDatabase = (
  filePath: string,
  options: { readOnly?: boolean } = {},
): DatabaseSync => new DatabaseSync(filePath, {
  readOnly: options.readOnly === true,
  timeout: APPLICATION_DATABASE_BUSY_TIMEOUT_MS,
});
