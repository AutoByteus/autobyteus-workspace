// Where the usual ways to ask for a temporary folder lead inside an evaluation instance's sandbox on the Mac
// (autobyteus-1050, CR-001): the built modules prepare the sandbox with the real home folder. The control asks the same
// without the sandbox, with TMPDIR set to the instance's temporary folder. Prints where each answer lies, no paths.
// usage: node temporary-folder-ways.mjs <server folder holding dist/>
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const server = process.argv[2];
const load = (name) => import(path.join(server, "dist", "evaluation-instances", name));
const { EvaluationInstanceFolder } = await load("evaluation-instance-folder.js");
const { EvaluationInstanceSandbox } = await load("evaluation-instance-sandbox.js");

const ways = `
own="$TMPDIR"; shared=$(/usr/bin/getconf DARWIN_USER_TEMP_DIR)
where() { case $2 in "$own"|"$own"/*) echo "$1=own" ;; "\${shared%/}"|"$shared"*) echo "$1=shared" ;; "") echo "$1=no-answer" ;; *) echo "$1=other" ;; esac; }
made() { label=$1; shift; path=$("$@" 2>/dev/null); where "$label" "$path"; [ -n "$path" ] && rm -rf "$path"; }
made mktemp mktemp
made mktemp-d mktemp -d
made mktemp-t mktemp -t pre
made mktemp-dt mktemp -dt pre
for shell in bash zsh; do
  made $shell-login-mktemp $shell -lc 'mktemp'
  echo "$shell-login-finds=$($shell -lc 'command -v mktemp' 2>/dev/null | tail -1 | sed 's|.*/commands/|commands/|')"
done
where node "$("$NODE" -e 'console.log(require("os").tmpdir())')"
where python "$(python3 -c 'import tempfile; print(tempfile.gettempdir())' 2>/dev/null)"
where ruby "$(ruby -rtmpdir -e 'puts Dir.tmpdir' 2>/dev/null)"
where perl "$(perl -MFile::Spec -e 'print File::Spec->tmpdir' 2>/dev/null)"
where java "$(java -XshowSettings:properties -version 2>&1 | sed -n 's/^ *java.io.tmpdir = //p')"
where swift-NSTemporaryDirectory "$(swift -e 'import Foundation; print(NSTemporaryDirectory())' 2>/dev/null)"
made mktemp-by-full-path /usr/bin/mktemp
`;
const run = (command, args, env) => new Promise((resolve) => {
  execFile(command, [...args, "-c", ways], { env, timeout: 120_000 },
    (error, stdout) => resolve(stdout.trim().split("\n").join(" ") || `failed: ${error?.message}`));
});

const home = os.homedir();
const folder = EvaluationInstanceFolder.create("join1050", `ei_${crypto.randomBytes(5).toString("hex")}`);
try {
  const env = { HOME: home, PATH: process.env.PATH, TMPDIR: os.tmpdir(), NODE: process.execPath };
  const sandbox = new EvaluationInstanceSandbox({
    home, dataFolder: path.join(home, ".autobyteus", "server-data"), workspaces: async () => [],
    program: { execPath: process.execPath, serverFile: path.join(server, "dist", "app.js"), electron: false },
  });
  const prepared = await sandbox.prepare({ folder, packages: [], env, programFiles: [] });
  if (!("launcher" in prepared)) throw new Error(`no sandbox: ${prepared.withoutSandbox}`);
  console.log(`inside:  ${await run(prepared.launcher, ["/bin/sh"], { ...env, ...prepared.env })}`);
  console.log(`control: ${await run("/bin/sh", [], { ...env, TMPDIR: folder.temporaryFolder })}`);
} finally {
  folder.remove();
  console.log(`removed: folder=${!fs.existsSync(folder.root)} temporaryFolder=${!fs.existsSync(folder.temporaryFolder)}`);
}
