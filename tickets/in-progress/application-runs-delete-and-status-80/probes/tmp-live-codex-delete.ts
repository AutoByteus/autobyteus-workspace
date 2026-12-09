// TEMPORARY PROBE (autobyteus-80 LIVE-01, API/E2E): Lead Radar at its package default runtime (Codex, a real model) on a
// built node of the ticket: one search runs to its end (AC-012 on Codex: the app agent starts, gets Lead Radar's tools,
// streams to the app, delivers leads), then Lead Radar's Delete removes it with its Codex-backed run (AC-001 on Codex).
// Tavily is the local stand-in over the fictional corpus (a synthetic key). Copied to the ticket's probes folder after the
// run and removed from this repository.
//   AUTOBYTEUS_SERVER_DIR=<built autobyteus-server-ts> LIVE_PACKAGE=<dist/importable-package> LIVE_OUT=<observations.json> \
//   npx vite-node tests/e2e/live/tmp-live-codex-delete.ts [target] [maxWaitSeconds]
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startStudioNode } from "../support/studio-node.js";
import { startTavilyStub } from "../support/tavily-stub.js";
import { ALL_POSTS } from "../support/corpus.js";
import { appRows, findFiles, sleep } from "../support/harness.js";

const [TARGET = "cal.com", WAIT = "900"] = process.argv.slice(2);
const serverDir = process.env.AUTOBYTEUS_SERVER_DIR!;
const packageRoot = process.env.LIVE_PACKAGE!;
const out = process.env.LIVE_OUT!;
if (!serverDir || !packageRoot || !out) throw new Error("Set AUTOBYTEUS_SERVER_DIR, LIVE_PACKAGE and LIVE_OUT.");
const auth = path.join(os.homedir(), ".codex", "auth.json");

const stamp = () => new Date().toISOString();
const observations: Record<string, unknown> = {};
const workdir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "a80-live-codex-")));
const codexHome = path.join(workdir, "codex-home");
fs.mkdirSync(codexHome);
fs.symlinkSync(auth, path.join(codexHome, "auth.json"));

const tavily = await startTavilyStub(ALL_POSTS);
// LIVE-01b: with CODEX_TEE set, codex app-server is started through a wrapper that records what the node sends it.
const teeEnvironment: Record<string, string> = process.env.CODEX_TEE ? { CODEX_APP_SERVER_COMMAND: process.env.CODEX_TEE, CODEX_TEE_LOG: process.env.CODEX_TEE_LOG! } : {};
const node = await startStudioNode({ serverDir, dataDir: path.join(workdir, "node-data"), codexHome, modelOrigin: "http://127.0.0.1:9", tavilyUrl: tavily.url, environment: teeEnvironment });
const key = `tvly-live-a80-${Math.random().toString(36).slice(2)}-synthetic`;
const runFolders = (runId: string): string[] =>
  [...new Set(findFiles(node.dataDir, () => true).map((file) => path.dirname(file)).filter((dir) => dir.split(path.sep).includes(runId))
    .map((dir) => path.relative(node.dataDir, dir.slice(0, dir.indexOf(runId) + runId.length))))];
const platformDb = (): string => findFiles(node.dataDir, (file) => file.endsWith("platform.sqlite"))[0]!;
const bindingRows = (searchId: string): Array<Record<string, unknown>> =>
  appRows(platformDb(), "select binding_id, status, agent_run_id from __autobyteus_run_bindings where launch_request_id = ?", searchId);
try {
  console.log(stamp(), "node up", node.baseUrl);
  const imported = await node.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`, { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
  if (imported.errors?.length) throw new Error(`import: ${JSON.stringify(imported.errors)}`);
  const apps = await node.graphql(`{ listApplications { id localApplicationId } }`);
  const id = (apps.data.listApplications as Array<{ id: string; localApplicationId: string }>).find((app) => app.localApplicationId === "lead-radar")!.id;
  await node.graphql(`mutation { updateServerSetting(key: "AUTOBYTEUS_SHOW_APPLICATION_RUNS", value: "true") }`);
  const set = await node.rest("PUT", `/applications/${encodeURIComponent(id)}/configuration`, { changes: [{ key: "tavilyApiKey", action: "SET_SECRET", secret: key }] });
  observations.setKey = set.status;
  const started = await node.command(id, "startSearch", { target: TARGET });
  observations.startSearch = { status: started.status, body: JSON.stringify(started.body).slice(0, 300) };
  console.log(stamp(), "startSearch", started.status, JSON.stringify(started.body).slice(0, 300));
  const searchId = (started.body as { result?: { searchId?: string } })?.result?.searchId;
  if (!searchId) throw new Error("no search started");
  const t0 = Date.now();
  let final: Record<string, any> | null = null;
  let last = "";
  let sawWorking = false;
  while ((Date.now() - t0) / 1000 < Number(WAIT)) {
    await sleep(4000);
    const reply = await node.query(id, "getSearch", { searchId });
    if (reply.status !== 200) continue;
    const r = (reply.body as { result: Record<string, any> }).result;
    if (!sawWorking) {
      const activity = (await node.graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId status } }`, { id })).data.applicationAgentActivity;
      if ((activity as Array<{ status: string }>).some((row) => row.status === "WORKING")) { sawWorking = true; observations.activityWhileRunning = activity; }
    }
    const line = `${r.status} stage=${r.stage} kind=${r.failureKind ?? "-"} leads=${r.leads?.length ?? 0} drafts=${(r.leads ?? []).filter((lead: any) => lead.draft).length} tavilyCalls=${tavily.calls.length}`;
    if (line !== last) { console.log(stamp(), line); last = line; }
    if (r.status !== "running") { final = r; break; }
  }
  observations.final = final ? { status: final.status, stage: final.stage, failureKind: final.failureKind, failureMessage: final.failureMessage, leads: final.leads?.length, drafts: (final.leads ?? []).filter((lead: any) => lead.draft).length, companies: final.companies?.length } : "TIMED OUT";
  observations.tavilyCalls = tavily.calls.map((call) => call.path);
  const binding = bindingRows(searchId)[0];
  observations.bindingBefore = binding;
  const runId = String(binding?.agent_run_id ?? "");
  const listed = async () => JSON.stringify((await node.graphql(`{ listWorkspaceRunHistory(limitPerAgent: null) { agentDefinitions { runs { runId } } } }`)).data).includes(runId);
  const inActivity = async () => ((await node.graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId } }`, { id })).data.applicationAgentActivity as Array<{ runId: string }>).some((row) => row.runId === runId);
  observations.before = { runFolders: runFolders(runId), listedInRuns: await listed(), inActivity: await inActivity(), bindings: bindingRows(searchId).length };
  console.log(stamp(), "before delete", JSON.stringify(observations.before));
  const deleted = await node.command(id, "deleteSearch", { searchId });
  observations.deleteSearch = { status: deleted.status, body: JSON.stringify(deleted.body).slice(0, 300) };
  await sleep(1500);
  const searches = await node.query(id, "listSearches", {});
  observations.after = {
    listedSearch: JSON.stringify(searches.body).includes(searchId), runFolders: runFolders(runId), listedInRuns: await listed(), inActivity: await inActivity(), bindings: bindingRows(searchId).length,
  };
  console.log(stamp(), "after delete", JSON.stringify(observations.deleteSearch), JSON.stringify(observations.after));
  const said = node.output() + node.captured.join("\n");
  observations.keyInNodeOutput = said.includes(key);
} catch (error) {
  observations.error = String((error as Error)?.stack ?? error).split(key).join("<key>");
  console.log("ERR", observations.error);
} finally {
  if (process.env.LIVE_SERVER_LOG) fs.writeFileSync(process.env.LIVE_SERVER_LOG, node.output().split(key).join("<key>"));
  fs.writeFileSync(out, `${JSON.stringify(observations, null, 2)}\n`);
  await node.stop().catch((error) => console.log("stop", (error as Error).message));
  await tavily.stop();
  fs.rmSync(workdir, { recursive: true, force: true });
  console.log("cleaned");
}
