/**
 * TEMPORARY PROBE (autobyteus-80 UI-80-03, API/E2E): Brief Studio's drafting team in Studio's team view, on a built node,
 * with Lead Radar's scripted model standing in for the team's model. Not durable: copied to the ticket's probes folder
 * after the run and removed from this repository.
 *
 * Run: RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<..> AUTOBYTEUS_WEB_DIR=<..> UI_80_03_SHOTS=<dir> BRIEF_STUDIO_PACKAGE=<..>
 *      npx vitest run tests/e2e/tmp-ui-80-03-brief-studio-team-view.e2e.test.ts --no-watch
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { gate, sleep, waitFor, type Json } from "./support/harness.js";
import { scriptedModelIdentifier, startScriptedModel, type ScriptedModel } from "./support/scripted-model.js";
import { startStudioNode, type StudioNode } from "./support/studio-node.js";
import { loadBrowser, reserveLoopbackPort, startStudioWeb, type StudioWeb } from "./support/studio-web.js";

const serverDir = process.env.AUTOBYTEUS_SERVER_DIR;
const webDir = process.env.AUTOBYTEUS_WEB_DIR;
const shotsDir = process.env.UI_80_03_SHOTS;
const packageRoot = process.env.BRIEF_STUDIO_PACKAGE;
const enabled = process.env.RUN_LEAD_RADAR_E2E === "1" && Boolean(serverDir && webDir && packageRoot);

let workdir = "";
let model: ScriptedModel;
let node: StudioNode;
let web: StudioWeb;
let browser: Json;
let page: Json;
let applicationId = "";
const observations: Record<string, unknown> = {};
const held = gate();

const testId = (id: string): string => `[data-testid="${id}"]`;
const shot = async (name: string): Promise<void> => {
  if (!shotsDir) return;
  fs.mkdirSync(shotsDir, { recursive: true });
  await page.screenshot({ path: path.join(shotsDir, name), fullPage: true });
};
const app = (): Json => page.frameLocator("iframe").first();
const activity = async (): Promise<Json[]> =>
  (await node.graphql(`query($id: String!) { applicationAgentActivity(applicationId: $id) { runId runKind status name } }`, { id: applicationId })).data.applicationAgentActivity as Json[];
/** What the page shows about statuses: every element whose title or text names one, with its dot class. */
const statusesShown = async (): Promise<Json> => page.evaluate(() => {
  const out: Array<Record<string, string>> = [];
  for (const element of Array.from(document.querySelectorAll("[title^='Agent Status:'], [data-test^='workspace-team-member-'], [data-test^='workspace-team-row-'], [role='status']"))) {
    const dot = element.querySelector("span[aria-hidden], svg");
    out.push({ test: element.getAttribute("data-test") ?? "", title: element.getAttribute("title") ?? "", text: (element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 120), dot: dot?.getAttribute("class") ?? "" });
  }
  return out;
});

describe.runIf(enabled)("UI-80-03 probe: Brief Studio's team in Studio's team view", () => {
  beforeAll(async () => {
    workdir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "ui-80-03-")));
    const codexHome = path.join(workdir, "codex-home");
    fs.mkdirSync(codexHome);
    const auth = path.join(os.homedir(), ".codex", "auth.json");
    if (fs.existsSync(auth)) fs.symlinkSync(auth, path.join(codexHome, "auth.json"));
    const workspace = path.join(workdir, "workspace");
    fs.mkdirSync(workspace);
    model = await startScriptedModel(() => ({ kind: "hold", until: held.promise, then: { kind: "text", text: "Draft ready." } }));
    const port = await reserveLoopbackPort();
    node = await startStudioNode({ serverDir: serverDir!, dataDir: path.join(workdir, "node-data"), codexHome, modelOrigin: model.origin, tavilyUrl: null, allowedOrigin: `http://127.0.0.1:${port}` });
    const imported = await node.graphql(`mutation($input: ImportApplicationPackageInput!) { importApplicationPackage(input: $input) { packageId applicationCount } }`,
      { input: { sourceKind: "LOCAL_PATH", source: packageRoot } });
    if (imported.errors?.length) throw new Error(`Import failed: ${JSON.stringify(imported.errors)}`);
    applicationId = ((await node.graphql(`{ listApplications { id localApplicationId } }`)).data.listApplications as Json[]).find((entry) => entry.localApplicationId === "brief-studio")!.id;
    await node.graphql(`mutation { reloadProviderModelCatalog(providerId: "LMSTUDIO", runtimeKind: "autobyteus") { llmModels { modelIdentifier } } }`);
    const modelIdentifier = scriptedModelIdentifier(model.origin);
    const putSlot = async (memberProfiles: Json[]) => node.rest("PUT", `/applications/${encodeURIComponent(applicationId)}/execution-resource-configurations/draftingTeam`, {
      executionResourceRef: { source: "bundle", kind: "AGENT_TEAM", localId: "brief-studio-team" },
      launchOverride: { kind: "AGENT_TEAM", defaults: { runtimeKind: "autobyteus", llmModelIdentifier: modelIdentifier, workspaceRootPath: workspace }, memberProfiles },
    });
    // The node names the team's current members when the saved topology does not match; save them as they are.
    const first = await putSlot([]);
    observations.slotTopology = { status: first.status, body: first.body };
    const current = ((first.body as Json)?.readiness?.issues ?? []).flatMap((issue: Json) => issue.staleMembers ?? []) as Json[];
    const slot = first.status === 200 ? first : await putSlot(current.map((member) => ({
      memberAddress: member.memberAddress, displayName: member.displayName, agentDefinitionId: member.agentDefinitionId,
    })));
    observations.slot = { status: slot.status, body: slot.body };
    if (slot.status !== 200) throw new Error(`The slot could not be set: ${slot.status} ${JSON.stringify(slot.body)}`);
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
    held.release();
    if (shotsDir) fs.writeFileSync(path.join(shotsDir, "UI-80-03-observations.json"), `${JSON.stringify(observations, null, 2)}\n`);
    await browser?.close().catch(() => undefined);
    await web?.stop();
    await node?.stop().catch(() => undefined);
    await model?.stop();
    if (workdir) fs.rmSync(workdir, { recursive: true, force: true });
  }, 180_000);

  it("a working Brief Studio drafting team shows its real team and member statuses in Studio's team view, live, and refuses nothing it should accept", async () => {
    await page.goto(`${web.url}/applications/${encodeURIComponent(applicationId)}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await waitFor("Enter to open", async () => page.getByRole("button", { name: "Enter", exact: true }).isEnabled().catch(() => false), 120_000);
    await page.getByRole("button", { name: "Enter", exact: true }).click();
    await page.waitForSelector(testId("application-full-mode"), { timeout: 120_000 });
    await app().locator("#brief-title-input").waitFor({ timeout: 120_000 });
    await app().locator("#brief-title-input").fill("UI-80-03 launch brief");
    await app().locator("#create-brief-button").click();
    await app().locator("[data-brief-id]").first().waitFor({ timeout: 60_000 });
    await app().locator("[data-brief-id]").first().click();
    await app().locator("#launch-draft-run").waitFor({ timeout: 60_000 });
    await app().locator("#launch-draft-run").click();
    const teamRow = await waitFor("the drafting team working in Agent activity", async () => (await activity()).find((row) => row.runKind === "AGENT_TEAM" && row.status === "WORKING"), 120_000);
    observations.activityWorking = await activity();
    await shot("UI-80-03-01-brief-studio-working.png");

    // From the entered application: its controls, Agent activity, the team's row.
    await page.locator('[data-testid^="application-controls-menu-button-"]:visible').first().click();
    await page.locator('[data-testid="application-controls-activity"]:visible').first().click();
    const row = page.locator(`${testId("application-agent-run")}[data-run-id="${teamRow.runId}"]`);
    await row.waitFor({ timeout: 30_000 });
    observations.activityRowStatus = await row.getAttribute("data-status");
    await row.click();
    await page.waitForURL((url: URL) => !url.pathname.startsWith("/applications"), { timeout: 60_000 });
    await sleep(3_000);
    observations.teamViewUrl = page.url();
    observations.whileWorking = await statusesShown();
    await shot("UI-80-03-02-team-view-working.png");
    observations.ownedNoticeWhileWorking = await page.locator(testId("application-owned-run-notice")).count();
    observations.textareasWhileWorking = await page.locator("textarea").count();
    observations.textareasDetail = await page.evaluate(() => Array.from(document.querySelectorAll("textarea")).map((element) => ({
      className: element.className, visible: (element as HTMLElement).offsetParent !== null,
      inCenter: Boolean(element.closest("[data-testid='agent-workspace-surface'], [data-test='team-workspace-surface']")),
      ancestor: (element.closest("[data-test], [data-testid], [class*='xterm']")?.getAttribute("data-test") ?? element.closest("[data-testid]")?.getAttribute("data-testid") ?? element.closest("[class*='xterm']")?.className ?? ""),
    })));
    observations.composerWhileWorking = await page.locator("[contenteditable='true'], textarea:visible").count();

    // The model answers: the team ends its turn; the view follows without reopening.
    held.release();
    await waitFor("the team to stop working in Agent activity", async () => (await activity()).find((entry) => entry.runId === teamRow.runId && entry.status !== "WORKING"), 120_000);
    await sleep(3_000);
    observations.afterTurn = await statusesShown();
    observations.activityAfterTurn = await activity();
    await shot("UI-80-03-03-team-view-after-turn.png");
    await page.reload({ waitUntil: "domcontentloaded" });
    await sleep(6_000);
    observations.afterReload = await statusesShown();
    await shot("UI-80-03-04-team-view-reloaded.png");
    // Reopen the team from the Workspaces tree after the reload: its row and the team view show the real (idle) status.
    const teamRowSelector = `[data-test="workspace-team-row-${teamRow.runId}"]`;
    if (await page.locator(teamRowSelector).count() === 0) {
      await page.locator('[data-test="workspace-row"]').first().click();
      await page.locator('[data-test^="workspace-team-definition-row-"]').first().waitFor({ timeout: 30_000 });
      observations.teamGroupDotAfterReload = await page.locator('[data-test="team-aggregate-status-dot"]').first().getAttribute("class").catch(() => null);
      await page.locator('[data-test^="workspace-team-definition-row-"]').first().click();
      await waitFor("the team row in the Workspaces tree", async () => (await page.locator(teamRowSelector).count()) > 0, 30_000).catch(() => undefined);
    }
    observations.teamRowAfterReload = await page.locator(teamRowSelector).count();
    observations.treeAfterReload = await page.evaluate(() => Array.from(document.querySelectorAll("[data-test]"))
      .map((element) => `${element.getAttribute("data-test")}: ${(element.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 60)}`)
      .filter((entry) => /workspace|team|run/i.test(entry)).slice(0, 40));
    await shot("UI-80-03-04b-tree-after-reload.png");
    if (observations.teamRowAfterReload) {
      await page.locator(teamRowSelector).first().click();
      await sleep(4_000);
      observations.reopened = await statusesShown();
      observations.ownedNoticeReopened = await page.locator(testId("application-owned-run-notice")).count();
      await shot("UI-80-03-05-team-view-reopened.png");
    }
    console.log("UI-80-03 observations:", JSON.stringify(observations));
    expect(observations.activityRowStatus).toBe("WORKING");
  }, 900_000);
});
