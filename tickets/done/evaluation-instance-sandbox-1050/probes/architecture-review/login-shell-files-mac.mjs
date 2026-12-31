// autobyteus-1050, ARCH-REV-004: shell files that call path_helper themselves, inside the shipped sandbox plus the rule of SR-008.
// "old" is the line Homebrew 4.3.19 to 6 writes OUTSIDE; inside, `brew shellenv` finds path_helper not executable and does not write it.
// usage: node login-shell-files-mac.mjs <server folder holding dist/>
import { spawnSync } from "node:child_process";
import crypto from "node:crypto"; import fs from "node:fs"; import os from "node:os"; import path from "node:path";
const server = process.argv[2];
const load = (n) => import(path.join(server, "dist", "evaluation-instances", n));
const { EvaluationInstanceFolder } = await load("evaluation-instance-folder.js");
const { EvaluationInstanceSandbox } = await load("evaluation-instance-sandbox.js");
const folder = EvaluationInstanceFolder.create("archr4", `ei_${crypto.randomBytes(5).toString("hex")}`);
const home = fs.mkdtempSync("/private/tmp/arch-home-");
try {
  const old = 'eval "$(/usr/bin/env PATH_HELPER_ROOT="/opt/homebrew" /usr/libexec/path_helper -s)"\n';
  const own = 'eval "$(/usr/libexec/path_helper -s)"\n';
  const guarded = 'if [ -x /usr/libexec/path_helper ]; then eval "$(/usr/libexec/path_helper -s)"; fi\n';
  const env = { HOME: home, ZDOTDIR: home, USER: "x", SHELL: "/bin/zsh", TERM: "dumb", TMPDIR: os.tmpdir(), PATH: "/usr/bin:/bin:/usr/sbin:/sbin" };
  const sandbox = new EvaluationInstanceSandbox({ home, dataFolder: path.join(home, ".autobyteus"), workspaces: async () => [],
    program: { execPath: process.execPath, serverFile: path.join(server, "dist", "app.js"), electron: false } });
  const p = await sandbox.prepare({ folder, packages: [], env, programFiles: [] });
  if (!p.launcher) throw new Error(p.withoutSandbox);
  const { PATH_HELPER_ROOT: root, ...rest } = p.env;
  const listed = ["/etc/paths", ...fs.readdirSync("/etc/paths.d").sort().map((n) => `/etc/paths.d/${n}`)].flatMap((f) => fs.readFileSync(f, "utf8").split("\n").filter(Boolean));
  const joined = [...new Set([folder.commandsFolder, ...env.PATH.split(":"), ...listed])].join(":");
  const go = (title, e) => { for (const [what, text] of Object.entries({ plain: "", old, own, guarded })) {
    for (const f of [".zprofile", ".bash_profile"]) fs.writeFileSync(path.join(home, f), text);
    for (const [s, a] of [["zsh", "-lc"], ["bash", "-lc"], ["tcsh", "-c"]]) {
      if (s === "tcsh" && what !== "plain") continue;
      const r = spawnSync(p.launcher, [`/bin/${s}`, a, 'which ps; which brew; true'], { env: e, cwd: folder.workFolder, encoding: "utf8", timeout: 30000, input: "" });
      console.log(`${title} | ${what} | ${s} ${a}: ${r.status} ${r.stdout.trim().replaceAll(folder.root, "<i>").replaceAll("\n", " ")} | err: ${r.stderr.trim()}`);
    } } };
  go("shipped", { ...env, ...rest, PATH_HELPER_ROOT: root });
  fs.chmodSync(folder.sandboxFile, 0o600); fs.appendFileSync(folder.sandboxFile, '(deny process-exec* (literal "/usr/libexec/path_helper"))\n');
  go("SR-008", { ...env, ...rest, PATH: joined });
  // is -x really false, and is one instance inside another the same?
  const x = spawnSync(p.launcher, ["/bin/sh", "-c", '[ -x /usr/libexec/path_helper ]; echo "x=$?"; ls -l /usr/libexec/path_helper'], { env: { ...env, ...rest, PATH: joined }, encoding: "utf8", timeout: 30000, input: "" });
  console.log(x.stdout.trim(), x.stderr.trim());
} finally { folder.remove(); fs.rmSync(home, { recursive: true, force: true }); }
