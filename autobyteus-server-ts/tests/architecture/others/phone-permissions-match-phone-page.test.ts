// The phone list's GraphQL part is what the phone page sends, no more and no less (autobyteus-782, node access model NA-7).
// The web records which of its operations a phone sends (`scripts/mobile-build-checks.mjs`, `phoneOperations`); this
// resolves each of those names to the root fields its document selects and holds the node's two lists to them.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { Kind, parse, type OperationDefinitionNode } from "graphql";
import { describe, expect, it } from "vitest";
import { PHONE_MUTATIONS, PHONE_QUERIES } from "../../../src/api/security/phone-permissions.js";
import { WHOLE_TREE_SCAN_TIMEOUT_MS } from "../../helpers/whole-tree-scan-timeout.js";

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), "../../../../autobyteus-web");
/** Build outputs, generated documents (only some of them are current), tests and the demo's own answers. */
const NOT_PHONE_SOURCE = /^(node_modules|\.nuxt|\.output|dist.*|electron-dist|generated|resources|__tests__|tests|demo)$/;
/** `query Name(` or `mutation Name {` inside a template literal. */
const OPERATION_HEAD = /\b(query|mutation)\s+([A-Z][A-Za-z0-9_]*)\s*(?=[({])/g;

type Operation = { kinds: Set<string>; rootFields: Set<string>; problems: string[] };

const sourceFiles = (directory: string): string[] => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const full = join(directory, entry.name);
  if (entry.isDirectory()) return NOT_PHONE_SOURCE.test(entry.name) ? [] : sourceFiles(full);
  return /\.(ts|vue|m?js)$/.test(entry.name) ? [full] : [];
});

/**
 * The operation's text from its head to the brace that closes its selection set. A `${…}` inside a selection set stands
 * for fields of a nested type; at the root it could add a root field this cannot see, so it is a problem.
 */
const operationText = (source: string, start: number): { text: string; problem: string | null } => {
  let parentheses = 0;
  let depth = 0;
  let text = "";
  let problem: string | null = null;
  for (let index = start; index < source.length; index += 1) {
    if (source[index] === "$" && source[index + 1] === "{") {
      if (depth === 1) problem = "a root selection is interpolated";
      text += " __typename ";
      index = source.indexOf("}", index);
      continue;
    }
    const character = source[index]!;
    text += character;
    if (character === "(") parentheses += 1;
    else if (character === ")") parentheses -= 1;
    else if (character === "{" && parentheses === 0) depth += 1;
    else if (character === "}" && parentheses === 0) {
      depth -= 1;
      if (depth === 0) break;
    }
  }
  return { text, problem };
};

const webOperations = (): Map<string, Operation> => {
  const operations = new Map<string, Operation>();
  for (const file of sourceFiles(WEB)) {
    const source = readFileSync(file, "utf8");
    for (const head of source.matchAll(OPERATION_HEAD)) {
      const name = head[2]!;
      const operation = operations.get(name) ?? { kinds: new Set(), rootFields: new Set(), problems: [] };
      operations.set(name, operation);
      operation.kinds.add(head[1]!);
      const { text, problem } = operationText(source, head.index);
      if (problem) operation.problems.push(`${relative(WEB, file)}: ${problem}`);
      try {
        const definition = parse(text).definitions[0] as OperationDefinitionNode;
        for (const selection of definition.selectionSet.selections) {
          if (selection.kind !== Kind.FIELD) operation.problems.push(`${relative(WEB, file)}: a root selection is a fragment`);
          // `__typename` names the type itself: it has no resolver, so no list names it.
          else if (selection.name.value !== "__typename") operation.rootFields.add(selection.name.value);
        }
      } catch (error) {
        operation.problems.push(`${relative(WEB, file)}: ${String(error).split("\n")[0]}`);
      }
    }
  }
  return operations;
};

describe("phone list and phone page", () => {
  it("lists exactly the root fields of the operations the web records as sent by a phone", async () => {
    const { phoneOperations } = await import(pathToFileURL(join(WEB, "scripts", "mobile-build-checks.mjs")).href);
    const sent = [...(phoneOperations(WEB) as Set<string>)].sort();
    expect(sent.length).toBeGreaterThan(0);
    const known = webOperations();

    const unresolved: string[] = [];
    const queries = new Set<string>();
    const mutations = new Set<string>();
    for (const name of sent) {
      const operation = known.get(name);
      if (!operation) { unresolved.push(`${name}: no document in the web source`); continue; }
      if (operation.problems.length > 0 || operation.kinds.size !== 1) {
        unresolved.push(`${name}: ${operation.problems.join("; ") || "is both a query and a mutation"}`);
        continue;
      }
      const target = operation.kinds.has("query") ? queries : mutations;
      for (const field of operation.rootFields) target.add(field);
    }
    expect(unresolved, "phone operations this test cannot resolve to root fields").toEqual([]);

    expect([...PHONE_QUERIES].sort()).toEqual([...queries].sort());
    expect([...PHONE_MUTATIONS].sort()).toEqual([...mutations].sort());
  }, WHOLE_TREE_SCAN_TIMEOUT_MS);
});
