// API-L12 (AC-010, QR-002; autobyteus-752): Brief Studio as built with SDK 0.1.2 starts and works unchanged on this
// worktree's BUILT Studio server. Temporary probe, not a durable test.
//
// Usage (clean environment; the 752 server built first):
//   env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR" \
//     node probes/api-l12-brief-studio-sdk-012.mjs <worktree> <brief-studio importable package root> <evidence json>
// The package root is `applications/brief-studio/dist/importable-package` of a checkout of tag application-sdk-v0.1.2
// built there (`autobyteus-app pack`). Value-free output: no credential is printed or stored.
import fs from "node:fs";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";

const [worktree, packageRoot, evidenceFile] = process.argv.slice(2);
if (!worktree || !packageRoot || !evidenceFile) throw new Error("usage: <worktree> <package root> <evidence json>");
const boot = await import(pathToFileURL(path.join(worktree, "test-support/live-e2e/test-runtime-bootstrap.mjs")).href);
const runtimeRoot = path.join(boot.testRuntimeRoot, `api-l12-${Date.now()}-${randomBytes(3).toString("hex")}`);
const out = { at: new Date().toISOString(), packageRoot, steps: {} };
const step = (name, value) => { out.steps[name] = value; console.log(name, JSON.stringify(value).slice(0, 400)); };

const server = await boot.startBuiltTestServer({
  runtimeRoot, timeoutMs: 240_000,
  environment: boot.createSanitizedTestEnvironment({ HOME: process.env.HOME, OLLAMA_HOSTS: "http://127.0.0.1:9", LMSTUDIO_HOSTS: "http://127.0.0.1:9" }),
});
const url = server.serverUrl;
const json = async (method, route, body) => {
  const response = await fetch(`${url}${route}`, { method, headers: body === undefined ? {} : { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  let parsed = null;
  try { parsed = text ? JSON.parse(text) : null; } catch { parsed = text.slice(0, 200); }
  return { status: response.status, body: parsed };
};
const graphql = async (query, variables = {}) => {
  const answer = await json("POST", "/graphql", { query, variables });
  if (answer.body?.errors?.length) throw new Error(answer.body.errors.map((e) => e.message).join(" | "));
  return answer.body.data;
};
let exitCode = 1;
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(packageRoot, "applications", "brief-studio", "application.json"), "utf8"));
  const bundle = JSON.parse(fs.readFileSync(path.join(packageRoot, "applications", "brief-studio", "backend", "bundle.json"), "utf8"));
  step("package", { manifestVersion: manifest.manifestVersion, frontendSdkContractVersion: manifest.ui?.frontendSdkContractVersion,
    sdkCompatibility: bundle.sdkCompatibility, eventHandlers: bundle.supportedExposures?.eventHandlers ?? null });
  const imported = await graphql("mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }",
    { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
  const packageId = imported.importApplicationPackage.find((p) => p.applicationCount > 0).packageId;
  const app = (await graphql("{ listApplications { id localApplicationId name packageId } }")).listApplications.find((a) => a.packageId === packageId);
  step("imported", { localApplicationId: app.localApplicationId, name: app.name });
  const entered = await json("POST", `/rest/applications/${encodeURIComponent(app.id)}/backend/ensure-ready`);
  step("enter", { status: entered.status, state: entered.body?.state ?? null });
  const page = await json("GET", `/rest/applications/${encodeURIComponent(app.id)}/page`);
  const pagePath = page.body.pagePath;
  const entry = await fetch(`${url}/rest${page.body.entryAssetPath}`);
  const html = await entry.text();
  step("page", { status: page.status, entryStatus: entry.status, entryHasScript: /<script/i.test(html) });
  // The backend GraphQL route takes `{ request: { query, variables } }` and answers `{ result: { data, errors } }`.
  const gql = async (query, variables = {}) => {
    const answer = await json("POST", `/rest${pagePath}/backend/graphql`, { request: { query, variables } });
    return { status: answer.status, body: answer.body?.result ?? answer.body };
  };
  const title = `API-L12 brief ${randomBytes(2).toString("hex")}`;
  const created = await gql("mutation CreateBriefMutation($input: CreateBriefInput!) { createBrief(input: $input) { briefId title status } }", { input: { title } });
  step("createBrief", { status: created.status, errors: created.body?.errors?.map((e) => e.message) ?? null, title: created.body?.data?.createBrief?.title ?? null });
  const listed = await gql("query BriefsQuery { briefs { briefId title status } }");
  const titles = (listed.body?.data?.briefs ?? []).map((b) => b.title);
  step("briefs", { status: listed.status, containsCreated: titles.includes(title), count: titles.length });
  const status = await json("GET", `/rest/applications/${encodeURIComponent(app.id)}/backend/status`);
  step("status", { status: status.status, state: status.body?.state ?? null, lastFailure: status.body?.lastFailure ?? null });
  const computers = await json("GET", `/rest${pagePath}/computers`);
  step("pageComputers", computers);
  const ok = entered.status === 200 && entered.body?.state === "ready" && entry.status === 200 && created.status === 200
    && !created.body?.errors && titles.includes(title) && status.body?.state === "ready" && computers.status === 200;
  step("result", { pass: ok });
  exitCode = ok ? 0 : 1;
} catch (error) {
  step("error", String(error?.message ?? error).slice(0, 500));
} finally {
  await server.stop().catch(() => server.child.kill("SIGKILL"));
  await boot.removeOwnedTestRuntime(runtimeRoot);
  fs.mkdirSync(path.dirname(evidenceFile), { recursive: true });
  fs.writeFileSync(evidenceFile, `${JSON.stringify(out, null, 2)}\n`);
}
process.exit(exitCode);
