// autobyteus-1050, P-19: login shells inside the shipped Mac sandbox when `path_helper` may not run, so that they keep
// the PATH they were given and no macOS version matters. The shipped profile gets one rule more; PATH_HELPER_ROOT goes;
// PATH also names what only /etc/paths and /etc/paths.d name.
// usage: node login-shell-rule.mjs <server folder holding dist/>
import { execFileSync, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [server] = process.argv.slice(2);
const load = (name) => import(path.join(server, "dist", "evaluation-instances", name));
const { EvaluationInstanceFolder } = await load("evaluation-instance-folder.js");
const { EvaluationInstanceSandbox } = await load("evaluation-instance-sandbox.js");
const RULE = '(deny process-exec* (literal "/usr/libexec/path_helper"))\n';

const lines = (file) => fs.readFileSync(file, "utf8").split("\n").filter(Boolean);
const listed = [...lines("/etc/paths"), ...fs.readdirSync("/etc/paths.d").sort().flatMap((name) => lines(path.join("/etc/paths.d", name)))];
const withListed = (given) => [...new Set([...given.split(":"), ...listed])].join(":");

const shells = [["zsh", "-lc"], ["bash", "-lc"], ["sh", "-lc"], ["zsh", "-lic"], ["bash", "-lic"], ["zsh", "-c"]];
const script = `
for n in ps pgrep top mktemp; do printf '%s ' "$n=$(command -v $n | sed 's|.*/commands/|commands/|')"; done
ps -ax >"$TMPDIR/l"; printf 'ps=%s(%s lines) ' $? "$(wc -l <"$TMPDIR/l" | tr -d ' ')"
sleep 5 & o=$!; pgrep -x sleep | grep -qx $o; printf 'pgrep-own=%s ' $?; kill $o
top -l 1 -n 0 >/dev/null; printf 'top=%s ' $?
m=$(mktemp); case $m in "$TMPDIR"/*) printf 'mktemp=own ' ;; *) printf 'mktemp=shared ' ;; esac; rm -f "$m"
printf 'brew=%s git=%s\\n' "$(command -v brew >/dev/null && echo yes || echo no)" "$(git --version >/dev/null && echo yes)"
printf 'PATH:%s\\n' "$PATH"`;

const folder = EvaluationInstanceFolder.create("sr008", `ei_${crypto.randomBytes(5).toString("hex")}`);
try {
  const home = os.homedir();
  const base = { HOME: home, USER: os.userInfo().username, SHELL: "/bin/zsh", TERM: "dumb", TMPDIR: os.tmpdir() };
  const sandbox = new EvaluationInstanceSandbox({
    home, dataFolder: path.join(home, ".autobyteus", "server-data"), workspaces: async () => [],
    program: { execPath: process.execPath, serverFile: path.join(server, "dist", "app.js"), electron: false },
  });
  const prepared = await sandbox.prepare({ folder, packages: [], env: { ...base, PATH: process.env.PATH }, programFiles: [] });
  if (!("launcher" in prepared)) throw new Error(prepared.withoutSandbox);
  const { PATH_HELPER_ROOT: _gone, PATH: _path, ...rest } = prepared.env;
  const short = (text) => text.replaceAll(folder.root, "<instance>").replaceAll(home, "~");
  const run = (name, args, env) => {
    const done = spawnSync(prepared.launcher, [`/bin/${name}`, args, script], { env, cwd: folder.workFolder, encoding: "utf8", timeout: 60_000, input: "" });
    const [result, paths] = done.stdout.split("\nPATH:");
    return { result: short(result.trim()), paths: (paths ?? "").trim().split(":"), errors: short(done.stderr.trim()) };
  };
  const rounds = (title, env) => {
    console.log(`== ${title}`);
    for (const [name, args] of shells) {
      const inside = run(name, args, env);
      const outside = execFileSync(`/bin/${name}`, [args, 'printf "PATH:%s" "$PATH"'],
        { env: { ...base, PATH: env.PATH.replace(`${folder.commandsFolder}:`, "") }, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], cwd: os.tmpdir() })
        .split("PATH:")[1].trim().split(":");
      const missing = [...new Set(outside)].filter((each) => !inside.paths.includes(each));
      console.log(`${name} ${args}: ${inside.result}`);
      console.log(`   missing against outside: ${short(missing.join(" ")) || "none"}; errors: ${inside.errors.split("\n").slice(0, 3).join(" | ") || "none"}`);
    }
  };
  const given = process.env.PATH, small = "/usr/bin:/bin:/usr/sbin:/sbin";
  rounds("as shipped (control)", { ...base, ...prepared.env });
  rounds("as shipped, without PATH_HELPER_ROOT (what macOS 12 and 13 do)", { ...base, ...rest, PATH: `${folder.commandsFolder}:${given}` });
  fs.chmodSync(folder.sandboxFile, 0o600);
  fs.appendFileSync(folder.sandboxFile, RULE);
  rounds("with the rule", { ...base, ...rest, PATH: `${folder.commandsFolder}:${withListed(given)}` });
  rounds("with the rule, a node with a small PATH, lists not added", { ...base, ...rest, PATH: `${folder.commandsFolder}:${small}` });
  rounds("with the rule, a node with a small PATH, lists added", { ...base, ...rest, PATH: `${folder.commandsFolder}:${withListed(small)}` });
} finally {
  folder.remove();
}
