#!/usr/bin/env node
// Read-only shape inventory for the application folder move (autobyteus-732, REQ-012/REQ-013).
// Reads a server-data folder and reports, per installed application folder, its folder-name shape, its
// application ID (from its own platform.sqlite), the short name it would get, what its runtime/ folder holds,
// and every stored reference to the folder: agent run metadata, team execution trees, Org trees, the two run
// history indexes, workspaces.json and absolute paths in file_changes.json. It never writes into the data folder.
//
// Usage: node app-folder-inventory.mjs --data-dir=<server-data> [--output=<file.json>]
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? null;
const dataDir = arg("data-dir");
if (!dataDir) throw new Error("--data-dir is required");
const appsDir = path.join(dataDir, "applications");
const memoryDir = path.join(dataDir, "memory");

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return undefined; } };
const hexDecode = (hex) => /^[0-9a-f]+$/i.test(hex) && hex.length % 2 === 0 ? Buffer.from(hex, "hex").toString("utf8") : null;

// Application ID of a folder: the one its own platform database records (storage_meta.application_id).
const applicationIdOf = (folder) => {
  const dbPath = path.join(appsDir, folder, "db", "platform.sqlite");
  if (!fs.existsSync(dbPath)) return { applicationId: null, problem: "no db/platform.sqlite" };
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const row = db.prepare("SELECT meta_value FROM __autobyteus_storage_meta WHERE meta_key = 'application_id'").get();
    return { applicationId: row?.meta_value ?? null, problem: row ? null : "no application_id in storage_meta" };
  } catch (error) { return { applicationId: null, problem: String(error.message) }; } finally { db.close(); }
};

// The rule under validation: the folder is the app's own local ID; a clash gets -2, -3 in application-ID order.
const SAFE_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const RESERVED = new Set(["_global"]);
const localIdOf = (applicationId) => {
  const m = /^bundle-app__([0-9a-f]+)__([0-9a-f]+)$/i.exec(applicationId ?? "");
  return m ? hexDecode(m[2]) : null;
};

const folders = fs.existsSync(appsDir) ? fs.readdirSync(appsDir, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== "_global").map((d) => d.name) : [];
const apps = folders.map((folder) => {
  const { applicationId, problem } = applicationIdOf(folder);
  const shape = folder === encodeURIComponent(applicationId ?? "") ? "encoded-application-id"
    : /^bundle-app__.+__[0-9a-f]{64}$/.test(folder) ? "hashed-long-application-id" : "other";
  const runtimeDir = path.join(appsDir, folder, "runtime");
  const runtimeEntries = fs.existsSync(runtimeDir) ? fs.readdirSync(runtimeDir) : [];
  return {
    folder, folderLength: folder.length, shape, applicationId, problem,
    localId: localIdOf(applicationId),
    topLevel: fs.readdirSync(path.join(appsDir, folder)),
    runtimeEngineFiles: runtimeEntries.filter((e) => e === "engine.lock" || e === "engine-status.json"),
    runtimeOtherEntries: runtimeEntries.filter((e) => e !== "engine.lock" && e !== "engine-status.json"),
  };
});
const used = new Set();
for (const app of [...apps].sort((a, b) => String(a.applicationId).localeCompare(String(b.applicationId)))) {
  const base = app.localId && SAFE_NAME.test(app.localId) && !RESERVED.has(app.localId) ? app.localId : null;
  if (!base) { app.targetFolder = null; app.targetProblem = "local ID missing or not a safe folder name"; continue; }
  let name = base; let n = 2;
  while (used.has(name)) name = `${base}-${n++}`;
  used.add(name); app.targetFolder = name;
}

// Every stored reference to an application folder.
const appPrefix = appsDir + path.sep;
const underApps = (value) => typeof value === "string" && value.startsWith(appPrefix);
const refs = [];
const walk = (node, file, pointer) => {
  if (Array.isArray(node)) node.forEach((v, i) => walk(v, file, `${pointer}/${i}`));
  else if (node && typeof node === "object") for (const [k, v] of Object.entries(node)) walk(v, file, `${pointer}/${k}`);
  else if (underApps(node)) refs.push({ file: path.relative(dataDir, file), pointer, value: node });
};
const scanDir = (dir, fileName) => {
  if (!fs.existsSync(dir)) return 0;
  let count = 0;
  for (const entry of fs.readdirSync(dir)) {
    const file = path.join(dir, entry, fileName);
    if (!fs.existsSync(file)) continue;
    count += 1; const doc = readJson(file); if (doc !== undefined) walk(doc, file, "");
  }
  return count;
};
const scanned = {
  agentRunMetadata: scanDir(path.join(memoryDir, "agents"), "run_metadata.json"),
  teamExecutionTrees: scanDir(path.join(memoryDir, "agent_teams"), "team_run_execution_tree.json"),
  orgExecutionTrees: scanDir(path.join(memoryDir, "agent_orgs"), "agent_org_run_execution_tree.json"),
};
for (const index of ["run_history_index.json", "team_run_history_index.json", "agent_org_run_history_index.json"]) {
  const file = path.join(memoryDir, index); const doc = readJson(file); if (doc !== undefined) walk(doc, file, "");
}
const workspacesFile = path.join(dataDir, "workspaces.json"); const ws = readJson(workspacesFile); if (ws !== undefined) walk(ws, workspacesFile, "");

// file_changes.json of the runs whose workspace is an application folder: absolute paths into that folder.
const appRunIds = new Set(refs.filter((r) => r.pointer.endsWith("/workspaceRootPath") && r.file.includes("run_metadata.json")).map((r) => r.file.split(path.sep)[2]));
let absoluteFileChangePaths = 0; let fileChangeEntries = 0;
for (const runId of appRunIds) {
  const doc = readJson(path.join(memoryDir, "agents", runId, "file_changes.json"));
  for (const e of doc?.entries ?? []) { fileChangeEntries += 1; if (underApps(e.path)) absoluteFileChangePaths += 1; }
}

const byKind = {};
for (const r of refs) {
  const kind = r.file.startsWith(`memory${path.sep}agents`) ? "agent run_metadata.json" : r.file.startsWith(`memory${path.sep}agent_teams`) ? "team_run_execution_tree.json" : r.file.startsWith(`memory${path.sep}agent_orgs`) ? "org tree" : r.file;
  const folder = r.value.slice(appPrefix.length).split(path.sep)[0];
  const rest = r.value.slice(appPrefix.length + folder.length);
  const where = rest === `${path.sep}runtime` ? "exactly <app>/runtime" : rest.startsWith(`${path.sep}runtime${path.sep}`) ? "under <app>/runtime" : `other: ${rest || "<app>"}`;
  const key = `${kind} | ${r.pointer.replace(/\/\d+\//g, "/*/")} | ${where}`;
  byKind[key] = (byKind[key] ?? 0) + 1;
}
const result = {
  readOnly: true, dataDir,
  applications: apps,
  targetNameClashes: apps.filter((a) => a.targetFolder && a.targetFolder !== a.localId).map((a) => a.targetFolder),
  scanned,
  referencesByKind: byKind,
  appRunFileChanges: { runs: appRunIds.size, entries: fileChangeEntries, absolutePathsIntoAppFolders: absoluteFileChangePaths },
};
const out = arg("output");
if (out) fs.writeFileSync(out, JSON.stringify(result, null, 2) + "\n");
console.log(JSON.stringify(result, null, 2));
