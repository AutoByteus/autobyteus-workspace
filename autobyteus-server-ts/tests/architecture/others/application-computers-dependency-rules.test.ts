import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { WHOLE_TREE_SCAN_TIMEOUT_MS } from "../../helpers/whole-tree-scan-timeout.js";

/**
 * The forbidden edges of autobyteus-752's planned dependency graph (design spec "Dependency Rules", SR-006). Imports
 * are read with the TypeScript parser, type-only imports included.
 * - `application-orchestration/**` never imports `application-computers/**`: run control, catalog transition and the
 *   host service ask through `ApplicationComputerRemoval`, their own port (the back edge closed a module cycle).
 * - `computers/**` imports no `application-*` module and no `agent-execution/**`: the manager announces, and
 *   `isRunActive` is passed in by the composition root.
 * - The page computer routes never import `computers/**`: they go through `ApplicationComputerService`.
 */
const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../../../src");

const listTsFiles = (root: string): string[] => readdirSync(root).flatMap((name) => {
  const path = join(root, name);
  if (statSync(path).isDirectory()) return listTsFiles(path);
  return path.endsWith(".ts") && !path.endsWith(".d.ts") ? [path] : [];
});

const toKey = (path: string): string => relative(SRC, path).split(sep).join("/");

const resolveRelative = (importer: string, specifier: string): string => {
  const base = resolve(dirname(importer), specifier);
  const candidates = [base, base.replace(/\.js$/, ".ts"), `${base}.ts`, join(base, "index.ts")];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? base;
};

/** Every `src/` file a file imports (relative specifiers only), as keys under `src/`. */
const sourceImports = (path: string): string[] =>
  ts.preProcessFile(readFileSync(path, "utf8"), true, true).importedFiles
    .map((file) => file.fileName)
    .filter((specifier) => specifier.startsWith("."))
    .map((specifier) => toKey(resolveRelative(path, specifier)));

const violations = (importers: (key: string) => boolean, forbidden: (target: string) => boolean): string[] =>
  listTsFiles(SRC)
    .filter((path) => importers(toKey(path)))
    .flatMap((path) => sourceImports(path).filter(forbidden).map((target) => `${toKey(path)} -> ${target}`));

describe("autobyteus-752 dependency rules (SR-006)", () => {
  it("application-orchestration never imports application-computers (it asks through ApplicationComputerRemoval)", () => {
    expect(violations(
      (key) => key.startsWith("application-orchestration/"),
      (target) => target.startsWith("application-computers/"),
    )).toEqual([]);
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);

  it("the computer manager's module imports no application module and no agent execution", () => {
    expect(violations(
      (key) => key.startsWith("computers/"),
      (target) => /^application-[^/]+\//.test(target) || target.startsWith("agent-execution/"),
    )).toEqual([]);
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);

  it("the page computer routes reach computers only through ApplicationComputerService", () => {
    const pageRoutes = new Set(["api/rest/application-page-computers.ts", "api/websocket/application-page-computer-desktop.ts"]);
    expect([...pageRoutes].every((key) => existsSync(join(SRC, key)))).toBe(true);
    expect(violations((key) => pageRoutes.has(key), (target) => target.startsWith("computers/"))).toEqual([]);
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);
});
