// autobyteus-1050: what a login shell of an instance finds on macOS 12 and 13. Their `/etc/zprofile` runs the same
// `eval "$(/usr/libexec/path_helper -s)"`, but their path_helper (compiled from Apple's shell_cmds-279.120.2) does not
// read PATH_HELPER_ROOT. A shell inside the real sandbox runs that line with it and, as control, with this Mac's.
// Prints which program each name finds, no paths.
// usage: node old-login-shell.mjs <server folder holding dist/> <compiled old path_helper>
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [server, older] = process.argv.slice(2);
const load = (name) => import(path.join(server, "dist", "evaluation-instances", name));
const { EvaluationInstanceFolder } = await load("evaluation-instance-folder.js");
const { EvaluationInstanceSandbox } = await load("evaluation-instance-sandbox.js");

const asked = (helper) => `
eval "$(${helper} -s)"
for name in ps pgrep top mktemp; do found=$(command -v $name); printf '%s=%s ' $name "$(echo "$found" | sed 's|.*/commands/|commands/|')"; done
ps -ax >/dev/null 2>&1; printf 'ps-exit=%s ' $?
sleep 5 & own=$!; pgrep -x sleep 2>/dev/null | grep -qx $own; printf 'pgrep-finds-own-exit=%s ' $?; kill $own
top -l 1 -n 0 >/dev/null 2>&1; printf 'top-exit=%s ' $?
out=$(pgrep -l . 2>&1); st=$?; printf 'pgrep-everything-exit=%s pgrep-everything-listed=%s ' $st "$(printf '%s\\n' "$out" | grep -c '^[0-9]')"
[ $st -le 1 ] || printf 'pgrep-says=[%s] ' "$(printf '%s' "$out" | head -1 | cut -c1-70)"
made=$(mktemp 2>/dev/null); case $made in "$TMPDIR"/*) echo mktemp-leads=own ;; "") echo mktemp-leads=no-answer ;; *) echo mktemp-leads=shared ;; esac; rm -f "$made"
`;
const run = (launcher, script, env) => new Promise((resolve) => {
  execFile(launcher, ["/bin/sh", "-c", script], { env, timeout: 60_000 },
    (error, stdout) => resolve(stdout.trim() || `failed: ${error?.message}`));
});

const home = os.homedir();
const folder = EvaluationInstanceFolder.create("join1050", `ei_${crypto.randomBytes(5).toString("hex")}`);
try {
  const env = { HOME: home, PATH: process.env.PATH, TMPDIR: os.tmpdir() };
  const sandbox = new EvaluationInstanceSandbox({
    home, dataFolder: path.join(home, ".autobyteus", "server-data"), workspaces: async () => [],
    program: { execPath: process.execPath, serverFile: path.join(server, "dist", "app.js"), electron: false },
  });
  const prepared = await sandbox.prepare({ folder, packages: [], env, programFiles: [] });
  if (!("launcher" in prepared)) throw new Error(`no sandbox: ${prepared.withoutSandbox}`);
  const inside = { ...env, ...prepared.env };
  console.log(`macOS 13 path_helper: ${await run(prepared.launcher, asked(older), inside)}`);
  console.log(`this Mac's (control): ${await run(prepared.launcher, asked("/usr/libexec/path_helper"), inside)}`);
} finally {
  folder.remove();
  console.log(`removed: folder=${!fs.existsSync(folder.root)} temporaryFolder=${!fs.existsSync(folder.temporaryFolder)}`);
}
