import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { WHOLE_TREE_SCAN_TIMEOUT_MS } from "../../helpers/whole-tree-scan-timeout.js";

// autobyteus-72: what an application requires of the node's extensions only informs its screens and page. No launch or
// run may depend on it, and the extensions know nothing of applications. Direct imports only: launch code already
// reaches `extensions/` through long chains that predate this rule.
const srcRoot = fileURLToPath(new URL("../../../src/", import.meta.url));

const collect = (directory: string): string[] => fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const file = path.join(directory, entry.name);
  if (entry.isDirectory()) return collect(file);
  return entry.isFile() && file.endsWith(".ts") ? [file] : [];
});

const importsOf = (file: string): string[] => ts.preProcessFile(fs.readFileSync(file, "utf8")).importedFiles
  .filter(({ fileName }) => fileName.startsWith("."))
  .map(({ fileName }) => path.relative(srcRoot, path.resolve(path.dirname(file), fileName.replace(/\.js$/, ".ts"))));

const violations = (importers: string, forbidden: RegExp): string[] => collect(path.join(srcRoot, importers))
  .flatMap((file) => importsOf(file)
    .filter((imported) => forbidden.test(imported))
    .map((imported) => `${path.relative(srcRoot, file)} -> ${imported}`));

describe("application required extensions dependency rules", () => {
  it("no launch or run code imports the status or the extensions", () => {
    for (const importers of ["application-platform/launch-configuration", "application-orchestration"]) {
      expect(violations(importers, /(^|\/)(required-extensions|extensions)\//), importers).toEqual([]);
    }
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);

  it("the extensions import no application module", () => {
    expect(violations("extensions", /^application-[a-z-]+\//)).toEqual([]);
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);
});
