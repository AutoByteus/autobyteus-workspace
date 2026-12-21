import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { WHOLE_TREE_SCAN_TIMEOUT_MS } from "../../helpers/whole-tree-scan-timeout.js";

const SRC = resolve(dirname(fileURLToPath(import.meta.url)), "../../../src");

const listFiles = (root: string): string[] => readdirSync(root).flatMap((name) => {
  const path = join(root, name);
  return statSync(path).isDirectory() ? listFiles(path) : [path];
});

const importSpecifiers = (path: string): string[] =>
  Array.from(readFileSync(path, "utf8").matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)).map((match) => match[1]!);

/** Every source file outside `person-profile/` that imports a module of it. */
const importersOfPersonProfile = (): string[] => listFiles(SRC)
  .filter((path) => path.endsWith(".ts") && !relative(SRC, path).startsWith("person-profile/"))
  .filter((path) => importSpecifiers(path).some((specifier) => relative(SRC, resolve(dirname(path), specifier)).startsWith("person-profile/")))
  .map((path) => relative(SRC, path));

// autobyteus-674 REQ-005 (AC-004): the person's picture never reaches a model provider, an agent's input or context, a run
// transcript or a work journal. By construction: only its GraphQL resolver reads the person's profile.
describe("person profile boundaries", () => {
  it("is imported only by its GraphQL resolver", () => {
    expect(importersOfPersonProfile()).toEqual(["api/graphql/types/person-profile.ts"]);
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);

  it("imports nothing of agent execution, memory, journals, transcripts or run history", () => {
    const imports = listFiles(join(SRC, "person-profile")).filter((path) => path.endsWith(".ts"))
      .flatMap((path) => importSpecifiers(path).map((specifier) => relative(SRC, resolve(dirname(path), specifier))));
    expect(imports.filter((target) => /^(agent-execution|agent-memory|memory-search|memory-sync|agent-work-journal|run-history|agent-team-execution|agent-org-execution|agent-collaboration)\//.test(target))).toEqual([]);
  });
});
