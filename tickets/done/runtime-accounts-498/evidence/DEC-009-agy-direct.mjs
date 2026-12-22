// The Antigravity program alone, started with the same arguments AutoByteus uses. Where does it work, by location of its project folder?
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import { spawn, execFileSync } from "node:child_process";
console.log("agy", execFileSync("agy", ["--version"]).toString().trim(), new Date().toString());
const roots = { "system temp folder (this morning's place)": fs.realpathSync(os.tmpdir()), "home folder (now)": "/Users/normy/autobyteus_org/isolated-app-498-accounts" };
for (const [place, root] of Object.entries(roots)) for (let i = 0; i < 3; i++) {
  const base = fs.mkdtempSync(path.join(root, "agy-probe-")), cap = path.join(base, "agy-project"), ws = path.join(base, "workspace");
  fs.mkdirSync(path.join(cap, ".agents/agents/probe"), { recursive: true }); fs.mkdirSync(ws); fs.writeFileSync(path.join(ws, "notes.txt"), "the colour is teal\n");
  fs.writeFileSync(path.join(cap, ".agents/agents/probe/agent.md"), `---\nname: probe\ndescription: probe\nmainAgent: true\ntools: [view_file, write_to_file, grep_search, list_dir, find_by_name, run_command]\n---\n\nYou are a helpful assistant.\n\n## Working Environment\n- Agent workspace: \`${ws}\`\n- Resolve task and project locations from the agent workspace unless an explicit target says otherwise.\n`);
  const child = spawn("agy", ["--new-project", "--agent", "probe", "--add-dir", ws, "--model", "gemini-4-hydrogen-low", "--input-format", "stream-json", "--output-format", "stream-json", "--dangerously-skip-permissions"], { cwd: cap, stdio: ["pipe", "pipe", "pipe"] });
  let out = ""; child.stdout.on("data", (d) => out += d);
  const turn = async (content) => { const from = out.length; child.stdin.write(JSON.stringify({ event: "user", message: { content } }) + "\n"); const end = Date.now() + 90000; while (!/"event":\s*"result"/.test(out.slice(from)) && Date.now() < end) await new Promise((r) => setTimeout(r, 200)); return out.slice(from); };
  await turn("Run this shell command: pwd > where.txt");
  const spot = fs.existsSync(path.join(ws, "where.txt")) ? "workspace" : fs.existsSync(path.join(cap, "where.txt")) ? "own agy-project folder" : "neither";
  const read = await turn("Read notes.txt in this project. Which colour does it name? Answer with one word.");
  console.log(place, "| command ran in:", spot, "| reads the project's file:", /teal/i.test(read));
  child.stdin.end(); child.kill(); await new Promise((r) => child.on("close", r)); fs.rmSync(base, { recursive: true, force: true });
}
