/**
 * TEMPORARY PROBE (autobyteus-80 LIVE-02, API/E2E): Brief Studio's drafting team on the Claude runtime with a REAL model
 * (Haiku), on a built node of the ticket, launched from Brief Studio's own page in Studio's web frontend. It shows a real
 * model calling the application's tool (`get_brief_context`) over Agent Tools MCP on a CLI runtime, the team handing off and
 * the application receiving its published artifacts (AC-012 on Claude; a team run). The node reads the AutoByteus test vault
 * and hands its `provider.anthropic.api-key` to the Claude CLI child only (TESTING.md), with a throwaway HOME and
 * CLAUDE_CONFIG_DIR. Not durable: copied to the ticket's probes folder after the run and removed from this repository.
 *
 * Run: RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<..> AUTOBYTEUS_WEB_DIR=<..> LIVE_02_OUT=<dir> BRIEF_STUDIO_PACKAGE=<..>
 *      LIVE_TEST_VAULT=~/.autobyteus-test/vault npx vitest run tests/e2e/tmp-live-02-brief-studio-claude.e2e.test.ts --no-watch
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { findFiles, sleep, waitFor, type Json } from "./support/harness.js";
import { startStudioNode, type StudioNode } from "./support/studio-node.js";
import { loadBrowser, reserveLoopbackPort, startStudioWeb, type StudioWeb } from "./support/studio-web.js";

const serverDir = process.env.AUTOBYTEUS_SERVER_DIR;
const webDir = process.env.AUTOBYTEUS_WEB_DIR;
const outDir = process.env.LIVE_02_OUT;
const packageRoot = process.env.BRIEF_STUDIO_PACKAGE;
const vault = process.env.LIVE_TEST_VAULT;
const enabled = process.env.RUN_LEAD_RADAR_E2E === "1" && Boolean(serverDir && webDir && packageRoot && vault && outDir);

let workdir = "";
let node: StudioNode;
let web: StudioWeb;
let browser: Json;
let page: Json;
let applicationId = "";
const observations: Record<string, unknown> = {};

const testId = (id: string): string => `[data-testid="${id}"]`;
const shot = async (name: string): Promise<void> => { await page.screenshot({ path: path.join(outDir!, name), fullPage: true }); };
const app = (): Json => page.frameLocator("iframe").first();
const activity = async (): Promise<Json[]> =>
  (await node.graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId runKind status name } }`, { id: applicationId })).data.applicationAgentActivity as Json[];
/** How often each word appears in the files under the node's memory folder (traces of the team's runs). */
const countInMemory = (words: string[]): Record<string, number> => {
  const counts = Object.fromEntries(words.map((word) => [word, 0]));
  for (const file of findFiles(path.join(node.dataDir, "memory"), (name) => /\.(jsonl|json|md)$/.test(name))) {
    const text = fs.readFileSync(file, "utf8");
    for (const word of words) counts[word] += text.split(word).length - 1;
  }
  return counts;
};

describe.runIf(enabled)("LIVE-02 probe: Brief Studio's team on Claude with a real model", () => {
  beforeAll(async () => {
    fs.mkdirSync(outDir!, { recursive: true });
    workdir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "a80-live-02-")));
    const codexHome = path.join(workdir, "codex-home");
    fs.mkdirSync(codexHome);
    const claudeHome = path.join(workdir, "claude-home");
    fs.mkdirSync(path.join(claudeHome, "config"), { recursive: true });
    const workspace = path.join(workdir, "workspace");
    fs.mkdirSync(workspace);
    const port = await reserveLoopbackPort();
    node = await startStudioNode({
      serverDir: serverDir!, dataDir: path.join(workdir, "node-data"), codexHome, modelOrigin: "http://127.0.0.1:9", tavilyUrl: null,
      allowedOrigin: `http://127.0.0.1:${port}`,
      environment: { AUTOBYTEUS_TEST_VAULT: vault!, HOME: claudeHome, CLAUDE_CONFIG_DIR: path.join(claudeHome, "config"), CLAUDE_AGENT_SDK_AUTH_MODE: "api-key" },
    });
    const imported = await node.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
    if (imported.errors?.length) throw new Error(`Import failed: ${JSON.stringify(imported.errors)}`);
    applicationId = ((await node.graphql(`{ listApplications { id localApplicationId } }`)).data.listApplications as Json[]).find((entry) => entry.localApplicationId === "brief-studio")!.id;
    const snapshots = (await node.graphql(`query($runtimeKind: String) { providerModelCatalogSnapshots(runtimeKind: $runtimeKind) { llmModels { modelIdentifier } } }`, { runtimeKind: "claude_agent_sdk" })).data.providerModelCatalogSnapshots as Json[];
    const available = snapshots.flatMap((snapshot: Json) => (snapshot.llmModels as Json[]).map((model) => model.modelIdentifier as string));
    const model = available.find((entry) => entry.includes("haiku")) ?? available[0];
    observations.claudeModel = model;
    const putSlot = async (memberProfiles: Json[]) => node.rest("PUT", `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations/draftingTeam`, {
      executionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "brief-studio-team" },
      launchOverride: { kind: "AGENT_TEAM", defaults: { runtimeKind: "claude_agent_sdk", llmModelIdentifier: model, workspaceRootPath: workspace }, memberProfiles },
    });
    const first = await putSlot([]);
    const current = ((first.body as Json)?.readiness?.issues ?? []).flatMap((issue: Json) => issue.staleMembers ?? []) as Json[];
    const slot = first.status === 200 ? first : await putSlot(current.map((member) => ({ memberAddress: member.memberAddress, displayName: member.displayName, agentDefinitionId: member.agentDefinitionId })));
    observations.slotStatus = slot.status;
    if (slot.status !== 200) throw new Error(`The slot could not be set: ${slot.status} ${JSON.stringify(slot.body).slice(0, 400)}`);
    await node.graphql(`mutation { updateServerSetting(key: "AUTOBYTEUS_SHOW_APPLICATION_RUNS", value: "true") }`);
    web = await startStudioWeb(webDir!, port, node.baseUrl);
    const launched = loadBrowser(webDir!);
    browser = await launched.chromium.launch({ headless: true, executablePath: launched.executablePath, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
    const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: "en-US", timezoneId: "UTC" });
    await context.setExtraHTTPHeaders({ authorization: `Bearer ${node.credential}` });
    await context.addInitScript(() => { try { localStorage.setItem("autobyteus.localization.preference-mode", "en"); } catch { /* sandboxed frame */ } });
    page = await context.newPage();
  }, 900_000);

  afterAll(async () => {
    if (outDir) fs.writeFileSync(path.join(outDir, "LIVE-02-observations.json"), `${JSON.stringify(observations, null, 2)}\n`);
    if (outDir && node) fs.writeFileSync(path.join(outDir, "LIVE-02-node.log"), node.output());
    // The team's traces, for reading the failure (kept outside the ticket; only quoted lines go into evidence).
    if (outDir && node && fs.existsSync(path.join(node.dataDir, "memory"))) fs.cpSync(path.join(node.dataDir, "memory"), path.join(outDir, "memory-copy"), { recursive: true });
    await browser?.close().catch(() => undefined);
    await web?.stop();
    await node?.stop().catch(() => undefined);
    if (workdir) fs.rmSync(workdir, { recursive: true, force: true });
  }, 180_000);

  it("a real model on Claude calls Brief Studio's tool, the team hands off and the application gets its artifacts", async () => {
    await page.goto(`${web.url}/applications/${encodeURIComponent(applicationId)}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await waitFor("Enter to open", async () => page.getByRole("button", { name: "Enter", exact: true }).isEnabled().catch(() => false), 120_000);
    await page.getByRole("button", { name: "Enter", exact: true }).click();
    await page.waitForSelector(testId("application-full-mode"), { timeout: 120_000 });
    await app().locator("#brief-title-input").waitFor({ timeout: 120_000 });
    await app().locator("#brief-title-input").fill("Remote work tools for small teams");
    await app().locator("#create-brief-button").click();
    await app().locator("[data-brief-id]").first().waitFor({ timeout: 60_000 });
    await app().locator("[data-brief-id]").first().click();
    await app().locator("#launch-draft-run").waitFor({ timeout: 60_000 });
    await app().locator("#launch-draft-run").click();
    const started = Date.now();
    const teamRow = await waitFor("the drafting team working in Agent activity", async () => (await activity()).find((row) => row.runKind === "AGENT_TEAM" && row.status === "WORKING"), 180_000);
    observations.activityWorking = await activity();
    await shot("LIVE-02-01-working.png");
    // The real model works; the team ends when the writer reports back.
    const ended = await waitFor("the team to stop working", async () => (await activity()).find((row) => row.runId === teamRow.runId && row.status !== "WORKING"), 900_000, 3_000);
    observations.secondsToEnd = Math.round((Date.now() - started) / 1000);
    observations.activityEnded = ended;
    await sleep(5_000);
    observations.memoryCounts = countInMemory(["get_brief_context", "research.md", "final-brief.md", "send_message_to"]);
    observations.briefPanel = ((await app().locator("body").innerText()) as string).replace(/\s+/g, " ").slice(0, 1500);
    await shot("LIVE-02-02-after-team.png");
    console.log("LIVE-02 observations:", JSON.stringify({ ...observations, briefPanel: undefined }));
    expect((observations.memoryCounts as Record<string, number>).get_brief_context).toBeGreaterThan(0);
  }, 1_200_000);
});
