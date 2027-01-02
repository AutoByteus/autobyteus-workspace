#!/usr/bin/env node
import { createWriteStream, existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { seedTokenStatisticsFixture } from '../helpers/token-statistics-seed.mjs';
import { attachToBrowserContext, attachToProbeProcess, withNodeCredential } from '../fixtures/probe-node-access.mjs';
// Every node needs a credential (autobyteus-437): the probe's nodes start with its launch credential, and the probe's
// own calls and its desktop browser contexts carry it (fixtures/probe-node-access.mjs).
attachToProbeProcess();

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');
const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(scriptDir, '../../..');
const workspaceDir = path.resolve(webDir, '..');
const serverDir = path.join(workspaceDir, 'autobyteus-server-ts');

const getArg = (name, fallback = undefined) => {
  const inline = process.argv.find((value) => value.startsWith(`--${name}=`));
  if (inline) return inline.slice(name.length + 3);
  const index = process.argv.indexOf(`--${name}`);
  if (index !== -1 && process.argv[index + 1] && !process.argv[index + 1].startsWith('--')) return process.argv[index + 1];
  return fallback;
};
const hasFlag = (name) => process.argv.includes(`--${name}`);
const timeoutMs = Number(getArg('timeout-ms', '120000'));
const outputDir = path.resolve(webDir, getArg('output-dir', 'test-results/token-statistics-ui'));
const browserExecutableArg = getArg('browser-executable', process.env.PLAYWRIGHT_CHROME_EXECUTABLE_PATH);
const browserCandidates = ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
const executablePath = browserExecutableArg || browserCandidates.find((candidate) => existsSync(candidate));
const skipServerBuild = hasFlag('skip-server-build');
// autobyteus-426 REQ-021: `--day=YYYY-MM-DD` runs the probe on that day (12:00 UTC) on both clocks: the probe's own
// server through a test-only preload (fixtures/shifted-clock.mjs) and the browser through Playwright's clock; the seed
// gets the same `now`. Without it the real clock is used.
const dayArg = getArg('day');
if (dayArg !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(dayArg)) throw new Error(`--day must be YYYY-MM-DD, got ${dayArg}`);
const fixedInstant = dayArg ? new Date(`${dayArg}T12:00:00.000Z`) : null;
const shiftedClockModule = pathToFileURL(path.join(scriptDir, '..', 'fixtures', 'shifted-clock.mjs')).href;

const evidence = {
  startedAt: new Date().toISOString(),
  platform: `${process.platform}-${process.arch}`,
  node: process.version,
  browserExecutable: executablePath || 'playwright-default',
  workspaceDir,
  webDir,
  serverDir,
  scenarios: {},
  graphql: { requests: [], responses: [] },
  browserEvents: [],
  sourceBoundary: {},
  fixture: null,
  cleanup: {},
  failures: [],
};

const assert = (condition, message, details = undefined) => {
  if (!condition) {
    const error = new Error(message);
    error.details = details;
    throw error;
  }
};
const sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const waitFor = async (description, fn, timeout = timeoutMs) => {
  const deadline = Date.now() + timeout;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const result = await fn();
      if (result) return result;
    } catch (error) {
      lastError = error;
    }
    await sleep(100);
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`);
};
const choosePort = () => new Promise((resolve, reject) => {
  const server = net.createServer();
  server.unref();
  server.on('error', reject);
  server.listen(0, '127.0.0.1', () => {
    const address = server.address();
    const port = typeof address === 'object' && address ? address.port : 0;
    server.close(() => resolve(port));
  });
});

const childExited = (child) => child.exitCode !== null || child.signalCode !== null;
const runCommand = (command, args, { cwd, env, logPath }) => new Promise((resolve, reject) => {
  const log = createWriteStream(logPath, { flags: 'a' });
  const child = spawn(command, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  child.once('error', reject);
  child.once('close', (code, signal) => {
    log.end();
    if (code === 0) resolve({ code, signal });
    else reject(new Error(`${command} ${args.join(' ')} exited code=${code} signal=${signal}`));
  });
});
const startService = (command, args, { cwd, env, logPath }) => {
  const log = createWriteStream(logPath, { flags: 'a' });
  const child = spawn(command, args, {
    cwd,
    env,
    detached: process.platform !== 'win32',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout.pipe(log);
  child.stderr.pipe(log);
  child.once('close', () => log.end());
  return child;
};
const stopOwned = async (child) => {
  if (!child) return { status: 'not-started' };
  if (!childExited(child)) {
    if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGTERM');
    else child.kill('SIGTERM');
    await Promise.race([new Promise((resolve) => child.once('close', resolve)), sleep(8_000)]);
  }
  if (!childExited(child)) {
    if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGKILL');
    else child.kill('SIGKILL');
    await Promise.race([new Promise((resolve) => child.once('close', resolve)), sleep(5_000)]);
  }
  assert(childExited(child), 'Owned process did not terminate', { pid: child.pid });
  return { status: 'terminated', pid: child.pid, exitCode: child.exitCode, signalCode: child.signalCode };
};

const fetchOk = async (url) => {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(4_000) });
    return response.ok;
  } catch {
    return false;
  }
};
const operationPayloads = (request) => {
  try {
    const body = request.postDataJSON();
    return (Array.isArray(body) ? body : [body]).filter((entry) => entry?.operationName);
  } catch {
    return [];
  }
};
const attachPageEvidence = (page, label) => {
  page.on('request', (request) => {
    if (!request.url().includes('/graphql')) return;
    for (const payload of operationPayloads(request)) {
      evidence.graphql.requests.push({ label, operationName: payload.operationName, variables: payload.variables, url: request.url(), at: new Date().toISOString() });
    }
  });
  page.on('response', async (response) => {
    if (!response.url().includes('/graphql')) return;
    const payloads = operationPayloads(response.request());
    let body = null;
    try { body = await response.json(); } catch { /* non-JSON failure evidence */ }
    for (const payload of payloads) {
      const responseBody = Array.isArray(body) ? body.shift() : body;
      evidence.graphql.responses.push({
        label,
        operationName: payload.operationName,
        status: response.status(),
        errors: responseBody?.errors?.map((error) => error.message) ?? [],
        data: responseBody?.data ?? null,
      });
    }
  });
  page.on('console', (message) => evidence.browserEvents.push({ label, type: `console:${message.type()}`, text: message.text() }));
  page.on('pageerror', (error) => evidence.browserEvents.push({ label, type: 'pageerror', text: error.message }));
  page.on('requestfailed', (request) => {
    const errorText = request.failure()?.errorText || '';
    if (request.url().includes('/graphql') || !errorText.includes('ERR_ABORTED')) {
      evidence.browserEvents.push({ label, type: 'requestfailed', text: `${request.method()} ${request.url()} ${errorText}` });
    }
  });
  page.on('download', (download) => evidence.browserEvents.push({ label, type: 'download', text: download.suggestedFilename() }));
};
const operationCount = (name) => evidence.graphql.requests.filter((entry) => entry.operationName === name).length;
const operationResponseCount = (name) => evidence.graphql.responses.filter((entry) => entry.operationName === name).length;
const latestAnalyticsResponse = () => evidence.graphql.responses.findLast((entry) => entry.operationName === 'GetTokenUsageAnalytics' && entry.data?.tokenUsageAnalytics)?.data.tokenUsageAnalytics;
const waitOperationCount = (name, count) => waitFor(`${name} request count ${count}`, () => operationCount(name) === count);
const waitOperationResponseCount = (name, count) => waitFor(`${name} response count ${count}`, () => operationResponseCount(name) === count);
const bodyText = (page) => page.locator('body').innerText();
/** A card and a row show large numbers shortened; their tooltip has the exact one. */
const integerFromText = (text) => Number(text.replace(/[^0-9-]/g, ''));
/** The amounts an element shows, by their kind. */
const amountsIn = async (element) => Object.fromEntries(await element.locator('[data-kind]').evaluateAll((nodes) => nodes.map((node) => [node.dataset.kind, node.querySelector('p').textContent.trim()])));

/** A range the fixture covers partly says since when usage was tracked; a fully covered one says nothing. */
const coverageLabel = (page, coverage) => (coverage === 'full'
  ? { waitFor: async () => { await page.locator('[data-summary-id="tokens"]').waitFor({ state: 'visible' }); assert(await page.locator('[data-testid="coverage"]').count() === 0, 'A covered range says that usage is missing'); } }
  : page.locator('[data-testid="coverage"]').filter({ hasText: /Usage before .+ UTC was not tracked/ }));
/** Last month: before tracking began, or partly covered when the fixture's coverage starts in it (the 1st to the 4th). */
const lastMonthCoverage = (page) => evidence.fixture.lastMonthCoverage === 'before_tracking'
  ? page.locator('[data-testid="analytics-empty"]').filter({ hasText: /Usage before .+ UTC was not tracked/ })
  : coverageLabel(page, 'partial');
/** Applies a custom UTC date range through the range menu. */
const applyCustomRange = async (page, start, end) => {
  await selectRange(page, 'Custom', false);
  const custom = page.locator('section').filter({ has: page.getByRole('button', { name: 'Apply', exact: true }) }).last();
  await custom.locator('input[type="date"]').nth(0).fill(start);
  await custom.locator('input[type="date"]').nth(1).fill(end);
  const before = operationCount('GetTokenUsageAnalytics');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await waitOperationCount('GetTokenUsageAnalytics', before + 1);
  // On days 1–4 this crosses into the prior month. A sent request is not the updated summary.
  await waitOperationResponseCount('GetTokenUsageAnalytics', before + 1);
  await page.locator('[data-summary-id="billed"]').waitFor({ state: 'visible' });
};
const initTracking = async (context, locale) => {
  if (fixedInstant) await context.clock.setSystemTime(fixedInstant);
  await context.addInitScript((selectedLocale) => {
    localStorage.setItem('autobyteus.localization.preference-mode', selectedLocale);
    const state = window.__tokenStatisticsE2E = { blobCount: 0, objectUrlCount: 0, downloadClickCount: 0 };
    const NativeBlob = window.Blob;
    window.Blob = class TrackingBlob extends NativeBlob {
      constructor(...args) {
        super(...args);
        state.blobCount += 1;
      }
    };
    const nativeCreateObjectURL = URL.createObjectURL?.bind(URL);
    if (nativeCreateObjectURL) URL.createObjectURL = (...args) => {
      state.objectUrlCount += 1;
      return nativeCreateObjectURL(...args);
    };
    const nativeAnchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function trackedAnchorClick(...args) {
      if (this.download) state.downloadClickCount += 1;
      return nativeAnchorClick.apply(this, args);
    };
  }, locale);
};
const gotoAnalytics = async (page, baseUrl) => {
  const before = operationCount('GetTokenUsageAnalytics');
  await page.goto(`${baseUrl}/settings?section=token-usage`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitOperationCount('GetTokenUsageAnalytics', before + 1);
  await page.locator('[data-summary-id="tokens"]').waitFor({ state: 'visible', timeout: timeoutMs });
};
const filterPanel = (page) => page.locator('#token-usage-filter-panel');
const filterButton = (page) => page.locator('button[aria-controls="token-usage-filter-panel"]');
const openFilters = async (page) => {
  if (!(await filterPanel(page).isVisible().catch(() => false))) await filterButton(page).click();
  await filterPanel(page).waitFor({ state: 'visible' });
};
const applyProvider = async (page, label, { allowErrors = false } = {}) => {
  const before = operationCount('GetTokenUsageAnalytics');
  const responsesBefore = operationResponseCount('GetTokenUsageAnalytics');
  await openFilters(page);
  await filterPanel(page).locator('select').nth(1).selectOption({ label });
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await waitOperationCount('GetTokenUsageAnalytics', before + 1);
  await waitOperationResponseCount('GetTokenUsageAnalytics', responsesBefore + 1);
  const response = evidence.graphql.responses.filter((entry) => entry.operationName === 'GetTokenUsageAnalytics').at(-1);
  if (response?.errors.length && !allowErrors) {
    assert(false, `Provider filter '${label}' returned GraphQL errors`, response.errors);
  }
  if (!response?.errors.length) await page.locator('[data-summary-id="tokens"]').waitFor({ state: 'visible' });
  return response;
};
const clearAppliedFilters = async (page) => {
  const before = operationCount('GetTokenUsageAnalytics');
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await waitOperationCount('GetTokenUsageAnalytics', before + 1);
  await page.locator('[data-summary-id="tokens"]').waitFor({ state: 'visible' });
};
const card = async (page, id) => page.locator(`[data-summary-id="${id}"]`).locator('dt, dd').allInnerTexts();
const cards = async (page) => Object.fromEntries(await page.locator('[data-summary-id]').evaluateAll((nodes) => nodes.map((node) => [node.dataset.summaryId, node.querySelector('dd').textContent.trim()])));
const selectRange = async (page, name, expectRequest = true) => {
  const before = operationCount('GetTokenUsageAnalytics');
  await page.getByRole('button', { name: /UTC range/i }).click();
  await page.getByRole('menuitem', { name }).click();
  if (expectRequest) await waitOperationCount('GetTokenUsageAnalytics', before + 1);
};

const scanSourceBoundary = async () => {
  const removed = [
    path.join(webDir, 'utils/tokenUsageAnalyticsCsv.ts'),
    path.join(webDir, 'utils/__tests__/tokenUsageAnalyticsCsv.spec.ts'),
    path.join(webDir, 'components/settings/token-usage/analytics/TokenUsagePaceChart.vue'),
    path.join(webDir, 'components/settings/token-usage/analytics/TokenUsageExactBreakdownTable.vue'),
  ];
  for (const candidate of removed) assert(!existsSync(candidate), `Obsolete path remains: ${candidate}`);
  const files = [
    path.join(webDir, 'components/settings/token-usage/analytics/TokenUsageAnalyticsControls.vue'),
    path.join(webDir, 'components/settings/token-usage/analytics/TokenUsageAnalyticsView.vue'),
    path.join(webDir, 'components/settings/token-usage/analytics/TokenUsageTrendChart.vue'),
  ];
  const combined = (await Promise.all(files.map((file) => fs.readFile(file, 'utf8')))).join('\n');
  const forbidden = ['downloadTokenUsageAnalyticsCsv', 'serializeTokenUsageAnalyticsCsv', 'URL.createObjectURL', 'new Blob(', 'TokenUsagePaceChart', 'TokenUsageExactBreakdownTable'];
  const found = forbidden.filter((pattern) => combined.includes(pattern));
  assert(found.length === 0, 'Removed production boundary is still referenced', found);
  evidence.sourceBoundary = { removedPathsAbsent: removed, scannedFiles: files, forbiddenPatternsAbsent: forbidden };
};

let backend;
let frontend;
let browser;
let ownedRoot;
let result = 'Fail';

await fs.mkdir(outputDir, { recursive: true });
try {
  await scanSourceBoundary();
  const buildLog = path.join(outputDir, 'server-build.log');
  if (!skipServerBuild) await runCommand('corepack', ['pnpm', '-C', serverDir, 'build'], { cwd: workspaceDir, env: process.env, logPath: buildLog });
  assert(existsSync(path.join(serverDir, 'dist/app.js')), 'Built server entry is missing; run without --skip-server-build');

  ownedRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'autobyteus-token-statistics-e2e-'));
  const dataRoot = path.join(ownedRoot, 'server-data');
  // The server's own database for APP_ENV=development (autobyteus-623): migrated and seeded here before it starts.
  const databasePath = path.join(dataRoot, 'db', 'development.db');
  await fs.mkdir(path.dirname(databasePath), { recursive: true });
  const databaseUrl = pathToFileURL(databasePath).href;
  const [backendPort, frontendPort] = await Promise.all([choosePort(), choosePort()]);
  const backendUrl = `http://127.0.0.1:${backendPort}`;
  const frontendUrl = `http://127.0.0.1:${frontendPort}`;
  const serverEnvironment = {
    ...process.env,
    APP_ENV: 'development',
    AUTOBYTEUS_SERVER_HOST: backendUrl,
    AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl, // the node accepts its frontend's origin (autobyteus-416)
    AUTOBYTEUS_TEMP_WORKSPACE_DIR: path.join(dataRoot, 'temp_workspace'),
    DISABLE_HTTP_REQUEST_LOGS: 'false',
    ...(fixedInstant ? { AUTOBYTEUS_E2E_CLOCK_START: fixedInstant.toISOString() } : {}),
  };
  await fs.mkdir(path.join(dataRoot, 'temp_workspace'), { recursive: true });
  await fs.writeFile(path.join(dataRoot, '.env'), [
    'APP_ENV=development',
    `AUTOBYTEUS_SERVER_HOST=${backendUrl}`,
    'DISABLE_HTTP_REQUEST_LOGS=false',
  ].join('\n') + '\n');
  await runCommand('corepack', ['pnpm', '-C', serverDir, 'exec', 'prisma', 'migrate', 'deploy', '--schema', './prisma/schema.prisma'], {
    cwd: workspaceDir,
    // Prisma's input, given to the migration only: never an inherited or `.env` database.
    env: { ...serverEnvironment, DATABASE_URL: databaseUrl },
    logPath: path.join(outputDir, 'database-migrate.log'),
  });
  evidence.fixture = await seedTokenStatisticsFixture({ serverDir, databaseUrl, now: fixedInstant ?? new Date() });
  evidence.clock = fixedInstant ? { day: dayArg, instant: fixedInstant.toISOString() } : { day: 'real clock' };

  backend = startService(process.execPath, [...(fixedInstant ? ['--import', shiftedClockModule] : []), path.join(serverDir, 'dist/app.js'), '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataRoot], {
    cwd: serverDir,
    env: withNodeCredential(serverEnvironment),
    logPath: path.join(outputDir, 'backend.log'),
  });
  await waitFor('backend health', () => {
    if (childExited(backend)) throw new Error(`backend exited ${backend.exitCode}/${backend.signalCode}`);
    return fetchOk(`${backendUrl}/rest/health`);
  });
  frontend = startService('corepack', ['pnpm', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], {
    cwd: webDir,
    env: { ...process.env, NODE_ENV: 'development', BACKEND_NODE_BASE_URL: backendUrl },
    logPath: path.join(outputDir, 'frontend.log'),
  });
  await waitFor('frontend readiness', () => {
    if (childExited(frontend)) throw new Error(`frontend exited ${frontend.exitCode}/${frontend.signalCode}`);
    return fetchOk(`${frontendUrl}/settings?section=token-usage`);
  });

  browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(context);
  await initTracking(context, 'en');
  const page = await context.newPage();
  attachPageEvidence(page, 'desktop-en');
  await gotoAnalytics(page, frontendUrl);

  evidence.scenarios['TS-E2E-001-default-and-chart'] = await (async () => {
    const labels = await page.locator('[data-summary-id] dt').allInnerTexts();
    assert(JSON.stringify(labels) === JSON.stringify(['API cost', 'Subscription', 'Tokens']), 'The figures of the period differ', labels);
    const widths = await page.locator('[data-summary-id]').evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().width));
    assert(Math.max(...widths) - Math.min(...widths) < 0.5, 'Desktop summary peers are not equal width', widths);
    const points = await page.locator('[data-point-marker]').count();
    const paths = await page.locator('path[data-series="daily"]').count();
    const guides = await page.locator('[data-guide="midpoint"]').count();
    const bucketRows = await page.locator('details table tbody tr').count();
    const chartLabel = await page.locator('[data-testid="daily-line-chart"]').getAttribute('aria-label');
    const plot = await page.locator('.line-plot').evaluate((element) => {
      const style = getComputedStyle(element);
      return { x: element.dataset.axisX, y: element.dataset.axisY, borderTopWidth: style.borderTopWidth, borderLeftWidth: style.borderLeftWidth, borderBottomWidth: style.borderBottomWidth };
    });
    assert(points === evidence.fixture.dayOfMonth, 'Current-month marker count must match every chronological bucket', { points, expected: evidence.fixture.dayOfMonth });
    assert(paths === 1 && guides === 1, 'Token chart must have one line and one midpoint guide', { paths, guides });
    assert(bucketRows === evidence.fixture.dayOfMonth, 'Exact bucket rows must cover the complete series', { bucketRows });
    assert((chartLabel.match(/;/g) ?? []).length + 1 === evidence.fixture.dayOfMonth, 'Accessible chart name must contain every bucket', chartLabel);
    assert(plot.x === 'true' && plot.y === 'true' && plot.borderTopWidth === '0px' && Number.parseFloat(plot.borderLeftWidth) > 0 && Number.parseFloat(plot.borderBottomWidth) > 0, 'Chart axes/open top mismatch', plot);
    const forbiddenText = ['Export CSV', 'Dominant driver', 'Usage drivers', 'Input/Output ratio', 'No comparable data', 'Prior period', 'Mixed', 'EUR'];
    const text = await bodyText(page);
    assert(forbiddenText.every((value) => !text.includes(value)), 'Forbidden presentation remains visible', forbiddenText.filter((value) => text.includes(value)));
    await page.screenshot({ path: path.join(outputDir, 'analytics-desktop.png'), fullPage: true });
    return { labels, widths, points, paths, guides, bucketRows, chartLabelLength: chartLabel.length, plot };
  })();

  evidence.scenarios['TS-E2E-001-request-coherence'] = await (async () => {
    const initial = operationCount('GetTokenUsageAnalytics');
    await page.getByRole('radio', { name: 'API cost' }).click();
    await page.locator('[data-testid="detailed-usage-section"] select').selectOption('PROVIDER');
    await page.locator('[data-testid="detailed-usage-section"] button').first().click();
    assert(operationCount('GetTokenUsageAnalytics') === initial, 'Metric/grouping/disclosure changed the analytics request count');

    await openFilters(page);
    const draftRuntime = filterPanel(page).locator('select').first();
    await draftRuntime.selectOption('autobyteus');
    await draftRuntime.focus();
    await page.keyboard.press('Escape');
    await filterPanel(page).waitFor({ state: 'hidden' });
    assert(await filterButton(page).evaluate((element) => document.activeElement === element), 'Escape did not restore focus to Filters');
    assert(operationCount('GetTokenUsageAnalytics') === initial, 'Draft/Escape caused a request');
    await openFilters(page);
    const reopenedDraft = await filterPanel(page).locator('select').first().inputValue();
    assert(['', 'null', 'All runtimes'].includes(reopenedDraft), 'Escaped draft leaked into the next filter session', reopenedDraft);
    await page.keyboard.press('Escape');

    await selectRange(page, 'Last month');
    await lastMonthCoverage(page).waitFor({ state: 'visible' });
    await selectRange(page, 'This month');
    await page.locator('[data-summary-id="tokens"]').waitFor({ state: 'visible' });
    await selectRange(page, 'Custom', false);
    assert(operationCount('GetTokenUsageAnalytics') === initial + 2, 'Selecting Custom before Apply must not request');
    const custom = page.locator('section').filter({ has: page.getByRole('button', { name: 'Apply', exact: true }) }).last();
    await custom.locator('input[type="date"]').nth(0).fill(evidence.fixture.coverageStart.slice(0, 10));
    await custom.locator('input[type="date"]').nth(1).fill(evidence.fixture.now.slice(0, 10));
    const beforeCustom = operationCount('GetTokenUsageAnalytics');
    await page.getByRole('button', { name: 'Apply', exact: true }).click();
    await waitOperationCount('GetTokenUsageAnalytics', beforeCustom + 1);
    await coverageLabel(page, 'full').waitFor({ state: 'visible' });
    const variables = evidence.graphql.requests.findLast((entry) => entry.operationName === 'GetTokenUsageAnalytics').variables.input;
    assert(variables.rangePreset === 'CUSTOM' && variables.startTime.endsWith('T00:00:00.000Z') && variables.endTimeExclusive.endsWith('T00:00:00.000Z'), 'Custom UTC variables are incoherent', variables);
    await selectRange(page, 'This month');
    await coverageLabel(page, evidence.fixture.thisMonthCoverage).waitFor({ state: 'visible' });
    return { initial, final: operationCount('GetTokenUsageAnalytics'), customVariables: variables };
  })();

  evidence.scenarios['TS-E2E-002-truth-matrix-and-gaps'] = await (async () => {
    // On the 1st to the 4th the fixture's partial-pricing days lie in the previous month: show the fixture's own range.
    if (evidence.fixture.coverageBeforeMonth) await applyCustomRange(page, evidence.fixture.coverageStart.slice(0, 10), evidence.fixture.now.slice(0, 10));
    // Everything at once: what was billed, what a subscription covered and what nobody knows stay apart (REQ-004).
    const all = await cards(page);
    const billed = latestAnalyticsResponse().figures;
    assert(all.billed.startsWith('$') && all.subscription === '$1.25', 'The kinds of money are not shown apart', all);
    assert(Math.abs(billed.unbilledApiPriceCost - 1.25) < 1e-9 && billed.billedCost > 0 && billed.otherCost === null, 'The node does not keep the kinds of money apart', billed);
    // Of the model without any price, and of the one day on which another model had none.
    const unpricedText = await page.locator('[data-testid="summary-unpriced"]').innerText();
    assert(unpricedText === '1,200 tokens have no price' && billed.unpricedTokens === 1200, 'Tokens without a price are not counted', { unpricedText, billed });

    const exact = page.locator('[data-testid="usage-trend-section"] details');
    if (await exact.getAttribute('open') === null) await exact.locator('summary').click();
    const columns = await exact.locator('thead th').allInnerTexts();
    assert(JSON.stringify(columns) === JSON.stringify(['UTC', 'Tokens', 'API cost', 'Subscription', 'Tokens without a price']), 'The exact figures lack a column', columns);
    await page.locator('[data-testid="detailed-usage-section"] select').selectOption('RUNTIME_MODEL');
    await applyProvider(page, 'OpenAI E2E');
    const positiveCache = (await card(page, 'tokens')).at(-1);
    assert(/^Cache hit \d+\.\d%$/.test(positiveCache) && positiveCache !== 'Cache hit 0.0%', 'Positive cache fixture did not show its rate', positiveCache);
    const beforeMetric = operationCount('GetTokenUsageAnalytics');
    await page.getByRole('radio', { name: 'API cost' }).click();
    assert(operationCount('GetTokenUsageAnalytics') === beforeMetric, 'The API cost switch requested the server');
    const costPoints = await page.locator('[data-point-marker]').count();
    // The line starts where it was first recorded who paid.
    const unrecordedDays = await page.locator('details table tbody tr').filter({ hasText: 'Not recorded' }).count();
    assert(costPoints === evidence.fixture.fixtureDays, 'The API cost line does not have a point for each recorded day', { costPoints, unrecordedDays });

    await applyProvider(page, 'Partial E2E');
    assert((await card(page, 'billed'))[1] === '$0.06', 'The priced days of a partly priced model do not add up', await card(page, 'billed'));
    assert((await page.locator('[data-testid="detailed-usage-section"] li').first().innerText()).includes('part has no price'), 'The partly priced model does not say so');
    assert(await page.locator('[data-testid="summary-unpriced"]').innerText() === '600 tokens have no price', 'The day without a price is not counted for its model');
    await page.screenshot({ path: path.join(outputDir, 'analytics-partial-cost.png'), fullPage: true });

    const cacheStates = {};
    for (const [provider, onCard, inRow] of [
      ['Zero Cache E2E', 'Cache hit 0.0%', '0.0%'],
      ['No Cache Report E2E', '', 'Not reported'],
      ['Local E2E', '', '—'],
      ['Unknown Cache E2E', '', 'Unknown'],
    ]) {
      await applyProvider(page, provider);
      const row = await page.locator('[data-testid="detailed-usage-section"] li').first().innerText();
      cacheStates[provider] = { card: (await card(page, 'tokens')).at(-1), row };
      assert(cacheStates[provider].card === onCard && row.split(/\s*\n\s*/).includes(inRow), `Cache state mismatch for ${provider}`, cacheStates[provider]);
    }
    await applyProvider(page, 'Subscription E2E');
    const subscription = await cards(page);
    assert(subscription.billed === '$0.00' && subscription.subscription === '$1.25', 'A subscription is shown as billed', subscription);
    assert(await page.locator('[data-testid="trend-nothing"]').innerText() === 'No API cost in this period.', 'A line of zeros is drawn for a subscription');
    await clearAppliedFilters(page);
    await page.getByRole('radio', { name: 'Tokens' }).click();
    return { all, positiveCache, costPoints, unrecordedDays, cacheStates, subscription };
  })();

  evidence.scenarios['TS-E2E-003-detailed-usage'] = await (async () => {
    const before = operationCount('GetTokenUsageAnalytics');
    const section = page.locator('[data-testid="detailed-usage-section"]');
    await section.getByRole('combobox').selectOption('PROVIDER');
    assert(operationCount('GetTokenUsageAnalytics') === before, 'Detailed-usage grouping caused a request');
    const rows = section.locator('.usage-list > ul > li');
    const titles = await rows.locator('> button > span[title]').evaluateAll((nodes) => nodes.map((node) => node.title));
    const latest = latestAnalyticsResponse();
    const tokenSum = titles.reduce((sum, value) => sum + integerFromText(value), 0);
    assert(tokenSum === latest.figures.grossInputTokens + latest.figures.outputTokens, 'The groups do not add up to the tokens of the period', { titles, latest: latest.figures });
    const localRow = rows.filter({ hasText: 'Local E2E' }).first();
    assert((await localRow.innerText()).includes('No bill'), 'A local model does not say that there is no bill', await localRow.innerText());
    await localRow.locator('> button').click();
    const localDetails = await localRow.innerText();
    assert(localDetails.includes('AutoByteus') && localDetails.includes('Local model'), 'The group does not open to its runtime and model', localDetails);
    await section.getByRole('combobox').selectOption('ORGANIZATION');
    const payers = await rows.locator('> button .usage-name .font-medium').allInnerTexts();
    assert(payers.at(-1) && ['Subscription', 'Local model', 'Billing unknown'].every((name) => payers.includes(name)) && payers[0].endsWith('not a Key Vault key'), 'Grouping by key does not name who paid', payers);
    assert(operationCount('GetTokenUsageAnalytics') === before, 'Grouping by key caused a request');
    await section.getByRole('combobox').selectOption('PROVIDER');
    await page.screenshot({ path: path.join(outputDir, 'detailed-usage-desktop.png'), fullPage: true });
    return { rowCount: await rows.count(), tokenSum, localDetails, payers };
  })();

  evidence.scenarios['TS-E2E-001-loading-failure-retry'] = await (async () => {
    let inject = true;
    await page.route('**/graphql', async (route) => {
      const operation = operationPayloads(route.request())[0]?.operationName;
      if (inject && operation === 'GetTokenUsageAnalytics') {
        inject = false;
        await sleep(500);
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: null, errors: [{ message: 'E2E injected analytics failure' }] }) });
        return;
      }
      await route.continue();
    });
    const before = operationCount('GetTokenUsageAnalytics');
    await selectRange(page, 'Last month');
    await page.locator('[aria-busy="true"]').waitFor({ state: 'visible' });
    assert(await page.locator('[data-summary-id]').count() === 0, 'Stale summary remained visible during a new request');
    await page.getByRole('alert').filter({ hasText: 'Usage could not be loaded.' }).waitFor({ state: 'visible' });
    assert(await page.locator('[data-summary-id]').count() === 0, 'Stale summary remained visible after failure');
    await page.unroute('**/graphql');
    await page.getByRole('button', { name: 'Retry' }).click();
    await waitOperationCount('GetTokenUsageAnalytics', before + 2);
    await lastMonthCoverage(page).waitFor({ state: 'visible' });
    await selectRange(page, 'This month');
    await page.locator('[data-summary-id="tokens"]').waitFor({ state: 'visible' });
    return { requestsAdded: operationCount('GetTokenUsageAnalytics') - before, staleDuringLoading: false, staleAfterFailure: false };
  })();

  evidence.scenarios['TS-E2E-004-run-details'] = await (async () => {
    const taskBefore = operationCount('GetTokenUsageTaskStatisticsInPeriod');
    await page.getByRole('tab', { name: 'Run details' }).click();
    await waitOperationCount('GetTokenUsageTaskStatisticsInPeriod', taskBefore + 1);
    await page.getByText('E2E Product Team', { exact: true }).waitFor({ state: 'visible' });
    const helper = await page.locator('[data-testid="run-details-meaning"]').innerText();
    assert(helper.includes('whole life'), 'Run details do not say what their figures cover', helper);
    const teamRow = page.locator('tbody > tr').filter({ hasText: 'E2E Product Team' }).first();
    const teamText = await teamRow.innerText();
    const teamAmounts = await amountsIn(teamRow);
    assert(teamText.includes('1,500') && teamText.includes('500'), "The Team's row does not show its lifetime tokens", teamText);
    assert(teamAmounts.billed === '$0.30' && teamAmounts.subscription === '$0.50', "The Team's kinds of money are not shown apart", teamAmounts);
    // An amount for a part of the tokens says for how many it does not stand, or that nobody knows (DEC-030).
    const remarkOf = async (name) => page.locator('tbody > tr').filter({ hasText: name }).first().locator('[data-testid="usage-unpriced"]').allInnerTexts();
    const remarks = { team: await remarkOf('E2E Product Team'), counted: await remarkOf('Unknown billing, large'), notKnown: await remarkOf('Unknown billing, small') };
    assert(JSON.stringify(remarks) === JSON.stringify({ team: ['100 without a price'], counted: [], notKnown: ['part has no price'] }), 'Run details do not say which part has no price', remarks);
    await teamRow.getByRole('button', { name: 'Expand team members' }).click();
    await page.getByText('↳ /researcher', { exact: false }).or(page.getByText('↳ researcher', { exact: false })).first().waitFor({ state: 'visible' });
    await page.getByRole('button', { name: /Sort Input/ }).click();
    const ascendingHeader = page.locator('th[aria-sort="ascending"]');
    assert(await ascendingHeader.count() === 1 && (await ascendingHeader.innerText()).includes('Input'), 'Task input sort did not activate ascending state');
    // It opens to a row for each runtime and model, and such a row to its parts.
    await teamRow.locator('[data-testid^="run-details-"]').click();
    const opened = page.locator('tr[id^="token-usage-cost-details"]');
    assert(await opened.locator('li').count() === 2, 'The opened Team does not list its runtimes and models');
    await opened.locator('li button').first().click();
    await opened.locator('[data-testid="usage-parts"]').first().waitFor({ state: 'visible' });
    await page.screenshot({ path: path.join(outputDir, 'run-details-desktop.png'), fullPage: true });

    // A run is listed by the days it was used on, not by its creation (REQ-010).
    const start = page.locator('#token-usage-start-date');
    const end = page.locator('#token-usage-end-date');
    const fetchDays = async (from, to) => {
      const before = operationCount('GetTokenUsageTaskStatisticsInPeriod');
      const responses = operationResponseCount('GetTokenUsageTaskStatisticsInPeriod');
      await start.fill(from);
      await end.fill(to);
      await page.getByRole('button', { name: 'Fetch Statistics' }).click();
      await waitOperationCount('GetTokenUsageTaskStatisticsInPeriod', before + 1);
      await waitOperationResponseCount('GetTokenUsageTaskStatisticsInPeriod', responses + 1);
    };
    await fetchDays(evidence.fixture.teamUseDay, evidence.fixture.teamUseDay);
    await page.getByText('E2E Product Team', { exact: true }).waitFor({ state: 'visible' });
    assert(await page.getByText('Standalone Assistant').count() === 0, 'A run without usage on that day is listed');
    await fetchDays(evidence.fixture.runRange.end, evidence.fixture.runRange.end);
    await page.getByText('No run had usage on these days.').waitFor({ state: 'visible' });
    await fetchDays(evidence.fixture.runRange.start, evidence.fixture.runRange.end);
    await page.getByText('Standalone Assistant', { exact: true }).waitFor({ state: 'visible' });

    // The expensive runs are found whoever paid: an amount is compared with its own kind only.
    const byCost = async (direction) => {
      await page.getByRole('button', { name: /Sort Est\. cost/ }).click();
      await page.locator(`th[aria-sort="${direction}"]`).filter({ hasText: 'Est. cost' }).waitFor({ state: 'visible' });
      return (await page.locator('tbody > tr > td:first-child div.font-medium').allInnerTexts()).filter((name) => !name.startsWith('↳'));
    };
    const runsByCost = { descending: await byCost('descending'), ascending: await byCost('ascending') };
    const expected = evidence.fixture.runsByCost;
    assert(JSON.stringify(runsByCost) === JSON.stringify({ descending: expected, ascending: [...expected].reverse() }), 'Runs are not in the order of their estimated cost', runsByCost);
    await page.screenshot({ path: path.join(outputDir, 'run-details-by-cost.png'), fullPage: true });
    return { helper, teamAmounts, remarks, teamLifetimeInput: 1500, teamLifetimeOutput: 500, runsByCost };
  })();

  await page.getByRole('tab', { name: 'Analytics' }).click();
  const fileBoundary = await page.evaluate(() => window.__tokenStatisticsE2E);
  assert(fileBoundary.blobCount === 0 && fileBoundary.objectUrlCount === 0 && fileBoundary.downloadClickCount === 0, 'Removed export/file API boundary was exercised', fileBoundary);
  assert(!/export|download|report|share/i.test((await bodyText(page)).match(/Export CSV|Download CSV|Share report/gi)?.join(' ') ?? ''), 'Replacement export workflow is visible');
  evidence.scenarios['TS-E2E-005-negative-file-boundary'] = fileBoundary;
  await context.close();

  const narrowContext = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'en-US', timezoneId: 'UTC' });
  await attachToBrowserContext(narrowContext);
  await initTracking(narrowContext, 'en');
  const narrowPage = await narrowContext.newPage();
  attachPageEvidence(narrowPage, 'narrow-en');
  await gotoAnalytics(narrowPage, frontendUrl);
  evidence.scenarios['TS-E2E-005-narrow-keyboard'] = await (async () => {
    const layout = await narrowPage.evaluate(() => ({
      clientWidth: document.documentElement.clientWidth,
      scrollWidth: document.documentElement.scrollWidth,
      gridWidths: Array.from(document.querySelectorAll('[data-summary-id]')).slice(0, 2).map((node) => node.getBoundingClientRect().width),
      visibleTicks: Array.from(document.querySelectorAll('.line-x-labels span')).filter((node) => getComputedStyle(node).display !== 'none').length,
    }));
    assert(layout.clientWidth === 390 && layout.scrollWidth === 390, 'Narrow page overflow detected', layout);
    // This month has one bucket per day so far: five ticks from five buckets on (else one per bucket); narrow hides the
    // 2nd and 4th (TokenUsageTrendChart xTicks and its narrow rule), so three from the 5th on (autobyteus-426 REQ-021).
    const ticks = Math.min(5, evidence.fixture.dayOfMonth);
    const expectedTicks = ticks - (ticks >= 2 ? 1 : 0) - (ticks >= 4 ? 1 : 0);
    assert(Math.abs(layout.gridWidths[0] - layout.gridWidths[1]) < 0.5 && layout.visibleTicks === expectedTicks, 'Narrow summary/tick reflow mismatch', { ...layout, expectedTicks });
    await filterButton(narrowPage).focus();
    await narrowPage.keyboard.press('Enter');
    await filterPanel(narrowPage).waitFor({ state: 'visible' });
    await narrowPage.keyboard.press('Escape');
    const focus = await filterButton(narrowPage).evaluate((element) => ({ active: document.activeElement === element, boxShadow: getComputedStyle(element).boxShadow }));
    assert(focus.active, 'Narrow Escape did not restore filter focus', focus);
    const listOverflow = await narrowPage.locator('[data-testid="detailed-usage-section"]').evaluate((element) => ({ clientWidth: element.clientWidth, scrollWidth: element.scrollWidth }));
    assert(listOverflow.scrollWidth <= listOverflow.clientWidth, 'The list of runtimes and models does not fit a phone', listOverflow);
    await narrowPage.screenshot({ path: path.join(outputDir, 'analytics-narrow.png'), fullPage: true });
    return { layout, focus, listOverflow };
  })();
  await narrowContext.close();

  const zhContext = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-CN', timezoneId: 'UTC' });
  await attachToBrowserContext(zhContext);
  await initTracking(zhContext, 'zh-CN');
  const zhPage = await zhContext.newPage();
  attachPageEvidence(zhPage, 'narrow-zh-CN');
  const zhBefore = operationCount('GetTokenUsageAnalytics');
  await zhPage.goto(`${frontendUrl}/settings?section=token-usage`, { waitUntil: 'domcontentloaded', timeout: timeoutMs });
  await waitOperationCount('GetTokenUsageAnalytics', zhBefore + 1);
  await zhPage.locator('[data-summary-id="tokens"]').waitFor({ state: 'visible' });
  const zhText = await bodyText(zhPage);
  const expectedZhLabels = ['分析', '运行详情', 'API 费用', '缓存命中', '详细用量'];
  const missingZhLabels = expectedZhLabels.filter((label) => !zhText.includes(label));
  await zhPage.screenshot({ path: path.join(outputDir, 'analytics-narrow-zh-CN.png'), fullPage: true });
  assert(missingZhLabels.length === 0, 'Simplified Chinese Token Statistics labels are incomplete', {
    missingZhLabels,
    storedPreference: await zhPage.evaluate(() => localStorage.getItem('autobyteus.localization.preference-mode')),
    textSample: zhText.slice(0, 2_000),
  });
  const zhLayout = await zhPage.evaluate(() => ({ clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
  assert(zhLayout.clientWidth === zhLayout.scrollWidth, 'Simplified Chinese narrow layout overflows', zhLayout);
  await zhPage.getByRole('tab', { name: '运行详情' }).click();
  await zhPage.locator('[data-testid="usage-unpriced"]').first().waitFor({ state: 'visible' });
  const zhRemarks = await zhPage.locator('[data-testid="usage-unpriced"]').allInnerTexts();
  const zhRunsLayout = await zhPage.evaluate(() => ({ clientWidth: document.documentElement.clientWidth, scrollWidth: document.documentElement.scrollWidth }));
  await zhPage.screenshot({ path: path.join(outputDir, 'run-details-narrow-zh-CN.png'), fullPage: true });
  assert(JSON.stringify([...zhRemarks].sort()) === JSON.stringify(['100 无价格', '部分无价格'].sort()), 'Run details in Chinese do not say which part has no price', zhRemarks);
  assert(zhRunsLayout.clientWidth === zhRunsLayout.scrollWidth, 'Run details in Chinese overflow a phone', zhRunsLayout);
  evidence.scenarios['TS-E2E-005-zh-CN'] = { labelsPresent: true, layout: zhLayout, remarks: zhRemarks };
  await zhContext.close();

  const unexpectedErrors = evidence.browserEvents.filter((event) => (
    event.type === 'pageerror' ||
    event.type === 'download' ||
    (event.type === 'console:error' && !event.text.includes('E2E injected analytics failure'))
  ));
  assert(unexpectedErrors.length === 0, 'Unexpected browser errors/downloads occurred', unexpectedErrors);
  result = 'Pass';
} catch (error) {
  evidence.failures.push({
    message: error instanceof Error ? error.message : String(error),
    details: error?.details,
    stack: error instanceof Error ? error.stack : undefined,
  });
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch((error) => evidence.failures.push({ message: `browser cleanup: ${error.message}` }));
  try { evidence.cleanup.frontend = await stopOwned(frontend); } catch (error) { evidence.failures.push({ message: `frontend cleanup: ${error.message}` }); }
  try { evidence.cleanup.backend = await stopOwned(backend); } catch (error) { evidence.failures.push({ message: `backend cleanup: ${error.message}` }); }
  if (ownedRoot) {
    try {
      await fs.rm(ownedRoot, { recursive: true, force: true });
      evidence.cleanup.ownedRoot = { status: 'removed', path: ownedRoot };
    } catch (error) {
      evidence.failures.push({ message: `owned root cleanup: ${error.message}` });
    }
  }
  evidence.completedAt = new Date().toISOString();
  evidence.result = evidence.failures.length ? 'Fail' : result;
  await fs.writeFile(path.join(outputDir, 'token-statistics-browser-result.json'), JSON.stringify(evidence, null, 2));
  process.stdout.write(`${evidence.result}: ${path.join(outputDir, 'token-statistics-browser-result.json')}\n`);
  if (evidence.failures.length) process.exitCode = 1;
}
