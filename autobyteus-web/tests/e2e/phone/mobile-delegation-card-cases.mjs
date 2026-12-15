// autobyteus-771 UC-007. A real paired node offers a model with settings absent from Alpha.
// The production phone and a desktop window both read Alpha's card. Only the peer launches Codex.
import fs from 'node:fs/promises';
import path from 'node:path';
import { attachToBrowserContext, pairNodes } from '../fixtures/probe-node-access.mjs';

export const runDelegationCardCases = async ({
  runCase, page, stack, alpha, root, serverAt, freePort, serverDir, browser, desktopRunsView,
  startFromRunList, openRow, shot, waitFor, assert,
}) => {
  await runCase('MSP-771-1', async () => {
    const name = 'proofreader-node';
    const model = 'gpt-peer-771';
    const log = path.join(root, 'codex-peer.jsonl');
    const plan = path.join(root, 'routing-771.json');
    const reason = 'Use the peer editor for this draft.';
    await fs.writeFile(plan, JSON.stringify({ mode: 'valid', runtime: 'codex_app_server', model,
      settings: { reasoning_effort: 'low' }, taskKind: 'writing', reason }));
    const peer = await serverAt('proofreader', await freePort(), {
      AGY_FAKE_ROUTER_PLAN: plan, CODEX_FAKE_MODEL: model, CODEX_FAKE_LOG: log,
      CODEX_APP_SERVER_COMMAND: path.join(serverDir, 'tests/fixtures/codex-usage-limit-app-server.mjs'),
    });
    let context, desktop;
    try {
      await pairNodes({ granter: { gql: peer.gql, address: peer.baseUrl }, asker: { gql: alpha.gql, address: alpha.baseUrl },
        granterName: name, askerName: 'alpha-node' });
      await peer.gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"antigravity_cli",llmModelIdentifier:$m)}',
        { m: stack.runConfig.llmModelIdentifier });
      const mode = (await peer.gql('{modelRoutingStatus}')).modelRoutingStatus;
      assert(mode.active && !mode.autoApprove, 'peer should propose only', mode);
      await peer.gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
        { i: { name: 'Proofreader', role: 'editor', description: 'Check the draft.', instructions: 'Reply OK.', toolNames: [] } });
      const created = (await alpha.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
        { i: { agentDefinitionId: stack.ids.ptm, ...stack.runConfig } })).createAgentRun;
      assert(created.success, created.message);
      await stack.agentSay(created.runId, 'DELEGATION_STEP:' + JSON.stringify({
        node: name, recipient_address: '/proofreader', description: 'Check the draft.',
      }));
      await waitFor('streamed delegation in history', async () => (await stack.projection(created.runId)).includes('Delegation requested.'));
      const state = async () => (await alpha.gql('query($a:String!){pendingRemoteStarts(agentRunId:$a){id status startedRunId}}',
        { a: created.runId })).pendingRemoteStarts[0];
      assert((await state())?.status === 'WAITING', 'no automatic start');
      context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: 'en-US' });
      await attachToBrowserContext(context);
      await context.addInitScript(() => localStorage.setItem('autobyteus.localization.preference-mode', 'en'));
      desktop = await context.newPage();
      await desktop.goto(stack.frontendUrl, { waitUntil: 'networkidle', timeout: 120_000 }).catch(() => undefined);
      await desktop.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await desktopRunsView(desktop);
      await desktop.locator(`[data-test="run-list-row"][data-run-id="${created.runId}"] [data-test="workspace-agent-run-row"]`).first().click();
      await startFromRunList(page);
      await openRow(page, 'agent:' + created.runId);
      const card = surface => surface.getByTestId('delegation-launch-card').last();
      const start = surface => card(surface).getByTestId('delegation-launch-start');
      const thinking = card(page).getByTestId('delegation-model-setting-reasoning_effort-toggle');
      const desktopSetting = card(desktop).locator('[data-test="chat-thinking-trigger"]');
      const views = {};
      for (const [label, surface, setting] of [['desktop', desktop, desktopSetting], ['phone', page, thinking]]) {
        await waitFor('peer settings on ' + label, async () => await setting.isVisible() && await start(surface).isEnabled(), 60_000);
        await card(surface).scrollIntoViewIfNeeded();
        await shot(surface, 'MSP-771-1-' + label);
        const shown = (await card(surface).innerText()).replace(/\s+/g, ' ');
        const effort = await setting.innerText();
        const overflow = await card(surface).evaluate(element => element.scrollWidth - element.clientWidth);
        views[label] = { shown, effort, overflow };
        assert(shown.includes(name) && shown.includes(reason) && /low/i.test(effort) && overflow <= 1, 'peer choice and layout', views[label]);
      }
      await thinking.click();
      await page.getByTestId('delegation-model-setting-reasoning_effort-option').filter({ hasText: /^high$/i }).click();
      await waitFor('phone edit', async () => /high/i.test(await thinking.innerText()));
      await shot(page, 'MSP-771-1-edited');
      await start(page).click();
      await waitFor('one started copy', async () => (await state())?.status === 'STARTED', 60_000);
      const started = await state();
      const turns = async () => (await fs.readFile(log, 'utf8').catch(() => '')).trim().split('\n').filter(Boolean).map(JSON.parse);
      await waitFor('peer Codex turn', async () => (await turns()).length > 0, 60_000);
      const launches = (await turns()).map(({ model, effort }) => ({ model, effort }));
      assert(launches.length === 1 && launches[0].model === model && launches[0].effort === 'high', 'first turn used phone edit', launches);
      for (const surface of [desktop, page]) {
        await waitFor('both screens resolve', async () => !await start(surface).count() && (await card(surface).innerText()).includes(started.startedRunId), 60_000);
      }
      await shot(desktop, 'MSP-771-1-won');
      return { views, launches, started };
    } catch (error) {
      if (desktop) await shot(desktop, 'MSP-771-1-desktop-failure');
      await shot(page, 'MSP-771-1-phone-failure');
      throw error;
    } finally {
      await context?.close();
      await alpha.gql('mutation($id:String!){unpairPeerNode(nodeId:$id)}', { id: peer.nodeId }).catch(() => undefined);
      await peer.stop();
    }
  });
};
