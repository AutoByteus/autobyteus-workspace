// API-09: autobyteus-36's API-24 rerun with the released Lead Radar 1.0.0 on a node whose Codex is really signed out.
// Install from the public application list (the real catalog) → open its page → the notice → choose a native model, or
// Claude → save the Tavily key (a dummy) → Enter → start a search → a run starts.
import path from 'node:path';
import { createWorld, readNotice, writeResult, test, assert, waitFor, sleep, NATIVE_KEY } from './harness.mjs';

const outputDir = path.resolve(process.argv[2]);
const result = { startedAt: new Date().toISOString(), cases: {}, errors: [] };
const record = result.cases['API-09'] = {};
const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
const LISTING_ID = 'autobyteus/lead-radar';
const IDENTIFIERS = /RUNTIME_AUTHENTICATION_UNAVAILABLE|HOST_CAPABILITY|HOST_REQUIREMENT_MISSING|HOST_OVERRIDE|SIGN_IN_REQUIRED|codex_app_server|leadFinder|application-local:|QUARANTINED|no logged-in account/;
const TARGET = 'cal.com scheduling for autobyteus-55 check';

const world = await createWorld('leadradar', outputDir, { claude: 'signedIn' });
try {
  await world.startBackend();
  await world.startFrontend();
  const page = await world.openStudio({ width: 1200, height: 800 });

  // install from Settings → Applications
  await page.goto(`${world.frontendUrl}/settings?section=applications`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  const install = page.locator(`[data-testid="application-install-${LISTING_ID}"]`);
  await install.waitFor({ timeout: 90000 });
  record.listed = { version: await page.locator(`[data-testid="application-version-${LISTING_ID}"]`).innerText() };
  await shot(page, 'API-09-1-listed');
  await install.click();
  await page.locator(`[data-testid="application-open-${LISTING_ID}"]`).waitFor({ timeout: 120000 });
  const listing = (await world.graphql('{ applicationListing(refresh: false) { status items { listingId installedVersion } } }')).applicationListing;
  record.installed = { listingStatus: listing.status, installedVersion: listing.items.find((item) => item.listingId === LISTING_ID)?.installedVersion };
  await shot(page, 'API-09-2-installed');

  const app = (await world.applications()).find((entry) => entry.localApplicationId === 'lead-radar');
  const first = await world.launchView(app.id);
  record.afterInstall = {
    getStatus: first.status, readiness: first.body.readiness?.status,
    issues: first.body.readiness?.issues.map((issue) => ({ code: issue.code, scope: issue.scope, cause: issue.cause })),
  };

  // Open from the card, as the user does
  await page.locator(`[data-testid="application-open-${LISTING_ID}"]`).click();
  await page.waitForSelector(test('application-launch-setup-panel'), { timeout: 180000 });
  await page.locator(test('application-launch-readiness-notice')).waitFor({ timeout: 60000 });
  record.page = { url: page.url().includes('/applications/'), notice: await readNotice(page) };
  record.page.identifiersShown = IDENTIFIERS.test(await page.locator(test('application-setup-phase')).innerText());
  record.page.signInButton = await page.locator(test('application-sign-in-button')).count();
  await shot(page, 'API-09-3-signed-out-page');

  const runtimeSelect = page.locator(`${test('application-launch-setup-slot')} select`).first();
  const modelButton = () => page.locator(`${test('application-launch-setup-slot')} button[aria-haspopup="listbox"]`).first();
  const choose = async (runtime, pattern) => {
    await runtimeSelect.selectOption(runtime);
    const picked = await waitFor(`a ${runtime} model`, async () => {
      if (!(await modelButton().isEnabled())) return null;
      await modelButton().click();
      await sleep(800);
      const options = page.locator('[role="option"]');
      const labels = await options.allInnerTexts();
      const index = pattern ? labels.findIndex((label) => pattern.test(label)) : 0;
      if (!labels.length || index < 0) { await page.keyboard.press('Escape'); return null; }
      await options.nth(index).click();
      return labels[index].replace(/\s+/g, ' ').trim();
    }, 90000);
    const save = page.locator(test('application-launch-setup-save-leadFinder'));
    await waitFor('Save is possible', async () => (await save.count()) === 1 && await save.isEnabled());
    await save.click();
    await waitFor('the node stores the choice', async () => (await world.launchView(app.id)).body.slots[0].savedOverride?.launchOverride?.runtimeKind === runtime
      || (await world.launchView(app.id)).body.slots[0].savedOverride?.launchOverride?.defaults?.runtimeKind === runtime, 60000);
    await waitFor('the page shows the node\'s answer', async () => (await save.count()) === 0, 60000);
    await sleep(800);
    return picked;
  };

  // another choice 1: Claude (signed in)
  record.claude = { model: await choose('claude_agent_sdk', null) };
  record.claude.readiness = (await world.launchView(app.id)).body.readiness.status;
  record.claude.issues = (await world.launchView(app.id)).body.readiness.issues.map((issue) => ({ code: issue.code, cause: issue.cause, message: issue.message }));
  record.claude.notice = await page.locator(test('application-launch-readiness-notice')).count();
  record.claude.reasonUnderEnter = await page.locator(test('application-page-entry-reason')).allInnerTexts();
  await shot(page, 'API-09-4-claude-saved');

  // another choice 2: a native model (AutoByteus runtime, a local model)
  record.native = { model: await choose('autobyteus', new RegExp(NATIVE_KEY)) };
  record.native.readiness = (await world.launchView(app.id)).body.readiness.status;
  record.native.notice = await page.locator(test('application-launch-readiness-notice')).count();
  record.native.reasonUnderEnter = await page.locator(test('application-page-entry-reason')).allInnerTexts();
  await shot(page, 'API-09-5-native-saved');

  // the Tavily key (a dummy value), then Enter
  const keyArea = page.locator(test('application-configuration-field-tavilyApiKey'));
  const keyInput = keyArea.locator('input').first();
  if (!(await keyInput.count())) await keyArea.locator('button').first().click();
  await keyArea.locator('input').first().fill('dummy-tavily-value');
  await page.locator(test('application-configuration-save')).click();
  const enter = page.locator(test('application-page-enter'));
  await waitFor('Enter enables', async () => !(await enter.isDisabled()), 60000);
  record.enter = { enabled: true, reasonUnderEnter: await page.locator(test('application-page-entry-reason')).allInnerTexts() };
  await shot(page, 'API-09-6-enter-enabled');
  const requestsBefore = world.lmStudio.chatRequests.length;
  await enter.click();
  await page.locator(test('application-full-mode-bar')).waitFor({ timeout: 90000 });
  const frame = await waitFor('the application frame', async () => page.frames().find((entry) => entry !== page.mainFrame() && /lead-radar|ui\/index\.html|_autobyteus|bundles/.test(entry.url())), 60000);
  await frame.locator('#target').waitFor({ timeout: 60000 });
  await frame.locator('#target').fill(TARGET);
  await frame.locator('#start-button').click();
  await waitFor('the model receives the search', async () => world.lmStudio.chatRequests.length > requestsBefore, 120000);
  await sleep(4000);
  const asked = world.lmStudio.chatRequests[requestsBefore].body;
  record.search = {
    modelRequests: world.lmStudio.chatRequests.length - requestsBefore,
    model: asked.model,
    requestCarriesTheTarget: JSON.stringify(asked.messages ?? []).includes(TARGET),
    appToolsInTheModelRequest: ['submit_profile', 'search_tavily', 'submit_leads', 'submit_drafts'].filter((name) => JSON.stringify(asked).includes(name)),
    formError: await frame.locator('#form-error').isVisible() ? await frame.locator('#form-error').innerText() : null,
    history: (await frame.locator('#history').innerText()).replace(/\s+/g, ' ').slice(0, 300),
    detail: (await frame.locator('#detail').innerText()).replace(/\s+/g, ' ').slice(0, 400),
  };
  await shot(page, 'API-09-7-search-started');
  record.pageErrors = page.pageErrors;
} catch (error) {
  result.errors.push({ error: error.stack ?? String(error) });
} finally {
  await world.close();
}
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, 'lead-radar.json'), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => e.error.split('\n')[0]), file: path.join(outputDir, 'lead-radar.json') }));
process.exit(result.errors.length ? 1 : 0);
