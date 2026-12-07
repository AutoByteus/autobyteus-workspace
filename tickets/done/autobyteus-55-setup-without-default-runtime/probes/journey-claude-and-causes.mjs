// API-14 (AC-007, AC-029) with the real claude CLI, and API-15 (AC-008) other causes on a real node.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createWorld, readNotice, writeResult, test, assert, waitFor, sleep, serverDir } from './harness.mjs';

const { buildConfigurationProbePackage } = await import(pathToFileURL(path.join(serverDir, 'tests/fixtures/application-configuration/build-package.mjs')).href);
const outputDir = path.resolve(process.argv[2]);
const only = process.argv[3] ?? 'all';
const result = { startedAt: new Date().toISOString(), cases: {}, errors: [] };
const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });

/** A probe application: one required team slot with the given default, and optional settings. */
const makeApp = async (world, localId, name, options = {}) => {
  const built = buildConfigurationProbePackage({ destination: path.join(world.owned, `package-${localId}`), applicationId: localId, ...options });
  const manifest = JSON.parse(await fs.readFile(built.manifestPath, 'utf8'));
  manifest.name = name;
  manifest.executionResourceSlots[0].required = true;
  manifest.executionResourceSlots[0].name = `${name} team`;
  await fs.writeFile(built.manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  await world.importPackage(built.packageRoot);
  return (await world.applications()).find((app) => app.localApplicationId === localId).id;
};
const FIELDS = [
  { key: 'note', label: 'Note', kind: 'text', required: false, maxLength: 80 },
  { key: 'sites', label: 'Sites to search', kind: 'multiChoice', default: [], options: [{ value: 'reddit', label: 'Reddit' }] },
];
const slotModelButton = (page) => page.locator(`${test('application-launch-setup-slot')} button[aria-haspopup="listbox"]`).first();
const pickModel = async (page, pattern) => {
  await waitFor('the model dropdown', async () => (await slotModelButton(page).count()) === 1 && await slotModelButton(page).isEnabled());
  return waitFor('a model option', async () => {
    await slotModelButton(page).click();
    await sleep(700);
    const options = page.locator('[role="option"]');
    const labels = await options.allInnerTexts();
    if (!labels.length) return null;
    const index = pattern ? labels.findIndex((label) => pattern.test(label)) : 0;
    if (index < 0) return null;
    await options.nth(index).click();
    return { picked: labels[index].replace(/\s+/g, ' ').trim(), offered: labels.map((l) => l.replace(/\s+/g, ' ').trim()).slice(0, 12) };
  }, 60000);
};

// ---- API-14: the agent is set to Claude, signed out → command and Copy → sign in → Check again ----
const claudeJourney = async () => {
  const world = await createWorld('claude', outputDir, { claude: 'signedOut' });
  const record = result.cases['API-14'] = {};
  try {
    await world.startBackend();
    const id = await makeApp(world, 'signin-probe', 'Sign-in Probe', { runtimeKind: 'codex_app_server', model: 'gpt-5.6-luna', fields: FIELDS });
    await world.startFrontend();
    const page = await world.openStudio();
    await world.openApplication(page, id);
    await page.locator(test('application-launch-readiness-notice')).waitFor({ timeout: 60000 });
    record.start = await readNotice(page);

    // SCN-003 → the chosen runtime is also not usable: set the agent to Claude (signed out) and Save
    await page.locator(`${test('application-launch-setup-slot')} select`).first().selectOption('claude_agent_sdk');
    record.model = await pickModel(page, null);
    const save = page.locator(test('application-launch-setup-save-probeTeam'));
    await waitFor('Save is possible', async () => (await save.count()) === 1 && await save.isEnabled());
    await save.click();
    await waitFor('the notice names Claude Agent SDK', async () => (await readNotice(page)).problem.some((line) => /Claude Agent SDK/.test(line)) && (await readNotice(page)).reasonUnderEnter.length === 1, 60000);
    record.signedOut = { notice: await readNotice(page), stored: (await world.launchView(id)).body.slots[0].savedOverride?.launchOverride?.defaults?.runtimeKind };
    record.signedOut.issues = (await world.launchView(id)).body.readiness.issues.map((issue) => ({ code: issue.code, scope: issue.scope, cause: issue.cause }));
    record.signedOut.command = await page.locator(test('application-sign-in-command')).innerText();
    record.signedOut.button = await page.locator(test('application-sign-in-button')).count();
    await page.locator(test('application-sign-in-copy')).click();
    record.signedOut.clipboard = await page.evaluate(() => navigator.clipboard.readText());
    record.signedOut.copyLabelAfterClick = (await page.locator(test('application-sign-in-copy')).innerText()).trim();
    await shot(page, 'API-14-1-claude-signed-out');

    // AC-029: an unsaved agent change and an unsaved setting, then sign in and "Check again"
    const second = await pickModel(page, /haiku/i);
    const noteField = page.locator(`${test('application-configuration-field-note')} input, ${test('application-configuration-field-note')} textarea`).first();
    await noteField.fill('unsaved note kept');
    const modelBefore = (await slotModelButton(page).innerText()).trim();
    record.unsaved = { agentModel: modelBefore, pickedFromList: second.picked, note: await noteField.inputValue(), agentRow: await page.locator(test('application-launch-setup-slot-actions')).count(), settingsRow: await page.locator(test('application-configuration-actions')).count() };
    await world.setClaude('signedIn');
    await page.locator(test('application-launch-readiness-check-again')).click();
    await waitFor('the notice goes away after Check again', async () => (await page.locator(test('application-launch-readiness-notice')).count()) === 0, 90000);
    await sleep(500);
    record.afterCheckAgain = {
      agentModel: (await slotModelButton(page).innerText()).trim(), note: await noteField.inputValue(),
      agentRow: await page.locator(test('application-launch-setup-slot-actions')).count(), settingsRow: await page.locator(test('application-configuration-actions')).count(),
      nodeReadiness: (await world.launchView(id)).body.readiness.status,
      reasonUnderEnter: await page.locator(test('application-page-entry-reason')).allInnerTexts(), enterDisabled: await page.locator(test('application-page-enter')).isDisabled(),
    };
    await shot(page, 'API-14-2-claude-signed-in-after-check-again-unsaved-kept');
    await page.locator(test('application-configuration-reset')).click();
    await page.locator(test('application-launch-setup-reset-probeTeam')).first().click().catch(() => {});
    await sleep(500);
    await world.openApplication(page, id);
    await waitFor('Enter enables', async () => !(await page.locator(test('application-page-enter')).isDisabled()), 60000);
    record.runnableWithoutUnsaved = { enterDisabled: false, notice: await page.locator(test('application-launch-readiness-notice')).count() };

    // the read fails: signed out again, open the page, stop the node, press "Check again"
    await world.setClaude('signedOut');
    await world.openApplication(page, id);
    await page.locator(test('application-launch-readiness-notice')).waitFor({ timeout: 90000 });
    await noteField.fill('typed before the node stopped');
    await world.stopBackend();
    await page.locator(test('application-launch-readiness-check-again')).click();
    await page.locator(test('application-launch-readiness-check-failed')).waitFor({ timeout: 60000 });
    record.checkFailed = {
      line: await page.locator(test('application-launch-readiness-check-failed')).innerText(), noticeStays: await page.locator(test('application-launch-readiness-notice')).count(),
      note: await noteField.inputValue(), notice: await readNotice(page),
    };
    await shot(page, 'API-14-3-check-failed-node-stopped');
    await world.startBackend();
    await world.setClaude('signedIn');
    await page.locator(test('application-launch-readiness-check-again')).click();
    await waitFor('the check works again after the node is back', async () => (await page.locator(test('application-launch-readiness-notice')).count()) === 0, 90000);
    record.checkFailed.afterNodeBack = { notice: 0, note: await noteField.inputValue() };
    record.pageErrors = page.pageErrors;
  } finally {
    await world.close();
  }
};

// ---- API-15: the other causes ----
const causes = async () => {
  const world = await createWorld('causes', outputDir, { codex: 'signedIn', env: { CODEX_APP_SERVER_COMMAND: '' } });
  const record = result.cases['API-15'] = {};
  try {
    await world.startBackend();
    // a provider key missing (AutoByteus runtime, API provider); a model the signed-in Codex does not offer
    const catalog = await world.graphql('mutation { ensureProviderModelCatalog(providerId: "ANTHROPIC", runtimeKind: "autobyteus") { llmModels { modelIdentifier } } }').catch((error) => ({ error: error.message }));
    const keyModel = catalog.ensureProviderModelCatalog?.llmModels?.[0]?.modelIdentifier;
    record.catalog = keyModel ? { provider: 'ANTHROPIC', firstModel: keyModel } : catalog.error ?? 'no Anthropic model listed';
    assert(keyModel, `an Anthropic model of the AutoByteus runtime: ${JSON.stringify(catalog)}`);
    const keyId = await makeApp(world, 'key-probe', 'Key Probe', { runtimeKind: 'autobyteus', model: keyModel });
    const modelId = await makeApp(world, 'model-probe', 'Model Probe', { runtimeKind: 'codex_app_server', model: 'gpt-0-not-offered' });
    await world.startFrontend();
    const issuesOf = async (id) => (await world.launchView(id)).body.readiness.issues.map((issue) => ({ code: issue.code, scope: issue.scope, cause: issue.cause ?? null, message: issue.message }));
    for (const [name, id] of [['providerKeyMissing', keyId], ['modelNotOffered', modelId]]) {
      record[name] = { issues: await issuesOf(id) };
      for (const locale of ['zh-CN', 'en']) { // English last: its part saves the key
        const page = await world.openStudio({ locale });
        await world.openApplication(page, id);
        await page.locator(test('application-launch-readiness-notice')).waitFor({ timeout: 60000 });
        record[name][locale] = await readNotice(page);
        record[name][locale].links = await page.locator(`${test('application-launch-readiness-notice')} a`).evaluateAll((links) => links.map((a) => ({ text: a.textContent.trim(), href: a.getAttribute('href') })));
        await shot(page, `API-15-${name}-${locale}`);
        if (locale === 'en' && name === 'providerKeyMissing' && record[name][locale].links.length) {
          await page.locator(`${test('application-launch-readiness-notice')} a`).first().click();
          await sleep(2500);
          record[name].linkOpens = { url: page.url().replace(world.frontendUrl, ''), apiKeysShown: await page.getByText(/API Key/i).count() > 0 };
          await shot(page, `API-15-${name}-link-target`);
          // save a dummy key as the user would on that page, then "Check again"
          await world.graphql('mutation($p: String!, $k: String!) { saveProviderApiKey(providerId: $p, apiKey: $k) { __typename } }', { p: 'ANTHROPIC', k: 'dummy-anthropic-value-for-readiness' }).then(() => { record[name].dummyKeySaved = true; }).catch((error) => { record[name].dummyKeySaved = error.message; });
          await world.openApplication(page, id);
          await sleep(3000);
          record[name].afterKeySaved = { readiness: (await world.launchView(id)).body.readiness.status, notice: await page.locator(test('application-launch-readiness-notice')).count() };
        }
        await page.context().close();
      }
    }
    // the runtime is not available: the node's Codex command points at nothing
    await world.stopBackend();
    world.backendEnv.CODEX_APP_SERVER_COMMAND = path.join(world.owned, 'no-such-codex');
    await world.startBackend();
    const gone = (await world.applications()).find((app) => app.localApplicationId === 'model-probe').id;
    record.runtimeNotAvailable = { issues: await issuesOf(gone) };
    for (const locale of ['en', 'zh-CN']) {
      const page = await world.openStudio({ locale });
      await world.openApplication(page, gone);
      await page.locator(test('application-launch-readiness-notice')).waitFor({ timeout: 60000 });
      record.runtimeNotAvailable[locale] = await readNotice(page);
      record.runtimeNotAvailable[locale].links = await page.locator(`${test('application-launch-readiness-notice')} a`).evaluateAll((links) => links.map((a) => ({ text: a.textContent.trim(), href: a.getAttribute('href') })));
      await shot(page, `API-15-runtimeNotAvailable-${locale}`);
      if (locale === 'en' && record.runtimeNotAvailable[locale].links.length) {
        await page.locator(`${test('application-launch-readiness-notice')} a`).first().click();
        await sleep(2500);
        record.runtimeNotAvailable.linkOpens = { url: page.url().replace(world.frontendUrl, ''), agentRuntimesShown: await page.getByText(/Agent Runtimes/i).count() > 0 };
        await shot(page, 'API-15-runtimeNotAvailable-link-target');
      }
      await page.context().close();
    }
  } finally {
    await world.close();
  }
};

const step = async (name, fn) => {
  if (only !== 'all' && only !== name) return;
  try { await fn(); } catch (error) { result.errors.push({ step: name, error: error.stack ?? String(error) }); }
};
await step('claude', claudeJourney);
await step('causes', causes);
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, `claude-and-causes-${only}.json`), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => `${e.step}: ${e.error.split('\n')[0]}`), file: path.join(outputDir, `claude-and-causes-${only}.json`) }));
process.exit(result.errors.length ? 1 : 0);
