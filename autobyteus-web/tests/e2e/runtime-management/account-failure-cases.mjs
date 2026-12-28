// test-catalog-run: (none)
// #498: one run, real Settings switches, synthetic accounts with the same
// email but different Codex workspaces. Reopen from history after every switch.
// #959: the run that stopped at the usage limit, and later the working run, continue by themselves on the new account;
// the composer then stays in that conversation, and an idle run is not continued.
import fs from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { ownerSocketUrl } from '../fixtures/probe-node-access.mjs';

export async function accountFailureCase({ page, node, fakes, frontendUrl, gql, accounts, prompt, complete, open, waitFor, assert, shot }) {
  const kind = 'codex_app_server';
  const email = 'codex-pair@example.invalid';
  const name = 'Parcel tracker';
  const list = accounts(kind);
  const own = list.getByTestId('account-default');
  const added = list.locator('li').filter({ hasText: 'Studio' });
  await fakes.set('codex-workspaces', 'pair');
  await fakes.set('codex-track-accounts', 'yes');
  await fakes.set('codex-turn', 'holdLimit');
  await open();
  await waitFor('first workspace', async () => (await own.innerText()).includes(email));
  await list.getByTestId('account-add').click();
  await prompt(kind);
  await complete(kind);
  await added.getByTestId('account-switch').click();
  await waitFor('Studio in use', async () => (await added.getAttribute('data-active')) === 'true');
  await shot('ARP-card-accounts');
  const agent = (await gql(node, 'mutation($i:CreateAgentDefinitionInput!){createAgentDefinition(input:$i){id}}',
    { i: { name, role: 'assistant', description: 'Parcel fixture', instructions: 'Help.', toolNames: [] } })).createAgentDefinition;
  const created = (await gql(node, 'mutation($i:CreateAgentRunInput!){createAgentRun(input:$i){success message runId}}',
    { i: { agentDefinitionId: agent.id, workspaceRootPath: path.join(node.dataRoot, 'workspace'),
      llmModelIdentifier: 'gpt-5.6-luna', autoExecuteTools: true, runtimeKind: kind } })).createAgentRun;
  assert(created.success, created.message);
  const runId = created.runId;
  const socket = new WebSocket(ownerSocketUrl(node.url.replace('http', 'ws') + '/ws/agent/' + runId));
  const frames = [];
  socket.onmessage = event => frames.push(JSON.parse(String(event.data)));
  const cards = page.getByTestId('turn-failure-card');
  const reset = index => cards.nth(index).getByTestId('turn-failure-reset');
  const read = async () => (await fs.readFile(path.join(fakes.stateDir, 'turns.jsonl'), 'utf8')).trim().split('\n').map(line => JSON.parse(line));
  const accountChangeRows = () => page.getByTestId('system-task-notification-label').filter({ hasText: 'Account change' });
  const NOTICE = '[Platform notice — account change]';
  const select = async () => {
    await page.goto(frontendUrl + '/workspace', { waitUntil: 'domcontentloaded' });
    const workspace = page.locator('[data-test="workspace-row"]', { hasText: /^\s*workspace\s*$/ }).first();
    await workspace.waitFor({ timeout: 60000 });
    if (await workspace.getAttribute('aria-expanded') !== 'true') await workspace.locator('button').first().click();
    const row = page.locator('[data-test="workspace-agent-row"]', { hasText: name }).first();
    if (await row.getAttribute('aria-expanded') !== 'true') await row.click();
    await page.locator(`[data-test="workspace-agent-run-row"][data-run-id="${runId}"]`).first().click();
    await cards.first().waitFor();
  };
  try {
    await waitFor('connected', () => frames.some(frame => frame.type === 'CONNECTED'));
    const message = randomUUID();
    await fakes.set('release-limit', 'complete');
    socket.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: { message_id: message, dedupe_key: 'agent_run_input:probe:' + message,
      context_file_paths: [], image_urls: [], agent_run_id: runId, content: 'Find my parcel' } }));
    await waitFor('Studio limit', () => frames.some(frame => frame.type === 'TURN_FAILED'));
    await select();
    await waitFor('Studio reset', async () => (await reset(0).innerText()).includes(email + ' · Studio · Resets at'));
    await shot('ARP-card-active');
    await open();
    await fakes.set('release-limit', 'complete'); // the platform's own turn on Personal reaches the limit too
    await own.getByTestId('account-switch').click();
    await waitFor('Personal active', async () => (await own.getAttribute('data-active')) === 'true');
    await waitFor('the platform continues the run that stopped at the limit', async () => (await read()).length === 2);
    await select();
    await waitFor('new account reset', async () => (await reset(1).innerText()).includes(email + ' · Personal · Resets at'));
    assert(await reset(0).innerText() === email + ' · Studio', 'old account shows only its name');
    const turns = await read();
    assert(turns.length === 2 && turns[0].account !== 'default' && turns[1].account === 'default'
      && turns[1].threadId !== turns[0].threadId && turns[1].text.includes('runtime hand-over')
      && turns[1].text.includes(NOTICE) && turns[1].text.includes('Your previous turn did not finish'),
      'the platform goes on in a new conversation of Personal, told to read the work journal');
    await waitFor('the notice row', async () => await accountChangeRows().count() === 1);
    assert(!await cards.first().getByTestId('turn-failure-continue').count(), 'nothing left to continue on the first card');
    await shot('ARP-card-continued');

    await fakes.set('codex-turn', 'inProgress');
    const write = async (words, count) => {
      await page.locator('main textarea:visible').last().fill(words);
      await page.keyboard.press('Enter');
      await waitFor(words + ' reaches Codex', async () => (await read()).length === count);
      return (await read()).at(-1);
    };
    const working = await write('Watch my parcel', 3);
    assert(working.threadId === turns[1].threadId && !working.text.includes('runtime hand-over'), 'same account, same conversation');
    await fakes.set('codex-turn', 'complete');
    await open();
    await added.getByTestId('account-switch').click();
    const note = list.getByTestId('account-note');
    await waitFor('the page says stopped agents continue', async () => /continue by themselves\./.test(await note.innerText()));
    await shot('ARP-card-switched-while-working');
    await waitFor('the platform continues the working agent', async () => (await read()).length === 4);
    const continued = (await read()).at(-1);
    assert(continued.account !== 'default' && continued.threadId !== working.threadId && continued.text.includes('runtime hand-over')
      && continued.text.includes(NOTICE) && continued.text.includes('Your previous turn did not finish'),
      'the platform goes on in a new conversation of Studio, told to read the work journal', continued);
    await select();
    const lines = page.getByText(/account changed, so a new session continues/i);
    await waitFor('a second line for the second change', async () => await lines.count() === 2);
    await waitFor('a second notice row', async () => await accountChangeRows().count() === 2);
    const next = await write('Where is it now?', 5);
    assert(next.account !== 'default' && next.threadId === continued.threadId && !next.text.includes('runtime hand-over'),
      'the composer stays in that conversation: the hand-over was delivered once', next);
    for (const words of ['Find my parcel', 'Watch my parcel', 'Where is it now?']) assert(await page.getByText(words, { exact: true }).count(), 'the chat keeps: ' + words);
    await shot('ARP-card-composer-continued');
    await open();
    await own.getByTestId('account-switch').click();
    await waitFor('Personal active again', async () => (await own.getAttribute('data-active')) === 'true');
    await waitFor('the note of the last switch', async () => /continue by themselves\./.test(await note.innerText()));
    await new Promise(resolve => setTimeout(resolve, 3000));
    assert((await read()).length === 5, 'an idle agent is not continued', await read());
    await open();
    await added.getByTestId('account-remove').click();
    await list.getByTestId('account-remove-yes').click();
    await added.waitFor({ state: 'detached' });
    await select();
    await waitFor('one account: reset alone', async () => (await reset(1).innerText()).startsWith('Resets at'));
    assert(!await reset(0).count(), 'no identity or reset for the removed account');
    await shot('ARP-card-removed');
  } finally {
    socket.close();
    await gql(node, 'mutation($id:String!){terminateAgentRun(agentRunId:$id){success}}', { id: runId });
  }
}
