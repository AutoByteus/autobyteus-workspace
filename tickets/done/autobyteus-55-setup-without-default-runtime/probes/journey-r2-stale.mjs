// Round 2, API-16 (AC-028, AC-008, SCN-007, SCN-A4): a saved choice that no longer works, on a real node with a
// signed-in Codex, so the stale choice is the only problem.
//   A) the user's own saved team gains a member (the choice is stale, its fields can be edited);
//   B) that team is deleted, node restarted: "Use the app's team"; C) deleted again: "Reset to defaults".
import path from 'node:path';
import { createWorld, readNotice, writeResult, test, waitFor, sleep, ROOT } from './harness.mjs';

const outputDir = path.resolve(process.argv[2]);
const BRIEF = `${ROOT}/applications/brief-studio/dist/importable-package`;
const result = { startedAt: new Date().toISOString(), checks: [], observed: {}, errors: [] };
const check = (name, ok, detail) => result.checks.push({ name, ok: Boolean(ok), ...(detail === undefined ? {} : { detail }) });
const SAVED_FIX = { en: 'Press Reset to defaults, or choose again and press Save.', 'zh-CN': '点击“恢复默认”，或重新选择后点击“保存”。' };
const CHOOSE = /Choose another runtime or model|在下方选择其他运行时或模型|在下方为 .* 选择其他运行时或模型/;
const IDENTIFIERS = /SAVED_|HOST_OVERRIDE|HOST_REQUIREMENT_MISSING|HOST_CAPABILITY|codex_app_server|draftingTeam|application-local:|was not found|AGENT_TEAM|agent-team-|own-drafting/i;

const world = await createWorld('r2stale', outputDir, { codex: 'signedIn' });
let id;
let route;
const model = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna' };
const agent = async (name) => (await world.graphql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }',
  { input: { name, description: 'own', instructions: 'own', category: 'e2e', toolNames: [] } })).createAgentDefinition.id;
const saveOwnTeam = async (lead, name) => {
  const teamId = (await world.graphql('mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }',
    { input: { name, description: 'own', instructions: 'own', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  const saved = await world.rest('PUT', `${route}/draftingTeam`, {
    executionResourceRef: { source: 'shared', kind: 'AGENT_TEAM', definitionId: teamId },
    launchOverride: { kind: 'AGENT_TEAM', defaults: model, memberProfiles: [{ memberAddress: '/lead', displayName: 'lead', agentDefinitionId: lead, ...model }] },
  });
  if (saved.status !== 200 || saved.body.readiness.status !== 'RUNNABLE') throw new Error(`own team not saved: ${saved.status} ${saved.body?.readiness?.status}`);
  return teamId;
};
const node = async () => {
  const view = (await world.launchView(id)).body;
  return { readiness: view.readiness.status, issues: view.readiness.issues.map((i) => ({ scope: i.scope, code: i.code, cause: i.cause ?? null })), savedRef: view.slots[0].savedOverride?.executionResourceRef ?? null };
};
const cardControls = (page) => page.locator(test('application-launch-setup-slot')).evaluate((card) =>
  [...card.querySelectorAll('select, input, textarea, button, [role="switch"]')].map((element) => ({
    testid: element.getAttribute('data-testid'), text: (element.tagName === 'SELECT' ? element.selectedOptions[0]?.textContent : element.textContent || element.value || '').replace(/\s+/g, ' ').trim().slice(0, 60), disabled: element.disabled })));
const open = async (locale = 'en') => {
  const page = await world.openStudio({ locale, height: 1100 });
  await world.openApplication(page, id);
  await page.locator(test('application-launch-readiness-notice')).waitFor({ timeout: 90000 });
  await sleep(2500);
  return page;
};
const readStale = async (label, locale) => {
  const page = await open(locale);
  const notice = await readNotice(page);
  const phase = await page.locator(test('application-setup-phase')).innerText();
  const seen = { notice, controls: await cardControls(page), identifiersShown: phase.match(IDENTIFIERS)?.[0] ?? null,
    slotLine: (await page.locator(test('application-slot-resource')).innerText()).replace(/\s+/g, ' '),
    loadingMembers: await page.locator(test('application-team-members-loading')).count() };
  result.observed[`${label}-${locale}`] = seen;
  const fixes = notice.fixes.join(' ');
  check(`${label} ${locale}: the only fix is TXT-FIX-SAVED; no "Choose another"`, fixes.includes(SAVED_FIX[locale]) && !CHOOSE.test(fixes) && !/Sign in|登录/.test(fixes), notice.fixes);
  check(`${label} ${locale}: no identifier shown; Enter disabled`, seen.identifiersShown === null && notice.enterDisabled === true, [seen.identifiersShown, notice.reasonUnderEnter]);
  await page.screenshot({ path: path.join(outputDir, `API-16-r2-${label}-${locale}.png`) });
  return page;
};
const runnableAndEnter = async (page) => {
  await waitFor('the node reads RUNNABLE', async () => (await world.launchView(id)).body.readiness.status === 'RUNNABLE', 60000);
  await waitFor('the notice goes and Enter enables', async () => (await page.locator(test('application-launch-readiness-notice')).count()) === 0 && !(await page.locator(test('application-page-enter')).isDisabled()), 60000);
};

try {
  await world.startBackend();
  await world.importPackage(BRIEF);
  id = (await world.applications()).find((app) => app.localApplicationId === 'brief-studio').id;
  route = `/applications/${encodeURIComponent(id)}/execution-resource-configurations`;
  const lead = await agent('Own lead');
  const second = await agent('Own second');
  const teamId = await saveOwnTeam(lead, 'Own drafting team');
  await world.startFrontend();

  // A) the user adds a member to their own team
  const revision = (await world.graphql('{ agentTeamDefinitions { id revision } }')).agentTeamDefinitions.find((team) => team.id === teamId).revision;
  await world.graphql('mutation($input: UpdateAgentTeamDefinitionInput!) { updateAgentTeamDefinition(input: $input) { id } }',
    { input: { id: teamId, expectedRevision: revision, coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }, { memberName: 'second', ref: second, refScope: 'SHARED' }] } });
  result.observed.gainedMemberNode = await node();
  await (await readStale('gained-member', 'zh-CN')).context().close();
  const page = await readStale('gained-member', 'en');
  // "choose again and press Save": this card is locked until the user takes the current team, with its own button
  const modelButton = () => page.locator(`${test('application-launch-setup-slot')} button[aria-haspopup="listbox"]`).first();
  const lockedBox = page.locator(test('application-stale-team-override-lock'));
  result.observed.lockedCard = { text: (await lockedBox.innerText()).replace(/\s+/g, ' '), modelEnabled: await modelButton().isEnabled() };
  await page.locator(test('application-replace-stale-team-topology')).click();
  await sleep(2000);
  const save = page.locator(test('application-launch-setup-save-draftingTeam'));
  result.observed.chooseAgain = { controls: await cardControls(page), lockedBoxLeft: await lockedBox.count(), modelEnabled: await modelButton().isEnabled(),
    saveOffered: await save.count(), saveEnabled: (await save.count()) ? await save.isEnabled() : null };
  check('gained-member: "Replace with current team topology" unlocks the choice and offers Save', result.observed.chooseAgain.modelEnabled && result.observed.chooseAgain.saveEnabled === true && result.observed.chooseAgain.lockedBoxLeft === 0, result.observed.chooseAgain);
  await page.screenshot({ path: path.join(outputDir, 'API-16-r2-gained-member-replaced.png') });
  await save.click();
  await runnableAndEnter(page);
  result.observed.chooseAgain.after = await node();
  check('gained-member: then Save makes it runnable with the own team', result.observed.chooseAgain.after.readiness === 'RUNNABLE' && result.observed.chooseAgain.after.savedRef?.definitionId === teamId, result.observed.chooseAgain.after);
  await page.screenshot({ path: path.join(outputDir, 'API-16-r2-gained-member-saved.png') });
  await page.context().close();

  // B) the team is deleted; the node restarts
  await world.graphql('mutation($id: String!) { deleteAgentTeamDefinition(id: $id) { success } }', { id: teamId });
  await world.stopBackend();
  await world.startBackend();
  result.observed.deletedNode = await node();
  await (await readStale('deleted', 'zh-CN')).context().close();
  const gone = await readStale('deleted', 'en');
  await gone.locator(test('application-slot-use-app-resource')).click();
  await sleep(2500);
  const saveGone = gone.locator(test('application-launch-setup-save-draftingTeam'));
  const offered = await saveGone.count();
  if (offered) await saveGone.click();
  await runnableAndEnter(gone);
  result.observed.useAppTeam = { saveOffered: offered, after: await node() };
  check('deleted: "Use the app\'s team" gives a runnable application', result.observed.useAppTeam.after.readiness === 'RUNNABLE', result.observed.useAppTeam);
  await gone.context().close();

  // C) deleted again: "Reset to defaults"
  const other = await saveOwnTeam(lead, 'Own other team');
  await world.graphql('mutation($id: String!) { deleteAgentTeamDefinition(id: $id) { success } }', { id: other });
  const again = await readStale('deleted-again', 'en');
  await again.locator(test('application-launch-setup-package-reset-draftingTeam')).click();
  await runnableAndEnter(again);
  result.observed.reset = await node();
  check('deleted: "Reset to defaults" gives a runnable application with no saved choice', result.observed.reset.readiness === 'RUNNABLE' && result.observed.reset.savedRef === null, result.observed.reset);
  result.observed.pageErrors = again.pageErrors;
  check('no page error', again.pageErrors.length === 0, again.pageErrors);
} catch (error) {
  result.errors.push(error.stack ?? String(error));
} finally {
  await world.close();
}
result.finishedAt = new Date().toISOString();
await writeResult(path.join(outputDir, 'r2-stale.json'), result);
console.log(JSON.stringify({ errors: result.errors.map((e) => e.split('\n').slice(0, 3).join(' | ')), checks: result.checks.length, failed: result.checks.filter((c) => !c.ok) }, null, 1));
process.exit(result.errors.length || result.checks.some((c) => !c.ok) ? 1 : 0);
