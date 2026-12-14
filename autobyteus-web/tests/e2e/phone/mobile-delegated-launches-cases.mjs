// autobyteus-778 AC-008. The skill names a runtime; the composer request does not.
// Use the probe's Docs Review Team (reviewer has a default, editor does not).
import { storedWindowEntries } from '../helpers/history-entries.mjs';

export const runDelegatedLaunchCases = async ({
  runCase, page, stack, alpha, startFromRunList, openRow, composerSend, sel, shot, waitFor, assert,
}) => {
  await runCase('MSP-778-1', async () => {
    const model = stack.runConfig.llmModelIdentifier;
    const policy = { team: '/docs_review_team', member: 'editor', runtime: 'antigravity_cli', model };
    await alpha.gql('mutation($i: CreateSkillInput!) { createSkill(input: $i) { name } }', {
      i: { name: 'choose-editor', description: 'Choose an editor', content: `Editor policy: ${JSON.stringify(policy)}` },
    });
    const planner = (await alpha.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}', {
      i: { name: 'Copy Planner', role: 'assistant', description: 'Delegate copy editing', instructions: 'Use the editor policy.',
        skillScope: 'CONFIGURED', skillNames: ['choose-editor'], toolNames: ['list_available_agent_runtimes', 'list_available_agents'] },
    })).createAgentDefinition.id;
    const created = (await alpha.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
      { i: { agentDefinitionId: planner, ...stack.runConfig } })).createAgentRun;
    assert(created.success, created.message);
    const open = async () => {
      await startFromRunList(page);
      await openRow(page, `agent:${created.runId}`);
    };
    const list = page.locator(`${sel('mobile-run-conversation')} [data-test="delegated-launches"]`);
    const rows = list.locator('li');
    const toggle = list.getByRole('button');
    const glyph = toggle.locator('svg path');
    const check = async stage => {
      await waitFor(`both launch rows ${stage}`, async () => await rows.count() === 2 && await rows.last().isVisible(), 60_000);
      const lines = (await rows.allTextContents()).map(text => text.replace(/\s+/g, ' ').trim());
      const shown = (member, source) => lines.includes(`${member} · Antigravity CLI · ${model} · ${source}`);
      assert(shown('reviewer', 'Agent default') && shown('editor', 'Chosen by copy_planner'), stage, lines);
      await list.scrollIntoViewIfNeeded();
      assert(await list.evaluate(el => el.scrollWidth <= el.clientWidth), 'launches fit the phone');
      await glyph.waitFor({ state: 'visible' });
      await shot(page, `MSP-778-1-${stage}`);
      return lines;
    };
    await open();
    await composerSend(page, 'Please assign the copy edit. [proof-778]');
    const live = await check('live');
    const stored = async () => (await storedWindowEntries(alpha.gql, created.runId)).filter(row => row.kind === 'tool_call');
    await waitFor('saved delegate receipt', async () => (await stored()).at(-1)?.toolResult?.output?.delegated === true, 30_000);
    const calls = await stored();
    const tools = calls.map(row => row.toolName);
    assert(tools.join(',') === 'list_available_agent_runtimes,list_available_agents,delegate_task', 'skill discovery order', tools);
    const launches = calls.at(-1).toolResult.output.launches;
    assert(launches.length === 2 && launches.some(row => row.name === 'editor' && row.chooser === 'copy_planner'),
      'recorded the skill choice', launches);
    const expandedPath = await glyph.getAttribute('d');
    assert(expandedPath, 'visible expanded chevron');
    await toggle.tap();
    await rows.first().waitFor({ state: 'hidden' });
    await waitFor('different visible chevron when folded', async () =>
      await glyph.isVisible() && await glyph.getAttribute('d') !== expandedPath);
    // Fresh document: the previous live run and folded component cannot supply the receipt.
    await open();
    const reopened = await check('reopened');
    assert(await glyph.getAttribute('d') === expandedPath, 'expanded chevron restored');
    return { runId: created.runId, tools, launches, live, reopened };
  });
};
