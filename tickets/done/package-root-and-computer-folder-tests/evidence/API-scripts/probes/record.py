import sys
# API-08: temporary recording edit of unreadable-package-root.test.ts (reverted by git checkout afterwards)
F = "autobyteus-server-ts/tests/unit/agent-package-definitions/unreadable-package-root.test.ts"
s = open(F).read()
def rep(old, new):
    global s
    if s.count(old) != 1:
        print(f"!! pattern occurs {s.count(old)} times, not 1: {old!r}"); sys.exit(3)
    s = s.replace(old, new)
rep('import { chmodSync, mkdtempSync, readdirSync, rmSync } from "node:fs";',
    'import { appendFileSync, chmodSync, createReadStream, existsSync, mkdtempSync, readdirSync, rmSync, statSync } from "node:fs";')
rep('import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";',
    'import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";')
rep('/** Whether this process reads a folder that has no permissions',
    'const __log = (line: string) => appendFileSync(process.env.NODE_API109_LOG ?? "/dev/null", `${expect.getState().currentTestName ?? "(module)"} | ${line}\\n`);\n/** Whether this process reads a folder that has no permissions')
rep('})();\n\ntype Reader', '})();\n__log(`ignoresPermissions=${ignoresPermissions}`);\n\ntype Reader')
rep('const denyReads = (folder: string): void => {\n  vi.restoreAllMocks();\n',
    'const denyReads = (folder: string): void => {\n  __log(`denyReads ${folder.replace(base, "<base>")}`);\n  vi.restoreAllMocks();\n')
rep('below(target) || (folderToo && target === folder) ? Promise.reject(refusal(target as string))',
    'below(target) || (folderToo && target === folder) ? (__log(`refused ${name} ${String(target).replace(base, "<base>")}`), Promise.reject(refusal(target as string)))')
rep('  await fs.chmod(folder, mode);\n  if (!ignoresPermissions) return;',
    '  await fs.chmod(folder, mode);\n  __log(`chmod ${mode.toString(8)} done (stand-in ${ignoresPermissions ? "eligible" : "inactive"})`);\n  if (!ignoresPermissions) return;')
rep('  else vi.restoreAllMocks();\n', '  else { __log("lift (restoreAllMocks)"); vi.restoreAllMocks(); }\n')
s += '''
const verdict = async (label: string, call: () => unknown) => {
  try { await call(); __log(`TABLE ${label} => ok`); } catch (error) { __log(`TABLE ${label} => ${(error as NodeJS.ErrnoException).code ?? String(error)}`); }
};
it("fidelity table (temporary recording)", async () => {
  const folder = path.join(external, "agents");
  const child = path.join(folder, "ext");
  const file = path.join(child, "agent.md");
  const t = path.join(folder, "f.txt");
  await fs.writeFile(t, "x");
  await chmod(0o000);
  await verdict("on the folder: stat", () => fs.stat(folder));
  await verdict("on the folder: lstat", () => fs.lstat(folder));
  await verdict("on the folder: access(F_OK)", () => fs.access(folder, 0));
  await verdict("on the folder: access(R_OK)", () => fs.access(folder, 4));
  await verdict("on the folder: realpath", () => fs.realpath(folder));
  await verdict("on the folder: readdir", () => fs.readdir(folder));
  await verdict("on the folder: readdir withFileTypes", () => fs.readdir(folder, { withFileTypes: true }));
  await verdict("on the folder: opendir", async () => { const d = await fs.opendir(folder); await d.close(); });
  await verdict("on the folder: open(r)", async () => { const h = await fs.open(folder, "r"); await h.close(); });
  await verdict("on the folder: readFile", () => fs.readFile(folder));
  await verdict("below: stat(file)", () => fs.stat(t));
  await verdict("below: lstat(file)", () => fs.lstat(t));
  await verdict("below: access(file, R_OK)", () => fs.access(t, 4));
  await verdict("below: realpath(file)", () => fs.realpath(t));
  await verdict("below: readFile(file)", () => fs.readFile(t));
  await verdict("below: open(file, r)", async () => { const h = await fs.open(t, "r"); await h.close(); });
  await verdict("below: readdir(child folder)", () => fs.readdir(child));
  await verdict("below: opendir(child folder)", async () => { const d = await fs.opendir(child); await d.close(); });
  await verdict("below: stat(grandchild file)", () => fs.stat(file));
  await verdict("below: readFile(grandchild file)", () => fs.readFile(file));
  await verdict("sync fs: readdirSync(folder)", () => readdirSync(folder));
  await verdict("sync fs: statSync(file below)", () => statSync(t));
  await verdict("sync fs: existsSync(file below)", () => { if (!existsSync(t)) throw Object.assign(new Error("false"), { code: "returned-false" }); });
  await verdict("stream: createReadStream(file below)", () => new Promise((resolve, reject) => { const stream = createReadStream(t); stream.on("error", reject); stream.on("data", () => undefined); stream.on("close", resolve); }));
  await verdict("write below: writeFile(new file)", () => fs.writeFile(path.join(folder, "new.txt"), "y"));
  await verdict("write below: mkdir(new folder)", () => fs.mkdir(path.join(folder, "newdir")));
  await verdict("write below: rename(file)", () => fs.rename(t, path.join(folder, "g.txt")));
  await verdict("write below: copyFile(file to outside)", () => fs.copyFile(path.join(folder, "g.txt"), path.join(base, "copy.txt")));
  await verdict("write below: rm(file)", () => fs.rm(path.join(folder, "g.txt")));
  await chmod(0o755);
});
afterAll(() => __log(`END isMockFunction ${(["readdir", "opendir", "readFile", "open", "stat", "lstat", "access", "realpath"] as const).map((name) => `${name}=${vi.isMockFunction(fs[name])}`).join(" ")}`));
'''
open(F, "w").write(s)
print("recording edit applied;", len(s.splitlines()), "lines")
