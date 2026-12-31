// autobyteus-927 API-15, the force quit looked at closely. The test app's main process is killed while an agent runs a
// command, and nothing else is signalled: how long do the app's server and an evaluation instance go on, and what does
// the user's next launch of the app do? `control` is the same force quit with an ordinary agent and no evaluation
// instance, to tell what the app does today from what this ticket adds. The app is launched again exactly as
// `isolated-app` launches it, but without first ending what is left.
//   node force-quit.mjs <result of `isolated-app start|restart`> control|instance [builder workspace] [tested package]
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { alive, check, clientOf, ps, say, sleep, tally, TICKET_REPO, until } from "./harness.mjs";

const from = (file) => import(pathToFileURL(path.join(TICKET_REPO, "autobyteus-web/scripts", file)));
const { buildInstanceArgs } = await from("isolated-app/instanceProcess.mjs");
const { buildIsolatedLaunchEnvironment } = await from("electron-launch/launchEnvironment.mjs");

const [, , startFile, mode, builderWorkspace, tested] = process.argv;
const started = JSON.parse(fs.readFileSync(startFile, "utf8")).result;
const port = Number(new URL(started.backendUrl).port);
const listeners = () => spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8" }).stdout.trim().split("\n").filter(Boolean).map(Number);
const processes = () => spawnSync("ps", ["-Ao", "pid=,ppid=,command="], { encoding: "utf8", maxBuffer: 1 << 24 }).stdout.split("\n").filter(Boolean)
  .map((l) => { const m = l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/); return { pid: Number(m[1]), ppid: Number(m[2]), command: m[3] }; });
const under = (pid, ancestor, all = processes()) => { for (let at = all.find((p) => p.pid === pid), n = 0; at && n < 30; at = all.find((p) => p.pid === at.ppid), n++) if (at.pid === ancestor) return true; return false; };
const folders = () => fs.readdirSync(os.tmpdir()).filter((n) => n.startsWith("autobyteus-evaluation-")).map((n) => path.join(os.tmpdir(), n));

const serverPid = listeners()[0];
const credential = spawnSync("ps", ["-wwE", "-o", "command=", "-p", String(serverPid)], { encoding: "utf8" }).stdout.match(/(?:^|\s)AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL=(\S+)/)?.[1];
const app = clientOf(started.backendUrl, credential, fs.mkdtempSync("/private/tmp/api927/fq-"));
const mainPid = Number(ps(serverPid, "ppid"));
say("mode", mode, "| main", mainPid, "| server", serverPid);
const left = [];
let relaunched;
try {
  const haiku = (await app.modelsOf("claude_agent_sdk")).find((m) => /haiku/i.test(m));
  const known = folders();
  const seconds = mode === "control" ? 595 : 596;
  if (mode === "control") {
    const id = (await app.gql("mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}",
      { input: { name: `Sleeper ${Date.now()}`, role: "assistant", description: "Probe", instructions: "You do test orders.", toolNames: [] } })).createAgentDefinition.id;
    const run = await app.createRun(id, haiku, "claude_agent_sdk");
    await app.send(run, `This is a test. Run exactly this command with your shell tool, in the foreground, and wait for it to end: sleep ${seconds} . Then answer done.`);
  } else {
    const id = (await app.gql("{agentDefinitions{id name}}")).agentDefinitions.find((a) => a.name === "Builder 927").id;
    const run = await app.createRun(id, haiku, "claude_agent_sdk", builderWorkspace);
    await app.send(run, `Please test the agent package in ${tested} in an evaluation instance. Do these steps:
1. Start an evaluation instance with that package (start_evaluation_instance).
2. From the folder ${builderWorkspace}, run in your shell: "<nodeJsProgram>" run-test.js "<address>" "<credentialFile>" "<memoryFolder>" ${seconds} with the values of the start answer. It can take long; use a timeout of ten minutes and do not run it in the background.
3. Stop the instance (stop_evaluation_instance).
4. Tell me in one sentence what the script printed.
Do not read other files and never print the credential file.`);
  }
  const instance = mode === "control" ? null : await until(() => folders().filter((f) => !known.includes(f) && fs.existsSync(path.join(f, "instance.json")))
    .map((folder) => ({ folder, pid: JSON.parse(fs.readFileSync(path.join(folder, "instance.json"), "utf8")).pid }))[0], 180_000, 200);
  const command = await until(() => { const all = processes(); return all.find((p) => new RegExp(`(^|[ /])sleep ${seconds}\\s*$`).test(p.command) && under(p.pid, instance ? instance.pid : serverPid, all)); }, 240_000, 500);
  check(`the agent's command runs ${instance ? "in the instance" : "in the app"}`, Boolean(command));
  await sleep(3_000);
  left.push(...processes().filter((p) => p.pid !== mainPid && under(p.pid, mainPid)).map((p) => p.pid));
  const at = Date.now();
  process.kill(mainPid, "SIGKILL");
  for (let i = 0; i < 8; i++) {
    await sleep(15_000);
    say(`${Math.round((Date.now() - at) / 1000)} s after the force quit: server alive ${alive(serverPid)} (cpu ${ps(serverPid, "%cpu") || "-"}%)`,
      instance ? `| instance alive ${alive(instance.pid)}` : "", `| the app's processes left ${left.filter(alive).length} | the agent's command ${command ? alive(command.pid) : "-"}`);
    if (!alive(serverPid)) break;
  }
  const survives = alive(serverPid);
  say(`RESULT (${mode}): two minutes after a force quit during a command the app's server ${survives ? "IS STILL RUNNING" : "has ended"}`);

  // The user opens the app again. Nothing left over is ended first.
  const logPath = path.join(app.workspace(), "relaunch.log");
  const out = fs.openSync(logPath, "a");
  relaunched = spawn(started.executablePath, buildInstanceArgs({ instanceId: started.instanceId, controlPort: started.controlPort }), {
    detached: true, stdio: ["ignore", out, out],
    env: buildIsolatedLaunchEnvironment({ sourceEnv: process.env, launch: { port: started.serverPort, dataRoot: started.dataRoot, testUpdateFeedUrl: null } }),
  });
  await sleep(45_000);
  const now = listeners();
  say("after the next launch: the new app runs", alive(relaunched.pid), "| the port is served by", now.map((p) => p === serverPid ? "the OLD server" : "a new server"), "| old server alive", alive(serverPid),
    instance ? `| instance alive ${alive(instance.pid)} | its folder ${fs.existsSync(instance.folder)}` : "");
  say("lines of the new launch about the server:", JSON.stringify(fs.readFileSync(logPath, "utf8").split("\n").filter((l) => /in use|conflict|port|EADDR|Server process|status change|health/i.test(l)).map((l) => l.replace(/^\[[^\]]*\] /, "").slice(0, 170)).slice(-10)));
  if (instance) {
    // What a user would have to do today: end the leftover, then open the app again.
    if (alive(serverPid)) {
      try { process.kill(-relaunched.pid, "SIGKILL"); } catch {} // a launch that failed to start has ended already
      process.kill(serverPid, "SIGKILL");
      check("once the leftover server is ended, the instance's server ends by itself", Boolean(await until(() => !alive(instance.pid), 40_000)));
      relaunched = spawn(started.executablePath, buildInstanceArgs({ instanceId: started.instanceId, controlPort: started.controlPort }), {
        detached: true, stdio: ["ignore", out, out],
        env: buildIsolatedLaunchEnvironment({ sourceEnv: process.env, launch: { port: started.serverPort, dataRoot: started.dataRoot, testUpdateFeedUrl: null } }),
      });
    }
    check("after a start of the app that works, nothing of the instance is left", Boolean(await until(() => !fs.existsSync(instance.folder) && !alive(instance.pid), 90_000, 500)), { folder: fs.existsSync(instance.folder), pid: alive(instance.pid) });
    await sleep(5_000);
  }
} catch (error) {
  tally.failures++;
  say("PROBE FAILED", error.stack ?? String(error));
} finally {
  // Only what this probe saw under its own test app, and its own relaunch.
  if (relaunched) { try { process.kill(-relaunched.pid, "SIGKILL"); } catch {} }
  await sleep(2_000);
  for (const pid of [serverPid, ...left]) if (alive(pid)) { try { process.kill(pid, "SIGKILL"); } catch {} }
  await sleep(3_000);
  say("after the cleanup, processes of this probe still alive:", [serverPid, ...left].filter(alive).length);
  say(tally.failures ? `${tally.failures} check(s) failed, ${tally.passes} passed` : `all ${tally.passes} checks passed`);
  process.exit(tally.failures ? 1 : 0);
}
