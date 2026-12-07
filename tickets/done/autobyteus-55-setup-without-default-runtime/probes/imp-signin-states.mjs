// Implementation self-check of SR-010 on a real node (IR-004), rendered: the sign-in fix on a node that never checked its
// runtimes (CR-005), after a declined sign-in (CR-004), after a refused start (CR-005 web), and the notice of a stale saved
// choice (CR-006). Codex stays signed out (empty CODEX_HOME); no host account is linked. Not API/E2E coverage.
import fs from 'node:fs/promises';
import path from 'node:path';
import { createWorld, readNotice, writeResult, test, assert, waitFor, sleep, portFree, ROOT } from './harness.mjs';

const outputDir = path.resolve(process.argv[2]);
const BRIEF = `${ROOT}/applications/brief-studio/dist/importable-package`;
const result = { startedAt: new Date().toISOString(), errors: [] };
const world = await createWorld('imp-signin', outputDir, { envLines: ['ENABLE_UPDATE_CHECKS=false'] });

const opened = async () => (await fs.readFile(world.browserRecord, 'utf8').catch(() => '')).split('\n').filter(Boolean);
/** Answers the CLI's local callback as a user who declines in the browser. The URL and state are not recorded. */
const decline = async (countBefore) => {
  const line = await waitFor('the CLI opening its sign-in page', async () => (await opened())[countBefore] ?? null, 30000);
  const url = new URL(line);
  const target = new URL(url.searchParams.get('redirect_uri'));
  target.searchParams.set('error', 'access_denied');
  target.searchParams.set('state', url.searchParams.get('state'));
  await fetch(target, { redirect: 'manual' });
};
const codexRow = async () => {
  const { runtimes } = await world.runtimeRows();
  const row = runtimes.find((entry) => entry.runtimeKind === 'codex_app_server');
  return {
    installed: row.installed, installedVersion: row.installedVersion, account: row.account.state, operation: row.operation, checkedAt: row.checkedAt,
    otherRows: runtimes.filter((entry) => entry !== row).map((entry) => `${entry.runtimeKind}:installed=${entry.installed},checkedAt=${entry.checkedAt}`),
  };
};
const fix = async (page) => {
  const area = page.locator(test('application-runtime-sign-in-fix'));
  return {
    text: (await area.innerText()).replace(/\s+/g, ' ').trim(),
    problem: await page.locator(test('application-sign-in-problem')).allInnerTexts(),
    command: await page.locator(test('application-sign-in-command')).allInnerTexts(),
    button: await page.locator(test('application-sign-in-button')).count(),
    waiting: await page.locator(test('application-sign-in-waiting')).count(),
  };
};
const noticeShot = (page, name) => page.locator(test('application-launch-readiness-notice')).screenshot({ path: path.join(outputDir, `${name}.png`) });
const open = async (id, options) => {
  const page = await world.openStudio(options);
  await world.openApplication(page, id);
  await page.locator(test('application-launch-readiness-notice')).waitFor({ timeout: 90000 });
  return page;
};

try {
  assert(await portFree(1455), 'port 1455 (the Codex login callback) is free');
  await world.startBackend();
  await world.importPackage(BRIEF);
  const id = (await world.applications()).find((app) => app.localApplicationId === 'brief-studio').id;
  await world.startFrontend();

  // CR-005: the node has never checked a runtime (update checks off, Settings never opened).
  const page = await open(id);
  await page.locator(test('application-sign-in-button')).waitFor({ timeout: 60000 });
  result.neverChecked = { before: await codexRow() };
  await page.locator(test('application-sign-in-button')).focus();
  result.neverChecked.buttonFocusable = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
  let count = (await opened()).length;
  await page.keyboard.press('Enter');
  await page.locator(test('application-sign-in-waiting')).waitFor({ timeout: 30000 });
  result.neverChecked.after = { page: await fix(page), node: await codexRow() };
  await noticeShot(page, 'IMP-signin-1-never-checked-node-waiting');

  // CR-004: declined in the browser.
  await decline(count);
  await page.locator(test('application-sign-in-problem')).waitFor({ timeout: 40000 });
  result.declined = { page: await fix(page), node: await codexRow() };
  await noticeShot(page, 'IMP-signin-2-did-not-finish-en');
  count = (await opened()).length;
  await page.locator(test('application-sign-in-button')).click();
  await page.locator(test('application-sign-in-waiting')).waitFor({ timeout: 30000 });
  result.declined.tryAgain = await fix(page);
  await page.locator(test('application-sign-in-cancel')).click();
  await page.locator(test('application-sign-in-button')).waitFor({ timeout: 30000 });
  await sleep(2500);
  result.declined.afterCancel = await fix(page);
  await waitFor('the login callback port is released', () => portFree(1455), 20000);

  const zh = await open(id, { locale: 'zh-CN' });
  await zh.locator(test('application-sign-in-button')).waitFor({ timeout: 60000 });
  count = (await opened()).length;
  await zh.locator(test('application-sign-in-button')).click();
  await zh.locator(test('application-sign-in-waiting')).waitFor({ timeout: 30000 });
  await decline(count);
  await zh.locator(test('application-sign-in-problem')).waitFor({ timeout: 40000 });
  result.declinedZh = await fix(zh);
  await noticeShot(zh, 'IMP-signin-3-did-not-finish-zh');
  await zh.context().close();

  // A refused start. The node's refusal is answered by the probe (the real ones, busy or not installed, are momentary).
  for (const [name, options] of [['en', {}], ['zh', { locale: 'zh-CN' }], ['narrow', { width: 420, height: 900 }]]) {
    const refused = await world.openStudio(options);
    await refused.route('**/graphql', async (route) => {
      if (!(route.request().postData() ?? '').includes('"operationName":"StartAgentRuntimeSignIn"')) return route.fallback();
      return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': world.frontendUrl, 'access-control-allow-credentials': 'true' }, body: JSON.stringify({ errors: [{ message: 'This runtime is already updating or signing in.' }], data: null }) });
    });
    await world.openApplication(refused, id);
    await refused.locator(test('application-sign-in-button')).waitFor({ timeout: 90000 });
    await refused.locator(test('application-sign-in-button')).click();
    await refused.locator(test('application-sign-in-command')).waitFor({ timeout: 30000 });
    await sleep(2500); // the rows are read again after the refusal: the lines stay
    result[`refused-${name}`] = {
      page: await fix(refused),
      sidewaysScroll: await refused.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
      pageErrors: refused.pageErrors,
    };
    await noticeShot(refused, `IMP-signin-4-refused-${name}`);
    await refused.context().close();
  }

  // The reworded provider-key line (SR-010): the bundled team set to a model of a provider with no saved key.
  const route = `/applications/${encodeURIComponent(id)}/execution-resource-configurations`;
  const model = { runtimeKind: 'autobyteus', llmModelIdentifier: 'claude-fable-5' };
  const bundled = { source: 'bundle', kind: 'AGENT_TEAM', localId: 'brief-studio-team' };
  const members = (await world.rest('PUT', `${route}/draftingTeam`, { executionResourceRef: bundled, launchOverride: { kind: 'AGENT_TEAM', defaults: model, memberProfiles: [] } })).body.readiness.issues[0].staleMembers;
  const keyless = await world.rest('PUT', `${route}/draftingTeam`, { executionResourceRef: bundled, launchOverride: { kind: 'AGENT_TEAM', defaults: model, memberProfiles: members.map((member) => ({ memberAddress: member.memberAddress, displayName: member.displayName, agentDefinitionId: member.agentDefinitionId, ...model })) } });
  assert(keyless.status === 200, `the choice of a keyless model saves (${keyless.status})`);
  for (const [name, options] of [['en', {}], ['zh', { locale: 'zh-CN' }]]) {
    const keyPage = await open(id, options);
    result[`key-${name}`] = { notice: await readNotice(keyPage), pageErrors: keyPage.pageErrors };
    await noticeShot(keyPage, `IMP-signin-6-provider-key-${name}`);
    await keyPage.context().close();
  }

  // CR-006: the saved team is deleted, so the slot's only issue is the stale saved choice.
  const lead = (await world.graphql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }', { input: { name: 'Own lead', description: 'own', instructions: 'own', category: 'e2e', toolNames: [] } })).createAgentDefinition.id;
  const teamId = (await world.graphql('mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }', { input: { name: 'Own drafting team', description: 'own', instructions: 'own', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  const saved = await world.rest('PUT', `${route}/draftingTeam`, { executionResourceRef: { source: 'shared', kind: 'AGENT_TEAM', definitionId: teamId }, launchOverride: { kind: 'AGENT_TEAM', defaults: model, memberProfiles: [{ memberAddress: '/lead', displayName: 'lead', agentDefinitionId: lead, ...model }] } });
  assert(saved.status === 200, `the choice of the own team saves (${saved.status} ${JSON.stringify(saved.body).slice(0, 300)})`);
  await world.graphql('mutation($id: String!) { deleteAgentTeamDefinition(id: $id) { success } }', { id: teamId });
  for (const [name, options] of [['en', {}], ['zh', { locale: 'zh-CN' }]]) {
    const stale = await open(id, options);
    await sleep(2000);
    result[`stale-${name}`] = { notice: await readNotice(stale), issues: (await world.launchView(id)).body.readiness.issues.map((entry) => `${entry.scope}/${entry.code}`), pageErrors: stale.pageErrors };
    await noticeShot(stale, `IMP-signin-5-stale-choice-${name}`);
    await stale.context().close();
  }
  result.pageErrors = page.pageErrors;
} catch (error) {
  result.errors.push(error.stack ?? String(error));
} finally {
  await world.close();
}
await writeResult(path.join(outputDir, 'imp-signin-states.json'), result);
console.log(JSON.stringify(result.errors.map((entry) => entry.split('\n').slice(0, 3).join(' | '))));
process.exit(result.errors.length ? 1 : 0);
