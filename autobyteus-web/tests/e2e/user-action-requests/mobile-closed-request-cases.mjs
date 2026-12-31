// pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1047-1,MSP-1047-2,MSP-1047-3,MSP-1047-4,MSP-1047-5,MSP-1047-6 --output-dir=<fresh>
// MSP-1047-1 AC-001–005,014  Send the two suggestions, skip the middle question. Inspect both clients, tap from
//   higher up in the phone chat, Back, another tool, reload on details and Back.
// MSP-1047-2 AC-001,007,008,010  Follow a link on each device. The phone explains a loopback address. Review
//   two links and a real file. Read the description both before and after sending.
// MSP-1047-3 AC-002,003,014  Change a pick and back; a chat message includes only touched answers (or none).
// MSP-1047-4 AC-010,011,014  Clear a suggestion and type. Another agent's message causes a new request.
//   Only typed words survive in the composer. The second call reports replacement. Answer on the desktop.
// MSP-1047-5 AC-001,002,014  Chinese on both clients. Change a choice and a suggested text; desktop Send.
// MSP-1047-6 AC-012  Add and remove the tool in both editors. Check actual MCP exposure and use in new chats.
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { requestSteps } from './mobile-request-cases.mjs';
import { storedWindowEntries } from '../helpers/history-entries.mjs';
import { attachToBrowserContext } from '../fixtures/probe-node-access.mjs';

const questions = { action: 'answer_questions', questions: [
  { text: 'Which day?', choices: ['Friday', 'Sunday'], recommended: 'Sunday' },
  { text: 'Note?', optional: true },
  { text: 'Heading?', recommended: 'Spring market' },
] };
const answer = client => client.getByTestId('user-request-answer').last();
const words = async loc => (await loc.innerText()).replace(/\s+/g, ' ').trim();
const locale = 'autobyteus.localization.preference-mode';

export async function runClosedRequestCases(options) {
  const { runCase, page, stack, alpha, browser, desktopRunsView, composerSend, waitFor, assert, shot } = options;
  const { create, open, received, card, closed, send, marker, ask } = requestSteps(options);
  const ready = client => card(client).locator('form:not([inert])').waitFor();
  const heading = client => card(client).getByRole('textbox', { name: 'Heading?' });
  const conversation = page.getByTestId('mobile-run-conversation');
  const detail = page.getByTestId('mobile-activity-detail');
  const back = async () => {
    await page.goBack();
    await detail.waitFor({ state: 'hidden' });
    await conversation.waitFor();
  };
  const both = async (id, check) => {
    await open(id);
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    try {
      await attachToBrowserContext(context);
      const desktop = await context.newPage();
      await desktop.goto(stack.frontendUrl, { waitUntil: 'domcontentloaded', timeout: 240_000 });
      await desktopRunsView(desktop);
      await desktop.locator('button[data-run-id="' + id + '"]').click();
      await Promise.all([page, desktop].map(ready));
      return await check(desktop);
    } finally { await context.close(); }
  };
  const suggested = async (client, label) => {
    const sunday = card(client).getByRole('radio', { name: /Sunday/ });
    assert(await sunday.getAttribute('aria-checked') === 'true' && (await words(sunday)).includes(label), 'marked pick');
    assert(await heading(client).inputValue() === 'Spring market', 'suggested text');
  };
  const checkBubble = async (client, expected) => {
    await closed(client).last().waitFor();
    await answer(client).waitFor();
    const text = await words(answer(client));
    assert(text === expected, 'numbered answers only', { text, expected });
    return text;
  };

  await runCase('MSP-1047-1', async () => {
    const id = await create(questions);
    return both(id, async desktop => {
      for (const client of [page, desktop]) await suggested(client, '(recommended)');
      await send(page);
      const input = await received(alpha, id, marker + '\n> Which day?\nSunday\n\n> Note?\n(no answer)\n\n> Heading?\nSpring market');
      const summary = '1. Which day? 2. Note? 3. Heading?';
      const visible = [];
      for (const client of [page, desktop]) {
        visible.push(await checkBubble(client, '1. Sunday 2. No answer 3. Spring market'));
        assert((await words(closed(client))).includes(summary), 'ordered questions');
        await shot(client, 'MSP-1047-1-' + (client === page ? 'phone' : 'desktop'));
      }
      await closed(desktop).click();
      await desktop.getByTestId('asked-request').getByText('Friday', { exact: true }).waitFor();
      await stack.agentSay(id, 'AGENT_TOOL_STEPS');
      await conversation.getByText('AGENT_TOOL_STEPS_DONE', { exact: true }).waitFor();
      const request = closed(page);
      await request.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const y = async () => Math.round((await request.boundingBox()).y);
      const before = await y();
      await request.tap();
      const asked = detail.getByTestId('asked-request');
      await asked.waitFor();
      const text = await words(asked);
      for (const item of ['Which day?', 'Friday', 'Sunday', 'Note?', 'Heading?', 'Spring market']) {
        assert(text.includes(item), 'full questions and choices', text);
      }
      await shot(page, 'MSP-1047-1-details');
      await back();
      await waitFor('same reader position', async () => Math.abs(await y() - before) <= 3);
      const after = await y();
      const other = conversation.locator('[role="button"]').filter({ hasText: 'get_project_task' }).first();
      await other.tap();
      await detail.getByTestId('mobile-activity-detail-arguments-text').filter({ hasText: 'autobyteus-609' }).waitFor();
      await back();
      await request.tap();
      await asked.waitFor();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await asked.waitFor();
      await back();
      await request.waitFor();
      return { input, visible, summary, before, after, text, otherTool: true, reloadBack: true };
    });
  });

  await runCase('MSP-1047-2', async () => {
    const link = 'https://preview.example.test/launch';
    const local = 'http://localhost:3000';
    const description = 'Does the button fit?';
    const id = await create({ action: 'review', links: [link, local], reference_files: [path.join(stack.workspace, 'README.md')], description });
    return both(id, async desktop => {
      for (const client of [page, desktop]) {
        const ctx = client.context();
        const serve = route => route.fulfill({ contentType: 'text/html', body: '<button>Join the market</button>' });
        await card(client).getByText(description, { exact: true }).waitFor();
        if (client === page) {
          await card(client).getByText(/This address opens only on/).waitFor();
          assert(!await card(client).locator('a[href="' + local + '"]').count(), 'no loopback link on phone');
        }
        // Desktop opens the node's own loopback. Intercept both destinations, including the first tab request.
        for (const address of client === page ? [link] : [link, local]) {
          const url = new URL(address).href;
          await ctx.route(url, serve);
          try {
            const tab = ctx.waitForEvent('page', { timeout: 15_000 });
            const [preview] = await Promise.all([tab, card(client).getByRole('link', { name: 'Open ' + address }).click()]);
            await preview.getByText('Join the market').waitFor();
            assert(preview.url() === url && await preview.evaluate(() => !window.opener), 'exact link in independent tab');
            await preview.close();
            await client.bringToFront();
          } finally { await ctx.unroute(url, serve); }
        }
      }
      await card(page).getByRole('button', { name: 'Open README.md' }).tap();
      await page.getByTestId('mobile-file-viewer').getByText(/launch workspace/).first().waitFor();
      await page.goBack();
      await ready(page);
      await shot(page, 'MSP-1047-2-form');
      await send(page);
      const input = await received(alpha, id, marker + '\n> Review 2 links and 1 file\nLooks good');
      for (const client of [page, desktop]) {
        await checkBubble(client, 'Looks good');
        assert((await words(closed(client))).includes('preview.example.test/launch, localhost:3000, README.md'), 'summary');
        await closed(client).click();
        await client.getByTestId('asked-request').getByText(description, { exact: true }).waitFor();
      }
      await back();
      return { input, opened: link, phoneOnlyNotice: local, desktopOpened: local, description };
    });
  });

  await runCase('MSP-1047-3', async () => {
    const inputs = [];
    for (const changed of [true, false]) {
      const id = await create(questions);
      await open(id);
      await ready(page);
      if (changed) {
        for (const name of [/Friday/, /Sunday/]) await card(page).getByRole('radio', { name }).tap();
        await heading(page).fill('Local fair');
      }
      const chat = 'Choose the rest.';
      await composerSend(page, chat);
      const suffix = '\n\n' + marker + '\n> Which day?\nSunday\n\n> Note?\n(no answer)\n\n> Heading?\nLocal fair';
      inputs.push(await received(alpha, id, chat + (changed ? suffix : '')));
      const bubble = await words(conversation.locator('.conv-turn-user .conv-body').last());
      assert(bubble.endsWith(changed ? '1. Sunday 3. Local fair ' + chat : chat) &&
        !/Which day|Heading|Spring market|No answer/.test(bubble), 'own words only', bubble);
      if (!changed) assert(!await answer(page).count(), 'no untouched suggestions');
    }
    return { inputs };
  });

  await runCase('MSP-1047-4', async () => {
    const id = await create(questions);
    return both(id, async desktop => {
      const field = heading(page);
      await field.tap();
      const clear = card(page).getByRole('button', { name: 'Clear', exact: true });
      const accessibility = await card(page).ariaSnapshot();
      await clear.tap();
      assert(await field.evaluate(el => document.activeElement === el && !el.value), 'clear and keep focus');
      const typed = 'Street market';
      await field.pressSequentially(typed);
      const next = { action: 'other', action_name: 'Check the room', description: 'Check the lights too.' };
      await stack.agentCall(stack.plain[1], 'send_message_to', { target_agent_run_id: id, content: ask(next) });
      for (const client of [page, desktop]) {
        await card(client).getByText(next.description).waitFor();
        await ready(client);
        assert(await card(client).count() === 1 && await closed(client).count() === 1, 'one form, one closed');
      }
      const moved = await conversation.locator('textarea').last().inputValue();
      assert(moved === typed, 'only own text carried over', moved);
      const calls = (await storedWindowEntries(alpha.gql, id)).filter(e => e.toolName === 'request_user_action');
      const replaced = calls.map(e => JSON.stringify(e.toolResult).includes('This replaced your earlier request'));
      assert(JSON.stringify(replaced) === '[false,true]', 'only second call replaced another', replaced);
      await shot(page, 'MSP-1047-4-carried');
      await send(desktop);
      const input = await received(alpha, id, marker + '\n> Check the room\nDone');
      await checkBubble(page, 'Done');
      await closed(page).last().tap();
      await detail.getByTestId('asked-request').getByText(next.description).waitFor();
      await back();
      return { moved, replaced, input, accessibility };
    });
  });

  await runCase('MSP-1047-5', async () => {
    const id = await create(questions);
    return both(id, async desktop => {
      const old = await page.evaluate(key => localStorage.getItem(key), locale);
      try {
        for (const client of [page, desktop]) {
          await client.evaluate(key => localStorage.setItem(key, 'zh-CN'), locale);
          await client.reload({ waitUntil: 'domcontentloaded' });
          await ready(client);
          await suggested(client, '(推荐)');
        }
        await card(desktop).getByRole('radio', { name: 'Friday' }).click();
        await heading(desktop).fill('集市');
        await shot(desktop, 'MSP-1047-5-edited');
        await send(desktop);
        const input = await received(alpha, id, marker + '\n> Which day?\nFriday\n\n> Note?\n(no answer)\n\n> Heading?\n集市');
        const displayed = await words(answer(page));
        assert(/^1\. Friday 2\. .+ 3\. 集市$/.test(displayed), 'translated empty answer', displayed);
        return { input, displayed };
      } finally {
        await page.evaluate(([key, value]) => value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value), [locale, old]);
      }
    });
  });

  await runCase('MSP-1047-6', async () => {
    const { runConfig } = stack;
    const tool = 'request_user_action';
    const { createAgentDefinition: agent } = await alpha.gql(
      'mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
      { i: { name: 'Schedule Editor', role: 'assistant', description: 'Arrange dates.', instructions: 'Draft a schedule.', toolNames: [] } });
    const nodes = [{ memberName: 'lead', ref: agent.id, refScope: 'SHARED' },
      { memberName: 'mate', ref: stack.ids.checker, refScope: 'SHARED' }];
    const { createAgentTeamDefinition: crew } = await alpha.gql(
      'mutation($i:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$i){id}}',
      { i: { name: 'Schedule Team', description: 'Plan an event.', instructions: 'Work together.', coordinatorMemberName: 'lead', nodes } });
    const freshChat = async team => {
      if (!team) {
        const { createAgentRun: run } = await alpha.gql(
          'mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
          { i: { ...runConfig, agentDefinitionId: agent.id } });
        assert(run.success, run.message);
        return { send: text => stack.agentSay(run.runId, text), entries: () => storedWindowEntries(alpha.gql, run.runId) };
      }
      const { createAgentTeamRun: run } = await alpha.gql(
        'mutation($i:CreateAgentTeamRunInput!){createAgentTeamRun(input:$i){success message teamRunId}}',
        { i: { teamDefinitionId: crew.id, teamConfigs: [{ teamAddress: '/', ...runConfig }],
          memberConfigs: nodes.map(n => ({ memberAddress: '/' + n.memberName, agentDefinitionId: n.ref, ...runConfig })) } });
      assert(run.success, run.message);
      const { getTeamRunResumeConfig: config } = await alpha.gql(
        'query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: run.teamRunId });
      const lead = config.executionTree.root_team.members.find(m => m.address === '/lead').agent_run_id;
      return {
        send: content => options.sendOver(stack.wsUrl('agent-team/' + run.teamRunId), { agent_run_id: lead, content,
          message_id: randomUUID(), dedupe_key: 'team_member_input:probe:' + randomUUID(), context_file_paths: [], image_urls: [] }),
        entries: () => storedWindowEntries(alpha.gql, lead, { kind: 'agent_team', runId: run.teamRunId }),
      };
    };
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: 'en-US' });
    const chats = [];
    try {
      await attachToBrowserContext(context);
      const editor = await context.newPage();
      for (const team of [false, true]) for (const add of [true, false]) {
        const route = team ? '/agent-teams?view=team-edit&id=' + crew.id : '/agents?view=edit&id=' + agent.id;
        await editor.goto(stack.frontendUrl + route, { waitUntil: 'domcontentloaded' });
        const group = editor.locator('details').filter({ has: editor.getByText(tool, { exact: true }) });
        await group.locator('summary').click({ timeout: 60_000 });
        const row = group.locator('li').filter({ hasText: tool });
        await row.getByText(add ? 'Add' : 'Remove', { exact: true }).click();
        await row.getByText(add ? 'Remove' : 'Add', { exact: true }).waitFor();
        await shot(editor, 'MSP-1047-6-' + (team ? 'team' : 'agent') + (add ? '-on' : '-off'));
        await editor.locator('button[type="submit"]').last().click();
        await editor.locator('button[type="submit"]').last().waitFor({ state: 'hidden' });
        const chat = await freshChat(team);
        await chat.send('LIST_TOOLS');
        let reply;
        await waitFor('actual list in the new chat', async () => (reply = (await chat.entries()).find(e => e.content?.startsWith('TOOLS:'))));
        const offered = JSON.parse(reply.content.slice(6)).map(t => t.name);
        assert(offered.length && offered.filter(name => name === tool).length === Number(add), 'tool only when selected', { team, add, offered });
        if (add) {
          await chat.send(ask(questions));
          await waitFor('can ask', async () => (await chat.entries()).some(e => e.toolName === tool && e.toolStatus === 'success'));
          await chat.send('Cancel the event.');
        }
        chats.push({ editor: team ? 'team' : 'agent', add, listed: offered.includes(tool), asked: add });
      }
      return { chats };
    } finally { await context.close(); }
  });
}
