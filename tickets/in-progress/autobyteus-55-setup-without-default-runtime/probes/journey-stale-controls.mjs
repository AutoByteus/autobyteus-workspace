// API-16 follow-up: with a really deleted saved team, which controls of the agent card can the user operate?
import path from 'node:path';
import { createWorld, readNotice, writeResult, test, waitFor, sleep, ROOT } from './harness.mjs';
const outputDir = path.resolve(process.argv[2]);
const BRIEF = `${ROOT}/applications/brief-studio/dist/importable-package`;
const result = { startedAt: new Date().toISOString(), errors: [] };
const world = await createWorld('stalecontrols', outputDir, { codex: 'signedIn' });
try {
  await world.startBackend();
  await world.importPackage(BRIEF);
  const id = (await world.applications()).find((app) => app.localApplicationId === 'brief-studio').id;
  const route = `/applications/${encodeURIComponent(id)}/execution-resource-configurations`;
  const lead = (await world.graphql('mutation($input: CreateAgentDefinitionInput!) { createAgentDefinition(input: $input) { id } }', { input: { name: 'Own lead', description: 'own', instructions: 'own', category: 'e2e', toolNames: [] } })).createAgentDefinition.id;
  const teamId = (await world.graphql('mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }', { input: { name: 'Own drafting team', description: 'own', instructions: 'own', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: lead, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
  const model = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-5.6-luna' };
  await world.rest('PUT', `${route}/draftingTeam`, { executionResourceRef: { source: 'shared', kind: 'AGENT_TEAM', definitionId: teamId }, launchOverride: { kind: 'AGENT_TEAM', defaults: model, memberProfiles: [{ memberAddress: '/lead', displayName: 'lead', agentDefinitionId: lead, ...model }] } });
  await world.graphql('mutation($id: String!) { deleteAgentTeamDefinition(id: $id) { success } }', { id: teamId });
  await world.startFrontend();
  const page = await world.openStudio({ height: 1100 });
  await world.openApplication(page, id);
  await page.locator(test('application-slot-use-app-resource')).waitFor({ timeout: 90000 });
  await sleep(3000);
  result.notice = await readNotice(page);
  result.agentCardControls = await page.locator(test('application-launch-setup-slot')).evaluate((card) =>
    [...card.querySelectorAll('select, input, textarea, button, [role="switch"]')].map((element) => ({
      tag: element.tagName.toLowerCase(), testid: element.getAttribute('data-testid'), text: (element.tagName === 'SELECT' ? element.selectedOptions[0]?.textContent : element.textContent || element.value || element.placeholder || '').replace(/\s+/g, ' ').trim().slice(0, 60), disabled: element.disabled || element.getAttribute('aria-disabled') === 'true',
    })));
  result.resetToDefaultsButtons = await page.getByRole('button', { name: 'Reset to defaults' }).evaluateAll((buttons) => buttons.map((b) => ({ disabled: b.disabled, testid: b.getAttribute('data-testid') })));
  await page.locator(test('application-launch-setup-slot')).screenshot({ path: path.join(outputDir, 'API-16-5-agent-card-controls.png') });
  // does "Reset to defaults" (the fix the notice names) work?
  const reset = page.getByRole('button', { name: 'Reset to defaults' });
  if (await reset.count()) {
    await reset.first().click();
    await sleep(2500);
    result.afterResetToDefaults = { notice: await readNotice(page), readiness: (await world.launchView(id)).body.readiness.status, line: (await page.locator(test('application-slot-resource')).innerText()).replace(/\s+/g, ' ') };
  }
} catch (error) {
  result.errors.push(error.stack ?? String(error));
} finally {
  await world.close();
}
await writeResult(path.join(outputDir, 'stale-controls.json'), result);
console.log(JSON.stringify(result.errors.map((e) => e.split('\n')[0])));
