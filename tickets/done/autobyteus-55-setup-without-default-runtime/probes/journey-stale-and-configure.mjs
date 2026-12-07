// API-16 (AC-028, SCN-007): a really deleted saved team. API-17 (AC-030): the Configure panel of an entered application
// after its runtime is signed out. Real node, real codex CLI (signed in through a link, then signed out).
import path from 'node:path';
import { createWorld, readNotice, writeResult, test, assert, waitFor, sleep, ROOT } from './harness.mjs';

const outputDir = path.resolve(process.argv[2]);
const only = process.argv[3] ?? 'all';
const BRIEF = `${ROOT}/applications/brief-studio/dist/importable-package`;
const result = { startedAt: new Date().toISOString(), cases: {}, errors: [] };
const shot = (page, name) => page.screenshot({ path: path.join(outputDir, `${name}.png`) });
const IDENTIFIERS = /SAVED_RESOURCE_UNAVAILABLE|HOST_OVERRIDE|HOST_REQUIREMENT_MISSING|HOST_CAPABILITY|SIGN_IN_REQUIRED|codex_app_server|draftingTeam|application-local:|was not found|no logged-in account|AGENT_TEAM|agent-team-|own-drafting/i;

const briefId = async (world) => {
  await world.importPackage(BRIEF);
  return (await world.applications()).find((app) => app.localApplicationId === 'brief-studio').id;
};

const staleTeam = async () => {
  const world = await createWorld('stale', outputDir, { codex: 'signedIn' });
  const record = result.cases['API-16'] = {};
  try {
    await world.startBackend();
    const id = await briefId(world);
    const route = `/applications/${encodeURIComponent(id)}/execution-resource-configurations`;
    record.start = { readiness: (await world.launchView(id)).body.readiness.status };
    const lead = (await world.graphql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }',
      { input: { name: 'Own lead', description: 'own', instructions: 'own', category: 'e2e', toolNames: [] } })).createAgentDefinition.id;
    const teamId = (await world.graphql('mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }',
      { input: { name: 'Own drafting team', description: 'own', instructions: 'own', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
    const model = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna' };
    const saved = await world.rest('PUT', `${route}/draftingTeam`, {
      executionResourceRef: { source: 'shared', kind: 'AGENT_TEAM', definitionId: teamId },
      launchOverride: { kind: 'AGENT_TEAM', defaults: model, memberProfiles: [{ memberAddress: '/lead', displayName: 'lead', agentDefinitionId: lead, ...model }] },
    });
    record.savedOwnTeam = { status: saved.status, readiness: saved.body?.readiness?.status };
    await world.startFrontend();
    const page = await world.openStudio();
    await world.openApplication(page, id);
    await waitFor('Enter enabled with the own team', async () => !(await page.locator(test('application-page-enter')).isDisabled()), 60000);
    record.withOwnTeam = { line: (await page.locator(test('application-slot-resource')).innerText()).replace(/\s+/g, ' ') };
    await shot(page, 'API-16-1-own-team');

    // the user deletes the team in Studio
    record.deleted = (await world.graphql('mutation($id: String!) { deleteAgentTeamDefinition(id: $id) { success } }', { id: teamId })).deleteAgentTeamDefinition.success;
    const readGone = async (label) => {
      const view = await world.launchView(id);
      return { label, getStatus: view.status, readiness: view.body?.readiness?.status, issues: view.body?.readiness?.issues.map((i) => [i.scope, i.code]) };
    };
    record.afterDelete = await readGone('after delete');
    await world.stopBackend();
    await world.startBackend();
    record.afterRestart = await readGone('after node restart');
    for (const locale of ['en', 'zh-CN']) {
      const shown = await world.openStudio({ locale });
      await world.openApplication(shown, id);
      await shown.locator(test('application-slot-use-app-resource')).waitFor({ timeout: 90000 });
      await sleep(1500);
      const phase = await shown.locator(test('application-setup-phase')).innerText();
      record[locale] = {
        line: (await shown.locator(test('application-slot-resource')).innerText()).replace(/\s+/g, ' '),
        notice: await readNotice(shown), identifiersShown: phase.match(IDENTIFIERS)?.[0] ?? null,
        secondLine: await shown.locator(test('application-selection-preview-error')).count(),
        loadingMembers: await shown.locator(test('application-team-members-loading')).count(),
        pageErrors: shown.pageErrors,
      };
      await shot(shown, `API-16-2-gone-team-${locale}`);
      await shown.context().close();
    }
    // "Use the app's team"
    await world.openApplication(page, id);
    await page.locator(test('application-slot-use-app-resource')).click();
    await sleep(2500);
    const save = page.locator(test('application-launch-setup-save-draftingTeam'));
    record.useAppTeam = { saveOfferedAfterClick: await save.count(), line: (await page.locator(test('application-slot-resource')).innerText()).replace(/\s+/g, ' ') };
    await shot(page, 'API-16-3-use-the-apps-team');
    if (await save.count()) await save.click();
    await waitFor('the node holds no saved choice that is gone', async () => (await world.launchView(id)).body.readiness.status === 'RUNNABLE', 60000);
    await waitFor('Enter enables', async () => !(await page.locator(test('application-page-enter')).isDisabled()), 60000);
    const after = (await world.launchView(id)).body;
    record.useAppTeam.after = { readiness: after.readiness.status, savedOverrideRef: after.slots[0].savedOverride?.executionResourceRef ?? null, notice: await page.locator(test('application-launch-readiness-notice')).count(), enterDisabled: false };
    await shot(page, 'API-16-4-apps-team-again');
  } finally {
    await world.close();
  }
};

const configurePanel = async () => {
  const world = await createWorld('configure', outputDir, { codex: 'signedIn' });
  const record = result.cases['API-17'] = {};
  try {
    await world.startBackend();
    const id = await briefId(world);
    await world.startFrontend();
    const page = await world.openStudio();
    await world.openApplication(page, id);
    await waitFor('Enter enabled while signed in', async () => !(await page.locator(test('application-page-enter')).isDisabled()), 90000);
    record.signedIn = { readiness: (await world.launchView(id)).body.readiness.status, notice: await page.locator(test('application-launch-readiness-notice')).count() };
    await page.locator(test('application-page-enter')).click();
    await page.waitForSelector(test('application-full-mode-bar'), { timeout: 90000 });
    await sleep(3000);
    // the sign-out happens while the application is open
    await world.signOutCodex();
    record.nodeAfterSignOut = (await world.launchView(id)).body.readiness.status;
    await page.locator(test('application-full-mode-menu-button')).click();
    await page.locator(`${test('application-full-mode-menu')} [role="menuitem"]`).nth(1).click();
    const panel = page.locator(test('application-configure-panel'));
    await panel.locator(test('application-launch-readiness-notice')).waitFor({ timeout: 90000 });
    record.panel = {
      title: await panel.locator(test('application-launch-readiness-title')).allInnerTexts(),
      problem: await panel.locator(test('application-launch-readiness-problem')).allInnerTexts(),
      noticeText: (await panel.locator(test('application-launch-readiness-notice')).innerText()).replace(/\s+/g, ' '),
      identifiersShown: (await panel.innerText()).match(IDENTIFIERS)?.[0] ?? null,
    };
    await shot(page, 'API-17-1-configure-panel-signed-out');
    await world.signInCodex();
    await panel.locator(test('application-launch-readiness-check-again')).click();
    await waitFor('the panel notice goes away after Check again', async () => (await panel.locator(test('application-launch-readiness-notice')).count()) === 0, 90000);
    record.afterSignInAndCheckAgain = { notice: 0, readiness: (await world.launchView(id)).body.readiness.status, applicationStillOpen: await page.locator(test('application-full-mode-bar')).count() };
    await shot(page, 'API-17-2-configure-panel-after-check-again');
    record.pageErrors = page.pageErrors;
  } finally {
    await world.close();
  }
};

const step = async (name, fn) => {
  if (only !== 'all' && only !== name) return;
  try { await fn(); } catch (error) { result.errors.push({ step: name, error: error.stack ?? String(error) }); }
};
await step('stale', staleTeam);
await step('configure', configurePanel);
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, `stale-and-configure-${only}.json`), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => `${e.step}: ${e.error.split('\n')[0]}`), file: path.join(outputDir, `stale-and-configure-${only}.json`) }));
process.exit(result.errors.length ? 1 : 0);
