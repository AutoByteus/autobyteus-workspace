import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { WHOLE_TREE_SCAN_TIMEOUT_MS } from "../../helpers/whole-tree-scan-timeout.js";

/**
 * autobyteus-39 CR-006 (ARCH-REV-004 N-B4): application storage opens its SQLite files only through
 * `openApplicationDatabase`, which owns the busy wait. A bare `new DatabaseSync(` there would quietly drop the wait,
 * and the standalone `config` command and the host would refuse each other's writes again.
 */
const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../../../src");
const OWNER = "application-storage/utils/open-application-database.ts";
/** The application storage roots: every database file the host and the `config` command share lives under them. */
const APPLICATION_STORAGE_ROOTS = ["application-storage", "application-orchestration/stores", "application-engine/services"];
/**
 * Bare opens elsewhere in the server, each with the reason it is not application storage's. A new one must be added
 * here on purpose (or use `openApplicationDatabase` if it opens an application's storage).
 */
const EXCLUDED_BARE_OPENS: Readonly<Record<string, string>> = {
  // Migration-owned code that runs once at host startup, before the command can open the data dir (SR-006 "Not changed").
  "app-data-migrations/migrations/custom-provider-readable-id/custom-provider-readable-id-application-selector-migrator.ts":
    "one-time app-data migrator, outside CR-006",
  // autobyteus-732: the folder migration runs once at host startup; `config` refuses while folders still wait for it.
  "app-data-migrations/migrations/application-short-folders/application-folder-records.ts":
    "one-time app-data migration (record A), outside CR-006",
  "app-data-migrations/migrations/application-short-folders/application-folder-references.ts":
    "one-time app-data migration (saved launch overrides), outside CR-006",
  "app-data-migrations/migrations/application-short-folders/frozen/released-application-identity-of-folder.ts":
    "one-time app-data migration (released identity rule, read only), outside CR-006",
  // Other subsystems, already in WAL mode, never opened by the command.
  "memory-search/store/memory-search-store.ts": "memory search index (WAL)",
  "embeddings/store/embedding-vector-store.ts": "embedding vectors (WAL)",
  // autobyteus-779: an editable isolated instance's writer into the shared test vault (its own busy_timeout); the
  // test vault is never an application's storage and the `config` command never opens it.
  "secret-management/test-vault/editable-test-vault.ts": "test-vault writer of an editable isolated instance",
};

const listFiles = (root: string): string[] => readdirSync(root).flatMap((name) => {
  const path = join(root, name);
  return statSync(path).isDirectory() ? listFiles(path) : [path];
});
const bareOpensUnder = (root: string): string[] => listFiles(root)
  .filter((path) => path.endsWith(".ts"))
  .filter((path) => /\bnew\s+DatabaseSync\s*\(/.test(readFileSync(path, "utf8")))
  .map((path) => relative(SRC, path))
  .sort();

describe("application database opens", () => {
  it("application storage has no bare new DatabaseSync( outside openApplicationDatabase", () => {
    const bare = APPLICATION_STORAGE_ROOTS.flatMap((root) => bareOpensUnder(join(SRC, root)));
    expect(bare).toEqual([OWNER]);
  });

  it("every other bare open in the server is an explicitly excluded one", () => {
    const elsewhere = bareOpensUnder(SRC).filter((path) => path !== OWNER);
    expect(elsewhere).toEqual(Object.keys(EXCLUDED_BARE_OPENS).sort());
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);
});
