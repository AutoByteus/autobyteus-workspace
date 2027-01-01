// autobyteus-1016. After building the server and production phone bundle:
// pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1016-1,MSP-1016-2,MSP-1016-3,MSP-1016-4,MSP-1016-5,MSP-1016-6,MSP-1016-7,MSP-1016-8,MSP-1016-9,MSP-1016-10,MSP-1016-11 --output-dir=<fresh>
// Real paired phone session, nodes and tools. Only the model/CLI is scripted. Run before the
// shared phone is revoked, after the cases that need specific counts in the shared history.
//
//   MSP-1016-1 AC-001, AC-004, AC-009, AC-010, AC-015  Restart with questions open. Check required fields, send
//              text and multiple choices from the phone, skip an optional answer and see the desktop card close.
//   MSP-1016-2 AC-003, AC-004  Open both files in the phone viewer, keep the draft on Back, request edits or approve.
//   MSP-1016-3 AC-005, AC-007  A new request replaces the first. Send a partial answer with a chat message as one input.
//   MSP-1016-4 AC-016  Answer a peer's delegated agent first via the form, then via chat. Check both messages on beta.
//   MSP-1016-5 AC-002, AC-004  Show and Done run on the computers996 stack in `../phone/mobile-computers-996-cases.mjs`.
//   MSP-1016-6 AC-008  Follow the hand to a card older than the loaded chat. Scrolling during an earlier page load
//              keeps the reader's place; jumping to the latest messages keeps the card.
//   MSP-1016-7 AC-006  Keep answers across chat switches and a lost send. Check the notice and retry successfully.
//   MSP-1016-8 AC-017  Send while the agent works. The phone clears at once; the desktop waits until the agent reads it.
//   MSP-1016-9 AC-008, AC-018  Follow folded hands to a delegated agent and a Team member. Check get_agent_status
//              names only those waiting and clears their requests after the answers.
//   MSP-1016-10 AC-008, AC-009  Find older waiting runs beyond the list limit. Stop keeps the form; desktop Delete
//               and Archive remove the rows and close the paired phone's open form without a reload.
//   MSP-1016-11 AC-008, AC-009  Follow a nested Team request, remove its delegating member, then close a separate
//               delegated agent's Task. Check that the open forms and marks disappear.
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { storedWindow, storedWindowEntries } from '../helpers/history-entries.mjs';
import { attachToBrowserContext } from '../fixtures/probe-node-access.mjs';

const questions = {
  action: 'answer_questions',
  questions: [{ text: 'Which day?', choices: ['Monday', 'Tuesday'] }, { text: 'Where?' }],
};
const marker = '[Answers to your request_user_action]';
const card = page => page.getByTestId('user-request-card');
const closed = page => page.locator('[data-user-action-request] [role="button"]:has([data-test="tool-context-summary"])');
const send = page => card(page).getByTestId('user-request-send').click();
const ask = (...steps) => 'ASK_USER_STEPS:' + JSON.stringify(steps);
const mark = '[data-test="waiting-mark"]';

export function requestSteps({ stack, alpha, assert, waitFor, page, openRow, startFromRunList }) {
  const launch = async () => {
    const { createAgentRun: made } = await alpha.gql(
      'mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
      { i: { ...stack.runConfig, agentDefinitionId: stack.ids.helper } },
    );
    assert(made.success, made.message);
    return made.runId;
  };
  const create = async (...steps) => {
    const id = await launch();
    await stack.agentSay(id, ask(...steps));
    await waitFor('request in the agent history', async () => {
      const entries = await storedWindowEntries(alpha.gql, id);
      return entries.filter(e => e.toolName === 'request_user_action' && e.toolStatus === 'success').length === steps.length
        && entries.at(-1)?.content === 'Waiting for your input.';
    });
    return id;
  };
  const open = async runId => {
    await startFromRunList(page);
    const row = page.getByTestId('mobile-run-row-agent:' + runId);
    await row.locator(mark).waitFor();
    assert((await row.locator(mark).textContent()).trim() === 'Needs you', 'accessible mark');
    await openRow(page, 'agent:' + runId);
    await card(page).waitFor();
  };
  // Read the recipient, not the outgoing bubble. 'OK' is the CLI's next turn, after reading the message.
  const received = async (node, id, expected) => {
    await waitFor('one user message and the agent response', async () => {
      const entries = await storedWindowEntries(node.gql, id);
      return entries.filter(e => e.role === 'user' && e.content === expected).length === 1
        && entries.at(-2)?.content === expected && entries.at(-1)?.role === 'assistant' && entries.at(-1).content === 'OK';
    });
    await card(page).waitFor({ state: 'detached' });
    await closed(page).last().waitFor();
    assert(await closed(page).last().isEnabled(), 'closed request opens like any tool card');
    return expected;
  };

  return { launch, create, open, received, card, closed, send, marker, ask };
}

export async function runRequestCases(options) {
  const { runCase, page, stack, alpha, beta, browser, desktopRunsView, sendOver,
    startFromRunList, openRow, composerSend, waitFor, assert, shot, rowsOf, toList, phoneWire, showOlder, childRow, ensureUnfolded } = options;
  const { launch, create, open, received } = requestSteps(options);
  await runCase('MSP-1016-2', async () => {
    const files = ['README.md', 'docs/guide.md'].map(name => path.join(stack.workspace, name));
    const review = { action: 'review', reference_files: files };
    const id = await create(review);
    await open(id);
    const viewed = [];
    for (const [file, text] of [['README.md', 'launch workspace'], ['guide.md', 'GUIDE-TEXT-7731']]) {
      await card(page).getByRole('button', { name: 'Open ' + file, exact: true }).tap();
      const viewer = page.getByTestId('mobile-file-viewer');
      await waitFor('real viewer: ' + file, async () => (await viewer.innerText({ timeout: 500 })).includes(text));
      viewed.push(text);
      await shot(page, 'MSP-1016-2-' + file);
      await page.goBack();
      await viewer.waitFor({ state: 'hidden' });
      await card(page).waitFor();
    }
    const change = card(page).getByTestId('user-request-change');
    await change.tap();
    await card(page).locator('textarea').fill('Shorten the guide.');
    await change.tap();
    await change.tap();
    assert(await card(page).locator('textarea').inputValue() === 'Shorten the guide.', 'kept on Back');
    await send(page);
    const edits = await received(alpha, id, marker + '\n> Review 2 files\nShorten the guide.');
    const next = await create(review);
    await open(next);
    await send(page);
    const approved = await received(alpha, next, marker + '\n> Review 2 files\nLooks good');
    return { viewed, edits, approved };
  });

  await runCase('MSP-1016-3', async () => {
    const id = await create({ action: 'other', action_name: 'Check the room' }, questions);
    await open(id);
    await closed(page).filter({ hasText: 'Check the room' }).waitFor();
    await card(page).getByRole('radio', { name: 'Monday' }).tap();
    await composerSend(page, 'You choose the place.');
    const input = await received(alpha, id, 'You choose the place.\n\n' + marker + '\n> Which day?\nMonday\n\n> Where?\n(no answer)');
    assert(await closed(page).count() === 2, 'both closed');
    return { input };
  });

  await runCase('MSP-1016-4', async () => {
    const id = stack.remoteAgentRun;
    // remoteOwnerUserMessage identifies the person to the agent on the other node.
    const fromOwner = 'From the owner of node "alpha-node":\n\n';
    const askPeer = async () => {
      await sendOver(beta.baseUrl.replace(/^http/, 'ws') + '/ws/agent/' + id, {
        message_id: randomUUID(), dedupe_key: 'agent_run_input:probe:' + randomUUID(),
        context_file_paths: [], image_urls: [], agent_run_id: id, content: ask(questions),
      });
      await card(page).waitFor();
      assert(await card(page).getByTestId('user-request-show').count() === 0, 'no local computer');
    };
    await startFromRunList(page);
    await showOlder(page);
    await openRow(page, 'agent:' + stack.ptm);
    await toList(page);
    const remote = (await rowsOf(page)).find(r => r.key.endsWith(id));
    assert(remote, 'peer run under delegator');
    await openRow(page, remote.key);
    await askPeer();
    await card(page).getByRole('radio', { name: 'Tuesday' }).tap();
    await card(page).locator('textarea').fill('Library');
    await card(page).evaluate(el => Promise.all(el.getAnimations({ subtree: true }).filter(a => a instanceof CSSTransition).map(a => a.finished.catch(() => {}))));
    await shot(page, 'MSP-1016-4-peer');
    await send(page);
    const answer = await received(beta, id, fromOwner + marker + '\n> Which day?\nTuesday\n\n> Where?\nLibrary');
    await askPeer();
    await composerSend(page, 'Postpone the meeting.');
    const message = await received(beta, id, fromOwner + 'Postpone the meeting.');
    return { answer, message };
  });

  // D-14. No further user message: the agent works on for other agents while waiting.
  await runCase('MSP-1016-6', async () => {
    const id = await create(questions);
    await stack.agentSay(stack.plain[1], 'CALL_TOOLS:' + JSON.stringify(Array.from({ length: 60 }, (_, i) => ({
      name: 'send_message_to', arguments: { target_agent_run_id: id, content: 'Update ' + i + ': AGENT_TOOL_STEPS' },
      delayMs: i * 240,
    }))));
    let window;
    await waitFor('request outside latest window', async () => {
      window = await storedWindow(alpha.gql, id);
      return window.earlier && !window.entries.some(e => e.toolName === 'request_user_action')
        && window.entries.some(e => e.content?.includes('Update 59:'))
        && window.entries.at(-1)?.content === 'AGENT_TOOL_STEPS_DONE';
    }, 90_000);
    const openDesktop = async reading => {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
      try {
        await attachToBrowserContext(context);
        const desktop = await context.newPage();
        await desktop.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
        await desktopRunsView(desktop);
        let pages = 0;
        await desktop.route('**/graphql', async route => {
          const body = route.request().method() === 'POST' && route.request().postDataJSON();
          if (body?.operationName === 'AgentRunHistoryPage' && body.variables.before && body.variables.agentRunId === id) {
            pages++;
            if (reading && pages === 1) await new Promise(resolve => setTimeout(resolve, 3000));
          }
          await route.continue();
        });
        const row = desktop.locator('button[data-run-id="' + id + '"]');
        await row.locator(mark).waitFor();
        await row.click();
        const feed = desktop.getByTestId('agent-conversation-feed');
        const anchor = (key = null) => feed.evaluate((el, key) => {
          const top = el.getBoundingClientRect().top;
          const rows = [...el.querySelectorAll('[data-event-monitor-visual-key]')];
          const target = rows.find(row => key ? row.dataset.eventMonitorVisualKey === key : row.getBoundingClientRect().bottom > top + 50);
          return { key: target?.dataset.eventMonitorVisualKey, y: target?.getBoundingClientRect().top - top,
            gap: el.scrollHeight - el.scrollTop - el.clientHeight };
        }, key);
        let before;
        if (reading) {
          await waitFor('earlier page being read', () => pages === 1);
          await feed.hover();
          await desktop.mouse.wheel(0, -470);
          await waitFor('wheel moved', async () => (await anchor()).gap > 400);
          before = await anchor();
          assert(before.key && !await card(desktop).count(), 'reading during prepend', before);
          await shot(desktop, 'MSP-1016-6-reading');
        }
        await card(desktop).waitFor();
        await feed.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        const after = await anchor(before?.key);
        const offset = (await card(desktop).boundingBox()).y - (await feed.boundingBox()).y;
        await shot(desktop, reading ? 'MSP-1016-6-retained' : 'MSP-1016-6-landed');
        const result = { pages, before, after, offset };
        assert(pages > 0 && (reading ? Math.abs(after.y - before.y) <= 2 : Math.abs(offset) <= 2), 'position after prepend', result);
        await desktop.getByTestId('event-monitor-jump-to-latest').click();
        await waitFor('latest without losing card', async () => (await anchor()).gap <= 2 && await card(desktop).count() === 1);
        return result;
      } finally { await context.close(); }
    };
    return { latest: window.entries.length, landing: await openDesktop(false), retain: await openDesktop(true) };
  });

  await runCase('MSP-1016-7', async () => {
    const id = await create(questions);
    await open(id);
    const choice = card(page).getByRole('radio', { name: 'Tuesday' });
    const text = card(page).locator('textarea');
    const retained = async () => await choice.getAttribute('aria-checked') === 'true' && await text.inputValue() === 'Terrace';
    await choice.tap();
    await text.fill('Terrace');
    await toList(page);
    await showOlder(page);
    await openRow(page, 'agent:' + stack.plain[2]);
    await toList(page);
    await openRow(page, 'agent:' + id);
    assert(await retained(), 'draft after visiting another conversation');
    const expected = marker + '\n> Which day?\nTuesday\n\n> Where?\nTerrace';
    try {
      phoneWire.loseNextSend = true;
      await send(page);
      const notice = await card(page).getByTestId('user-request-failed').innerText();
      assert(notice.includes('Not sent') && await retained(), 'retryable, draft intact', { notice });
      assert(!(await storedWindowEntries(alpha.gql, id)).some(e => e.content === expected), 'not delivered');
      await shot(page, 'MSP-1016-7-not-sent');
      await send(page);
      return { notice, input: await received(alpha, id, expected) };
    } finally { phoneWire.reset(); }
  });

  await runCase('MSP-1016-8', async () => {
    const id = await create(questions);
    await open(id);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    try {
      await attachToBrowserContext(context);
      const desktop = await context.newPage();
      await desktop.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      await desktopRunsView(desktop);
      const row = desktop.locator('button[data-run-id="' + id + '"]');
      await row.click();
      await card(desktop).waitFor();
      // One more task, from the other client. This time the agent continues to work after asking.
      const label = 'Confirm the title';
      await stack.agentSay(id, 'KEEP_WORKING ' + ask({ action: 'other', action_name: label }));
      for (const client of [page, desktop]) await card(client).getByText(label, { exact: true }).waitFor();
      await send(page);
      await card(page).waitFor({ state: 'detached' });
      const expected = marker + '\n> ' + label + '\nDone';
      const waiting = await row.locator(mark).count() && await card(desktop).isVisible();
      const notRead = !(await storedWindowEntries(alpha.gql, id)).some(e => e.content === expected);
      assert(waiting && notRead, 'other device still waiting until read', { waiting, notRead });
      await shot(desktop, 'MSP-1016-8-queued');
      const input = await received(alpha, id, expected);
      await card(desktop).waitFor({ state: 'detached' });
      await row.locator(mark).waitFor({ state: 'detached' });
      await row.waitFor();
      return { waiting, notRead, input };
    } finally { await context.close(); }
  });

  await runCase('MSP-1016-9', async () => {
    const { ptm, writerRun, squadRun, reviewer } = stack;
    const root = 'agent:' + ptm;
    const writer = root + '/agent:' + writerRun;
    const team = root + '/team:' + squadRun;
    const row = key => page.getByTestId('mobile-run-row-' + key);
    const hand = (key, on) => row(key).locator(mark).waitFor({ state: on ? 'visible' : 'detached' });
    const check = async (args, label, asked) => {
      await stack.agentCall(ptm, 'get_agent_status', args);
      const reply = (await storedWindowEntries(alpha.gql, ptm)).at(-1)?.content;
      const status = JSON.parse(reply.slice('CALLED:'.length)).structuredContent;
      const agents = status.members ?? [status];
      const waiting = agents.filter(a => a.waiting_for_user);
      assert(agents.every(a => a.status) && waiting.length === (asked ? 1 : 0), 'status: ' + label);
      if (asked) assert(waiting[0].target_agent_run_id === (args.target_team_run_id ? reviewer : writerRun)
        && waiting[0].waiting_for_user.action_name === label, 'correct agent and request');
      return agents.map(a => ({ name: a.name, status: a.status, waiting: a.waiting_for_user }));
    };
    const action = action_name => ({ action: 'other', action_name });
    await stack.agentSay(writerRun, ask(action('Check headings')));
    await sendOver(stack.wsUrl('agent-team/' + squadRun), {
      message_id: randomUUID(), dedupe_key: 'team_member_input:probe:' + randomUUID(),
      context_file_paths: [], image_urls: [], agent_run_id: reviewer, content: ask(action('Test links')),
    });
    await startFromRunList(page);
    await showOlder(page);
    await ensureUnfolded(page, root);
    await hand(writer, true);
    await hand(root, false);
    await row(root).getByTestId('mobile-run-toggle').tap();
    await hand(root, true);
    await shot(page, 'MSP-1016-9-folded');
    await ensureUnfolded(page, root);
    await hand(root, false);
    await hand(team, true);
    await ensureUnfolded(page, team);
    await hand(team, false);
    const member = childRow(await rowsOf(page), team, 'reviewer', 2);
    assert(member, 'team member');
    await hand(member.key, true);
    await shot(page, 'MSP-1016-9-unfolded');
    const status = async asked => [
      await check({ target_agent_run_id: writerRun }, 'Check headings', asked),
      await check({ target_team_run_id: squadRun }, 'Test links', asked),
    ];
    const before = await status(true);
    for (const [key, name] of [[member.key, 'Test links'], [writer, 'Check headings']]) {
      await openRow(page, key);
      await card(page).getByText(name, { exact: true }).waitFor();
      await send(page);
      await card(page).waitFor({ state: 'detached' });
      await toList(page);
      await row(key).waitFor();
      await hand(key, false);
    }
    return { before, after: await status(false) };
  });

  await runCase('MSP-1016-10', async () => {
    const deleted = await create(questions);
    const archived = await create(questions);
    for (let n = 0; n < 6; n++) {
      const newer = await launch();
      await stack.agentSay(newer, 'Check chapter ' + n);
    }
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    const details = [];
    try {
      await attachToBrowserContext(context);
      const desktop = await context.newPage();
      await desktop.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      await desktopRunsView(desktop);
      await startFromRunList(page);
      for (const [action, id] of [['delete', deleted], ['archive', archived]]) {
        const row = desktop.locator('[data-test="run-list-row"][data-run-id="' + id + '"]');
        const mobile = page.getByTestId('mobile-run-row-agent:' + id);
        await row.locator(mark).waitFor();
        await mobile.locator(mark).waitFor();
        await row.locator('button[data-run-id]').click();
        await card(desktop).waitFor();
        await openRow(page, 'agent:' + id);
        await card(page).waitFor();
        await row.locator('[data-test="run-list-stop"]').click();
        await row.hover();
        const button = row.locator('[data-test="run-list-' + action + '"]');
        await button.waitFor();
        await row.locator(mark).waitFor();
        await card(page).waitFor();
        await shot(desktop, 'MSP-1016-10-' + action + '-before');
        await button.click();
        if (action === 'delete') await desktop.getByRole('dialog').getByRole('button', { name: /delete/i }).click();
        await row.waitFor({ state: 'detached' });
        await card(desktop).waitFor({ state: 'detached' });
        await shot(desktop, 'MSP-1016-10-' + action + '-after');
        const started = Date.now();
        const phoneClosed = await card(page).waitFor({ state: 'detached', timeout: 20_000 }).then(() => true, () => false);
        const elapsed = Date.now() - started;
        await shot(page, 'MSP-1016-10-' + action + '-phone');
        await toList(page);
        await mobile.waitFor({ state: 'detached', timeout: 20_000 });
        details.push({ action, phoneClosed, elapsed, bothRowsGone: true });
      }
      assert(details.every(d => d.phoneClosed), 'retired on both clients without reloading', details);
      return { details };
    } catch (error) {
      await shot(page, 'MSP-1016-10-last-phone');
      await shot(context.pages()[0], 'MSP-1016-10-last-desktop');
      throw error;
    } finally { await context.close(); }
  });

  await runCase('MSP-1016-11', async () => {
    const { ids, runConfig, ptm, writerRun, taskA } = stack;
    const node = (memberName, ref) => ({ memberName, ref, refScope: 'SHARED' });
    const nodes = [node('lead', ids.checker), node('mate', ids.writer)];
    const { createAgentTeamDefinition: definition } = await alpha.gql(
      'mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}',
      { i: { name: 'Proofreaders', description: 'Check the draft.', instructions: 'Work together.', coordinatorMemberName: 'lead', nodes } });
    const { createAgentTeamRun: team } = await alpha.gql(
      'mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}', { i: {
        teamDefinitionId: definition.id, teamConfigs: [{ teamAddress: '/', ...runConfig }],
        memberConfigs: nodes.map(n => ({ memberAddress: '/' + n.memberName, agentDefinitionId: n.ref, ...runConfig })),
      } });
    assert(team.success, team.message);
    const members = async id => (await alpha.gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}',
      { id })).getTeamRunResumeConfig.executionTree.root_team.members;
    const tell = async (id, name, content) => {
      const agent_run_id = (await members(id)).find(m => m.address === '/' + name).agent_run_id;
      await sendOver(stack.wsUrl('agent-team/' + id), { agent_run_id, content, message_id: randomUUID(),
        dedupe_key: 'team_member_input:probe:' + randomUUID(), context_file_paths: [], image_urls: [] });
      return agent_run_id;
    };
    const id = team.teamRunId;
    const mate = await tell(id, 'mate', 'CALL_TOOL:' + JSON.stringify({ name: 'delegate_task',
      arguments: { recipient_address: '/docs_review_team', description: 'Review the guide.' } }));
    let delegated;
    await waitFor('mate delegated to a Team', async () => {
      const entries = await storedWindowEntries(alpha.gql, mate, { kind: 'agent_team', runId: id });
      const reply = entries.find(e => e.content?.startsWith('CALLED:'));
      return reply && (delegated = JSON.parse(reply.content.slice(7)).structuredContent.target_team_run_id);
    });
    await tell(delegated, 'reviewer', ask(questions));
    const key = 'team:' + id;
    const row = k => page.getByTestId('mobile-run-row-' + k);
    const hand = (k, on) => row(k).locator(mark).waitFor({ state: on ? 'visible' : 'detached' });
    const child = async (k, name, depth) => {
      await ensureUnfolded(page, k);
      await hand(k, false);
      let entry;
      await waitFor('next row ' + name, async () => (entry = childRow(await rowsOf(page), k, name, depth)));
      if (entry.expanded === 'true') await row(entry.key).getByTestId('mobile-run-toggle').tap();
      await hand(entry.key, true);
      return entry.key;
    };
    await startFromRunList(page);
    await hand(key, true);
    const member = await child(key, 'mate', 1);
    const squad = await child(member, 'docs review team', 2);
    const last = await child(squad, 'reviewer', 3);
    await shot(page, 'MSP-1016-11-nested');
    await openRow(page, last);
    await card(page).waitFor();
    const revision = (await alpha.gql('{agentTeamDefinitions{id revision}}')).agentTeamDefinitions.find(d => d.id === definition.id).revision;
    await alpha.gql('mutation($i:UpdateAgentTeamDefinitionInput!){updateAgentTeamDefinition(input:$i){id}}',
      { i: { id: definition.id, expectedRevision: revision, coordinatorMemberName: 'lead', nodes: [nodes[0]], handoffs: [] } });
    await card(page).waitFor({ state: 'detached' });
    await toList(page);
    await row(member).waitFor({ state: 'detached' });
    await hand(key, false);

    await stack.agentSay(writerRun, ask(questions));
    await showOlder(page);
    await ensureUnfolded(page, 'agent:' + ptm);
    const writer = 'agent:' + ptm + '/agent:' + writerRun;
    await hand(writer, true);
    await openRow(page, writer);
    await card(page).waitFor();
    await stack.agentCall(ptm, 'update_task', { task_id: taskA.taskId, status: 'DONE' });
    await card(page).waitFor({ state: 'detached' });
    await toList(page);
    await row(writer).waitFor({ state: 'detached' });
    return { delegatedDepth: 3, formerMember: 'mate', taskClosed: true, requestGone: true };
  });

  await runCase('MSP-1016-1', async () => {
    const id = await create({ ...questions, questions: [...questions.questions,
      { text: 'Which snacks?', choices: ['Apples', 'Nuts', 'Bread'], multiple: true },
      { text: 'Note?', optional: true },
    ] });
    await open(id);
    const before = await card(page).evaluate(el => el.closest('[data-user-action-request]')?.dataset.userActionRequest);
    await page.goto('about:blank');
    const oldPid = alpha.child.pid;
    await alpha.stop();
    await alpha.start();
    assert(alpha.child.pid !== oldPid, 'new server process');
    await open(id);
    assert(before && before === await card(page).evaluate(el => el.closest('[data-user-action-request]')?.dataset.userActionRequest), 'same request restored');
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    try {
      await attachToBrowserContext(context);
      const desktop = await context.newPage();
      const errors = [];
      desktop.on('pageerror', e => errors.push(e.name));
      desktop.on('console', e => { if (e.type() === 'error') errors.push('console error'); });
      await desktop.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      await desktopRunsView(desktop);
      const row = desktop.locator('button[data-run-id="' + id + '"]');
      await row.locator(mark).waitFor();
      await row.click();
      await card(desktop).waitFor();
      await send(page);
      await waitFor('three required questions', async () => await card(page).getByTestId('user-request-missing').count() === 3);
      await card(page).getByRole('radio', { name: 'Monday' }).tap();
      await card(page).getByRole('textbox', { name: 'Where?' }).fill('Courtyard');
      for (const name of ['Bread', 'Apples']) await card(page).getByRole('checkbox', { name }).tap();
      await shot(page, 'MSP-1016-1-filled');
      await send(page);
      const input = await received(alpha, id, marker + '\n> Which day?\nMonday\n\n> Where?\nCourtyard\n\n> Which snacks?\nApples, Bread\n\n> Note?\n(no answer)');
      await closed(desktop).waitFor();
      await row.locator(mark).waitFor({ state: 'detached' });
      await row.waitFor();
      await shot(desktop, 'MSP-1016-1-closed');
      assert(!errors.length, 'no desktop browser errors', errors);
      return { before, oldPid, newPid: alpha.child.pid, input, desktopClosed: true, errors };
    } finally { await context.close(); }
  });
}
