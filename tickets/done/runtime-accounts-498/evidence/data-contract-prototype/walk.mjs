// Walks the runtime-accounts contract through add, sign-in state, use, rename, reload and remove, for all four runtimes,
// with the real vendor programs. Everything it writes is in a new temporary folder. It never signs in or out of the
// default account, and prints only signed-in / signed-out. Run: node walk.mjs
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

const HOME = os.homedir();
const root = await fs.mkdtemp(path.join(os.tmpdir(), "runtime-accounts-"));
const file = path.join(root, "accounts.json");
const link = async (from, to) => { if (await fs.stat(from).catch(() => null)) await fs.symlink(from, to).catch((e) => { if (e.code !== "EEXIST") throw e; }); };

// One small strategy per runtime: only what differs.
const linked = (home, always, entries) => async (folder) => {
  for (const name of [...always, ...entries]) await link(path.join(home, name), path.join(folder, name));
};
const strategies = {
  claude_agent_sdk: {
    prepare: linked(path.join(HOME, ".claude"), ["projects"], ["settings.json", "CLAUDE.md", "skills", "commands", "agents", "plugins", "output-styles"]),
    environment: (folder) => ({ CLAUDE_CONFIG_DIR: folder }),
    status: ["claude", ["auth", "status", "--json"]], signedIn: (r) => /"loggedIn":\s*true/.test(r.out),
  },
  codex_app_server: {
    prepare: linked(path.join(HOME, ".codex"), ["sessions", "archived_sessions"], ["config.toml", "AGENTS.md", "skills", "rules", "prompts", "plugins", "hooks.json"]),
    environment: (folder) => ({ CODEX_HOME: folder }),
    status: ["codex", ["login", "status"]], signedIn: (r) => r.code === 0,
  },
  grok_build: {
    prepare: async () => {},
    environment: (folder) => ({ GROK_AUTH_PATH: path.join(folder, "auth.json") }),
    status: ["grok", ["models"]], signedIn: (r) => r.code === 0 && !r.out.includes("not authenticated"),
  },
  antigravity_cli: {
    prepare: async (folder) => {
      const own = path.join(folder, ".gemini", "antigravity-cli"), real = path.join(HOME, ".gemini");
      await fs.mkdir(own, { recursive: true });
      await link(path.join(real, "config"), path.join(folder, ".gemini", "config"));
      for (const name of ["conversations", "brain", "implicit", "conversation_summaries.db", "settings.json"]) await link(path.join(real, "antigravity-cli", name), path.join(own, name));
      for (const name of [".zshenv", ".bashrc", ".bash_profile", ".profile"]) await fs.writeFile(path.join(folder, name), `export HOME=${JSON.stringify(HOME)}\n[ -f "$HOME/${name}" ] && . "$HOME/${name}"\n`);
    },
    environment: (folder) => ({ HOME: folder, BASH_ENV: path.join(folder, ".bashrc") }),
    status: ["agy", ["login", "--status"]], signedIn: (r) => r.code === 0,
  },
};

const KEYS = ["ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN", "OPENAI_API_KEY", "CODEX_API_KEY", "XAI_API_KEY", "GROK_API_KEY", "GEMINI_API_KEY", "GOOGLE_API_KEY", "CLAUDE_CONFIG_DIR", "CODEX_HOME", "GROK_HOME", "GROK_AUTH_PATH"];
const run = ([command, args], extra) => new Promise((resolve) => {
  const env = { ...process.env }; for (const key of KEYS) delete env[key];
  const child = spawn(command, args, { env: { ...env, ...extra }, cwd: root, stdio: ["ignore", "pipe", "pipe"] });
  let out = ""; child.stdout.on("data", (d) => out += d); child.stderr.on("data", (d) => out += d);
  const timer = setTimeout(() => child.kill("SIGKILL"), 25_000);
  child.on("error", () => resolve({ code: null, out })); child.on("close", (code) => { clearTimeout(timer); resolve({ code, out }); });
});

// The one manager: the same rules for every runtime.
class RuntimeAccounts {
  read = async () => JSON.parse(await fs.readFile(file, "utf8").catch(() => '{"runtimes":{}}'));
  write = (data) => fs.writeFile(file, JSON.stringify(data, null, 2), { mode: 0o600 });
  of = (data, kind) => data.runtimes[kind] ?? { activeAccountId: "default", accounts: [] };
  folder = (kind, id) => path.join(root, kind, id);
  env = (kind, id) => id === "default" ? {} : strategies[kind].environment(this.folder(kind, id));
  async signedIn(kind, id) { const s = strategies[kind]; return s.signedIn(await run(s.status, this.env(kind, id))); }
  async activeEnv(kind) { return this.env(kind, this.of(await this.read(), kind).activeAccountId); }
  async add(kind, label) {
    const data = await this.read(), entry = this.of(data, kind), clean = label.trim();
    if (!clean || clean.toLowerCase() === "default" || entry.accounts.some((a) => a.label.toLowerCase() === clean.toLowerCase())) throw new Error("LABEL_REFUSED");
    const id = randomUUID(); await fs.mkdir(this.folder(kind, id), { recursive: true, mode: 0o700 });
    await strategies[kind].prepare(this.folder(kind, id));
    data.runtimes[kind] = { ...entry, accounts: [...entry.accounts, { id, label: clean }] }; await this.write(data); return id;
  }
  async use(kind, id, signedIn = null) {
    if (!(signedIn ?? await this.signedIn(kind, id))) throw new Error("NOT_SIGNED_IN");
    const data = await this.read(); data.runtimes[kind] = { ...this.of(data, kind), activeAccountId: id }; await this.write(data);
  }
  async rename(kind, id, label) { const data = await this.read(); this.of(data, kind).accounts.find((a) => a.id === id).label = label; await this.write(data); }
  async remove(kind, id) {
    const data = await this.read(), entry = this.of(data, kind);
    if (id === "default") throw new Error("DEFAULT_KEPT"); if (entry.activeAccountId === id) throw new Error("ACTIVE");
    entry.accounts = entry.accounts.filter((a) => a.id !== id); await this.write(data);
    await fs.rm(this.folder(kind, id), { recursive: true, force: true }); // removes links, never their targets
  }
}

const accounts = new RuntimeAccounts();
const refused = (promise) => promise.then(() => "ACCEPTED (wrong)", (e) => e.message);
const conversations = { claude_agent_sdk: ".claude/projects", codex_app_server: ".codex/sessions", grok_build: ".grok/sessions", antigravity_cli: ".gemini/antigravity-cli/conversations" };
const count = async (kind) => (await fs.readdir(path.join(HOME, conversations[kind])).catch(() => [])).length;
const ids = {};
for (const kind of Object.keys(strategies)) ids[kind] = await accounts.add(kind, "Work");
const rows = await Promise.all(Object.keys(strategies).map(async (kind) => {
  const id = ids[kind], [def, work] = await Promise.all([accounts.signedIn(kind, "default"), accounts.signedIn(kind, id)]);
  return { runtime: kind, defaultAccount: def ? "signed in" : "signed out", newAccount: work ? "signed in" : "signed out" };
}));
console.table(rows);
for (const kind of Object.keys(strategies)) {
  const id = ids[kind], before = await count(kind), row = { runtime: kind };
  row.duplicateLabel = await refused(accounts.add(kind, "work"));
  row.useSignedOut = await refused(accounts.use(kind, id, false));
  await accounts.use(kind, id, true); // the state a finished sign-in would give; no sign-in is made here
  row.envAfterUse = Object.keys(await new RuntimeAccounts().activeEnv(kind)).join(",");
  row.removeActive = await refused(accounts.remove(kind, id));
  await accounts.rename(kind, id, "Second");
  if (kind === "claude_agent_sdk") console.log("accounts.json while in use:\n" + JSON.stringify({ runtimes: { [kind]: (await accounts.read()).runtimes[kind] } }, null, 2));
  await accounts.use(kind, "default", true);
  row.envOnDefault = Object.keys(await accounts.activeEnv(kind)).join(",") || "(as today)";
  row.removeDefault = await refused(accounts.remove(kind, "default"));
  await accounts.remove(kind, id);
  row.folderGone = !(await fs.stat(accounts.folder(kind, id)).catch(() => null));
  row.conversationsKept = before === await count(kind) && before > 0;
  console.log(row);
}
await fs.rm(root, { recursive: true, force: true });
