// ARCH-REV-004, AR-014: does Grok start when its home holds links to the user's settings and a sandbox profile is set?
// Started as the product starts it (`agent --no-leader stdio`). Private homes, nobody signed in, no model call; only `initialize` is sent.
//   node grok-links.mjs <grok program>
import fs from "node:fs";
import { spawn } from "node:child_process";
import readline from "node:readline";
const B = "/private/tmp/arch927-grok-links";
const FOLDERS = ["hooks", "skills", "plugins", "installed-plugins", "rules", "agents", "managed-skills"];
const FILES = ["hooks-paths", "disabled-hooks", "team_hooks.json", "sandbox.toml", "requirements.toml", "managed_config.toml", "AGENTS.md"];
fs.rmSync(B, { recursive: true, force: true });

async function one(label, { profile, envProfile, linkConfig, link, copies }) {
  const d = `${B}/${label}`;
  for (const name of ["user", "grok", "ws", "home"]) fs.mkdirSync(`${d}/${name}`, { recursive: true });
  const make = (at, name, text = "") => FOLDERS.includes(name) ? fs.mkdirSync(`${at}/${name}`) : fs.writeFileSync(`${at}/${name}`, text);
  const linked = (name, text) => { make(`${d}/user`, name, text); fs.symlinkSync(`${d}/user/${name}`, `${d}/grok/${name}`); };
  const config = profile ? `[sandbox]\nprofile = "${profile}"\n` : "";
  if (linkConfig) linked("config.toml", config); else make(`${d}/grok`, "config.toml", config);
  if (link) linked(link);
  if (copies) {
    for (const name of [...FILES.filter((n) => n !== "AGENTS.md"), "hooks"]) make(`${d}/grok`, name);
    for (const name of FOLDERS.filter((n) => n !== "hooks")) linked(name);
  }
  const child = spawn(process.argv[2], ["agent", "--no-leader", "stdio"], { cwd: `${d}/ws`, stdio: ["pipe", "pipe", "pipe"],
    env: { PATH: process.env.PATH, HOME: `${d}/home`, GROK_HOME: `${d}/grok`, GROK_FOLDER_TRUST: "0", TMPDIR: "/private/tmp", ...(envProfile ? { GROK_SANDBOX: envProfile } : {}) } });
  let errors = "";
  child.stderr.on("data", (chunk) => { errors += chunk; });
  const result = await new Promise((resolve) => {
    const limit = setTimeout(() => resolve("no answer in 25 s"), 25_000);
    const end = (text) => { clearTimeout(limit); resolve(text); };
    readline.createInterface({ input: child.stdout }).on("line", (line) => { try { if (JSON.parse(line).id === 1) end("starts"); } catch { /* not JSON */ } });
    child.on("exit", (code) => setTimeout(() => end(`REFUSES to start, code ${code}`), 300));
    child.stdin.on("error", () => {});
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: 1, clientCapabilities: {} } }) + "\n");
  });
  console.log(`${label}: ${result}${errors.trim() ? " | " + errors.trim().split("\n")[0].replaceAll(d, "<T>").slice(0, 260) : ""}`);
  child.kill();
}

await one("no profile, config.toml linked", { linkConfig: true });
await one("profile, config.toml a real file", { profile: "workspace" });
await one("profile, config.toml linked", { profile: "workspace", linkConfig: true });
await one("profile by GROK_SANDBOX, config.toml linked", { envProfile: "workspace", linkConfig: true });
for (const name of [...FILES, ...FOLDERS]) await one(`profile, only ${name} linked`, { profile: "workspace", link: name });
await one("profile, files and hooks real, other folders linked", { profile: "workspace", copies: true });
fs.rmSync(B, { recursive: true, force: true });
process.exit(0);
