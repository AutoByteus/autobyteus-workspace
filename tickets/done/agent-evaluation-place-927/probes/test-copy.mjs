// Probe for autobyteus-927 (REQ-016, REQ-023): test copies of the installed app's own server, with nothing else installed.
// Run it with the program that runs this node:  P=$(ps ...)  ELECTRON_RUN_AS_NODE=1 "$P" test-copy.mjs <command> --dir <folder> ...
//   start --dir D [--hours 6]              a server with the empty private data folder D/server-data; prints {port, pid}
//   gql   --dir D --query Q [--vars JSON]  one GraphQL call
//   run   --dir D (--agent ID | --team ID) --workspace W --model M [--runtime claude_agent_sdk]   prints the run IDs
//   say   --dir D --run R [--to MEMBER_RUN_ID] (--text T | --text-file F)   one message, as the user
//   wait  --dir D --run R [--quiet 40] [--timeout 1800]   until nothing was written for --quiet seconds; prints each last reply
//   stop  --dir D                          stops the server and what its agents started, and deletes D/server-data
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs"; import net from "node:net"; import path from "node:path"; import { fileURLToPath } from "node:url";

const [command, ...rest] = process.argv.slice(2);
const args = Object.fromEntries(rest.reduce((all, v, i) => v.startsWith("--") ? [...all, [v.slice(2), rest[i + 1]]] : all, []));
const dir = path.resolve(args.dir ?? ""); const data = path.join(dir, "server-data");
const file = (name) => path.join(dir, name);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const state = () => JSON.parse(fs.readFileSync(file("copy.json"), "utf8"));
const alive = (pid) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const table = () => execFileSync("/bin/ps", ["-axo", "pid=,ppid=,command="], { encoding: "utf8", maxBuffer: 1e8 }).split("\n")
  .map((l) => l.match(/^\s*(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], command: m[3] }));

/** The server this shell's agent runs in: the nearest ancestor that is one. */
function runningServer() {
  const all = new Map(table().map((p) => [p.pid, p]));
  for (let p = all.get(process.pid); p; p = all.get(p.ppid)) {
    const m = p.command.match(/^(.*?) (\/.*?\/dist\/app\.js) --port /);
    if (m) return { program: m[1], entry: m[2], pid: p.pid };
  }
  throw new Error("No AutoByteus server above this shell.");
}
function descendants(pid) {
  const all = table(); const found = []; const queue = [pid];
  while (queue.length) { const at = queue.shift(); for (const p of all) if (p.ppid === at) { found.push(p); queue.push(p.pid); } }
  return found;
}
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, "127.0.0.1", () => { const { port } = s.address(); s.close(() => resolve(port)); }); });

const commands = {
  async start() {
    if (fs.existsSync(data)) throw new Error(`${data} exists: use a new folder.`);
    const app = args.program ? { program: args.program, entry: args.entry, pid: process.ppid } : runningServer();
    const port = await freePort();
    fs.mkdirSync(data, { recursive: true, mode: 0o700 }); fs.chmodSync(dir, 0o700);
    for (const d of ["db", "logs", "download"]) fs.mkdirSync(path.join(data, d));
    fs.writeFileSync(path.join(data, ".env"), `APP_ENV=production\nLOG_LEVEL=INFO\nAUTOBYTEUS_SERVER_HOST=http://127.0.0.1:${port}\n`);
    // Nothing of the user's node reaches the copy: only what a login shell needs.
    const env = Object.fromEntries(["HOME", "USER", "LOGNAME", "SHELL", "LANG", "TMPDIR", "PATH"].filter((k) => process.env[k]).map((k) => [k, process.env[k]]));
    Object.assign(env, JSON.parse(args.env ?? "{}")); // e.g. the folder of another account
    const out = fs.openSync(file("server.log"), "a");
    const keeper = spawn(app.program, [fileURLToPath(import.meta.url), "keep", "--dir", dir, "--program", app.program, "--entry", app.entry,
      "--port", String(port), "--owner", String(app.pid), "--hours", args.hours ?? "6"],
      { detached: true, stdio: ["ignore", out, out], env: { ...env, ELECTRON_RUN_AS_NODE: "1" } });
    keeper.unref();
    for (let i = 0; i < 120; i++) {
      await sleep(1000);
      if (!alive(keeper.pid)) throw new Error("The copy ended while starting: see server.log");
      if (await fetch(`http://127.0.0.1:${port}/rest/health`).then((r) => r.ok, () => false)) break;
      if (i === 119) throw new Error("The copy did not answer in 120 s.");
    }
    const code = await new Promise((resolve, reject) => {
      let got = ""; const s = net.connect(path.join(data, "node-access/local-control.sock"), () => s.write("access-code\n"));
      s.on("data", (c) => { got += c; }); s.on("end", () => resolve(JSON.parse(got).setupCode)); s.on("error", reject);
    });
    const issued = await (await fetch(`http://127.0.0.1:${port}/rest/node-access/setup-exchanges`, { method: "POST",
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ setupCode: code, desktopName: "test-copy" }) })).json();
    fs.writeFileSync(file("credential"), issued.credential, { mode: 0o600 });
    console.log(JSON.stringify({ port, keeper: keeper.pid, data }));
  },
  /** Runs beside the copy: ends it when asked, when the user's own server is gone, or after --hours. */
  async keep() {
    const server = spawn(args.program, [args.entry, "--port", args.port, "--data-dir", data], { cwd: path.dirname(path.dirname(args.entry)),
      stdio: ["ignore", "inherit", "inherit"], env: { ...process.env, AUTOBYTEUS_SERVER_HOST: `http://127.0.0.1:${args.port}` } });
    fs.writeFileSync(file("copy.json"), JSON.stringify({ port: +args.port, server: server.pid, keeper: process.pid }));
    let ended = false; server.on("exit", () => { ended = true; });
    const until = Date.now() + Number(args.hours) * 3600e3; const seen = new Map();
    while (!ended && !fs.existsSync(file("stop")) && alive(+args.owner) && Date.now() < until) {
      for (const p of descendants(server.pid)) seen.set(p.pid, p.command);
      await sleep(2000);
    }
    for (const p of descendants(server.pid)) seen.set(p.pid, p.command);
    server.kill("SIGTERM"); for (let i = 0; i < 30 && !ended; i++) await sleep(1000);
    if (!ended) server.kill("SIGKILL");
    // Only processes seen below the copy, still with the same command.
    const left = () => table().filter((p) => seen.get(p.pid) === p.command);
    for (const p of left()) try { process.kill(p.pid, "SIGTERM"); } catch {}
    await sleep(2000); for (const p of left()) try { process.kill(p.pid, "SIGKILL"); } catch {}
    fs.rmSync(data, { recursive: true, force: true }); fs.rmSync(file("credential"), { force: true });
    fs.writeFileSync(file("stopped"), new Date().toISOString());
  },
  async gql() { console.log(JSON.stringify(await gql(args.query, args.vars ? JSON.parse(args.vars) : {}))); },
  async run() {
    const base = { runtimeKind: args.runtime ?? "claude_agent_sdk", llmModelIdentifier: args.model, autoExecuteTools: true, workspaceRootPath: args.workspace };
    if (args.agent) return void console.log((await gql("mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}", { i: { agentDefinitionId: args.agent, ...base } })).createAgentRun);
    const team = (await gql("{agentTeamDefinitions{id nodes{memberName ref refScope}}}")).agentTeamDefinitions.find((t) => t.id === args.team);
    const memberConfigs = team.nodes.map((n) => ({ memberAddress: `/${n.memberName}`, agentDefinitionId: /team_local/i.test(n.refScope ?? "") ? `team-local-agent:${team.id}:${n.ref}` : n.ref, ...base }));
    console.log((await gql("mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}", { i: { teamDefinitionId: team.id, teamConfigs: [{ teamAddress: "/", ...base }], memberConfigs } })).createAgentTeamRun);
  },
  async say() {
    const id = `test-${Date.now()}`; const text = args.text ?? fs.readFileSync(args["text-file"], "utf8");
    const common = { content: text, context_file_paths: [], image_urls: [], message_id: id, dedupe_key: id };
    const ws = new WebSocket(`ws://127.0.0.1:${state().port}${args.to ? `/ws/agent-team/${args.run}` : `/ws/agent/${args.run}`}`, { headers: { Authorization: `Bearer ${credential()}` } });
    let sent = false;
    await new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error("no answer to the message in 60 s")), 60000);
      ws.onerror = () => reject(new Error("socket error"));
      ws.onmessage = ({ data: raw }) => { const e = JSON.parse(raw);
        if (e.type === "CONNECTED" && !sent) sent = !ws.send(JSON.stringify({ type: "SEND_MESSAGE", payload: args.to ? { agent_run_id: args.to, ...common } : common }));
        // A team sends no ACK: its first event of the addressed member after the message says that it arrived.
        if (/ACK/.test(e.type) || (args.to && sent && raw.includes(args.to))) { clearTimeout(t); console.log(e.payload?.state ?? e.type); resolve(); }
        if (/ERROR/.test(e.type)) { clearTimeout(t); reject(new Error(JSON.stringify(e).slice(0, 400))); } };
    });
    await sleep(500); ws.close();
  },
  async wait() {
    const quiet = Number(args.quiet ?? 40) * 1000; const end = Date.now() + Number(args.timeout ?? 1800) * 1000;
    while (Date.now() < end) {
      const files = traces(args.run);
      if (files.length && files.every((f) => { const last = lines(f).at(-1); return Date.now() - fs.statSync(f).mtimeMs > quiet && last?.trace_type === "assistant"; })) {
        for (const f of files) console.log(`--- ${path.basename(path.dirname(f))}\n${lines(f).at(-1).content ?? ""}`);
        return;
      }
      await sleep(3000);
    }
    throw new Error("The run was not quiet in time.");
  },
  async stop() { fs.writeFileSync(file("stop"), ""); for (let i = 0; i < 60; i++) { await sleep(1000); if (fs.existsSync(file("stopped"))) return void console.log("stopped, data deleted"); } throw new Error("not stopped in 60 s"); },
};
const credential = () => fs.readFileSync(file("credential"), "utf8").trim();
async function gql(query, variables = {}) {
  const r = await (await fetch(`http://127.0.0.1:${state().port}/graphql`, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${credential()}` }, body: JSON.stringify({ query, variables }) })).json();
  if (r.errors) throw new Error(JSON.stringify(r.errors).slice(0, 800)); return r.data;
}
const lines = (f) => fs.readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
const traces = (run) => fs.readdirSync(path.join(data, "memory"), { recursive: true }).filter((p) => p.includes(run) && p.endsWith("raw_traces_active.jsonl")
  && !fs.lstatSync(path.join(data, "memory", p)).isSymbolicLink()).map((p) => path.join(data, "memory", p));

if (!commands[command] || !args.dir) { console.error("see the head of this file"); process.exit(2); }
commands[command]().then(() => command !== "keep" && process.exit(0), (e) => { console.error(e.message); process.exit(1); });
