// autobyteus-927 API-26 (Linux part): what Codex itself does to its shell snapshot, with no AutoByteus at all. Its
// app-server gets a throwaway CODEX_HOME, opens a thread (no model call) and its input is closed, as when its host ends.
//   node codex-snapshot-control.mjs <codex program>
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const home = fs.mkdtempSync(path.join(os.tmpdir(), "codex-control-"));
fs.writeFileSync(path.join(home, "config.toml"), ['model_provider = "probe"', "[model_providers.probe]", 'name = "Probe"',
  'base_url = "http://127.0.0.1:9/v1"', 'experimental_bearer_token = "fixture-pass"', 'wire_api = "responses"', ""].join("\n"));
const snapshots = () => { try { return fs.readdirSync(path.join(home, "shell_snapshots")); } catch { return []; } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const child = spawn(process.argv[2], ["app-server"], { stdio: ["pipe", "pipe", "ignore"], env: { PATH: process.env.PATH, HOME: os.homedir(), CODEX_HOME: home, SHELL: "/bin/bash" } });
const ended = new Promise((r) => child.once("exit", r));
let out = "";
child.stdout.on("data", (d) => { out += d; });
const send = (message) => child.stdin.write(JSON.stringify(message) + "\n");
send({ id: 1, method: "initialize", params: { clientInfo: { name: "probe", version: "1" } } });
await sleep(1_000);
send({ method: "initialized" });
send({ id: 2, method: "thread/start", params: { cwd: os.tmpdir() } });
await sleep(8_000);
console.log("thread started:", /"id":2,"result"|"result".*"thread"/.test(out), "| shell snapshots while its program runs:", snapshots().length);
child.stdin.end();
const how = await Promise.race([ended.then(() => "by itself"), sleep(20_000).then(() => "not within 20 s")]);
await sleep(1_000);
console.log("input closed, program ended", how, "| shell snapshots after:", snapshots().length);
if (child.exitCode === null) child.kill("SIGKILL");
fs.rmSync(home, { recursive: true, force: true });
process.exit(0);
