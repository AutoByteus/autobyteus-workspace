// autobyteus-1016 D-15. The production shell and the desktop owner, in mobile-shell-probe.mjs.
// pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1016-12,MSP-1016-13,MSP-1016-14 --output-dir=<fresh>
//
//   MSP-1016-12 AC-009  Alpha closes a Task: beta hides its request. Reopen and send the delegator's next message;
//               the same request ID returns on beta's live feed.
//   MSP-1016-13 AC-019  Archive all runs keeps the working delegate's parent. Check the mutation, rows and message
//               naming the delegate on partial success and when every archive is refused.
//   MSP-1016-14 AC-009, AC-010  Archive a Team and a stopped agent with a waiting child. Check the phone form, hand
//               and feed clear, then restart: neither request returns but an unrelated open one survives.
import { randomUUID } from 'node:crypto';
import { attachToBrowserContext, ownerSocketUrl } from '../fixtures/probe-node-access.mjs';

const ask = 'ASK_USER_STEPS:' + JSON.stringify([{ action: 'other', action_name: 'Check the title' }]);
const mark = '[data-test="waiting-mark"]';

// Live changes, not repeated queries. Only ids and the public visibility list, never the connection URL.
const watch = (node) => {
  const ws = new WebSocket(ownerSocketUrl(node.baseUrl.replace(/^http/, 'ws') + '/ws/user-action-requests'));
  let latest;
  ws.onmessage = ({ data }) => {
    const frame = JSON.parse(String(data));
    if (frame.type === 'USER_ACTION_REQUESTS') latest = frame.payload.requests;
  };
  return {
    listed: id => latest?.find(r => r.agentRunId === id),
    ready: () => !!latest && ws.readyState === WebSocket.OPEN,
    close: () => ws.close(),
  };
};

export async function runArchiveCases({
  runCase, page, stack, alpha, beta, browser, desktopRunsView, sendOver, pickId, peer,
  startFromRunList, openRow, waitFor, assert, shot, rowsOf, toList, childRow, ensureUnfolded,
}) {
  const { ids, runConfig, agentCall, agentSay } = stack;
  const launch = async agentDefinitionId => {
    const result = await alpha.gql('mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
      { i: { ...runConfig, agentDefinitionId } });
    assert(result.createAgentRun.success, result.createAgentRun.message);
    return result.createAgentRun.runId;
  };
  const delegate = async (parent, args) => {
    const reply = await agentCall(parent, 'delegate_task', args);
    const id = pickId(reply, 'target_agent_run_id');
    assert(id, 'delegation created');
    return id;
  };
  const stop = async id => {
    const result = await alpha.gql('mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', { id });
    assert(result.terminateAgentRun.success, result.terminateAgentRun.message);
  };
  const withDesktop = async (name, check) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    try {
      await attachToBrowserContext(ctx);
      const desktop = await ctx.newPage();
      await desktop.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      await desktopRunsView(desktop);
      return await check(desktop);
    } catch (error) {
      await shot(page, name + '-phone-error');
      if (ctx.pages()[0]) await shot(ctx.pages()[0], name + '-desktop-error');
      throw error;
    } finally { await ctx.close(); }
  };

  await runCase('MSP-1016-12', async () => {
    const task = await alpha.gql('mutation($i:CreateProjectTaskInput!){createProjectTask(input:$i){taskId}}',
      { i: { projectId: stack.project, title: 'Review publication', description: 'Check publication details.' } });
    const task_id = task.createProjectTask.taskId;
    const run = await delegate(stack.ptm, { node: peer, recipient_address: '/publisher', task_id });
    const feed = watch(beta);
    try {
      await sendOver(beta.baseUrl.replace(/^http/, 'ws') + '/ws/agent/' + run, {
        agent_run_id: run, content: ask, message_id: randomUUID(), dedupe_key: 'agent_run_input:probe:' + randomUUID(),
        context_file_paths: [], image_urls: [],
      });
      await waitFor('request on peer', () => !!feed.listed(run));
      const requestId = feed.listed(run).requestId;
      const update = status => agentCall(stack.ptm, 'update_task', { task_id, status });
      await update('DONE');
      await waitFor('closed by alpha, hidden on beta', () => feed.ready() && !feed.listed(run));
      // TODO permits reactivation. Only the assigner's next message actually reopens the run on beta.
      await update('TODO');
      await agentCall(stack.ptm, 'send_message_to', { node: peer, target_agent_run_id: run, content: 'Continue the review.' });
      await waitFor('same request visible on beta again', () => feed.ready() && feed.listed(run)?.requestId === requestId);
      return { requestId, hiddenWhenClosed: true, reopened: feed.listed(run).requestId };
    } finally { feed.close(); }
  });

  await runCase('MSP-1016-13', async () => {
    // A group of our own, no other test's runs in the mutation.
    const { createAgentDefinition: manager } = await alpha.gql(
      'mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name: 'Publication Coordinator', role: 'assistant', description: 'Plan reviews.', instructions: 'Delegate reviews.', toolNames: [] } });
    const kept = await launch(manager.id);
    const worker = await delegate(kept, { recipient_address: '/release_notes_writer', description: 'Check release notes.' });
    // A long-running check rather than a race with a short turn. No actual shell command.
    await agentSay(worker, 'HOLD_TURN');
    await stop(kept);
    const archived = [];
    for (const chapter of ['One', 'Two']) {
      const id = await launch(manager.id);
      await agentSay(id, 'Review chapter ' + chapter);
      await waitFor('chapter received', async () => (await stack.projection(id)).includes('OK'));
      await stop(id);
      archived.push(id);
    }
    return withDesktop('MSP-1016-13', async desktop => {
      await desktop.locator('[data-test="run-section-view-menu"]').click();
      await desktop.locator('[data-test="run-section-view-workspaces"]').click();
      const workspace = desktop.locator('[data-test="workspace-row"][data-workspace-root="' + stack.workspace + '"]');
      await workspace.waitFor();
      if (await workspace.getAttribute('aria-expanded') === 'false') await workspace.locator('button').first().click();
      const header = desktop.locator('[data-test="workspace-agent-row"][data-agent-definition-id="' + manager.id + '"]');
      await header.waitFor();
      if (await header.getAttribute('aria-expanded') === 'false') await header.click();
      const row = id => desktop.locator('[data-test="workspace-agent-run-row"][data-run-id="' + id + '"]');
      for (const id of [...archived, kept]) await row(id).waitFor();
      const archive = async partial => {
        await header.hover();
        await desktop.locator('[data-test="workspace-agent-group-archive-' + manager.id + '"]').click();
        const [response] = await Promise.all([
          desktop.waitForResponse(r => r.url().endsWith('/graphql') && r.request().postData()?.includes('archiveStoredAgentRunGroup')),
          desktop.getByRole('dialog').getByRole('button', { name: 'Archive all', exact: true }).click(),
        ]);
        const result = (await response.json()).data.archiveStoredAgentRunGroup;
        const { failedRunIds, failureReasons, archivedRunIds } = result;
        assert(failedRunIds.length === 1 && failedRunIds[0] === kept, 'only the delegator refused');
        assert(failureReasons.length === 1 && failureReasons[0].includes('/release_notes_writer'), 'server names worker');
        assert(archivedRunIds.length === (partial ? 2 : 0) && archivedRunIds.every(id => archived.includes(id)), 'successful subset');
        const text = (partial ? 'Archived 2 runs. 1 failed. ' : '') + failureReasons[0];
        const toast = desktop.getByTestId('toast-container').getByText(text, { exact: true });
        await toast.waitFor();
        // A visible span is not enough: the notification can still be fading in.
        await waitFor('fully shown archive message', () => toast.evaluate(el => {
          for (let node = el; node; node = node.parentElement) {
            if (Number(getComputedStyle(node).opacity) < 1) return false;
          }
          return true;
        }), 5000);
        await row(kept).waitFor();
        for (const id of archived) await row(id).waitFor({ state: 'detached' });
        await shot(desktop, 'MSP-1016-13-' + (partial ? 'partial' : 'all'));
        if (partial) await toast.waitFor({ state: 'detached' });
        return { text, countArchived: archivedRunIds.length, countRefused: failedRunIds.length };
      };
      return { partial: await archive(true), all: await archive(false) };
    }).finally(() => stop(worker));
  });

  await runCase('MSP-1016-14', async () => {
    const { createAgentTeamRun: team } = await alpha.gql(
      'mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}',
      { i: { teamDefinitionId: ids.delivery, teamConfigs: [{ teamAddress: '/', ...runConfig }],
        memberConfigs: [{ memberAddress: '/lead', agentDefinitionId: ids.checker, ...runConfig },
          { memberAddress: '/mate', agentDefinitionId: ids.writer, ...runConfig }] } });
    assert(team.success, team.message);
    const teamId = team.teamRunId;
    const tree = (await alpha.gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}',
      { id: teamId })).getTeamRunResumeConfig.executionTree;
    const mate = tree.root_team.members.find(m => m.address === '/mate').agent_run_id;
    const parent = await launch(ids.helper);
    const child = await delegate(parent, { recipient_address: '/release_notes_writer', description: 'Check the title.' });
    let feed = watch(alpha);
    const results = [];
    try {
      await sendOver(stack.wsUrl('agent-team/' + teamId), {
        agent_run_id: mate, content: ask, message_id: randomUUID(), dedupe_key: 'team_member_input:probe:' + randomUUID(),
        context_file_paths: [], image_urls: [],
      });
      await agentSay(child, ask);
      await waitFor('both real requests', () => !!feed.listed(mate) && !!feed.listed(child));
      await stop(child);
      await withDesktop('MSP-1016-14', async desktop => {
        await startFromRunList(page);
        for (const [kind, root, agent] of [['team', teamId, mate], ['agent', parent, child]]) {
          const key = kind + ':' + root;
          const row = desktop.locator('[data-test="run-list-row"][data-run-id="' + root + '"]');
          const phoneRow = page.getByTestId('mobile-run-row-' + key);
          await row.waitFor();
          await ensureUnfolded(page, key);
          let target = key + '/agent:' + agent;
          if (kind === 'team') {
            // The parent expands before its list of members is ready.
            await waitFor('waiting member row', async () => (target = childRow(await rowsOf(page), key, 'mate', 1)?.key));
          }
          const hand = page.getByTestId('mobile-run-row-' + target).locator(mark);
          await hand.waitFor();
          await openRow(page, target);
          const card = page.getByTestId('user-request-card');
          await card.waitFor();
          const requestId = await card.evaluate(el => el.closest('[data-user-action-request]')?.dataset.userActionRequest);
          assert(requestId && requestId === feed.listed(agent)?.requestId, 'open phone matches server');
          await row.hover();
          await row.locator('[data-test="run-list-stop"]').click();
          const archive = row.locator('[data-test="run-list-archive"]');
          await archive.waitFor();
          assert(await card.isVisible() && feed.listed(agent)?.requestId === requestId, 'stop kept the request');
          await shot(page, 'MSP-1016-14-' + kind + '-before');
          await archive.click();
          await row.waitFor({ state: 'detached' });
          await card.waitFor({ state: 'detached' });
          await waitFor('request gone from feed', () => feed.ready() && !feed.listed(agent));
          await shot(page, 'MSP-1016-14-' + kind + '-after');
          await toList(page);
          await hand.waitFor({ state: 'detached' });
          await phoneRow.waitFor({ state: 'detached' });
          results.push({ kind, requestId, phoneClosed: true, handGone: true, feedCleared: true });
        }
      });
      // Positive control distinguishes an empty start-up snapshot from a loaded owner.
      const control = await launch(ids.helper);
      await agentSay(control, ask);
      await waitFor('positive control before restart', () => !!feed.listed(control));
      const controlId = feed.listed(control).requestId;
      feed.close();
      await page.goto('about:blank');
      const oldPid = alpha.child.pid;
      await alpha.stop();
      await alpha.start();
      assert(oldPid !== alpha.child.pid, 'new server');
      feed = watch(alpha);
      await waitFor('positive control restored', () => feed.listed(control)?.requestId === controlId);
      assert(!feed.listed(child) && !feed.listed(mate), 'neither archived request returned');
      await startFromRunList(page);
      await page.getByTestId('mobile-run-row-agent:' + control).locator(mark).waitFor();
      return { results, oldPid, newPid: alpha.child.pid, controlId, archivedRestored: false };
    } finally { feed.close(); }
  });
}
