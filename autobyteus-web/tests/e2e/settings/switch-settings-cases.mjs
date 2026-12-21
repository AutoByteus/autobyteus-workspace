// autobyteus-820. After build:mobile-web and server build, from autobyteus-web:
// node tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=all --output-dir=<fresh>
// Filter: --settings=agent,team,org,copy,dirty,draft,crew. One device switches, the other holds Settings.
// The two browsers never share credentials. Only the scripted provider and Codex process are fakes.
// test-catalog-run: --settings=all
// Separate catalog, autobyteus-771: --settings=proposal (late AGY usage limit, two simultaneous readers).
import { ownerHeaders } from '../fixtures/probe-node-access.mjs';
import { readRunTree } from '../fixtures/run-tree.mjs';

const test = id => '[data-test="' + id + '"]';
const tidy = text => text.replace(/\s+/g, ' ').trim();
const codex = /gpt[- ]e2e/i;

export async function runSwitchSettings({
  settings, provider, runCase, gql, baseUrl, frontendUrl, workspaceDir, chromium, executablePath,
  page, shot, assert, waitFor, setCodex, turnsOf, note, listenerHeld, restart,
}) {
  const request = async (method, endpoint, data) => {
    const response = await fetch(baseUrl + '/rest/remote-access/' + endpoint, {
      method, headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify(data),
    });
    assert(response.ok, 'phone: ' + endpoint, response.status);
    return response.json();
  };
  await request('PUT', 'settings', { phoneAccessEnabled: true });
  const host = '192.168.77.21';
  const origin = 'http://' + host + ':' + new URL(baseUrl).port;
  const pairing = await request('POST', 'pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: origin,
    serverName: 'Switch test', trustedPrivateHttpAcknowledged: true });
  const mobile = await chromium.launch({ executablePath, headless: true, args: ['--host-resolver-rules=MAP ' + host + ' 127.0.0.1'] });
  try {
    // Same time zone as the desktop so the local reset strings can be compared on replay.
    const phone = await mobile.newPage({ timezoneId: 'UTC', viewport: { width: 412, height: 915 }, hasTouch: true, isMobile: true, locale: 'en-US' });
    phone.on('pageerror', err => note('phone: ' + err.message));
    phone.on('console', msg => {
      if (msg.type() === 'error' && !msg.location().url.endsWith('/favicon.ico')) note('phone: ' + msg.text());
    });
    const models = (await gql('mutation{reloadProviderModelCatalog(providerId:"LMSTUDIO",runtimeKind:"autobyteus"){llmModels{modelIdentifier}}}'))
      .reloadProviderModelCatalog.llmModels;
    provider.model = models.find(m => m.modelIdentifier.startsWith(provider.key)).modelIdentifier;
    const launch = { runtimeKind: 'autobyteus', llmModelIdentifier: provider.model, llmConfig: null };
    const config = { ...launch, autoExecuteTools: true, workspaceRootPath: workspaceDir };
    const define = async (name, toolNames = []) => (await gql('mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name, role: 'editor', description: 'Read drafts', instructions: 'Edit.', toolNames, defaultLaunchConfig: launch } })).createAgentDefinition.id;
    const start = async (id, override = {}) => {
      const created = (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
        { i: { agentDefinitionId: id, ...config, ...override } })).createAgentRun;
      assert(created.success, created.message);
      return created.runId;
    };
    const device = id => phone.getByTestId(id);
    const rows = phone.locator(test('mobile-run-row'));
    const openPhone = async ({ key, children }) => {
      await phone.goto(origin + '/mobile/', { waitUntil: 'domcontentloaded' });
      let row = device('mobile-run-row-' + key);
      for (const name of children) {
        await row.waitFor();
        if (await row.getAttribute('aria-expanded') === 'false') await row.getByTestId('mobile-run-toggle').click();
        row = rows.filter({ has: device('mobile-run-name').filter({ hasText: name }) });
      }
      await row.getByTestId('mobile-run-open').click();
      await device('mobile-run-conversation').waitFor();
    };
    const send = async text => {
      const chat = device('mobile-run-conversation');
      await chat.locator('textarea').last().fill(text);
      await chat.locator('button[aria-label="Send message"]').last().click();
    };
    const seed = async (kind, override = {}) => {
      const config = { ...launch, autoExecuteTools: true, workspaceRootPath: workspaceDir, ...override };
      const delegated = ['crew', 'copy', 'draft'].includes(kind);
      const team = ['team', 'crew', 'draft'].includes(kind);
      const name = 'editor' + kind;
      const target = await define(name);
      let teamDefinitionId, mate;
      if (team) {
        mate = await define('helper' + kind);
        teamDefinitionId = (await gql('mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}', { i: {
          name: 'review' + kind, description: 'Review', instructions: 'Review together.', coordinatorMemberName: name,
          defaultLaunchConfig: launch, nodes: [{ memberName: name, ref: target, refScope: 'SHARED' },
            { memberName: 'helper', ref: mate, refScope: 'SHARED' }] } })).createAgentTeamDefinition.id;
      }
      let id, key, route, hostKind = 'agent', children = [];
      if (delegated) {
        id = await start(await define('manager' + kind, ['delegate_task']));
        key = 'agent:' + id;
        await openPhone({ key, children });
        provider.delegate = '/' + (team ? 'review' + kind : name);
        await send('Assign this review to the editor.');
        if (team) children.push('review' + kind);
        children.push(name);
      } else if (team) {
        const r = (await gql('mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}',
          { i: { teamDefinitionId, teamConfigs: [{ teamAddress: '/', ...config }], memberConfigs: [
            { memberAddress: '/' + name, agentDefinitionId: target, ...config },
            { memberAddress: '/helper', agentDefinitionId: mate, ...config }] } })).createAgentTeamRun;
        assert(r.success, r.message);
        id = r.teamRunId;
        hostKind = 'team';
        key = 'team:' + id;
        children.push(name);
      } else if (kind === 'org') {
        const org = (await gql('mutation($i:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$i){id}}', { i: {
          name: 'Editorial', description: 'Review', instructions: 'Review.', handoffs: [],
          members: [{ memberName: name, ref: target, refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
        const r = (await gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
          { i: { agentOrgDefinitionId: org, rootConfiguration: config, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
        assert(r.success, r.message);
        id = r.agentOrgRunId;
        hostKind = 'org';
        key = 'org:' + id;
        route = '/workspace?rootSubjectKind=agent_org&definitionId=' + org + '&orgRunId=' + id + '&mode=active';
        children.push(name);
      } else {
        id = await start(target);
        key = 'agent:' + id;
      }
      const row = async () => (await readRunTree(gql, hostKind, id)).rows.find(item =>
        item.definitionId === target && (['agent', 'org_agent', 'team_member'].includes(item.kind)));
      const agentId = children.length ? (await waitFor(name + ' in tree', row)).openTarget.agentRunId : id;
      if (hostKind === 'team') route = '/workspace?workspaceExecutionKind=team&workspaceExecutionRunId=' + id + '&workspaceExecutionAgentRunId=' + agentId;
      const launchOf = async () => {
        if (delegated) return (await row()).launch;
        if (hostKind === 'team') {
          const tree = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id })).getTeamRunResumeConfig.executionTree;
          const saved = tree.root_team.members.find(m => m.agent_run_id === agentId).launch_configuration;
          return { runtimeKind: saved.runtime_kind, llmModelIdentifier: saved.llm_model_identifier, llmConfig: saved.llm_config };
        }
        if (hostKind === 'org') {
          const tree = (await gql('query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}', { id })).getAgentOrgRunConfig.executionTree;
          return tree.rootOrg.members.find(m => m.agentRunId === agentId).launchConfiguration;
        }
        return (await gql('query($id:String!){getAgentRunResumeConfig(runId:$id){metadataConfig{runtimeKind llmModelIdentifier llmConfig}}}', { id })).getAgentRunResumeConfig.metadataConfig;
      };
      return { delegated, name, key, children, route: route ?? '/chat?id=' + id, agentId, launchOf, kind };
    };
    const desktop = id => page.locator(test(id));
    const panel = desktop('existing-run-settings');
    const configure = device('mobile-run-settings');
    const deskModel = panel.locator(test('run-setting-model')).first();
    const openDesk = async target => {
      await page.goto(frontendUrl + target.route, { waitUntil: 'domcontentloaded' });
      if (target.delegated || target.kind === 'org') {
        const row = target.delegated
          ? page.locator(test('workspace-team-transient-execution-row') + '[data-agent-run-id="' + target.agentId + '"]').last()
          : desktop('agent-org-agent-row-' + target.agentId);
        await waitFor('member row on desktop', async () => {
          if (await row.isVisible()) return true;
          for (const toggle of await page.locator(test('workspace-team-transient-disclosure') + ',[data-test^="agent-org-run-disclosure-"]').all()) {
            const holder = toggle.locator('xpath=ancestor-or-self::*[@aria-expanded][1]');
            if (await holder.count() && await holder.getAttribute('aria-expanded') === 'false') await toggle.click();
          }
        }, 30_000);
        await row.click();
      }
      await desktop('workspace-header-edit-config').waitFor();
    };
    const showPanel = async () => {
      await desktop('workspace-header-edit-config').click();
      await deskModel.waitFor();
    };
    const showPhone = async () => {
      await device('mobile-run-menu-button').click();
      await device('mobile-run-menu-settings').click();
      await configure.getByTestId('mobile-run-runtime-model').waitFor();
    };
    const picker = surface => surface.getByTestId('turn-failure-picker');
    const switchOn = async (surface, label) => {
      const form = picker(surface);
      await surface.getByTestId('turn-failure-switch').last().click();
      const mobileForm = surface === phone;
      const trigger = mobileForm ? form.getByTestId('mobile-run-model-setting-reasoning_effort-toggle') : form.locator(test('chat-thinking-trigger'));
      await trigger.waitFor();
      const initial = tidy(await form.innerText());
      assert(codex.test(initial) && /suggested/i.test(initial) && /medium/i.test(initial), 'suggested model and default', initial);
      assert(!/workspace|tool approval/i.test(initial), 'only model settings', initial);
      await trigger.click();
      if (mobileForm) await device('mobile-run-model-setting-reasoning_effort-option').filter({ hasText: /^high$/i }).click();
      else await desktop('chat-thinking-menu').getByText('High', { exact: true }).click();
      await waitFor('high chosen', async () => /high/i.test(await trigger.innerText()));
      const chosen = tidy(await form.innerText());
      await form.scrollIntoViewIfNeeded();
      await shot('switch-' + label + '-form', surface);
      const before = (await turnsOf()).length;
      await form.getByTestId('turn-failure-picker-submit').click();
      const turn = await waitFor('first turn on Codex', async () => (await turnsOf())[before]);
      assert(turn.effort === 'high' && turn.model === 'gpt-e2e', 'Codex actual first turn', { effort: turn.effort, model: turn.model });
      await form.waitFor({ state: 'hidden' });
      return { initial, chosen, effort: turn.effort };
    };
    const checkDesk = async (target, stage, running = true) => {
      await waitFor('desktop follows ' + stage, async () => codex.test(await deskModel.innerText()) && /high/i.test(await panel.innerText()), 25_000);
      const shown = tidy(await panel.innerText());
      assert(!shown.includes(provider.key) && !/View decision|Team default/.test(shown), 'no previous choice or decision', shown);
      if (running) {
        assert(await deskModel.locator(test('run-setting-locked')).count() === 1, 'running model locked', shown);
        if (target.delegated) {
          const hint = target.kind === 'copy'
            ? 'Stop this copy to change its model; its next message resumes it on the new model.'
            : 'Stop ' + target.name + ' to change its settings.';
          assert(shown.includes(hint), 'expected lock hint: ' + hint, shown);
        }
      }
      await shot('switch-' + target.kind + '-' + stage);
      return shown;
    };
    const checkPhone = async (kind, stage) => {
      await waitFor('phone follows ' + stage, async () => codex.test(await configure.innerText()) && /high/i.test(await configure.innerText()), 25_000);
      await shot('switch-' + kind + '-' + stage, phone);
      const shown = tidy(await configure.innerText());
      assert(!shown.includes(provider.key), 'phone launch replaced', shown);
      return shown;
    };
    const manual = async kind => {
      const dirty = kind === 'dirty' || kind === 'draft';
      const useDesktop = dirty || kind === 'agent';
      provider.failed = true;
      const target = await seed(kind);
      await openPhone(target);
      if (!target.delegated) await send('Check the draft.');
      await device('turn-failure-switch').last().waitFor({ timeout: 90_000 });
      provider.failed = false;
      await showPhone();
      await waitFor('unswitched model', async () => (await configure.innerText()).includes(provider.key));
      if (dirty) {
        await device('mobile-run-settings-stop').click();
        await device('mobile-run-runtime-select-toggle').click();
        await device('mobile-run-runtime-select-option').filter({ hasText: /codex/i }).click();
        await device('mobile-run-model-select-toggle').click();
        await device('mobile-run-model-select-option').filter({ hasText: codex }).click();
        await device('mobile-run-model-setting-reasoning_effort-toggle').click();
        await device('mobile-run-model-setting-reasoning_effort-option').filter({ hasText: /^low$/i }).click();
      }
      await openDesk(target);
      if (!useDesktop) {
        await showPanel();
        await waitFor('desktop initial launch', async () => (await deskModel.innerText()).includes(provider.key));
        await phone.goBack();
        await configure.waitFor({ state: 'hidden' });
      }
      const form = await switchOn(useDesktop ? page : phone, kind);
      const stored = await target.launchOf();
      assert(stored.runtimeKind === 'codex_app_server' && stored.llmModelIdentifier === 'gpt-e2e'
        && stored.llmConfig?.reasoning_effort === 'high', 'stored switch settings', stored);
      if (target.delegated) assert(stored.source?.origin === 'settings', 'manual source', stored.source);
      const result = { id: target.agentId, form, stored: { model: stored.llmModelIdentifier, settings: stored.llmConfig, source: stored.source } };
      if (dirty) {
        const warning = device('mobile-run-settings-switch');
        await warning.waitFor();
        result.dirty = tidy(await configure.innerText());
        const note = kind === 'dirty' ? 'This run now uses' : 'editordraft now uses';
        assert(result.dirty.includes(note) && /Reasoning Effort low/i.test(result.dirty)
          && await device('mobile-run-settings-save').isDisabled(), 'keep unsaved choice and block Save', result.dirty);
        await shot('switch-' + kind + '-warning', phone);
        await warning.getByRole('button', { name: 'Refresh' }).click();
        await warning.waitFor({ state: 'hidden' });
      }
      if (useDesktop) await showPanel();
      else await showPhone();
      result.desktop = await checkDesk(target, 'desktop');
      result.phone = await checkPhone(kind, 'phone');
      if (kind === 'crew') {
        await page.reload({ waitUntil: 'domcontentloaded' });
        await openDesk(target);
        await showPanel();
        result.reloaded = await checkDesk(target, 'reloaded');
        await page.goto('about:blank');
        await phone.goto('about:blank');
        await restart();
        await openDesk(target);
        await showPanel();
        result.restarted = await checkDesk(target, 'restarted', false);
        await openPhone(target);
        await showPhone();
        result.restartedPhone = await checkPhone(kind, 'restarted-phone');
        await phone.goBack();
        await configure.waitFor({ state: 'hidden' });
        await gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: provider.model });
        await gql('mutation{setModelRoutingEnabled(enabled:true)}');
        await gql('mutation{setModelRoutingAutoApprove(enabled:true)}');
        await setCodex('limit');
        await send('Please revise it.');
        // DC-12: the member card shows the model, not the source. Check the reason in the record and notice.
        await waitFor('router model reaches held card', async () => (await deskModel.innerText()).includes(provider.key), 90_000);
        const automatic = await target.launchOf();
        result.automatic = tidy(await panel.innerText());
        assert(automatic.source?.origin === 'model_router' && automatic.source.choiceReason === provider.reason
          && automatic.runtimeKind === 'autobyteus' && automatic.llmConfig === null && automatic.llmModelIdentifier === provider.model
          && !/Model Router|View decision|runtime switch/i.test(result.automatic) && !result.automatic.includes(provider.reason),
          'stored router choice without a source line or switch marker on the member card', { automatic, shown: result.automatic });
        await shot('switch-crew-router');
        // 771 V33/V35: compare the conversation notice itself, not the held settings panel.
        const inspectNotice = async (surface, stage) => {
          // The separate runtime_handover marker has the same reason, not the structured summary.
          const row = surface.getByTestId('system-task-notification-segment').filter({ has: surface.locator('.switch-notice') });
          await row.waitFor({ timeout: 45_000 });
          const summary = tidy(await row.getByTestId('system-task-notification-body').innerText());
          const label = await row.getAttribute('aria-label');
          assert(label === 'Agent runtime changed' && /Switched from Codex App Server/.test(summary)
            && codex.test(summary) && summary.includes(provider.model) && summary.includes('usage limit resets') && summary.includes('(local time)')
            && summary.includes('Chosen by the Model Router: ' + provider.reason), 'switch notice ' + stage, { label, summary });
          const original = row.getByTestId('full-message-text');
          assert(!await original.isVisible(), 'full input collapsed ' + stage);
          await row.getByTestId('full-message-toggle').click();
          await original.waitFor();
          const input = (await original.innerText()).trim();
          assert(input.endsWith('Continue the task where it was left off.') && !summary.includes('Continue the task'),
            'original behind disclosure ' + stage, { summary, length: input.length });
          await row.getByTestId('full-message-toggle').click();
          await row.scrollIntoViewIfNeeded();
          await shot('switch-crew-notice-' + stage, surface);
          return { summary, input };
        };
        const live = await inspectNotice(phone, 'live');
        await openDesk(target);
        await openPhone(target);
        for (const [surface, stage] of [[page, 'desktop'], [phone, 'phone']]) {
          const replay = await inspectNotice(surface, stage);
          assert(replay.summary === live.summary && replay.input === live.input, 'same summary and original ' + stage, replay.summary);
        }
        result.notice = { summary: live.summary, inputLength: live.input.length, replayedBoth: true };
      }
      return result;
    };
    await phone.goto(pairing.mobileUrl, { waitUntil: 'domcontentloaded' });
    await device('mobile-pair-button').click();
    await device('mobile-pair-button').waitFor({ state: 'hidden' });
    // AC-030: on two real screens a missing event costs exactly one read after the window.
    if (settings === 'settle') {
      await runCase('SW-settle', async () => {
        const author = await define('proofreaderSettle');
        const prior = await start(author, { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-e2e' });
        await openPhone({ key: 'agent:' + prior, children: [] });
        await send('Earlier review.');
        await phone.getByText(/CODEX_OK/).first().waitFor();
        await gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: provider.model });
        await gql('mutation{setModelRoutingAutoApprove(enabled:false)}');
        const status = (await gql('mutation{setModelRoutingTimeLimit(minutes:1)}')).setModelRoutingTimeLimit;
        assert(status.active && !status.autoApprove && status.timeLimitMinutes === 1, 'one minute manual window', status);
        const id = await start(author, { runtimeKind: 'antigravity_cli', llmModelIdentifier: 'agy-limited' });
        const screens = [page, phone];
        const traces = screens.map(surface => {
          const reads = [], events = [];
          surface.on('request', req => {
            if (req.method() !== 'POST' || !req.postData()?.includes('query SwitchProposal(')) return;
            const { agentRunId, turnId } = req.postDataJSON().variables;
            if (agentRunId !== id) return;
            const row = { at: performance.now(), turnId };
            reads.push(row);
            req.response().then(res => res.json()).then(({ data }) => {
              row.received = performance.now();
              row.view = data.switchProposal;
            }).catch(error => { row.error = error.message; });
          });
          surface.on('websocket', ws => ws.on('framereceived', frame => {
            if (String(frame.payload).includes('SWITCH_PROPOSAL_UPDATED')) events.push(performance.now());
          }));
          return { reads, events };
        });
        await openPhone({ key: 'agent:' + id, children: [] });
        await openDesk({ route: '/chat?id=' + id });
        await send('Report runtime case: quota');
        await waitFor('listener held', () => listenerHeld(id));
        const lines = screens.map(surface => surface.getByTestId('turn-failure-router').last());
        for (const line of lines) {
          await line.filter({ hasText: /choosing/i }).waitFor();
          assert(!/\d/.test(await line.innerText()), 'no countdown');
        }
        await shot('settle-asking');
        await Promise.all(lines.map(line => line.waitFor({ state: 'hidden', timeout: 85_000 })));
        await page.getByTestId('turn-failure-switch').last().click();
        await waitFor('history after settling', async () => codex.test(await picker(page).innerText()));
        await shot('settle-ready');
        // Observe beyond the old three-second poll interval, including opening the picker.
        await new Promise(resolve => setTimeout(resolve, 4_000));
        for (const { reads, events } of traces) {
          assert(events.length === 0 && reads.length === 2, 'two snapshots, no proposal events', traces);
          const [first, last] = reads;
          assert(first.turnId === last.turnId && first.view?.status === 'ASKING' &&
            first.view.askMsLeft > 0 && first.view.askMsLeft <= 60_000, 'early read', traces);
          const delay = last.at - first.received - first.view.askMsLeft;
          assert(delay >= 2_500 && delay < 10_000, 'one settling read after the 3s margin', traces);
          assert(last.view?.status === 'READY' && last.view.revision === first.view.revision &&
            last.view.askMsLeft === null && last.view.routerFailure === null &&
            last.view.proposedBy === 'agent_history' && last.view.proposal.llmModelIdentifier === 'gpt-e2e',
          'ready wins on equal no-state revision, with history', traces);
        }
        assert(!(await gql('{modelRoutingRequests(limit:10)}')).modelRoutingRequests.requests.length, 'reads never start a request');
        return { id, traces };
      });
      return;
    }
    if (settings === 'proposal') {
      const both = [page, phone];
      const line = surface => surface.getByTestId('turn-failure-router').last();
      const asking = async surface => {
        await line(surface).filter({ hasText: /choosing/i }).waitFor({ timeout: 45_000 });
      };
      const track = surface => {
        const reads = [], events = [];
        surface.on('request', req => {
          if (req.method() !== 'POST' || !req.postData()?.includes('query SwitchProposal(')) return;
          const { root, agentRunId, turnId } = req.postDataJSON().variables;
          reads.push({ at: Date.now(), root, agentRunId, turnId });
        });
        surface.on('websocket', ws => ws.on('framereceived', frame => {
          if (String(frame.payload).includes('SWITCH_PROPOSAL_UPDATED')) events.push(Date.now());
        }));
        return { reads, events };
      };
      const traffic = both.map(track);
      const baseline = () => traffic.map(t => [t.reads.length, t.events.length]);
      const byEvent = async before => {
        await Promise.all(both.map(surface => line(surface).filter({ hasText: provider.reason }).waitFor({ timeout: 45_000 })));
        const after = baseline();
        after.forEach(([reads, events], i) => {
          assert(reads === before[i][0] && events > before[i][1], 'event without polling ' + i, { before, after });
        });
        return { before, after };
      };
      const limited = { runtimeKind: 'antigravity_cli', llmModelIdentifier: 'agy-limited' };
      await runCase('SW-proposal', async () => {
        const codexLaunch = { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-e2e' };
        const target = await define('proofreader');
        const prior = await start(target, codexLaunch);
        await openPhone({ key: 'agent:' + prior, children: [] });
        await send('Earlier review.');
        await phone.getByText(/CODEX_OK/).first().waitFor();
        await gql('mutation($m:String!){setModelRouterLaunch(runtimeKind:"autobyteus",llmModelIdentifier:$m)}', { m: provider.model });
        const status = (await gql('mutation{setModelRoutingAutoApprove(enabled:false)}')).setModelRoutingAutoApprove;
        assert(status.active && !status.autoApprove, 'router available, manual approval', status);
        provider.choice = { runtime: codexLaunch.runtimeKind, model: codexLaunch.llmModelIdentifier, settings: { reasoning_effort: 'low' } };
        let answer;
        provider.hold = new Promise(resolve => { answer = resolve; });
        try {
          const id = await start(target, { runtimeKind: 'antigravity_cli', llmModelIdentifier: 'agy-limited' });
          await openPhone({ key: 'agent:' + id, children: [] });
          await openDesk({ route: '/chat?id=' + id });
          await send('Report runtime case: quota');
          await Promise.all(both.map(asking));
          await page.reload({ waitUntil: 'domcontentloaded' });
          await asking(page);
          await Promise.all(both.map(async surface => {
            await surface.getByTestId('turn-failure-switch').last().click();
            const effort = surface === page ? picker(page).locator(test('chat-thinking-trigger'))
              : picker(phone).getByTestId('mobile-run-model-setting-reasoning_effort-toggle');
            await effort.waitFor();
          }));
          const initial = await Promise.all(both.map(async surface => tidy(await picker(surface).innerText())));
          assert(initial.every(text => codex.test(text) && /medium/i.test(text)), 'Codex history on both', initial);
          await shot('proposal-asking', phone);
          const effort = device('mobile-run-model-setting-reasoning_effort-toggle');
          await effort.click();
          await device('mobile-run-model-setting-reasoning_effort-option').filter({ hasText: /^high$/i }).click();
          await waitFor('edit while asking', async () => /high/i.test(await effort.innerText()));
          const beforeReply = baseline();
          answer();
          const receipt = await byEvent(beforeReply);
          const ready = await Promise.all(both.map(async surface => tidy(await picker(surface).innerText())));
          assert(/low/i.test(await picker(page).locator(test('chat-thinking-trigger')).innerText()) &&
            /high/i.test(await effort.innerText()), 'untouched picker follows, edited picker preserves', ready);
          await shot('proposal-ready');
          await shot('proposal-edited', phone);
          const before = (await turnsOf()).length;
          assert(before === 1, 'only history before the action', before);
          await picker(phone).getByTestId('turn-failure-picker-submit').click();
          await Promise.all(both.map(surface => picker(surface).waitFor({ state: 'hidden' })));
          const turn = await waitFor('Codex turn', async () => (await turnsOf())[before]);
          assert(turn.effort === 'high' && turn.model === 'gpt-e2e' && (await turnsOf()).length === before + 1,
            'phone wins, one continuation', turn.effort);
          const requests = (await gql('{modelRoutingRequests(limit:10)}')).modelRoutingRequests.requests;
          assert(requests.length === 1 && requests[0].choices[0].llmConfig.reasoning_effort === 'low',
            'the recorded suggestion did not become the edited launch', requests);
          return { id, initial, ready, applied: turn.effort, receipt };
        } catch (error) {
          await shot('proposal-fail-phone', phone);
          throw error;
        } finally { answer(); }
      });
      for (const kind of ['team', 'org']) await runCase('SW-proposal-' + kind, async () => {
        const target = await seed(kind, limited);
        // Keep the initial open separate from the event, even if the choosing line
        // is already visible via the member stream when the card mounts.
        const snapshots = () => traffic.map(t => t.reads.filter(r => r.agentRunId === target.agentId));
        let release;
        provider.hold = new Promise(resolve => { release = resolve; });
        try {
          await openPhone(target);
          await send('Report runtime case: quota');
          await asking(phone);
          await openDesk(target);
          await asking(page);
          await waitFor('late desktop snapshot', async () => snapshots()[0].length > 0);
          const before = baseline();
          const releasedAt = Date.now();
          release();
          await Promise.all(both.map(surface => line(surface).filter({ hasText: provider.reason }).waitFor({ timeout: 45_000 })));
          const beforePicker = baseline();
          await shot('proposal-' + kind);
          await page.getByTestId('turn-failure-switch').last().click();
          const effort = picker(page).locator(test('chat-thinking-trigger'));
          await waitFor('router effort on ' + kind, async () => /low/i.test(await effort.innerText()));
          const receipt = { before, beforePicker, after: baseline(), releasedAt, snapshots: snapshots(),
            events: traffic.map((t, i) => t.events.slice(before[i][1])) };
          assert(receipt.snapshots[0].length === 1 && receipt.snapshots[1].length <= 1 &&
            receipt.after.every(([reads, events], i) => reads === before[i][0] && events > before[i][1]),
            'one snapshot on late open, then events without polling', receipt);
          return { kind, id: target.agentId, receipt, selected: tidy(await picker(page).innerText()) };
        } finally { release(); }
      });
      await runCase('SW-failed-router', async () => {
        const author = await define('proofreaderFailed');
        const prior = await start(author, { runtimeKind: 'codex_app_server', llmModelIdentifier: 'gpt-e2e' });
        await openPhone({ key: 'agent:' + prior, children: [] });
        await send('Earlier review.');
        await phone.getByText(/CODEX_OK/).first().waitFor();
        const id = await start(author, limited);
        let release;
        provider.hold = new Promise(resolve => { release = resolve; });
        provider.refuseRouter = true;
        try {
          await openPhone({ key: 'agent:' + id, children: [] });
          await openDesk({ route: '/chat?id=' + id });
          await send('Report runtime case: quota');
          await Promise.all(both.map(asking));
          const before = baseline();
          release();
          await Promise.all(both.map(surface => line(surface).filter({ hasText: /Router failed:/ }).waitFor({ timeout: 45_000 })));
          const after = baseline();
          after.forEach(([reads, events], i) => assert(reads === before[i][0] && events > before[i][1], 'failure by event', { before, after }));
          await page.getByTestId('turn-failure-switch').last().click();
          const effort = picker(page).locator(test('chat-thinking-trigger'));
          await waitFor('history effort', async () => /medium/i.test(await effort.innerText()));
          assert(codex.test(await picker(page).innerText()), 'failure keeps Codex');
          const latest = (await gql('{modelRoutingRequests(limit:10)}')).modelRoutingRequests.requests[0];
          assert(latest.outcomeReason.code === 'TURN_FAILED', 'last request failure', latest);
          await shot('proposal-failure');
          return { id, before, after, code: latest.outcomeReason.code };
        } finally { provider.refuseRouter = false; release(); }
      });
      return;
    }
    for (const kind of ['agent', 'team', 'org', 'copy', 'dirty', 'draft', 'crew']) {
      if (settings !== 'all' && !settings.split(',').includes(kind)) continue;
      await runCase('SW-' + kind, async () => {
        try { return await manual(kind); }
        catch (error) {
          await shot('switch-' + kind + '-phone-fail', phone);
          throw error;
        }
      });
    }
  } finally { await mobile.close(); }
}
