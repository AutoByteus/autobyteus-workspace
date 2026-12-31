// autobyteus-1050, SR-008: login shells inside the built Mac sandbox, with the real home folder and this Mac's own lists.
// Each shell runs the command forms AC-004 names and `mktemp`, beside a program outside that it must not see. Folders a
// shell outside has in PATH and the one inside has not are listed. Control: the built profile with the rule taken out.
// In the control `zsh` still reaches the `ps` and `top` stand-ins: refused the system's, it goes on down PATH; `bash` and
// `sh` stop at the refusal (126).
// Adapted from probes/macos/login-shell-rule.mjs. Prints no home or instance paths.
// usage: node login-shells-built.mjs <server folder holding dist/>
import { execFileSync, spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [server] = process.argv.slice(2);
const load = (name) => import(path.join(server, "dist", "evaluation-instances", name));
const { EvaluationInstanceFolder } = await load("evaluation-instance-folder.js");
const { EvaluationInstanceSandbox } = await load("evaluation-instance-sandbox.js");
const RULE = '(deny process-exec* (literal "/usr/libexec/path_helper"))';
const MARKER = `outsider-1050-${process.pid}`;

const script = `
printf 'found:'; for n in ps pgrep pkill top mktemp; do printf ' %s' "$(command -v $n | sed 's|.*/commands/|commands/|')"; done
printf ' | ps-forms:'; for form in "" aux -ef "-axo pid=,command="; do eval "ps $form" >/dev/null 2>&1; printf '%s,' $?; done
sleep 7 & o=$!; ps -p $o -o command= >/dev/null; printf ' ps-p=%s' $?
pgrep -fl 'sleep 7' >/dev/null; printf ' pgrep=%s' $?; pkill -f 'sleep 7'; printf ' pkill=%s' $?; wait $o 2>/dev/null
top -l 1 -n 0 >/dev/null 2>&1; printf ' top=%s' $?
lsof -nP -iTCP >/dev/null 2>&1; printf ' lsof=%s' $?
printf ' outsider-seen=%s' "$(ps -axo command= 2>&1 | grep -c '[o]utsider-1050-')"
m=$(mktemp); case $m in "$TMPDIR"/*) printf ' mktemp=own' ;; *) printf ' mktemp=shared' ;; esac; rm -f "$m"
printf ' brew=%s git=%s\\n' "$(command -v brew >/dev/null && echo yes || echo no)" "$(git --version >/dev/null && echo yes)"
printf 'PATH:%s\\n' "$PATH"`;

const outsider = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)", "--", MARKER], { stdio: "ignore" });
const folder = EvaluationInstanceFolder.create("join1050", `ei_${crypto.randomBytes(5).toString("hex")}`);
try {
  const home = os.homedir();
  const base = { HOME: home, USER: os.userInfo().username, SHELL: "/bin/zsh", TERM: "dumb", TMPDIR: os.tmpdir() };
  const sandbox = new EvaluationInstanceSandbox({
    home, dataFolder: path.join(home, ".autobyteus", "server-data"), workspaces: async () => [],
    program: { execPath: process.execPath, serverFile: path.join(server, "dist", "app.js"), electron: false },
  });
  const short = (text) => text.replaceAll(folder.root, "<instance>").replaceAll(home, "~");
  let prepared;
  const run = (name, args) => {
    const done = spawnSync(prepared.launcher, [`/bin/${name}`, args, script],
      { env: { ...base, ...prepared.env }, cwd: folder.workFolder, encoding: "utf8", timeout: 60_000, input: "" });
    const [result, paths] = done.stdout.split("\nPATH:");
    return { result: short(result.trim()), paths: (paths ?? "").trim().split(":"), errors: short(done.stderr.trim()) };
  };
  const outsidePath = (name, args, given) => execFileSync(`/bin/${name}`, [args, 'printf "PATH:%s" "$PATH"'],
    { env: { ...base, PATH: given }, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], cwd: os.tmpdir() })
    .split("PATH:")[1].trim().split(":");
  const shells = [["zsh", "-lc"], ["bash", "-lc"], ["sh", "-lc"], ["zsh", "-lic"], ["bash", "-lic"], ["zsh", "-c"]];
  for (const [title, given] of [["this node's PATH", process.env.PATH], ["a small PATH", "/usr/bin:/bin:/usr/sbin:/sbin"]]) {
    // A new instance folder's files per round: the commands are written once.
    fs.rmSync(folder.commandsFolder, { recursive: true, force: true });
    prepared = await sandbox.prepare({ folder, packages: [], env: { ...base, PATH: given }, programFiles: [] });
    if (!("launcher" in prepared)) throw new Error(`no sandbox: ${prepared.withoutSandbox}`);
    console.log(`== ${title}; PATH_HELPER_ROOT set: ${"PATH_HELPER_ROOT" in prepared.env}; paths/ made: ${fs.existsSync(path.join(folder.root, "paths"))}`);
    for (const [name, args] of shells) {
      const inside = run(name, args);
      const missing = [...new Set(outsidePath(name, args, given))].filter((each) => !inside.paths.includes(each));
      console.log(`${name} ${args}: ${inside.result}`);
      console.log(`   missing against outside: ${short(missing.join(" ")) || "none"}; errors: ${inside.errors.split("\n").slice(0, 3).join(" | ") || "none"}`);
    }
  }
  const profile = fs.readFileSync(folder.sandboxFile, "utf8");
  if (!profile.includes(RULE)) throw new Error("the built profile has no rule");
  fs.writeFileSync(folder.sandboxFile, profile.replace(RULE, ""));
  console.log("== control, the rule taken out");
  for (const name of ["zsh", "bash", "sh"]) console.log(`${name} -lc: ${run(name, "-lc").result}`);
} finally {
  outsider.kill("SIGKILL");
  folder.remove();
  console.log(`removed: folder=${!fs.existsSync(folder.root)} temporaryFolder=${!fs.existsSync(folder.temporaryFolder)}`);
}
