// autobyteus-1050, prototype of the folders rule (design-spec.md, "The folders rule") and its two forms.
//   node sandbox-folders.mjs list                     what the rule finds for this user (read only)
//   node sandbox-folders.mjs run <root> <home> <packages,…> -- <command…>   runs a command in the sandbox made by the rule
import { spawnSync } from "node:child_process";
import fs from "node:fs"; import os from "node:os"; import path from "node:path";

const NOT_PROJECTS = new Set(["Library", "Applications", "snap", "go"]);
const INSTANCE = /\/autobyteus-evaluation-[^/]*-ei_[0-9a-f]+(\/|$)|^\/private\/tmp\/(.*\/)?ei_[0-9a-f]+(\/|$)/;
const inside = (folder, p) => p === folder || p.startsWith(folder === "/" ? "/" : folder + "/");
const entries = (folder) => { try { return fs.readdirSync(folder); } catch { return []; } };

/** Follows a name to its real path and names every link on the way; null when nothing is there. */
const follow = (name) => {
  const links = []; let real = "/", rest = path.resolve(name).split("/").filter(Boolean);
  for (let turns = 0; rest.length; ) {
    const next = path.join(real, rest.shift());
    let target = null;
    try { target = fs.readlinkSync(next); } catch (e) { if (e.code === "ENOENT") return null; /* EINVAL: no link; EPERM: closed by an outer sandbox */ }
    if (target === null) { real = next; continue; }
    if (++turns > 40) return null;
    links.push({ path: next, target });
    const whole = path.resolve(real, target); real = "/"; rest = [...whole.split("/").filter(Boolean), ...rest];
  }
  return { real, links };
};

export const sandboxFolders = ({ home, dataFolder, workspaces = [], env, programFiles = [], packages = [], hidden = [] }) => {
  home = follow(home).real;
  const holds = (p) => inside(p, home);
  const data = [path.join(home, ".autobyteus"), dataFolder].flatMap((p) => p ? follow(p)?.real ?? [] : []);
  const all = [...entries(home).filter((n) => !n.startsWith(".") && !NOT_PROJECTS.has(n)).map((n) => path.join(home, n)), ...data,
    ...workspaces.filter((w) => !inside(home, w))].flatMap((p) => follow(p)?.real ?? []).filter((p) => !holds(p));
  const closed = [...new Set(all)].filter((p) => ![...all, ...hidden].some((o) => o !== p && inside(o, p)));
  const isClosed = (p) => [...closed, ...hidden].some((c) => inside(c, p)) || (process.platform === 'darwin' && INSTANCE.test(p));
  const tooWide = (p) => holds(p) || data.some((d) => inside(p, d));

  const openedAgain = new Set(), links = new Map();
  const open = (name, choose = (real) => real) => {
    const found = follow(name); if (!found) return;
    for (const link of found.links) if (isClosed(link.path)) links.set(link.path, link.target);
    const real = choose(found.real); if (isClosed(real) && !tooWide(real)) openedAgain.add(real);
  };
  /** A folder of programs: with what lies beside it when it is a `bin`. */
  const tools = (folder) => { const up = path.dirname(folder); return /^(s?bin|\.bin|condabin)$/.test(path.basename(folder)) && !tooWide(up) ? up : folder; };

  packages.forEach((p) => open(p));
  for (const folder of (env.PATH ?? "").split(":").filter(path.isAbsolute)) open(folder, tools);
  for (const [name, value] of Object.entries(env)) {
    if (!value || !path.isAbsolute(value)) continue;
    if (/_HOME$/.test(name) || name === "GOPATH") { open(value); continue; }
    let stat; try { stat = fs.statSync(value); } catch { continue; }
    if (!stat.isFile()) continue;
    if (data.some((d) => inside(d, follow(value).real))) continue; // a database, not a tool
    open(value); if (stat.mode & 0o111) open(value, (real) => tools(path.dirname(real)));
  }
  for (const file of programFiles.filter(path.isAbsolute)) open(file, (real) => tools(path.dirname(real)));
  // Settings that are links: `~/.name`, and the entries of a hidden folder.
  for (const name of entries(home).filter((n) => n.startsWith(".") && n !== ".autobyteus")) {
    for (const p of [path.join(home, name), ...entries(path.join(home, name)).map((n) => path.join(home, name, n))]) {
      let link = false; try { link = fs.lstatSync(p).isSymbolicLink(); } catch { /* closed or gone */ }
      if (link) open(p);
    }
  }
  return { closed, links: [...links].map(([p, target]) => ({ path: p, target })), openedAgain: [...openedAgain] };
};

const q = JSON.stringify;
export const macProfile = (base, { closed, links, openedAgain }, own) => {
  const above = new Set(); for (const p of [...openedAgain, ...own, ...links.map((l) => l.path)]) for (let up = path.dirname(p); closed.some((c) => inside(c, up)) || INSTANCE.test(up); up = path.dirname(up)) above.add(up);
  const rule = (words, list) => list.length ? `(${words} ${list.join(" ")})\n` : "";
  return base + `(allow process-exec* (with no-sandbox) (literal "/usr/bin/sandbox-exec"))\n`
    + rule("deny file-read* file-write*", [...closed.map((p) => `(subpath ${q(p)})`), `(regex #"/autobyteus-evaluation-[^/]*-ei_[0-9a-f]+(/|$)")`, `(regex #"^/private/tmp/(.*/)?ei_[0-9a-f]+(/|$)")`])
    + rule("allow file-read-metadata", [...above].map((p) => `(literal ${q(p)})`)) + rule("allow file-read*", links.map((l) => `(literal ${q(l.path)})`))
    + rule("allow file-read* file-write*", [...openedAgain, ...own].map((p) => `(subpath ${q(p)})`));
};
export const linuxArguments = ({ closed, links, openedAgain }, root, hidden) => [
  "--dev-bind", "/", "/", ...hidden.flatMap((t) => ["--bind", `${root}/tmp`, t]),
  ...closed.flatMap((p) => fs.statSync(p).isDirectory() ? ["--tmpfs", p] : ["--ro-bind", "/dev/null", p]),
  ...links.flatMap((l) => ["--symlink", l.target, l.path]), ...openedAgain.flatMap((p) => ["--bind", p, p]),
  "--bind", root, root, "--unshare-pid", "--proc", "/proc", "--die-with-parent"];

const [mode, root, home, packages] = process.argv.slice(2);
if (mode === "list") {
  const f = sandboxFolders({ home: os.homedir(), dataFolder: null, env: process.env });
  console.log(`closed: ${f.closed.length}`); console.log("links:", f.links); console.log("opened again:", f.openedAgain);
} else if (mode === "run") {
  const command = process.argv.slice(process.argv.indexOf("--") + 1), mac = process.platform === "darwin", hidden = mac ? [] : [...new Set(["/tmp", path.dirname(root)])]; // the node's temporary folder: where the instance lies
  const f = sandboxFolders({ home, dataFolder: null, env: process.env, packages: packages ? packages.split(",") : [], hidden });
  let done;
  if (mac) {
    fs.writeFileSync(`${root}/sandbox`, macProfile(fs.readFileSync(new URL("./macos/profile.sb", import.meta.url), "utf8"), f, [root, process.env.OWN_TEMPORARY].filter(Boolean)));
    done = spawnSync("/usr/bin/sandbox-exec", ["-f", `${root}/sandbox`, ...command], { stdio: "inherit", env: { ...process.env, OWN_TEMPORARY: "" } });
  } else done = spawnSync("bwrap", [...linuxArguments(f, root, hidden), "--", ...command], { stdio: "inherit" });
  process.exit(done.status ?? 1);
}
