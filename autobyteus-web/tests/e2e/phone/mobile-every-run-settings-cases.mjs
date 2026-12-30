// Settings for every run the phone opens (autobyteus-522): decided by the run that holds the opened agent, not by its kind.
// Cases of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs` on its paired phone page, after
// 458's cases (`--cases=MSP-67,MSP-68,MSP-69,MSP-70,MSP-71,MSP-72,MSP-729-1,MSP-896-1,MSP-896-2,MSP-896-3`
// runs only these). Every run changed here is the cases'
// own, on alpha, on the scripted Antigravity runtime and the scripted Grok Build runtime (`grok-4.7`); MSP-72 only reads the
// stack's run on beta.
//
//   MSP-67 AC-001  The founder's case: a PTM run delegates a Team; the phone opens the task team's member, live: ⋮ has
//                  Settings; only reviewer stops (Team and PTM stay live); the rows open; Grok Build /
//                  grok-4.7 saved: back in the conversation; the node holds the member's new launch, the other member as it
//                  was; Settings again shows it; a message from the phone continues the task team.
//   MSP-68 AC-002  The PTM's task agent, live: the stop stops that agent run only; then stopped, Save changes that run only.
//   MSP-69 AC-003  A standalone Team's lead delegated a task agent, opened in the Team's tree, stopped: Settings shows the task
//                  agent's own saved runtime and model; Save changes the task agent run; the lead's launch as it was.
//   MSP-70 AC-004  An Org's planner delegated a task agent and a Team: Settings on the task agent and on the task team's
//                  member; member stop and Save leave Team and Org live; switch to Team, stop it and Save for all.
//                  The task team is the Delivery Team: inside the Org, `/docs_review_team` is the Org's own squad and not an
//                  address the planner can delegate to ("not the address of an available agent or agent team"; U-002).
//   MSP-71 AC-005  An Org Team member (a Team inside the Org), stopped: Save changes that member in the Org run only.
//   MSP-729-1 (autobyteus-729) Five-member Team: preview and undo, cancel a conflicting effort change, then confirm and check all saved choices.
//   MSP-896-1 (autobyteus-896) One Team member changed by touch. A stopped Team: a tap on the second member opens it, not the
//                  first, another tap closes it; runtime, model and effort saved for that member only; reopened, it shows them.
//                  A running Team: the working member opens locked with the sentence; the stopped one is changed and saved while
//                  the Team keeps running.
//   MSP-896-2 (autobyteus-896) There and back, on a started Team's member and a delegated copy's member: messaged from the phone,
//                  changed by touch to Grok Build, messaged, changed back, messaged after a node restart; each turn on the
//                  runtime saved, only that member changed. Run by the probe after the other cases of the shared phone.
//   MSP-896-3 (autobyteus-896) Save off while a changed member has no model, in both views; a message starts the member while
//                  its change is unsaved (rows lock, note, Save off; after a stop it saves); a Save refused because the member
//                  started while it was on its way; a member and the Team changed in one Save.
//   MSP-72 AC-006  The PTM's task agent on beta: ⋮ has Settings; the run's name and status line and "This run is on
//                  beta-node. Its runtime and model can be changed only on that node."; no rows, no Save; back returns to
//                  the conversation.
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { readRunTree } from '../fixtures/run-tree.mjs';

import { historyEntriesOfFrames, storedWindowEntries } from '../helpers/history-entries.mjs';
/**
 * @param probe `runCase`, `page` (the paired phone), `stack`, `alpha`, `sel`, `toList`, `openRow`, `ensureUnfolded`,
 *   `rowsOf`, `menuOpen`, `runScreen`, `shot`, `sendOver`, `waitFor`, `sleep`, `assert`, `selected`.
 */
export const runEveryRunSettingsCases = async (probe) => {
  const { runCase, page, stack, alpha, sel, toList, openRow, ensureUnfolded, rowsOf, menuOpen, runScreen, shot, sendOver, waitFor, sleep, assert } = probe;
  const ids = ['MSP-67', 'MSP-68', 'MSP-69', 'MSP-70', 'MSP-71', 'MSP-72', 'MSP-729-1', 'MSP-896-1', 'MSP-896-2', 'MSP-896-3'];
  if (probe.selected && !ids.some((id) => probe.selected.has(id))) return;

  const gql = (query, variables) => alpha.gql(query, variables);
  const grok = (runtime) => runtime?.runtimeKind === 'grok_build' && runtime?.model === 'grok-4.7';
  const pickId = (text, key) => new RegExp(`${key}\\\\*"\\s*:\\s*\\\\*"([^"\\\\]+)`).exec(text ?? '')?.[1] ?? null;

  // The node's view of each kind of run.
  const agentRun = async (id) => {
    const r = (await gql('query($id:String!){getAgentRunResumeConfig(runId:$id){isActive metadataConfig{runtimeKind llmModelIdentifier}}}', { id })).getAgentRunResumeConfig;
    return { isActive: r.isActive, runtimeKind: r.metadataConfig.runtimeKind, model: r.metadataConfig.llmModelIdentifier };
  };
  const teamRun = async (id) => {
    const r = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){isActive executionTree}}', { id })).getTeamRunResumeConfig;
    return { isActive: r.isActive, members: Object.fromEntries((r.executionTree.root_team?.members ?? []).map((m) => [m.address,
      { agentRunId: m.agent_run_id, runtimeKind: m.launch_configuration?.runtime_kind, model: m.launch_configuration?.llm_model_identifier }])) };
  };
  const orgRun = async (id) => {
    const r = (await gql('query($id:String!){getAgentOrgRunConfig(orgRunId:$id){isActive executionTree}}', { id })).getAgentOrgRunConfig;
    const members = {};
    for (const node of r.executionTree.rootOrg.members) {
      if (node.agentRunId) members[node.address] = { agentRunId: node.agentRunId, runtimeKind: node.launchConfiguration?.runtimeKind, model: node.launchConfiguration?.llmModelIdentifier };
      for (const member of node.members ?? []) members[member.address] = { agentRunId: member.agentRunId, runtimeKind: member.launchConfiguration?.runtimeKind, model: member.launchConfiguration?.llmModelIdentifier };
    }
    return { isActive: r.isActive, members };
  };
  const createAgentRun = async (agentDefinitionId) => {
    const r = (await gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}', { i: { agentDefinitionId, ...stack.runConfig } })).createAgentRun;
    assert(r.success, r.message);
    return r.runId;
  };
  const createOrgRun = async () => {
    const r = (await gql('mutation($i:CreateAgentOrgRunInput!){createAgentOrgRun(input:$i){success message agentOrgRunId}}',
      { i: { agentOrgDefinitionId: stack.ids.org, rootConfiguration: stack.runConfig, agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
    assert(r.success, r.message);
    return r.agentOrgRunId;
  };
  const terminate = {
    agent: (id) => gql('mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id }),
    team: (id) => gql('mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}', { id }),
    org: (id) => gql('mutation($id:String!){terminateAgentOrgRun(agentOrgRunId:$id){success message}}', { id }),
  };
  /** A delegate_task call by an Org's planner (the Org run's stream), as the probe stack's Org calls tools. */
  const orgCall = (orgRunId, planner, args) => sendOver(stack.wsUrl(`agent-org/${orgRunId}`), { root_subject_kind: 'agent_org', root_run_id: orgRunId,
    target_agent_run_id: planner, command_id: randomUUID(), message_id: randomUUID(), dedupe_key: randomUUID(),
    content: `CALL_TOOL:${JSON.stringify({ name: 'delegate_task', arguments: args })}`, context_file_paths: [], image_urls: [] });

  // The phone.
  const settings = page.locator(sel('mobile-run-settings'));
  const settingsState = () => page.evaluate(() => {
    const root = document.querySelector('[data-testid="mobile-run-settings"]');
    const text = (id) => root?.querySelector(`[data-testid="${id}"]`)?.textContent?.replace(/\s+/g, ' ').trim() ?? null;
    return {
      open: Boolean(root), subject: text('mobile-run-settings-subject'), status: text('mobile-run-settings-status'),
      runtime: text('mobile-run-runtime-select-value'), model: text('mobile-run-model-select-value'),
      rows: Boolean(root?.querySelector('[data-testid="mobile-run-runtime-select-toggle"]')),
      runtimeDisabled: root?.querySelector('[data-testid="mobile-run-runtime-select-toggle"]')?.disabled ?? null,
      save: Boolean(root?.querySelector('[data-testid="mobile-run-settings-save"]')),
      saveDisabled: root?.querySelector('[data-testid="mobile-run-settings-save"]')?.disabled ?? null,
      stop: Boolean(root?.querySelector('[data-testid="mobile-run-settings-stop"]')),
      remote: text('mobile-run-settings-remote'), error: text('mobile-run-settings-error'),
    };
  });
  /** The rows under `parentKey` in list order (deeper than it, until the next row at its depth or above). */
  const rowsUnder = (rows, parentKey) => {
    const start = rows.findIndex((row) => row.key === parentKey);
    if (start < 0) return [];
    const under = [];
    for (let index = start + 1; index < rows.length && rows[index].depth > rows[start].depth; index += 1) under.push(rows[index]);
    return under;
  };
  /** The run list, then the row reached by `path`: each step a name pattern among the rows under the previous one. */
  const openPath = async (rootKey, path) => {
    await toList(page);
    // An older run is under "Show older" (the list shows the newest five).
    await waitFor(`${rootKey} on the phone`, async () => {
      if (await page.locator(sel(`mobile-run-row-${rootKey}`)).count()) return true;
      const fold = page.locator(sel('mobile-run-list-show-older'));
      if ((await fold.count()) && (await fold.innerText()).startsWith('Show older')) await fold.click();
      return false;
    }, 30_000);
    let parent = rootKey;
    for (const [index, step] of path.entries()) {
      await ensureUnfolded(page, parent);
      let key = null;
      await waitFor(`${step} under ${parent}`, async () => Boolean(key = rowsUnder(await rowsOf(page), parent).find((row) => step.test(row.name))?.key), 30_000).catch(() => undefined);
      assert(key, `the row ${step} under ${parent}`, rowsUnder(await rowsOf(page), rootKey).map((row) => ({ key: row.key, name: row.name, depth: row.depth })));
      if (index === path.length - 1) { await openRow(page, key); break; }
      parent = key;
    }
    await page.locator(sel('mobile-run-conversation')).waitFor({ timeout: 30_000 }).catch(() => undefined);
  };
  const menuEntries = async () => {
    await menuOpen(page);
    const entries = await page.locator(`${sel('mobile-run-menu')} [role="menuitem"]`).evaluateAll((items) => items.map((item) => item.getAttribute('data-testid')?.replace('mobile-run-menu-', '')));
    await page.keyboard.press('Escape');
    if (await page.locator(sel('mobile-run-menu')).count()) await page.mouse.click(5, 400);
    return entries;
  };
  /** ⋮ → Settings; without the entry the menu is closed again and the case fails here (no Settings on this run). */
  const openSettings = async () => {
    await menuOpen(page);
    const entry = page.locator(sel('mobile-run-menu-settings'));
    if (!(await entry.count())) {
      await page.keyboard.press('Escape');
      if (await page.locator(sel('mobile-run-menu')).count()) await page.mouse.click(5, 400);
      throw new Error('no Settings in the ⋮ menu of this run');
    }
    await entry.click();
    await settings.waitFor({ timeout: 20_000 });
    await waitFor('the run\'s settings', async () => { const s = await settingsState(); return Boolean(s.remote) || (Boolean(s.model) && s.runtime !== 'Choose'); }, 30_000).catch(() => undefined);
  };
  const choose = async (row, pattern) => {
    await page.locator(sel(`mobile-run-${row}-select-toggle`)).click();
    const sheet = page.locator(sel(`mobile-run-${row}-select-sheet`));
    await sheet.waitFor({ timeout: 10_000 });
    const option = sheet.locator(sel(`mobile-run-${row}-select-option`)).filter({ hasText: pattern }).first();
    await option.waitFor({ timeout: 20_000 });
    await option.click();
    await sheet.waitFor({ state: 'detached', timeout: 10_000 }).catch(() => undefined);
  };
  /** Settings open on a live run: one tap on the stop icon; `stopped` says when the node let the run go. */
  const stopFromSettings = async (stopped) => {
    await waitFor('the stop icon', async () => (await settingsState()).stop, 30_000).catch(() => undefined);
    const live = await settingsState();
    if (live.stop) await page.locator(sel('mobile-run-settings-stop')).click();
    await waitFor('the run stopped on the node', stopped, 60_000).catch(() => undefined);
    await waitFor('the rows open', async () => { const s = await settingsState(); return !s.stop && s.runtimeDisabled === false; }, 30_000).catch(() => undefined);
    return { live, stopped: await settingsState() };
  };
  // The root stays active on a member stop; wait for this member, not the Team.
  const stopMember = async (name) => {
    const button = page.locator(sel('mobile-run-settings-stop'));
    await button.waitFor();
    assert(await button.getAttribute('aria-label') === 'Stop ' + name, 'Wrong member stop target', await settingsState());
    const result = await stopFromSettings(async () => /^Stopped/.test((await settingsState()).status ?? ''));
    assert(result.live.runtimeDisabled && /^Stopped/.test(result.stopped.status ?? '') && !result.stopped.stop
      && result.stopped.runtimeDisabled === false, 'Only the stopped member becomes editable', result);
    return result;
  };
  const showTeam = async () => {
    const tab = settings.getByRole('button', { name: 'Team settings', exact: true });
    await tab.click();
    const group = await settingsState();
    assert(group.stop && group.runtimeDisabled && await tab.getAttribute('aria-pressed') === 'true',
      'A live Team keeps its stop and locked fields', group);
    return group;
  };
  /** Runtime → Grok Build, Model → grok-4.7, Save: back in the conversation. */
  const saveGrok = async () => {
    await choose('runtime', /Grok/i);
    await choose('model', /grok/i);
    const chosen = await settingsState();
    if (!chosen.saveDisabled) await page.locator(sel('mobile-run-settings-save')).click();
    await waitFor('back in the conversation', async () => (await settings.count()) === 0 && (await runScreen(page)).state === 'open', 30_000).catch(() => undefined);
    return { chosen, back: (await settings.count()) === 0 };
  };
  const reopened = async () => {
    await openSettings();
    const state = await settingsState();
    await page.goBack();
    await waitFor('the conversation', async () => (await settings.count()) === 0, 10_000).catch(() => undefined);
    return state;
  };

  // The PTM run of MSP-67 and MSP-68 (the stack's PTM serves later cases): it delegates a Team and a task agent.
  let ptm = null;
  const ptmRun = async () => {
    if (ptm) return ptm;
    const runId = await createAgentRun(stack.ids.ptm);
    const team = pickId(await stack.agentCall(runId, 'delegate_task', { recipient_address: '/docs_review_team', description: 'Review the docs. Marker 522-TASK-TEAM.' }), 'target_team_run_id');
    const agent = pickId(await stack.agentCall(runId, 'delegate_task', { recipient_address: '/release_notes_writer', description: 'Write the notes. Marker 522-TASK-AGENT.' }), 'target_agent_run_id');
    assert(team && agent, 'the PTM delegated a Team and a task agent', { team, agent });
    ptm = { runId, key: `agent:${runId}`, team, agent };
    return ptm;
  };

  await runCase('MSP-67', async () => {
    const { runId, key, team } = await ptmRun();
    await waitFor('the task team live on the node', async () => (await teamRun(team)).isActive === true, 60_000).catch(() => undefined);
    const before = { ptm: await agentRun(runId), team: await teamRun(team) };
    await openPath(key, [/docs review team/i, /^reviewer$/i]);
    const entries = await menuEntries();
    await openSettings();
    await shot(page, 'MSP-67-task-team-member-live');
    const stop = await stopMember('reviewer');
    await showTeam();
    await shot(page, 'MSP-67-live-team-locked');
    await settings.getByRole('button', { name: 'This agent', exact: true }).click();
    const afterStop = { ptm: await agentRun(runId), team: (await teamRun(team)).isActive };
    const saved = await saveGrok();
    const after = await teamRun(team);
    const again = await reopened();
    await shot(page, 'MSP-67-task-team-member-saved');
    const composer = page.locator(`${sel('mobile-run-conversation')} textarea`).first();
    await composer.fill('continue 522-CONTINUE');
    await composer.press('Enter');
    await openSettings();
    await waitFor('reviewer active again after the message', async () => (await settingsState()).stop, 60_000);
    await page.goBack();
    await waitFor('return from reviewer settings', async () => !(await settings.count()), 10_000);
    const continued = await teamRun(team);
    await terminate.team(team).catch(() => undefined);
    const details = { entries, stop, before, afterStop, saved, after: after.members, again, continued: { isActive: continued.isActive, reviewer: continued.members['/reviewer'] } };
    assert(entries.at(-1) === 'settings', 'REQ-001 ⋮ → Settings, the last entry (autobyteus-534), on a task team\'s member', details);
    assert(stop.live.stop && /^reviewer/.test(stop.live.subject ?? ''), 'REQ-003 the live member: the stop icon', details);
    assert(before.team.isActive && afterStop.team === true && after.isActive && afterStop.ptm.isActive === before.ptm.isActive, '729 AC-010 the member stop leaves the Team and PTM live', details);
    assert(stop.stopped.runtimeDisabled === false, 'REQ-003 then the rows open', details);
    assert(saved.back && grok(after.members['/reviewer']) && !grok(after.members['/editor']) && after.members['/editor']?.runtimeKind === before.team.members['/editor']?.runtimeKind,
      'REQ-002 Save: back in the conversation; the member\'s new launch on the node, the other member as it was', details);
    assert(/Grok/i.test(again.runtime ?? '') && /grok/i.test(again.model ?? ''), 'REQ-002 Settings again shows it', details);
    assert(continued.isActive && grok(continued.members['/reviewer']), 'AC-001 a message continues the task team on it', details);
    return details;
  });

  await runCase('MSP-68', async () => {
    const { runId, key, agent } = await ptmRun();
    await stack.agentSay(agent, 'Another round. Marker 522-AGENT-LIVE.');
    await waitFor('the task agent live on the node', async () => (await agentRun(agent)).isActive === true, 60_000).catch(() => undefined);
    const before = { ptm: await agentRun(runId), agent: await agentRun(agent) };
    await openPath(key, [/release notes writer/i]);
    const entries = await menuEntries();
    await openSettings();
    const stop = await stopFromSettings(async () => (await agentRun(agent)).isActive === false);
    const afterStop = { ptm: await agentRun(runId), agent: await agentRun(agent) };
    const saved = await saveGrok();
    const after = { ptm: await agentRun(runId), agent: await agentRun(agent) };
    await shot(page, 'MSP-68-task-agent-saved');
    const details = { entries, stop, before, afterStop, saved, after };
    assert(entries.includes('settings'), 'REQ-001 ⋮ → Settings on the PTM\'s task agent', details);
    assert(stop.live.stop && afterStop.agent.isActive === false && afterStop.ptm.isActive === before.ptm.isActive, 'REQ-003 the stop stops that agent run only', details);
    assert(saved.back && grok(after.agent) && after.ptm.runtimeKind === before.ptm.runtimeKind && after.ptm.model === before.ptm.model, 'REQ-002 Save changes that agent run only', details);
    return details;
  });

  await runCase('MSP-69', async () => {
    // The case's own Delivery Team run; its lead delegates a task agent.
    const created = (await gql('mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}', { i: {
      teamDefinitionId: stack.ids.delivery, teamConfigs: [{ teamAddress: '/', ...stack.runConfig }],
      memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: stack.ids.checker, ...stack.runConfig },
        { memberAddress: '/mate', agentDefinitionId: stack.ids.writer, ...stack.runConfig }] } })).createAgentTeamRun;
    assert(created.success, created.message);
    const teamRunId = created.teamRunId;
    const lead = (await teamRun(teamRunId)).members['/lead'].agentRunId;
    const leadProjection = async () => JSON.stringify(historyEntriesOfFrames((await gql('query($id:String!,$a:String!){getTeamMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_team", runId: $id }) { conversation: frames }}',
      { id: teamRunId, a: lead })).getTeamMemberRunProjection?.conversation ?? []) ?? []);
    await sendOver(stack.wsUrl(`agent-team/${teamRunId}`), { message_id: randomUUID(), dedupe_key: `team_member_input:probe:${randomUUID()}`, context_file_paths: [], image_urls: [],
      agent_run_id: lead, content: `CALL_TOOL:${JSON.stringify({ name: 'delegate_task', arguments: { recipient_address: '/changelog_helper', description: 'Draft the changelog. Marker 522-LEAD-TASK.' } })}` });
    let helper = null;
    await waitFor('the lead\'s task agent', async () => Boolean(helper = pickId((await leadProjection()).split('CALLED:').slice(1).join(''), 'target_agent_run_id')), 60_000).catch(() => undefined);
    assert(helper, 'the lead delegated a task agent');
    await sleep(2_000);
    await terminate.team(teamRunId).catch(() => undefined);
    await terminate.agent(helper).catch(() => undefined);
    await waitFor('both stopped', async () => !(await teamRun(teamRunId)).isActive && !(await agentRun(helper)).isActive, 30_000).catch(() => undefined);
    const before = { lead: (await teamRun(teamRunId)).members['/lead'], helper: await agentRun(helper) };
    await openPath(`team:${teamRunId}`, [/^lead$/i, /changelog helper/i]);
    const screen = await runScreen(page);
    await openSettings();
    const opened = await settingsState();
    await shot(page, 'MSP-69-team-member-task-agent');
    const saved = await saveGrok();
    const after = { lead: (await teamRun(teamRunId)).members['/lead'], helper: await agentRun(helper) };
    const details = { screen: { name: screen.name, subtitle: screen.subtitle }, before, opened, saved, after };
    assert(/changelog helper/i.test(opened.subject ?? '') && opened.runtime === 'Antigravity CLI' && !opened.stop, 'REQ-005 Settings shows the task agent\'s own saved runtime and model', details);
    assert(saved.back && grok(after.helper), 'REQ-005 Save changes the task agent run', details);
    assert(after.lead.runtimeKind === before.lead.runtimeKind && after.lead.model === before.lead.model, 'REQ-005 the Team member\'s launch as it was', details);
    return details;
  });

  // The case's own Org run: its planner delegates a task agent and a Team (the Delivery Team, U-002).
  let org = null;
  await runCase('MSP-70', async () => {
    const orgRunId = await createOrgRun();
    const planner = (await orgRun(orgRunId)).members['/planner'].agentRunId;
    const delegated = async () => (await readRunTree(gql, 'agent_org', orgRunId)).rows ?? [];
    await orgCall(orgRunId, planner, { recipient_address: '/changelog_helper', description: 'Org task agent. Marker 522-ORG-TASK-AGENT.' });
    let rows = [];
    await waitFor('the Org\'s task agent', async () => (rows = await delegated()).some((row) => row.kind === 'agent' && row.parentKey), 60_000).catch(() => undefined);
    for (let attempt = 0; attempt < 3 && !rows.some((row) => row.kind === 'team' && row.parentKey); attempt += 1) {
      await sleep(2_000);
      await orgCall(orgRunId, planner, { recipient_address: '/delivery_team', description: `Org task team ${attempt}. Marker 522-ORG-TASK-TEAM.` });
      await waitFor('the Org\'s task team', async () => (rows = await delegated()).some((row) => row.kind === 'team' && row.parentKey), 60_000).catch(() => undefined);
    }
    const taskAgent = rows.find((row) => row.kind === 'agent' && row.parentKey)?.openTarget?.agentRunId ?? null;
    const taskTeam = rows.find((row) => row.kind === 'team' && row.parentKey)?.openTarget?.runId ?? null;
    // U-002: what the planner's delegate_task calls answered, when a delegated run did not come.
    const plannerProjection = async () => JSON.stringify(historyEntriesOfFrames((await gql('query($o:String!,$a:String!){getAgentOrgMemberRunProjection: agentRunHistoryPage(agentRunId: $a, root: { kind: "agent_org", runId: $o }) { conversation: frames }}',
      { o: orgRunId, m: '/planner', a: planner })).getAgentOrgMemberRunProjection?.conversation ?? []) ?? []);
    const plannerCalls = taskAgent && taskTeam ? null : (await plannerProjection().catch((error) => `read failed: ${error.message}`)).split('CALLED:').slice(1).map((entry) => entry.slice(0, 400));
    assert(taskAgent && taskTeam, 'the Org\'s planner delegated a task agent and a Team',
      { rows: rows.map((row) => `${row.kind}:${row.name}:${row.parentKey ? 'child' : 'own'}`), plannerCalls });
    org = { orgRunId, planner };
    const orgKey = `org:${orgRunId}`;
    await waitFor('the Org and its delegated runs live', async () => (await orgRun(orgRunId)).isActive && (await agentRun(taskAgent)).isActive && (await teamRun(taskTeam)).isActive, 60_000).catch(() => undefined);
    const before = { org: await orgRun(orgRunId), agent: await agentRun(taskAgent), team: await teamRun(taskTeam) };

    // The task agent.
    await openPath(orgKey, [/planner/i, /changelog helper/i]);
    const agentEntries = await menuEntries();
    await openSettings();
    const agentStop = await stopFromSettings(async () => (await agentRun(taskAgent)).isActive === false);
    const orgAfterAgentStop = (await orgRun(orgRunId)).isActive;
    const agentSaved = await saveGrok();
    const afterAgent = { org: await orgRun(orgRunId), agent: await agentRun(taskAgent) };

    // The task team's coordinator.
    await openPath(orgKey, [/planner/i, /delivery team/i, /^lead$/i]);
    const memberEntries = await menuEntries();
    await openSettings();
    const memberStop = await stopMember('lead');
    const orgAfterTeamStop = (await orgRun(orgRunId)).isActive;
    const memberSaved = await saveGrok();
    const after = { org: await orgRun(orgRunId), team: await teamRun(taskTeam) };
    await shot(page, 'MSP-70-org-task-team-member-saved');
    const details = { taskAgent, taskTeam, agentEntries, agentStop, orgAfterAgentStop, agentSaved, afterAgent, memberEntries, memberStop, orgAfterTeamStop, memberSaved,
      before: { org: before.org.members, team: before.team.members }, after: { org: after.org.members, team: after.team.members } };
    assert(agentEntries.includes('settings') && memberEntries.includes('settings'), 'REQ-001 ⋮ → Settings on an Org\'s task agent and task team member', details);
    assert(agentStop.live.stop && !(await agentRun(taskAgent)).isActive && orgAfterAgentStop === true, 'REQ-003 the task agent\'s stop stops that run, not the Org', details);
    assert(memberStop.live.stop && after.team.isActive && orgAfterTeamStop === true, '729 AC-010 member stop leaves Team and Org live', details);
    assert(agentSaved.back && grok(afterAgent.agent) && !grok(afterAgent.org.members['/planner']), 'REQ-002 a Save on the Org\'s task agent changes that run only', details);
    assert(memberSaved.back && grok(after.team.members['/lead']) && !grok(after.team.members['/mate'])
      && Object.entries(after.org.members).every(([address, member]) => !grok(member) || grok(before.org.members[address])), 'REQ-002 a Save on the task team\'s member changes that member only', details);
    // The lead now has the very model chosen for the Team: nothing to lose,
    // so Save needs no confirmation and must update the mate too.
    await openSettings();
    await showTeam();
    details.teamStop = await stopFromSettings(async () => !(await teamRun(taskTeam)).isActive);
    assert(!details.teamStop.stopped.runtimeDisabled && !(await teamRun(taskTeam)).isActive, 'Team stop unlocks the Team', details);
    details.teamSaved = await saveGrok();
    const group = await teamRun(taskTeam);
    assert(details.teamSaved.back && !group.isActive && grok(group.members['/lead']) && grok(group.members['/mate'])
      && (await orgRun(orgRunId)).isActive, '729 AC-020 Team Save reaches both members, Org unaffected', group);
    await terminate.org(orgRunId).catch(() => undefined);
    return details;
  });

  // 729 AC-018,020,022: five-member preview, a conflicting own effort, and the real bottom sheet.
  await runCase('MSP-729-1', async () => {
    const people = { lead: 'writer', editor: 'checker', aide: 'helper', approver: 'approver', planner: 'ptm' };
    const nodes = Object.entries(people).map(([memberName, key]) => ({ memberName, ref: stack.ids[key], refScope: 'SHARED' }));
    const definition = (await gql('mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}', {
      i: { name: 'Editorial Five', description: 'Phone settings probe', instructions: 'Edit.', coordinatorMemberName: 'lead', nodes },
    })).createAgentTeamDefinition;
    const own = { runtimeKind: 'grok_build', llmModelIdentifier: 'grok-4.7', llmConfig: { reasoning_effort: 'low' } };
    const created = (await gql('mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}', { i: {
      teamDefinitionId: definition.id, teamConfigs: [{ teamAddress: '/', ...stack.runConfig }],
      memberConfigs: nodes.map(({ memberName, ref }) => ({ memberAddress: '/' + memberName, agentDefinitionId: ref,
        ...stack.runConfig, ...(memberName === 'approver' ? own : {}) })) } })).createAgentTeamRun;
    assert(created.success, created.message);
    const id = created.teamRunId;
    const before = await teamRun(id);
    const send = (member, content) => sendOver(stack.wsUrl('agent-team/' + id), {
      message_id: randomUUID(), dedupe_key: 'team_member_input:probe:' + randomUUID(), context_file_paths: [], image_urls: [],
      agent_run_id: before.members[member].agentRunId, content,
    });
    await send('/editor', 'Ready. Marker EDITOR.');
    await send('/lead', 'HOLD_TURN lead');
    await openPath('team:' + id, [/^lead$/i]);
    await openSettings();
    const live = await showTeam();
    const rows = settings.locator('ul > li');
    const summaries = () => rows.allTextContents();
    await waitFor('working, idle, stopped', async () => {
      const text = await summaries();
      return text.some(t => /running/i.test(t)) && text.some(t => /idle/i.test(t)) && text.some(t => /stopped|offline/i.test(t));
    }, 30_000);
    const mixed = await summaries();
    await stopFromSettings(async () => !(await teamRun(id)).isActive);
    const allFive = settings.getByText('Changes here apply to every member (5 members).', { exact: true });
    await allFive.waitFor();
    const launches = async () => {
      const tree = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id })).getTeamRunResumeConfig.executionTree;
      const root = tree.root_team;
      return [root.default_launch_configuration, ...root.members.map(m => m.launch_configuration)]
        .map(c => [c.runtime_kind, c.llm_model_identifier, c.llm_config]);
    };
    const original = await launches();
    const saved = await summaries();
    const edit = async () => {
      await choose('runtime', /Grok/i);
      await choose('model', /grok/i);
      await allFive.waitFor();
      const preview = await summaries();
      assert(preview.length === 5 && preview.every(t => /grok/i.test(t)), 'five previews', preview);
      return preview;
    };
    const preview = await edit();
    await shot(page, 'MSP-729-1-preview');
    await choose('runtime', /Antigravity/i);
    await choose('model', /Gemini test/i);
    // On the first load the catalog can still be resolving IDs to display names.
    const saveButton = page.locator(sel('mobile-run-settings-save'));
    await shot(page, 'MSP-729-1-revert');
    const reverted = await summaries();
    assert(reverted.filter(t => /Gemini test/i.test(t)).length === 4
      && reverted.some(t => /approver/i.test(t) && /grok/i.test(t) && /low/i.test(t))
      && await saveButton.isDisabled(), 'restore the saved member choices', { saved, reverted, original });
    await edit();
    await saveButton.click();
    const sheet = page.locator(sel('mobile-team-confirm'));
    const confirmation = await sheet.innerText();
    assert(/approver/i.test(confirmation) && /will lose their own setting/i.test(confirmation), 'missing own choice', confirmation);
    await shot(page, 'MSP-729-1-confirm');
    await sheet.getByRole('button', { name: 'Cancel' }).click();
    await sheet.waitFor({ state: 'hidden' });
    assert(JSON.stringify(await launches()) === JSON.stringify(original), 'cancel wrote settings');
    await saveButton.click();
    await sheet.getByRole('button', { name: 'Save', exact: true }).click();
    await sheet.waitFor({ state: 'hidden' });
    await waitFor('Team Save committed', async () => Object.values((await teamRun(id)).members).every(grok), 30_000);
    const after = await teamRun(id);
    assert(!after.isActive && Object.values(after.members).every(grok), 'five-member Save', after);
    const stored = await launches();
    assert(stored.every(c => JSON.stringify(c) === JSON.stringify(stored[0])), 'all members follow the Team', stored);
    return { live, mixed, saved, preview, reverted, original, confirmation, stored, after };
  });

  // autobyteus-896: a two-member Team ("Phone Pair") whose members are changed one by one on the phone, by touch.
  // Both members start on Antigravity.
  let pairDefinitionId = null;
  const createPairRun = async () => {
    const nodes = [['lead', 'writer'], ['mate', 'checker']].map(([memberName, key]) => ({ memberName, ref: stack.ids[key], refScope: 'SHARED' }));
    pairDefinitionId ??= (await gql('mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}', {
      i: { name: 'Phone Pair', description: 'Phone settings probe', instructions: 'Help.', coordinatorMemberName: 'lead', nodes },
    })).createAgentTeamDefinition.id;
    const r = (await gql('mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}', { i: {
      teamDefinitionId: pairDefinitionId, teamConfigs: [{ teamAddress: '/', ...stack.runConfig }],
      memberConfigs: nodes.map(({ memberName, ref }) => ({ memberAddress: '/' + memberName, agentDefinitionId: ref, ...stack.runConfig })) } })).createAgentTeamRun;
    assert(r.success, r.message);
    const members = (await teamRun(r.teamRunId)).members;
    return { id: r.teamRunId, lead: members['/lead'].agentRunId, mate: members['/mate'].agentRunId };
  };
  const launchesOf = async (id) => {
    const root = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id })).getTeamRunResumeConfig.executionTree.root_team;
    return Object.fromEntries([['/', root.default_launch_configuration], ...root.members.map((m) => [m.address, m.launch_configuration])]
      .map(([address, c]) => [address, { runtimeKind: c.runtime_kind, model: c.llm_model_identifier, llmConfig: c.llm_config }]));
  };
  const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
  const members = settings.locator('ul > li');
  const button = (index) => members.nth(index).locator(':scope > button');
  const memberButton = (name) => members.filter({ hasText: name }).locator(':scope > button');
  const control = (runId, suffix) => page.locator(sel(`mobile-member-${runId}-${suffix}`));
  /** One choice by touch in the rows with this id prefix: a member's (`mobile-member-<run>`) or the shown subject's (`mobile-run`). */
  const tapIn = async (prefix, row, pattern) => {
    await page.locator(sel(`${prefix}-${row}-toggle`)).tap();
    const sheet = page.locator(sel(`${prefix}-${row}-sheet`));
    await sheet.waitFor({ timeout: 10_000 });
    await sheet.locator(sel(`${prefix}-${row}-option`)).filter({ hasText: pattern }).first().tap();
    await sheet.waitFor({ state: 'detached', timeout: 10_000 });
  };
  const tapChoice = (runId, row, pattern) => tapIn(`mobile-member-${runId}`, row, pattern);
  const openMembers = async () => {
    await settings.getByRole('button', { name: 'Team settings', exact: true }).tap();
    await members.nth(1).waitFor();
  };
  const saveButton = page.locator(sel('mobile-run-settings-save'));
  const tapSave = async () => {
    await waitFor('Save on', async () => saveButton.isEnabled(), 20_000);
    await saveButton.tap();
    await waitFor('back in the conversation', async () => (await settings.count()) === 0, 30_000);
  };
  /** A message to one member of a Team run from another client (a teammate, the computer): it starts that member. */
  const messageMember = (teamRunId, agentRunId, content) => sendOver(stack.wsUrl('agent-team/' + teamRunId), {
    message_id: randomUUID(), dedupe_key: 'team_member_input:probe:' + randomUUID(), context_file_paths: [], image_urls: [], agent_run_id: agentRunId, content,
  });

  await runCase('MSP-896-1', async () => {
    // One member of a two-member Team changed on the phone, by touch.
    const run = await createPairRun();
    await terminate.team(run.id);
    await waitFor('the Team stopped', async () => (await teamRun(run.id)).isActive === false, 30_000);
    const before = await launchesOf(run.id);
    await openPath('team:' + run.id, [/^lead$/i]);
    await openSettings();
    await openMembers();
    const closed = await members.allTextContents();
    await shot(page, 'MSP-896-1-closed');

    // AC-001
    await button(1).tap();
    await control(run.mate, 'runtime-model').waitFor();
    const opened = { lead: await button(0).getAttribute('aria-expanded'), mate: await button(1).getAttribute('aria-expanded'),
      leadRows: await control(run.lead, 'runtime-model').count() };
    assert(/mate/.test(closed[1]) && opened.mate === 'true' && opened.lead === 'false' && opened.leadRows === 0,
      'AC-001 the tapped member opens, not the first', { closed, opened });
    await shot(page, 'MSP-896-1-opened');
    await button(1).tap();
    await control(run.mate, 'runtime-model').waitFor({ state: 'detached', timeout: 10_000 });
    assert(await button(1).getAttribute('aria-expanded') === 'false', 'AC-001 another tap closes it');

    // AC-002
    await button(1).tap();
    await tapChoice(run.mate, 'runtime-select', /Grok/i);
    await tapChoice(run.mate, 'model-select', /grok/i);
    await tapChoice(run.mate, 'model-setting-reasoning_effort', /^medium$/i);
    const changed = (await button(1).innerText()).replace(/\s+/g, ' ');
    await shot(page, 'MSP-896-1-changed');
    await tapSave();
    const after = await launchesOf(run.id);
    assert(after['/mate'].runtimeKind === 'grok_build' && after['/mate'].model === 'grok-4.7' && after['/mate'].llmConfig?.reasoning_effort === 'medium',
      'AC-002 the node holds the member\'s runtime, model and effort', { before, after });
    assert(same(after['/'], before['/']) && same(after['/lead'], before['/lead']), 'AC-002 the Team default and the other member as they were', { before, after });
    await openSettings();
    await openMembers();
    await button(1).tap();
    await control(run.mate, 'model-setting-reasoning_effort-value').waitFor();
    const reopened = { row: (await button(1).innerText()).replace(/\s+/g, ' '), runtime: await control(run.mate, 'runtime-select-value').innerText(),
      model: await control(run.mate, 'model-select-value').innerText(), effort: await control(run.mate, 'model-setting-reasoning_effort-value').innerText() };
    await shot(page, 'MSP-896-1-reopened');
    for (const summary of [changed, reopened.row]) {
      assert(!/customized/i.test(summary) && summary.includes('Grok Build · Thinking: Medium'),
        'A changed member shows its effective effort, not an override label', summary);
    }
    assert(/Grok Build/.test(reopened.row) && /medium/i.test(reopened.row) && /Grok Build/.test(reopened.runtime)
      && /grok/i.test(reopened.model) && /medium/i.test(reopened.effort), 'AC-002 the row and the opened member show the saved choice', reopened);
    await page.goBack();
    await waitFor('the conversation', async () => (await settings.count()) === 0, 10_000);

    // AC-003: the lead is working, the mate has not started.
    const live = await createPairRun();
    await messageMember(live.id, live.lead, 'HOLD_TURN lead');
    const liveBefore = await launchesOf(live.id);
    await openPath('team:' + live.id, [/^lead$/i]);
    await openSettings();
    await showTeam();
    await waitFor('lead working, mate stopped', async () => /running/i.test(await button(0).textContent()) && /stopped/i.test(await button(1).textContent()), 30_000);
    await button(0).tap();
    await control(live.lead, 'runtime-select-toggle').waitFor();
    const working = { disabled: await control(live.lead, 'runtime-select-toggle').isDisabled(), sentence: (await members.nth(0).getByRole('status').innerText()).trim() };
    await button(1).tap();
    await control(live.mate, 'runtime-select-toggle').waitFor();
    const stopped = { disabled: await control(live.mate, 'runtime-select-toggle').isDisabled(), sentences: await members.nth(1).getByRole('status').count() };
    assert(working.disabled && working.sentence === 'Stop lead to change its settings.', 'AC-003 the working member opens locked with the sentence', working);
    assert(!stopped.disabled && stopped.sentences === 0, 'AC-003 the stopped member can be changed', stopped);
    await tapChoice(live.mate, 'runtime-select', /Grok/i);
    await tapChoice(live.mate, 'model-select', /grok/i);
    await shot(page, 'MSP-896-1-running-team');
    await tapSave();
    const liveAfter = await launchesOf(live.id);
    const stillActive = (await teamRun(live.id)).isActive;
    assert(stillActive && liveAfter['/mate'].runtimeKind === 'grok_build' && liveAfter['/mate'].model === 'grok-4.7'
      && same(liveAfter['/'], liveBefore['/']) && same(liveAfter['/lead'], liveBefore['/lead']),
    'AC-003 the stopped member is saved while the Team keeps running', { stillActive, liveBefore, liveAfter });
    await terminate.team(live.id);
    return { closed, opened, changed, before, after, reopened, working, stopped, liveBefore, liveAfter, stillActive };
  });

  await runCase('MSP-896-3', async () => {
    // A member that starts while its change is unsaved, a Save the node refuses, no model (no Save), a member and the Team in one Save.
    const run = await createPairRun();
    const started = 'mate started again (a message arrived). Stop it to save your changes.';
    const note = settings.getByRole('alert').filter({ hasText: 'started again' });
    const row = async (index = 1) => (await button(index).innerText()).replace(/\s+/g, ' ');
    const mateDisabled = () => control(run.mate, 'runtime-select-toggle').isDisabled();
    await messageMember(run.id, run.lead, 'HOLD_TURN lead');
    await openPath('team:' + run.id, [/^lead$/i]);
    await openSettings();
    await showTeam();
    await waitFor('lead working, mate stopped', async () => /running/i.test(await button(0).textContent()) && /stopped/i.test(await button(1).textContent()), 30_000);
    const before = await launchesOf(run.id);

    // AC-005: another runtime and no model yet: Save is off in both views.
    await button(1).tap();
    await tapChoice(run.mate, 'runtime-select', /Grok/i);
    const noModel = { team: await saveButton.isDisabled() };
    await settings.getByRole('button', { name: 'This agent', exact: true }).tap();
    await members.first().waitFor({ state: 'detached', timeout: 10_000 });
    noModel.lead = await saveButton.isDisabled();
    await openMembers();
    noModel.kept = /Grok Build/.test(await row());
    await button(1).tap();
    await tapChoice(run.mate, 'model-select', /grok/i);
    noModel.savable = await saveButton.isEnabled();
    assert(noModel.team && noModel.lead && noModel.kept && noModel.savable, 'AC-005 Save is off in both views until the member\'s model is chosen', noModel);

    // AC-004: a message starts the member while its change is unsaved.
    await messageMember(run.id, run.mate, 'HOLD_TURN mate');
    await note.waitFor({ timeout: 30_000 });
    const woken = { note: (await note.innerText()).trim(), disabled: await mateDisabled(), saveOff: await saveButton.isDisabled(), row: await row() };
    await shot(page, 'MSP-896-3-started-again');
    assert(woken.note === started && woken.disabled && woken.saveOff && /Grok Build/.test(woken.row),
      'AC-004 the edit stays, the rows lock, the note names the member and Save is off', woken);

    // Stopped, as the note says: the change is still there and is saved.
    const stop = () => stopFromSettings(async () => (await teamRun(run.id)).isActive === false);
    await stop();
    await waitFor('the note gone', async () => (await note.count()) === 0, 30_000);
    const kept = { row: await row(), disabled: await mateDisabled(), saveOn: await saveButton.isEnabled(), stored: (await launchesOf(run.id))['/mate'] };
    assert(/Grok Build/.test(kept.row) && !kept.disabled && kept.saveOn && same(kept.stored, before['/mate']), 'AC-004 after the stop the change can be saved', kept);
    await tapSave();
    const saved = await launchesOf(run.id);
    assert(saved['/mate'].runtimeKind === 'grok_build' && saved['/mate'].model === 'grok-4.7' && same(saved['/lead'], before['/lead']) && same(saved['/'], before['/']),
      'AC-004 Save changes that member only', { before, saved });

    // UC-001, a refusal: the member is messaged while the Save request is on its way (a slow phone network).
    await openSettings();
    await openMembers();
    await button(1).tap();
    await tapChoice(run.mate, 'runtime-select', /Antigravity/i);
    await tapChoice(run.mate, 'model-select', /Gemini/i);
    const isSave = (request) => (request.postData() ?? '').includes('UpdateTeamRunSelections');
    let held = false; let release;
    const gate = new Promise((resolve) => { release = resolve; });
    const hold = async (route) => {
      if (isSave(route.request())) { held = true; await gate; }
      await route.fallback();
    };
    await page.route('**/graphql', hold);
    let refusal;
    try {
      const answer = page.waitForResponse((response) => isSave(response.request()), { timeout: 90_000 });
      await saveButton.tap();
      await waitFor('the Save on its way', async () => held, 10_000);
      await messageMember(run.id, run.mate, '896-WAKE mate');
      await note.waitFor({ timeout: 30_000 });
      // Released once the member's start is over (its turn replied): the node refuses a started member.
      await waitFor('mate answered', async () => {
        const entries = await storedWindowEntries(alpha.gql, run.mate, { kind: 'agent_team', runId: run.id });
        const at = entries.findIndex((entry) => entry.kind === 'message' && entry.role === 'user' && entry.content.includes('896-WAKE'));
        return at >= 0 && entries.slice(at + 1).some((entry) => entry.kind === 'message' && entry.role === 'assistant' && entry.content);
      }, 60_000);
      release();
      refusal = (await (await answer).json()).data.updateTeamRunSelections;
    } finally {
      release();
      await page.unroute('**/graphql', hold);
    }
    await waitFor('the refusal on screen', async () => (await note.count()) > 0 || Boolean((await settingsState()).error), 30_000).catch(() => undefined);
    await sleep(2_000);
    const refused = { answer: { success: refusal.success, message: refusal.message }, open: (await settings.count()) === 1,
      notes: await note.allInnerTexts(), error: (await settingsState()).error, memberRows: await members.count(), stored: (await launchesOf(run.id))['/mate'] };
    refused.row = refused.memberRows ? await row() : null;
    refused.saveOff = await saveButton.isDisabled();
    await shot(page, 'MSP-896-3-refused');
    assert(refused.answer.success === false && refused.open && (refused.notes.length > 0 || Boolean(refused.error)) && /Antigravity/.test(refused.row ?? '')
      && same(refused.stored, saved['/mate']), 'UC-001 refused: nothing saved, the edit stays, the screen says why', refused);
    await terminate.team(run.id);
    await page.goBack();
    await waitFor('the conversation', async () => (await settings.count()) === 0, 10_000);

    // AC-006: a member, then the Team, in one Save: the member keeps its own choice, the others get the Team's.
    const both = await createPairRun();
    await terminate.team(both.id);
    await waitFor('the Team stopped', async () => (await teamRun(both.id)).isActive === false, 30_000);
    await openPath('team:' + both.id, [/^lead$/i]);
    await openSettings();
    await openMembers();
    await button(1).tap();
    await tapChoice(both.mate, 'runtime-select', /Grok/i);
    await tapChoice(both.mate, 'model-select', /grok/i);
    await tapChoice(both.mate, 'model-setting-reasoning_effort', /^medium$/i);
    await tapIn('mobile-run', 'runtime-select', /Grok/i);
    await tapIn('mobile-run', 'model-select', /grok/i);
    await tapIn('mobile-run', 'model-setting-reasoning_effort', /^low$/i);
    const chosen = { lead: await row(0), mate: await row(1) };
    await shot(page, 'MSP-896-3-member-and-team');
    await tapSave();
    const together = await launchesOf(both.id);
    const effort = (c) => `${c.runtimeKind}|${c.model}|${c.llmConfig?.reasoning_effort}`;
    assert(effort(together['/mate']) === 'grok_build|grok-4.7|medium' && effort(together['/lead']) === 'grok_build|grok-4.7|low'
      && effort(together['/']) === 'grok_build|grok-4.7|low', 'AC-006 the member keeps its own choice, the others get the Team\'s', { chosen, together });
    return { noModel, woken, kept, saved, refused, chosen, together };
  });

  await runCase('MSP-71', async () => {
    // A stopped Org's own Team member (the squad's reviewer).
    const orgRunId = org?.orgRunId ?? await createOrgRun();
    await terminate.org(orgRunId).catch(() => undefined);
    await waitFor('the Org stopped', async () => (await orgRun(orgRunId)).isActive === false, 30_000).catch(() => undefined);
    const before = await orgRun(orgRunId);
    const squadReviewer = Object.keys(before.members).find((address) => /\/reviewer$/.test(address) && address !== '/reviewer');
    await openPath(`org:${orgRunId}`, [/squad/i, /^reviewer$/i]);
    await openSettings();
    const opened = await settingsState();
    const saved = await saveGrok();
    const after = await orgRun(orgRunId);
    const details = { squadReviewer, opened, saved, before: before.members, after: after.members };
    assert(/in (squad|docs review team|Delivery Org)/i.test(opened.status ?? '') && !opened.stop, 'the stopped Org Team member\'s Settings', details);
    assert(saved.back && squadReviewer && grok(after.members[squadReviewer])
      && Object.entries(after.members).filter(([address]) => address !== squadReviewer).every(([address, member]) => grok(member) === grok(before.members[address])),
    'AC-005 Save changes that member in the Org run only', details);
    return details;
  });

  await runCase('MSP-72', async () => {
    await openPath(`agent:${stack.ptm}`, [/publisher/i]);
    const screen = await runScreen(page);
    const entries = await menuEntries();
    await openSettings();
    const remote = await settingsState();
    await shot(page, 'MSP-72-peer-run-settings');
    await page.goBack();
    await waitFor('back in the conversation', async () => (await settings.count()) === 0 && (await runScreen(page)).state === 'open', 10_000).catch(() => undefined);
    const back = { settings: await settings.count(), screen: (await runScreen(page)).state };
    const details = { screen: { name: screen.name, subtitle: screen.subtitle, chip: screen.chip }, entries, remote, back };
    assert(entries.includes('settings'), 'REQ-001 ⋮ → Settings on a run on another node', details);
    assert(/publisher/i.test(remote.subject ?? '') && Boolean(remote.status), 'REQ-004 the run\'s name and status line', details);
    assert(remote.remote === 'This run is on beta-node. Its runtime and model can be changed only on that node.', 'REQ-004 the sentence naming the node', details);
    assert(!remote.rows && !remote.save && !remote.stop, 'REQ-004 no rows, no Save, no stop', details);
    assert(back.settings === 0 && back.screen === 'open', 'back returns to the conversation', details);
    return details;
  });
  // Returned to the probe, which runs it after the other cases of the shared phone: it restarts alpha.
  return () => runCase('MSP-896-2', async () => {
    // There and back for both kinds of Team the phone edits, a started Team and a delegated copy: each member is messaged from
    // the phone, changed by touch, messaged again, changed back, and messaged after a node restart.
    const run = await createPairRun();
    const ptmId = await createAgentRun(stack.ids.ptm);
    const copyId = pickId(await stack.agentCall(ptmId, 'delegate_task', { recipient_address: '/docs_review_team', description: 'Review the docs. Marker 896-COPY.' }), 'target_team_run_id');
    assert(copyId, 'the PTM delegated a Team', { ptmId, copyId });
    await waitFor('the delegated Team live', async () => (await teamRun(copyId)).isActive === true, 60_000);
    const subjects = [
      { kind: 'started', teamRunId: run.id, rootKey: 'team:' + run.id, opened: [/^lead$/i], member: 'mate', path: [/^mate$/i] },
      { kind: 'delegated', teamRunId: copyId, rootKey: 'agent:' + ptmId, opened: [/docs review team/i, /^reviewer$/i], member: 'editor', path: [/docs review team/i, /^editor$/i] },
    ];
    for (const subject of subjects) subject.runId = (await teamRun(subject.teamRunId)).members['/' + subject.member].agentRunId;

    const stopTeam = async (subject) => {
      await terminate.team(subject.teamRunId);
      await waitFor(`the ${subject.kind} Team stopped`, async () => (await teamRun(subject.teamRunId)).isActive === false, 30_000);
    };
    /** A message typed on the phone to the member; which runtime's turn answered it. */
    const say = async (subject, marker) => {
      await openPath(subject.rootKey, subject.path);
      const composer = page.locator(`${sel('mobile-run-conversation')} textarea`).first();
      await composer.fill(marker);
      await composer.press('Enter');
      let reply = null;
      await waitFor(`${subject.member} answers ${marker}`, async () => {
        const entries = await storedWindowEntries(alpha.gql, subject.runId, { kind: 'agent_team', runId: subject.teamRunId });
        const at = entries.findIndex((entry) => entry.kind === 'message' && entry.role === 'user' && entry.content.includes(marker));
        reply = at < 0 ? null : entries.slice(at + 1).find((entry) => entry.kind === 'message' && entry.role === 'assistant' && entry.content)?.content ?? null;
        return Boolean(reply);
      }, 90_000);
      const onGrok = (await readFile(stack.acpRecord, 'utf8').catch(() => '')).split('\n').some((line) => line.includes('"session/prompt"') && line.includes(marker));
      return { reply: reply.slice(0, 120), onGrok };
    };
    /** Team settings → the member → another runtime and model → Save: that member only, on the node. */
    const setMember = async (subject, runtime, model) => {
      await stopTeam(subject);
      const before = await launchesOf(subject.teamRunId);
      await openPath(subject.rootKey, subject.opened);
      await openSettings();
      await openMembers();
      await memberButton(subject.member).tap();
      await tapChoice(subject.runId, 'runtime-select', runtime);
      await tapChoice(subject.runId, 'model-select', model);
      await shot(page, `MSP-896-2-${subject.kind}-${runtime.source}`);
      await tapSave();
      const after = await launchesOf(subject.teamRunId);
      const own = '/' + subject.member;
      assert(Object.keys(before).filter((address) => address !== own).every((address) => same(after[address], before[address])),
        `${subject.kind}: Save changes ${subject.member} only`, { before, after });
      return { before: before[own], after: after[own] };
    };

    const result = {};
    for (const subject of subjects) {
      const own = result[subject.kind] = {};
      own.first = await say(subject, `896-A1-${subject.kind}`);
      own.changed = await setMember(subject, /Grok/i, /grok/i);
      own.onNew = await say(subject, `896-B-${subject.kind}`);
      own.changedBack = await setMember(subject, /Antigravity/i, /Gemini/i);
    }
    await alpha.stop();
    await alpha.start();
    await page.reload();
    for (const subject of subjects) {
      const own = result[subject.kind];
      own.returned = await say(subject, `896-A2-${subject.kind}`);
      own.stored = (await launchesOf(subject.teamRunId))['/' + subject.member];
    }
    await shot(page, 'MSP-896-2-returned');
    for (const subject of subjects) {
      const own = result[subject.kind];
      assert(!own.first.onGrok && own.changed.after.runtimeKind === 'grok_build' && own.changed.after.model === 'grok-4.7' && own.onNew.onGrok
        && own.changedBack.after.runtimeKind === own.changed.before.runtimeKind && own.changedBack.after.model === own.changed.before.model
        && !own.returned.onGrok && own.stored.runtimeKind === own.changed.before.runtimeKind,
      `${subject.kind}: the member starts on what the phone saved, there and back over a restart`, result);
      await stopTeam(subject);
    }
    return result;
  });
};
