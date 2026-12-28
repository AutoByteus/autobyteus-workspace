import { readFileSync, readdirSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * autobyteus-834: a production install holds only `dependencies`. A package the compiled server imports that is declared
 * elsewhere, or only comes along with another package, is found in a developer's workspace and missing where the server is
 * installed. The stream carrier's `ws` was such a case: every extension stream of an installed node ended at once.
 */
const SERVER = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const manifest = JSON.parse(readFileSync(join(SERVER, "package.json"), "utf8")) as { dependencies: Record<string, string> };

const sources = (folder: string): string[] => readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
  const full = join(folder, entry.name);
  if (entry.isDirectory()) return sources(full);
  return entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts") ? [full] : [];
});

/** What the compiled file imports: transpiling drops the imports that only name types. */
const runtimeImports = (file: string): string[] => {
  const { outputText } = ts.transpileModule(readFileSync(file, "utf8"), {
    fileName: file,
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, experimentalDecorators: true, emitDecoratorMetadata: true },
  });
  return ts.preProcessFile(outputText, true, true).importedFiles.map((imported) => imported.fileName);
};

const packageOf = (specifier: string): string | null => {
  if (specifier.startsWith(".") || specifier.startsWith("/") || specifier.startsWith("node:")) return null;
  const name = specifier.split("/").slice(0, specifier.startsWith("@") ? 2 : 1).join("/");
  return builtinModules.includes(name) ? null : name;
};

describe("the server's runtime imports", () => {
  it("are all production dependencies", () => {
    const undeclared = sources(join(SERVER, "src")).flatMap((file) => runtimeImports(file)
      .map(packageOf)
      .filter((name): name is string => name !== null && !(name in manifest.dependencies))
      .map((name) => `${name} in ${relative(SERVER, file)}`));
    expect(undeclared).toEqual([]);
  }, 120_000);
});
