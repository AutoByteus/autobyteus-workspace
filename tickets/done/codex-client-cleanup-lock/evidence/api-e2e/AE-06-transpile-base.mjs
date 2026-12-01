// Transpile the base versions (git show <base>:<file>) of the changed src files into a copy of dist (same layout).
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const [serverRoot, base, distCopy, ...files] = process.argv.slice(2);
const ts = createRequire(path.join(serverRoot, "package.json"))("typescript");
const config = ts.getParsedCommandLineOfConfigFile(path.join(serverRoot, "tsconfig.build.json"), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
for (const file of files) {
  const source = execFileSync("git", ["show", `${base}:autobyteus-server-ts/${file}`], { cwd: serverRoot, encoding: "utf8" });
  const out = ts.transpileModule(source, { compilerOptions: { ...config.options, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, verbatimModuleSyntax: false }, fileName: file }).outputText;
  const target = path.join(distCopy, file.replace(/^src\//, "").replace(/\.ts$/, ".js"));
  if (!fs.existsSync(target)) throw new Error(`no ${target}`);
  fs.writeFileSync(target, out);
  console.log("base ->", target.replace(distCopy, "<dist>"));
}
