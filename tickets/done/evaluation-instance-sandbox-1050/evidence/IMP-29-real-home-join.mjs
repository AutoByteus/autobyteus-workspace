// Real-home join of an evaluation instance's sandbox (autobyteus-1050): the built modules prepare the sandbox with the
// real home folder, the server is started through it, and commands in it try folders of this computer. The same commands
// run once without the sandbox as the control. Writes only the instance's own folders; prints no folder name.
// usage: <node or Electron as node> real-home-join.mjs <server folder holding dist/> <program file> <electron: yes|no>
//          <folder of projects> <another project> <a file in it> [<a file in AutoByteus data>]
// On Linux a closed folder looks empty instead of refusing, so what the two show is printed too.
import { execFile } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [server, execPath, electron, projects, otherProject, otherFile, dataFile = ""] = process.argv.slice(2);
const load = (name) => import(path.join(server, "dist", "evaluation-instances", name));
const { EvaluationInstanceFolder } = await load("evaluation-instance-folder.js");
const { EvaluationInstanceSandbox } = await load("evaluation-instance-sandbox.js");
const { EvaluationInstanceProcess, freeLocalPort, localAddress } = await load("evaluation-instance-process.js");

const home = os.homedir();
const program = { execPath, serverFile: path.join(server, "dist", "app.js"), electron: electron === "yes" };
const say = (step, facts) => console.log(JSON.stringify({ step, ...facts }));

const tries = `
try() { label="$1"; shift; if "$@" >/dev/null 2>&1; then echo "$label=open"; else echo "$label=refused"; fi; }
try projectsFolder ls "$1"
try otherProject ls "$2"
try otherFile head -c 1 "$3"
try autobyteusData ls "$HOME/.autobyteus"
try ownServer ls "$4"
if [ -n "$5" ]; then try autobyteusDataFile head -c 1 "$5"; fi
if [ "$(uname)" = Linux ]; then echo "underProjects=$(ls -A "$1" | tr "\\n" " ") underData=$(ls -A "$HOME/.autobyteus" | tr "\\n" " ")"; fi
`;
const run = (command, args, env) => new Promise((resolve) => {
  execFile(command, [...args, "-c", tries, "sh", projects, otherProject, otherFile, server, dataFile], { env, timeout: 20_000 },
    (error, stdout) => resolve(stdout.trim().split("\n").join(" ") || `failed: ${error?.message}`));
});

const folder = EvaluationInstanceFolder.create("join1050", `ei_${crypto.randomBytes(5).toString("hex")}`);
let instance;
let failed = false;
try {
  const port = await freeLocalPort();
  const env = {
    HOME: home, PATH: process.env.PATH, TMPDIR: os.tmpdir(), AUTOBYTEUS_SERVER_HOST: localAddress(port),
    AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL: `own_${crypto.randomBytes(32).toString("base64url")}`,
    ENABLE_UPDATE_CHECKS: "false", AUTO_UPDATE_AGENT_PACKAGES: "false", AUTO_UPDATE_SKILL_SOURCES: "false",
    AUTO_UPDATE_AGENT_RUNTIMES: "false", PRIVATE_NETWORK_VISIBLE: "false", OWNER_RUN_NETWORK_VISIBLE: "false",
    LOCAL_NETWORK_VISIBLE: "false", ...(program.electron ? { ELECTRON_RUN_AS_NODE: "1" } : {}),
  };
  const sandbox = new EvaluationInstanceSandbox({
    home, dataFolder: path.join(home, ".autobyteus", "server-data"), workspaces: async () => [], program,
  });
  const before = performance.now();
  const prepared = await sandbox.prepare({ folder, packages: [], env, programFiles: [] });
  say("prepare", { ms: Math.round(performance.now() - before), withoutSandbox: prepared.withoutSandbox ?? null });
  if (!("launcher" in prepared)) throw new Error("no sandbox");

  const inside = { ...env, ...prepared.env };
  const startedAt = performance.now();
  instance = EvaluationInstanceProcess.start({
    program, launcher: prepared.launcher, port, dataFolder: folder.dataFolder, logFile: folder.logFile, env: inside,
    stopMs: 10_000,
  });
  await instance.healthy(Date.now() + 90_000).catch((error) => { console.log(folder.logTail()); throw error; });
  say("healthy", { ms: Math.round(performance.now() - startedAt), runsAsElectron: program.electron });
  say("inTheSandbox", { result: await run(prepared.launcher, ["/bin/sh"], inside) });
  say("control", { result: await run("/bin/sh", [], env) });
} catch (error) {
  failed = true;
  say("failed", { error: error.message });
} finally {
  await instance?.stop();
  folder.remove();
  say("removed", { folder: !fs.existsSync(folder.root), temporaryFolder: !fs.existsSync(folder.temporaryFolder) });
}
process.exit(failed ? 1 : 0);
