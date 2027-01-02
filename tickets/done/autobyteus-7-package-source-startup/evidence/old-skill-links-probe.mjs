// Read-only on the computer's data: lists the skill links in the known workspaces, then works on a COPY of them in a
// temporary folder. Checks the two rules of the design against real leftover links:
//   1. removal: a link is the package's when its name and its text are exactly what AutoByteus makes for a package skill;
//   2. start: one blocked link gives the old and the new location, and the other links from that old location.
// Usage: node old-skill-links-probe.mjs <server-data dir> <removed package root> <new package root>
// Prints counts and folder names only, no absolute paths.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const [dataDir, oldRoot, newRoot] = process.argv.slice(2).map((value) => path.resolve(value));
const FOLDERS = [[".claude", "skills"], [".codex", "skills"], [".grok", "skills"], [".dsh", "skills"], [".deepseek", "skills"]];
const sanitize = (v) => v.replace(/\s+/g, " ").trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "skill";
const skillsOf = (root) => {
  const found = [];
  const walk = (dir, depth) => {
    if (depth > 9) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name === "node_modules" || entry.name === ".git" || entry.name.startsWith(".")) continue;
      const child = path.join(dir, entry.name);
      if (path.basename(dir) === "skills" && fs.existsSync(path.join(child, "SKILL.md"))) {
        const name = /^name:\s*["']?(.+?)["']?\s*$/m.exec(fs.readFileSync(path.join(child, "SKILL.md"), "utf8"))?.[1] ?? entry.name;
        found.push({ name, rootPath: child });
      } else walk(child, depth + 1);
    }
  };
  walk(root, 0);
  return found;
};
const workspaces = Object.values(JSON.parse(fs.readFileSync(path.join(dataDir, "workspaces.json"), "utf8")));
workspaces.push(path.join(dataDir, "temp_workspace"));
const links = [];
for (const workspace of workspaces) for (const segments of FOLDERS) {
  const folder = path.join(workspace, ...segments);
  let names = [];
  try { names = fs.readdirSync(folder); } catch { continue; }
  for (const name of names) {
    const entry = path.join(folder, name);
    if (fs.lstatSync(entry).isSymbolicLink()) links.push({ workspace: path.basename(workspace), segments, name, text: fs.readlinkSync(entry), live: fs.existsSync(entry) });
  }
}
const packageSkills = new Map(skillsOf(oldRoot).map((skill) => [sanitize(skill.name), skill.rootPath]));
const into = links.filter((link) => path.resolve(link.text).startsWith(oldRoot + path.sep));
const exact = into.filter((link) => packageSkills.get(link.name) === link.text);
console.log(JSON.stringify({ workspaces: workspaces.length, skillLinks: links.length, intoOldPackage: into.length, exactlyOurs: exact.length,
  notExact: into.filter((link) => !exact.includes(link)).map((link) => ({ workspace: link.workspace, name: link.name, live: link.live })),
  elsewhere: links.filter((link) => !into.includes(link)).map((link) => ({ workspace: link.workspace, folder: link.segments[0], name: link.name, live: link.live, text: path.basename(link.text) })) }, null, 1));

// Rule 2, on a copy.
const copy = fs.mkdtempSync(path.join(os.tmpdir(), "a7-copy-"));
try {
  for (const link of exact) {
    const folder = path.join(copy, link.workspace, ...link.segments);
    fs.mkdirSync(folder, { recursive: true });
    fs.symlinkSync(link.text, path.join(folder, link.name), "dir");
  }
  const common = (oldPath, newPath) => {
    const a = oldPath.split(path.sep), b = newPath.split(path.sep);
    let n = 0;
    while (n < a.length - 1 && n < b.length - 1 && a[a.length - 1 - n] === b[b.length - 1 - n]) n += 1;
    return [a.slice(0, a.length - n).join(path.sep), b.slice(0, b.length - n).join(path.sep)];
  };
  const newSkills = new Map(skillsOf(newRoot).map((skill) => [sanitize(skill.name), skill.rootPath]));
  for (const workspace of fs.readdirSync(copy)) for (const segments of FOLDERS) {
    const folder = path.join(copy, workspace, ...segments);
    if (!fs.existsSync(folder)) continue;
    const names = fs.readdirSync(folder);
    const first = names.find((name) => newSkills.has(name) && fs.existsSync(path.join(folder, name)));
    if (!first) { console.log(`${workspace}/${segments[0]}: no start is blocked`); continue; }
    const [from, to] = common(fs.readlinkSync(path.join(folder, first)), newSkills.get(first));
    const group = names.filter((name) => {
      const text = fs.readlinkSync(path.join(folder, name));
      return text.startsWith(from + path.sep) && fs.existsSync(path.join(folder, name)) && fs.existsSync(path.join(to, text.slice(from.length), "SKILL.md"));
    });
    console.log(`${workspace}/${segments[0]}: blocked by '${first}'; old location is the old package root: ${from === oldRoot}; new location is the new package root: ${to === newRoot}; links in one question: ${group.length} of ${names.length}`);
    for (const name of group) fs.unlinkSync(path.join(folder, name));
    console.log(`${workspace}/${segments[0]}: left after the confirmed replace: ${fs.readdirSync(folder).length}`);
  }
} finally { fs.rmSync(copy, { recursive: true, force: true }); }
