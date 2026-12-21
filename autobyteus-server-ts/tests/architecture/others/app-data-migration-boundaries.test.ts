import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";
import { WHOLE_TREE_SCAN_TIMEOUT_MS } from "../../helpers/whole-tree-scan-timeout.js";

/**
 * The sealed app-data migration area (autobyteus-280, REQ-003..005, DS-004).
 *
 * - Production code (`src/` outside `app-data-migrations/`) imports only the runner contract: the runner, the
 *   registry, `domain/**` and `repositories/**`.
 * - Migration code (`migrations/**`, `frozen/**`) imports only `domain/**`, `frozen/**`, its own folder,
 *   `config/prisma-client-factory.ts`, node APIs and third-party libraries; never production code, `autobyteus-ts` or an
 *   `@autobyteus/*` workspace package.
 *   A migration folder never imports another migration folder, and `frozen/**` imports no migration folder, so
 *   retiring one migration deletes its folder without touching another (SR-003).
 * - `domain/**` is shared by both sides, so it imports only itself, node APIs and third-party libraries.
 * - Every `frozen/` file is reached from some migration folder; otherwise it is reported unused.
 */

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../../../src");
const AREA = "app-data-migrations";
const CONTRACT_FILES = new Set([`${AREA}/app-data-migration-runner.ts`, `${AREA}/app-data-migration-registry.ts`]);
const CONTRACT_FOLDERS = [`${AREA}/domain/`, `${AREA}/repositories/`];
const MIGRATION_DATABASE_CLIENT = "config/prisma-client-factory.ts";
// The repository's own packages: `autobyteus-ts` and the `@autobyteus/*` workspace packages.
const WORKSPACE_PACKAGE = /^(?:autobyteus(?:-[a-z-]+)?|@autobyteus\/[a-z0-9-]+)(?:\/|$)/;

type Violation = { importer: string; target: string; rule: string };
type BoundaryReport = { violations: Violation[]; unusedFrozenFiles: string[] };

const listTsFiles = (root: string): string[] => readdirSync(root).flatMap((name) => {
  const path = join(root, name);
  if (statSync(path).isDirectory()) return listTsFiles(path);
  return path.endsWith(".ts") && !path.endsWith(".d.ts") ? [path] : [];
});

const toKey = (srcRoot: string, path: string): string => relative(srcRoot, path).split(sep).join("/");

const resolveRelative = (importer: string, specifier: string): string => {
  const base = resolve(dirname(importer), specifier);
  const candidates = [base, base.replace(/\.js$/, ".ts"), `${base}.ts`, join(base, "index.ts")];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? base;
};

const importSpecifiers = (path: string): string[] =>
  ts.preProcessFile(readFileSync(path, "utf8"), true, true).importedFiles.map((file) => file.fileName);

const isUnder = (key: string, folders: readonly string[]): boolean => folders.some((folder) => key.startsWith(folder));
const isContract = (key: string): boolean => CONTRACT_FILES.has(key) || isUnder(key, CONTRACT_FOLDERS);
const isDomain = (key: string): boolean => key.startsWith(`${AREA}/domain/`);
const inArea = (key: string): boolean => key.startsWith(`${AREA}/`);
const isFrozen = (key: string): boolean => key.startsWith(`${AREA}/frozen/`);
/** The migration folder a file belongs to, or null outside `migrations/<name>/`. */
const migrationFolder = (key: string): string | null =>
  key.startsWith(`${AREA}/migrations/`) ? key.split("/").slice(0, 3).join("/") : null;
// Everything in the area that is not the contract is migration code.
const isSealed = (key: string): boolean => inArea(key) && !isContract(key);

const checkAppDataMigrationBoundaries = (srcRoot: string): BoundaryReport => {
  const violations: Violation[] = [];
  const areaEdges = new Map<string, string[]>();
  for (const file of listTsFiles(srcRoot)) {
    const importer = toKey(srcRoot, file);
    for (const specifier of importSpecifiers(file)) {
      if (!specifier.startsWith(".")) {
        if ((isSealed(importer) || isDomain(importer)) && WORKSPACE_PACKAGE.test(specifier)) {
          violations.push({ importer, target: specifier, rule: "migration code imports a workspace package" });
        }
        continue;
      }
      const target = toKey(srcRoot, resolveRelative(file, specifier));
      if (inArea(importer)) areaEdges.set(importer, [...(areaEdges.get(importer) ?? []), target]);
      if (!inArea(importer)) {
        if (inArea(target) && !isContract(target)) {
          violations.push({ importer, target, rule: "production code imports migration code" });
        }
      } else if (isDomain(importer)) {
        if (!isDomain(target)) violations.push({ importer, target, rule: "the shared contract domain imports beyond itself" });
      } else if (isSealed(importer)) {
        const allowed = isDomain(target) || isSealed(target) || target === MIGRATION_DATABASE_CLIENT;
        if (!allowed) violations.push({ importer, target, rule: "migration code imports production code or the runner" });
        else if (migrationFolder(target) && migrationFolder(target) !== migrationFolder(importer)) {
          violations.push({ importer, target, rule: isFrozen(importer)
            ? "the frozen layer imports a migration folder"
            : "a migration folder imports another migration folder" });
        }
      }
    }
  }

  const reached = new Set<string>();
  const pending = [...areaEdges.keys()].filter((key) => key.startsWith(`${AREA}/migrations/`));
  while (pending.length > 0) {
    const key = pending.pop()!;
    if (reached.has(key)) continue;
    reached.add(key);
    pending.push(...(areaEdges.get(key) ?? []));
  }
  const frozenRoot = join(srcRoot, AREA, "frozen");
  const unusedFrozenFiles = existsSync(frozenRoot)
    ? listTsFiles(frozenRoot).map((file) => toKey(srcRoot, file)).filter((key) => !reached.has(key)).sort()
    : [];
  return { violations, unusedFrozenFiles };
};

const asKeys = (violations: readonly Violation[]): string[] =>
  [...new Set(violations.map((violation) => `${violation.importer} -> ${violation.target}`))].sort();

describe("sealed app-data migration area", () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
  });

  it("allows no import between production code and migration code, nor between migration folders", () => {
    expect(asKeys(checkAppDataMigrationBoundaries(SRC).violations)).toEqual([]);
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);

  it("reaches every frozen file from a migration folder", () => {
    expect(checkAppDataMigrationBoundaries(SRC).unusedFrozenFiles).toEqual([]);
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);

  it("fails on each kind of crossing and reports an unused frozen file", () => {
    const root = mkdtempSync(join(tmpdir(), "app-data-migration-boundaries-"));
    roots.push(root);
    const write = (key: string, text: string) => {
      mkdirSync(dirname(join(root, key)), { recursive: true });
      writeFileSync(join(root, key), text);
    };
    write("config/prisma-client-factory.ts", "export const createConfiguredPrismaClient = () => null;\n");
    write("runs/run-store.ts", "export const readRun = () => null;\n");
    write(`${AREA}/app-data-migration-runner.ts`, "export class AppDataMigrationRunner {}\n");
    write(`${AREA}/domain/app-data-migration-types.ts`, "export type AppDataCapability = string;\n");
    write(`${AREA}/frozen/server/runs/run-store.ts`, "export const readRun = () => null;\n");
    write(`${AREA}/frozen/server/runs/orphan.ts`, "export const orphan = 1;\n");
    write(`${AREA}/migrations/m0/m0.ts`, 'export const M0_MIGRATION_ID = "m0";\n');
    write(`${AREA}/frozen/shared.ts`, 'export { M0_MIGRATION_ID } from "../migrations/m0/m0.js";\n');
    write(`${AREA}/migrations/m1/m1.ts`, [
      'import type { AppDataCapability } from "../../domain/app-data-migration-types.js";',
      'import { createConfiguredPrismaClient } from "../../../config/prisma-client-factory.js";',
      'import { readRun as frozenReadRun } from "../../frozen/server/runs/run-store.js";',
      'import { readRun } from "../../../runs/run-store.js";',
      'import { AppDataMigrationRunner } from "../../app-data-migration-runner.js";',
      'import { M0_MIGRATION_ID } from "../m0/m0.js";',
      'import "../../frozen/shared.js";',
      'export { LLMProvider } from "autobyteus-ts";',
      'import type { ApplicationExecutionContext } from "@autobyteus/application-sdk-contracts";',
      "",
    ].join("\n"));
    write("server-runtime.ts", [
      'import { AppDataMigrationRunner } from "./app-data-migrations/app-data-migration-runner.js";',
      'const load = () => import("./app-data-migrations/migrations/m1/m1.js");',
      "",
    ].join("\n"));

    const report = checkAppDataMigrationBoundaries(root);

    expect(asKeys(report.violations)).toEqual([
      `${AREA}/frozen/shared.ts -> ${AREA}/migrations/m0/m0.ts`,
      `${AREA}/migrations/m1/m1.ts -> @autobyteus/application-sdk-contracts`,
      `${AREA}/migrations/m1/m1.ts -> ${AREA}/app-data-migration-runner.ts`,
      `${AREA}/migrations/m1/m1.ts -> ${AREA}/migrations/m0/m0.ts`,
      `${AREA}/migrations/m1/m1.ts -> autobyteus-ts`,
      `${AREA}/migrations/m1/m1.ts -> runs/run-store.ts`,
      `server-runtime.ts -> ${AREA}/migrations/m1/m1.ts`,
    ]);
    expect(report.unusedFrozenFiles).toEqual([`${AREA}/frozen/server/runs/orphan.ts`]);
  });
});
