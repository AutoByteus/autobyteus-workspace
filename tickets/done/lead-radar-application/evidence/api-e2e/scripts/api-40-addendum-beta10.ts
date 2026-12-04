// API-40 / API-41 / API-42 driver (beta.10 addendum, IR-007 re-shoots). A temporary driver written for this validation, NOT part of the repository tests: kept here so the runs can be repeated.
// Environment flags: RELEASE (release file), SHOTS (screenshot folder), SKIP_SEARCH=1 (install, measure, no search), EXPECT_NO_OVERLAP=1 / EXPECT_OVERLAP=1 (header pill against Studio's configure button), EXPECT_SEARCHBOX=1 (#target 52 px, Find leads reachable, no horizontal overflow, also with the Configure panel open on a 1024 px window), EXPECT_SEARCHBOX_DEFECT=1 (control: #target collapsed at 560 px and narrower).
// Paths are those of the validation container (<scratch> = /root/.autobyteus-e2e/a36).
// Temporary driver for API-40 (beta.10 addendum), never committed. One process: the RELEASED v1.5.15-beta.10 server package
// as a node of my own (the files the Docker image copies to /opt/autobyteus/server-package), the local Tavily stand-in, the
// worktree's web frontend (package 1.5.15-beta.10) in a headless Chromium. It installs the release file built from the app's
// current head through Settings -> Applications -> Install it yourself -> From a file, looks at the setup page (five fields,
// Tavily key required, entry blocked), sets a synthetic key, enters, and runs ONE search on the package's default runtime (Codex).
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { startStudioNode } from "/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar/tests/e2e/support/studio-node.ts";
import { startTavilyStub } from "/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar/tests/e2e/support/tavily-stub.ts";
import { ALL_POSTS } from "/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar/tests/e2e/support/corpus.ts";
import { loadBrowser, reserveLoopbackPort, startStudioWeb } from "/home/autobyteus/workspace/.codex/worktrees/autobyteus-lead-radar/tests/e2e/support/studio-web.ts";

type Json = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const SERVER_DIR = "<scratch>/beta10/server";
const WEB_DIR = "/home/autobyteus/workspace/.codex/worktrees/lead-radar-application/autobyteus-web";
const RELEASE = process.env.RELEASE ?? "<scratch>/fresh4/repo/release/lead-radar-1.0.0.tar.gz";
const SHOTS = process.env.SHOTS ?? "<scratch>/beta10/shots";
const SKIP_SEARCH = process.env.SKIP_SEARCH === "1";
const TARGET = process.argv[2] ?? "cal.com";
const WAIT_SECONDS = Number(process.argv[3] ?? "900");
fs.mkdirSync(SHOTS, { recursive: true });

const stamp = (): string => new Date().toISOString().slice(11, 19);
const log = (...parts: unknown[]): void => console.log(stamp(), ...parts);
const results: Record<string, unknown> = {};
const testId = (id: string): string => `[data-testid="${id}"]`;
const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const checks: Array<{ name: string; ok: boolean; detail?: string }> = [];
const check = (name: string, ok: boolean, detail?: string): void => {
  checks.push({ name, ok, detail });
  log(ok ? "CHECK ok  " : "CHECK FAIL", name, detail ?? "");
};

// The release file: the checksum the build wrote.
const expectedSha = fs.readFileSync(`${RELEASE}.sha256`, "utf8").trim().split(/\s+/)[0];
const actualSha = execFileSync("sha256sum", [RELEASE]).toString().split(/\s+/)[0];
check("release file matches its checksum", expectedSha === actualSha, `${actualSha}`);
results.release = { file: path.basename(RELEASE), sha256: actualSha, bytes: fs.statSync(RELEASE).size };

const auth = path.join(os.homedir(), ".codex", "auth.json");
const workdir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "lead-radar-beta10-")));
const codexHome = path.join(workdir, "codex-home");
fs.mkdirSync(codexHome);
fs.symlinkSync(auth, path.join(codexHome, "auth.json"));
const dataDir = path.join(workdir, "node-data");
const key = `tvly-beta10-addendum-${Math.random().toString(36).slice(2)}-synthetic`;

const tavily = await startTavilyStub(ALL_POSTS);
const webPort = await reserveLoopbackPort();
const node = await startStudioNode({ serverDir: SERVER_DIR, dataDir, codexHome, modelOrigin: "http://127.0.0.1:9", tavilyUrl: tavily.url, allowedOrigin: `http://127.0.0.1:${webPort}` });
let web: Awaited<ReturnType<typeof startStudioWeb>> | null = null;
let browser: Json = null;
let exitCode = 0;
try {
  const serverPackage = JSON.parse(fs.readFileSync(path.join(SERVER_DIR, "server-package.json"), "utf8"));
  results.serverPackage = { name: serverPackage.name, version: serverPackage.version ?? serverPackage.packageVersion, dir: "<scratch>/beta10/server" };
  log("node up", node.baseUrl, "server package", JSON.stringify(results.serverPackage));
  const health = await fetch(`${node.baseUrl}/rest/health`).then((r) => r.status);
  check("the beta.10 node answers", health === 200, `GET /rest/health ${health}`);

  const before = await node.graphql(`{ listApplications { id localApplicationId } }`);
  check("Lead Radar is not installed before", !(before.data?.listApplications ?? []).some((app: Json) => app.localApplicationId === "lead-radar"));

  web = await startStudioWeb(WEB_DIR, webPort, node.baseUrl);
  log("web up", web.url);
  const launched = loadBrowser(WEB_DIR);
  browser = await launched.chromium.launch({ headless: true, executablePath: launched.executablePath, args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, locale: "en-US", timezoneId: "UTC" });
  await context.setExtraHTTPHeaders({ authorization: `Bearer ${node.credential}` });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("autobyteus.localization.preference-mode", "en");
    } catch {
      /* a sandboxed frame */
    }
  });
  const seenBodies: string[] = [];
  const requestLines: string[] = [];
  context.on("request", (request: Json) => {
    seenBodies.push(request.postData() ?? "");
    if (request.url().includes("/rest/application-package-files")) requestLines.push(`${request.method()} ${request.url().replace(node.baseUrl, "<node>")}`);
  });
  context.on("response", async (response: Json) => {
    try {
      seenBodies.push(await response.text());
    } catch {
      /* a redirect or a stream has no body */
    }
    if (response.url().includes("/rest/application-package-files")) requestLines.push(`-> ${response.status()}`);
  });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error: Error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message: Json) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  const shot = async (name: string): Promise<void> => {
    await page.screenshot({ path: path.join(SHOTS, name), fullPage: true });
    log("shot", name);
  };

  // 1. Settings -> Applications -> Install it yourself -> From a file
  await page.goto(`${web.url}/settings`, { waitUntil: "domcontentloaded", timeout: 180_000 });
  await page.waitForSelector(testId("settings-nav-applications"), { timeout: 180_000 });
  await page.click(testId("settings-nav-applications"));
  await sleep(10_000);
  const sectionIds = await page.$$eval('[data-testid^="applications-"], [data-testid^="application-self"]', (nodes: Element[]) => nodes.map((item) => item.getAttribute("data-testid")));
  results.applicationsSectionIds = sectionIds;
  log("Applications section test ids:", JSON.stringify(sectionIds), "text:", (await page.locator("main, body").first().innerText()).replace(/\s+/g, " ").slice(0, 400));
  await shot("API-40-00-applications-section.png");
  // A fresh node has Applications off: the section says so and links to the switch (Server Settings). A user turns it on there.
  if (sectionIds.includes("applications-off-note")) {
    results.applicationsWereOff = true;
    check("a fresh node has Applications off (the section says so and links to Server Settings)", true, (await page.locator(testId("applications-off-note")).innerText()).replace(/\s+/g, " ").trim());
    await page.click(testId("applications-off-link"));
    await page.waitForSelector(testId("applications-feature-toggle"), { timeout: 120_000 });
    await page.locator(testId("applications-feature-toggle")).scrollIntoViewIfNeeded();
    await shot("API-40-00b-server-settings-applications-off.png");
    await page.click(testId("applications-feature-toggle"));
    const onDeadline = Date.now() + 60_000;
    while (Date.now() < onDeadline && (await page.locator(testId("applications-feature-toggle")).getAttribute("aria-checked")) !== "true") await sleep(500);
    check("the Applications switch is on", (await page.locator(testId("applications-feature-toggle")).getAttribute("aria-checked")) === "true", (await page.locator(testId("applications-feature-status")).innerText()).trim());
    await shot("API-40-00c-server-settings-applications-on.png");
    await page.goto(`${web.url}/settings`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    await page.waitForSelector(testId("settings-nav-applications"), { timeout: 120_000 });
    await page.click(testId("settings-nav-applications"));
  }
  await page.waitForSelector(testId("application-self-install"), { timeout: 120_000 });
  await page.locator(testId("application-self-install")).scrollIntoViewIfNeeded();
  await shot("API-40-01-install-it-yourself.png");
  check("Install it yourself offers From a folder and From a file", (await page.locator(testId("application-self-install")).innerText()).includes("From a file"));

  await page.setInputFiles(testId("application-file-input"), RELEASE);
  await page.waitForSelector(testId("application-file-warning"), { timeout: 60_000 });
  const warning = (await page.locator(testId("application-file-warning")).innerText()).replace(/\s+/g, " ").trim();
  results.warning = warning;
  check("the warning names the file and says AutoByteus has not checked it", warning.includes("lead-radar-1.0.0.tar.gz") && /has not checked/i.test(warning), warning);
  await shot("API-40-02-warning.png");

  await page.click(testId("application-file-install"));
  await Promise.race([
    page.waitForSelector(testId("application-self-done"), { timeout: 180_000 }),
    page.waitForSelector(testId("application-self-error"), { timeout: 180_000 }),
  ]);
  const doneText = (await page.locator(testId("application-self-done")).count()) ? (await page.locator(testId("application-self-done")).innerText()).trim() : null;
  const errorText = (await page.locator(testId("application-self-error")).count()) ? (await page.locator(testId("application-self-error")).innerText()).trim() : null;
  results.installMessage = { done: doneText, error: errorText, requests: requestLines };
  check("the install is reported as done", doneText !== null && errorText === null, doneText ?? errorText ?? "");
  await shot("API-40-03-installed.png");
  const fileRows = await page.locator(testId("application-row-file")).count();
  check("one row, installed from a file", fileRows === 1, `${fileRows} row(s): ${(await page.locator(testId("application-self-rows")).innerText()).replace(/\s+/g, " ")}`);

  // What the node holds: the application, listed as a file install, with its files under the node's own data folder.
  const apps = await node.graphql(`{ listApplications { id localApplicationId name } }`);
  const radar = (apps.data?.listApplications as Json[] | undefined)?.find((app) => app.localApplicationId === "lead-radar");
  check("the node lists Lead Radar", Boolean(radar), JSON.stringify(radar));
  if (!radar) throw new Error("Lead Radar is not listed after the install.");
  const packages = await node.graphql(`{ applicationPackages { packageId displayName sourceKind sourceSummary fileName applicationCount isPlatformOwned isRemovable } }`).catch((error: Error) => ({ errors: [error.message] }));
  results.packages = packages.data?.applicationPackages ?? packages.errors;
  const found = (root: string, name: string): string[] => {
    const hits: string[] = [];
    const walk = (dir: string, depth: number): void => {
      if (depth > 9) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, depth + 1);
        else if (entry.name === name) hits.push(full);
      }
    };
    walk(root, 0);
    return hits;
  };
  const installedManifests = found(dataDir, "application.json").filter((file) => file.includes("lead-radar"));
  results.installedManifests = installedManifests.map((file) => file.replace(workdir, "<node workdir>"));
  check("the application files are under the node's data folder (an installed copy)", installedManifests.length >= 1, JSON.stringify(results.installedManifests));
  const entryFiles = found(dataDir, "entry.mjs");
  results.installedBackends = entryFiles.map((file) => file.replace(workdir, "<node workdir>"));
  // The installed copy is the release file's content: every file under applications/lead-radar has the same bytes.
  const unpacked = path.join(workdir, "release-unpacked");
  fs.mkdirSync(unpacked);
  execFileSync("tar", ["-xzf", RELEASE, "-C", unpacked]);
  const sha = (file: string): string => execFileSync("sha256sum", [file]).toString().split(/\s+/)[0];
  const listFiles = (root: string): string[] => {
    const out: string[] = [];
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else out.push(path.relative(root, full));
      }
    };
    walk(root);
    return out.sort();
  };
  const installedRoot = path.join(dataDir, "application-packages", "file", "lead-radar");
  const releaseFiles = listFiles(path.join(unpacked, "applications"));
  const installedFiles = fs.existsSync(path.join(installedRoot, "applications")) ? listFiles(path.join(installedRoot, "applications")) : [];
  const mismatches = releaseFiles.filter((file) => !installedFiles.includes(file) || sha(path.join(unpacked, "applications", file)) !== sha(path.join(installedRoot, "applications", file)));
  results.installedMatchesRelease = { releaseFiles: releaseFiles.length, installedFiles: installedFiles.length, mismatches, entrySha256: installedFiles.includes("lead-radar/backend/dist/entry.mjs") ? sha(path.join(installedRoot, "applications", "lead-radar", "backend", "dist", "entry.mjs")) : null };
  check("every file of the release's applications/ folder is in the node's installed copy with the same bytes", releaseFiles.length > 0 && mismatches.length === 0, `${releaseFiles.length} files, entry.mjs ${(results.installedMatchesRelease as Json).entrySha256}`);

  // 2. The setup page: five settings, the key required, entry blocked.
  await page.goto(`${web.url}/applications/${encodeURIComponent(radar.id)}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
  await page.waitForSelector(testId("application-configuration-section"), { timeout: 120_000 });
  await shot("API-40-04-setup-page.png");
  const fieldKeys = await page.$$eval('[data-testid^="application-configuration-field-"]', (nodes: Element[]) =>
    nodes.map((item) => (item.getAttribute("data-testid") ?? "").replace("application-configuration-field-", "")));
  results.fields = fieldKeys;
  check("the setup page shows the five settings in order", JSON.stringify(fieldKeys) === JSON.stringify(["disclosureName", "draftTone", "platforms", "maxLeads", "tavilyApiKey"]), JSON.stringify(fieldKeys));
  const secretState = ((await page.locator(testId("application-configuration-secret-state-tavilyApiKey")).textContent()) ?? "").trim();
  check("the Tavily key reads Not set", secretState === "Not set", secretState);
  const fieldText = (await page.locator(testId("application-configuration-field-tavilyApiKey")).innerText()).replace(/\s+/g, " ").trim();
  results.tavilyFieldText = fieldText;
  check("the Tavily key field says it is required", /required/i.test(fieldText), fieldText);
  const enter = page.getByRole("button", { name: "Enter application" });
  check("Enter application is off without the key", await enter.isDisabled());
  await enter.scrollIntoViewIfNeeded();
  const bodyText = (await page.locator("body").innerText()).replace(/\s+/g, " ");
  const keyMessages = bodyText.match(/[^.]{0,80}Tavily API key is not set[^.]{0,40}\./g) ?? [];
  results.keyMessages = keyMessages;
  check("the page names the missing key", keyMessages.length > 0, JSON.stringify(keyMessages));
  await shot("API-40-05-enter-blocked.png");

  // 3. Set a synthetic key through the page: Enter opens.
  await page.click(testId("application-configuration-secret-replace-tavilyApiKey"));
  const secretInput = page.locator('input[type="password"]');
  check("one password input while the key is typed", (await secretInput.count()) === 1);
  await secretInput.fill(key);
  await page.locator(testId("application-configuration-save")).click();
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline && ((await page.locator(testId("application-configuration-secret-state-tavilyApiKey")).textContent()) ?? "").trim() !== "Set") await sleep(300);
  check("the key shows as Set", ((await page.locator(testId("application-configuration-secret-state-tavilyApiKey")).textContent()) ?? "").trim() === "Set");
  const enterDeadline = Date.now() + 60_000;
  while (Date.now() < enterDeadline && !(await enter.isEnabled())) await sleep(300);
  check("Enter application opens once the key is set", await enter.isEnabled());
  check("the page does not hold the key after saving", !(await page.content()).includes(key));
  await shot("API-40-06-key-set.png");

  // 4. Enter and run one search on the package default runtime (Codex), in the page.
  await enter.click();
  await page.waitForSelector(testId("application-immersive-phase"), { timeout: 120_000 });
  const app = page.frameLocator("iframe").first();
  await app.locator("#target").waitFor({ timeout: 120_000 });
  await shot("API-40-07-application-open.png");
  // IR-007: the application's header pill against Studio's real floating configure button, at several widths.
  const measureHeader = async (label: string, width: number, height: number): Promise<Json> => {
    await page.setViewportSize({ width, height });
    await sleep(1200);
    const box = async (locator: Json): Promise<Json> => (await locator.count()) ? await locator.first().boundingBox() : null;
    const trigger = await box(page.locator(testId("application-immersive-trigger")));
    const pill = await box(app.locator(".topbar .pill-muted"));
    const topbar = await box(app.locator(".topbar"));
    const frame = await box(page.locator("iframe").first());
    const overlap = trigger && pill ? Math.max(0, Math.min(trigger.x + trigger.width, pill.x + pill.width) - Math.max(trigger.x, pill.x)) * Math.max(0, Math.min(trigger.y + trigger.height, pill.y + pill.height) - Math.max(trigger.y, pill.y)) : null;
    const round = (b: Json) => (b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null);
    const target = await box(app.locator("#target"));
    const button = await box(app.locator("#start-button"));
    const reachable = await app.locator("#start-button").click({ trial: true, timeout: 4000 }).then(() => true).catch(() => false);
    const overflow = await app.locator("html").evaluate((el: Element) => el.scrollWidth > el.clientWidth + 1).catch(() => null);
    const row = { label, viewport: `${width}x${height}`, trigger: round(trigger), pill: round(pill), topbar: round(topbar), frame: round(frame), overlapAreaPx: overlap, pillText: ((await app.locator(".topbar .pill-muted").first().innerText()) ?? "").trim(), target: round(target), button: round(button), buttonReachable: reachable, horizontalOverflow: overflow };
    log("MEASURE", JSON.stringify(row));
    ((results.header as Json[]) ??= []).push(row);
    return row;
  };
  for (const [w, h] of [[1440, 1100], [1024, 800], [560, 900], [390, 844]] as Array<[number, number]>) {
    const row = await measureHeader(`open-${w}`, w, h);
    await page.screenshot({ path: path.join(SHOTS, `API-40-07-open-${w}px.png`), fullPage: false });
    if (process.env.EXPECT_NO_OVERLAP === "1") check(`header pill does not touch the configure button at ${w} px`, row.trigger !== null && row.pill !== null && row.overlapAreaPx === 0, JSON.stringify({ trigger: row.trigger, pill: row.pill }));
    if (process.env.EXPECT_SEARCHBOX === "1") {
      check(`#target is 52 px tall at ${w} px`, row.target?.h === 52, JSON.stringify(row.target));
      check(`Find leads is 52 px tall and reachable at ${w} px (a trial click lands on it)`, row.button?.h === 52 && row.buttonReachable === true, JSON.stringify({ button: row.button, reachable: row.buttonReachable }));
      check(`the page has no horizontal overflow at ${w} px`, row.horizontalOverflow === false);
    }
    if (process.env.EXPECT_SEARCHBOX_DEFECT === "1" && w <= 560) check(`(control release) #target is collapsed (under 52 px) at ${w} px, so the measurement can detect the defect`, (row.target?.h ?? 52) < 52, JSON.stringify(row.target));
    if (process.env.EXPECT_OVERLAP === "1" && w === 1440) check("(old release) the pill overlaps the configure button at 1440 px, so the measurement can detect the defect", (row.overlapAreaPx ?? 0) > 0, JSON.stringify({ trigger: row.trigger, pill: row.pill }));
  }
  // The canvas narrowed by Studio's Configure panel (docked beside the application; the canvas keeps at least 480 px): a 1024 px window, the panel open at its default width and dragged to its widest.
  const measureCanvas = async (label: string): Promise<Json> => {
    await sleep(900);
    const box = async (locator: Json): Promise<Json> => (await locator.count()) ? await locator.first().boundingBox() : null;
    const round = (b: Json) => (b ? { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) } : null);
    const frame = await box(page.locator("iframe").first());
    const target = await box(app.locator("#target"));
    const button = await box(app.locator("#start-button"));
    const pill = await box(app.locator(".topbar .pill-muted"));
    const reachable = await app.locator("#start-button").click({ trial: true, timeout: 4000 }).then(() => true).catch(() => false);
    const overflow = await app.locator("html").evaluate((el: Element) => el.scrollWidth > el.clientWidth + 1).catch(() => null);
    const panel = await box(page.locator(testId("application-immersive-control-panel")));
    const row = { label, viewport: `${page.viewportSize()?.width}x${page.viewportSize()?.height}`, canvasWidth: frame ? Math.round(frame.width) : null, panel: round(panel), pill: round(pill), target: round(target), button: round(button), buttonReachable: reachable, horizontalOverflow: overflow };
    log("CANVAS", JSON.stringify(row));
    ((results.canvas as Json[]) ??= []).push(row);
    if (process.env.EXPECT_SEARCHBOX === "1") {
      check(`${label}: the canvas is ${row.canvasWidth} px wide (480 px or more)`, (row.canvasWidth ?? 0) >= 480, JSON.stringify({ canvas: row.canvasWidth, panel: row.panel }));
      check(`${label}: #target is 52 px tall`, row.target?.h === 52, JSON.stringify(row.target));
      check(`${label}: Find leads is 52 px tall and reachable`, row.button?.h === 52 && row.buttonReachable === true, JSON.stringify({ button: row.button, reachable: row.buttonReachable }));
      check(`${label}: no horizontal overflow`, row.horizontalOverflow === false);
    }
    if (process.env.EXPECT_SEARCHBOX_DEFECT === "1" && (row.canvasWidth ?? 9999) <= 560) check(`(control release) ${label}: #target is collapsed (under 52 px), so the measurement can detect the defect`, (row.target?.h ?? 52) < 52, JSON.stringify(row.target));
    return row;
  };
  await page.setViewportSize({ width: 1024, height: 800 });
  await sleep(800);
  await page.click(testId("application-immersive-trigger"));
  await page.waitForSelector(testId("application-immersive-control-panel"), { state: "visible", timeout: 30_000 });
  await measureCanvas("panel open, window 1024 px (default panel width)");
  await page.screenshot({ path: path.join(SHOTS, "API-40-07-panel-1024px.png"), fullPage: false });
  const handle = await page.locator(testId("application-immersive-resize-handle")).boundingBox();
  if (handle) {
    await page.mouse.move(handle.x + handle.width / 2, handle.y + 200);
    await page.mouse.down();
    await page.mouse.move(2, handle.y + 200, { steps: 12 });
    await page.mouse.up();
  }
  await measureCanvas("panel open, window 1024 px (panel dragged to its widest)");
  await page.screenshot({ path: path.join(SHOTS, "API-40-07-panel-widest-1024px.png"), fullPage: false });
  await page.click(testId("application-immersive-close"));
  await sleep(800);
  await page.setViewportSize({ width: 1440, height: 1100 });
  await sleep(800);
  if (SKIP_SEARCH) {
    results.skippedSearch = true;
    throw new Error("SKIP_SEARCH: the header was measured; no search was run");
  }
  await app.locator("#target").fill(TARGET);
  const startedAt = Date.now();
  await app.locator("#start-button").click();
  log("search started for", TARGET);
  let last = "";
  let searchRow: Json = null;
  const workerSamples = new Set<string>();
  while ((Date.now() - startedAt) / 1000 < WAIT_SECONDS) {
    await sleep(4000);
    // The node's descendants (the application's worker, the Codex app server): their command lines and working folders.
    const table = execFileSync("ps", ["-eo", "pid=,ppid=,args="]).toString().split("\n").map((line) => line.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean) as RegExpMatchArray[];
    const family = new Set<number>([node.child.pid!]);
    for (let grew = true; grew; ) {
      grew = false;
      for (const row of table) if (family.has(Number(row[2])) && !family.has(Number(row[1]))) { family.add(Number(row[1])); grew = true; }
    }
    for (const row of table) {
      const pid = Number(row[1]);
      if (!family.has(pid) || pid === node.child.pid) continue;
      let cwd = "?";
      try { cwd = fs.readlinkSync(`/proc/${pid}/cwd`); } catch { /* gone */ }
      workerSamples.add(`${row[3].slice(0, 160)} | cwd=${cwd}`.split(workdir).join("<node workdir>"));
    }
    const list = await node.query(radar.id, "listSearches");
    const rows = (list.body as Json)?.result as Json[] | undefined;
    const row = rows?.find((item) => item.target === TARGET);
    if (!row) continue;
    const detail = await node.query(radar.id, "getSearch", { searchId: row.searchId ?? row.id });
    const r = (detail.body as Json)?.result as Json | undefined;
    if (!r) continue;
    const line = `${r.status} stage=${r.stage} kind=${r.failureKind ?? "-"} leads=${r.leads?.length ?? 0} companies=${r.companies?.length ?? 0} drafts=${(r.leads ?? []).filter((lead: Json) => lead.draft).length} tavilyCalls=${tavily.calls.length}`;
    if (line !== last) {
      log(line);
      last = line;
    }
    if (r.status !== "running") {
      searchRow = r;
      break;
    }
  }
  results.durationSeconds = Math.round((Date.now() - startedAt) / 1000);
  results.workerProcessSamples = [...workerSamples].slice(0, 12);
  await sleep(2500);
  await shot("API-40-08-search-result.png");
  for (const [w, h] of [[1440, 1100], [560, 900], [390, 844]] as Array<[number, number]>) {
    const row = await measureHeader(`result-${w}`, w, h);
    await page.screenshot({ path: path.join(SHOTS, `API-40-08-result-${w}px.png`), fullPage: false });
    if (process.env.EXPECT_NO_OVERLAP === "1") check(`with the result shown, the header pill does not touch the configure button at ${w} px`, row.trigger !== null && row.pill !== null && row.overlapAreaPx === 0);
  }
  if (!searchRow) {
    check("the search ended within the time allowed", false, `${WAIT_SECONDS} s`);
  } else {
    const r = searchRow;
    results.search = {
      status: r.status, stage: r.stage, failureKind: r.failureKind ?? null, failureMessage: r.failureMessage ?? null, profile: r.profile ?? null,
      queriesRun: r.queriesRun ?? null, leads: r.leads?.length ?? 0, companies: r.companies?.length ?? 0, drafts: (r.leads ?? []).filter((lead: Json) => lead.draft).length,
    };
    check("the search is done", r.status === "done", JSON.stringify(results.search));
    check("it found leads from the stand-in's posts", (r.leads?.length ?? 0) > 0);
    check("it has drafts", (r.leads ?? []).some((lead: Json) => lead.draft));
    results.leads = (r.leads ?? []).slice(0, 12).map((lead: Json) => ({ score: lead.score, kind: lead.kind, quoteCheck: lead.quoteCheck, platform: lead.platform, url: lead.url, quote: String(lead.quote ?? "").slice(0, 90), draft: lead.draft ? String(lead.draft.text).slice(0, 120) : null }));
    results.companies = (r.companies ?? []).slice(0, 5).map((company: Json) => JSON.stringify(company).slice(0, 200));
  }

  // 5. The stand-in saw the application's own calls, with the key as a bearer; the key is nowhere else.
  results.tavilyCalls = tavily.calls.map((call) => ({ path: call.path, bearerIsTheKey: call.authorization === `Bearer ${key}`, original: call.originalUrl, query: call.body.query ?? call.body.urls, depth: call.body.search_depth ?? call.body.extract_depth, max: call.body.max_results, domains: call.body.include_domains }));
  check("the application called Tavily /search and /extract through its own worker", tavily.calls.some((c) => c.path === "/search") && tavily.calls.some((c) => c.path === "/extract"), `${tavily.calls.length} calls`);
  check("every Tavily call carried the key as a bearer token", tavily.calls.length > 0 && tavily.calls.every((call) => call.authorization === `Bearer ${key}`));
  check("every call names the real endpoint it was redirected from", tavily.calls.every((call) => (call.originalUrl ?? "").startsWith("https://api.tavily.com/")), JSON.stringify([...new Set(tavily.calls.map((c) => c.originalUrl))]));
  const nodeSaid = node.output() + node.captured.join("\n");
  check("the key is not in the node's output or its answers", !nodeSaid.includes(key));
  check("the key is not in anything the browser sent or received (except the one request that sets it)", seenBodies.filter((body) => body.includes(key)).length <= 1, `${seenBodies.filter((body) => body.includes(key)).length} body(ies) hold it`);
  const keyBodies = seenBodies.filter((body) => body.includes(key));
  results.keyBodiesInBrowserTraffic = keyBodies.map((body) => body.slice(0, 80).replace(key, "<key>"));
  results.browserErrors = errors.slice(0, 20);
  results.nodeCredentialInOutput = node.output().includes(node.credential);
} catch (error) {
  if (String(error).includes("SKIP_SEARCH:")) {
    log("header measured, search skipped as asked");
  } else {
    exitCode = 1;
    log("ERR", error);
    results.error = String(error);
  }
} finally {
  results.checks = checks;
  fs.writeFileSync(path.join(SHOTS, "API-40-results.json"), JSON.stringify(results, null, 2).split(key).join("<key>"));
  fs.writeFileSync(path.join(SHOTS, "API-40-node-output.log"), node.output().split(key).join("<key>").split(node.credential).join("<credential>"));
  if (web) fs.writeFileSync(path.join(SHOTS, "API-40-web-output.log"), web.output().slice(-6000));
  await browser?.close().catch(() => undefined);
  await web?.stop().catch(() => undefined);
  await node.stop().catch((error: Error) => log("node stop", error.message));
  await tavily.stop();
  fs.rmSync(workdir, { recursive: true, force: true });
  log("cleaned", fs.existsSync(workdir) ? "workdir REMAINS" : "workdir removed");
  const failed = checks.filter((c) => !c.ok);
  log(`RESULT ${checks.length - failed.length}/${checks.length} checks ok`, failed.map((c) => c.name).join(" | "));
}
process.exit(exitCode);
