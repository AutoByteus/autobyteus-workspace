// test-catalog-run: (none)
// #498: one run, two real Settings switches, synthetic accounts with the same
// email but different Codex workspaces. Reopen from history after every switch.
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
    await own.getByTestId('account-switch').click();
    await waitFor('Personal active', async () => (await own.getAttribute('data-active')) === 'true');
    await select();
    await waitFor('old account name', async () => await reset(0).isVisible());
    assert(await reset(0).innerText() === email + ' · Studio', 'old account shows only its name');
    await shot('ARP-card-switched');
    await fakes.set('release-limit', 'complete');
    await cards.first().getByTestId('turn-failure-continue').click();
    await waitFor('new account reset', async () => (await reset(1).innerText()).includes(email + ' · Personal · Resets at'));
    const turns = (await fs.readFile(path.join(fakes.stateDir, 'turns.jsonl'), 'utf8')).trim().split('\n').map(line => JSON.parse(line));
    assert(turns.length === 2 && turns[0].account !== 'default' && turns[1].account === 'default'
      && turns[1].threadId !== turns[0].threadId && turns[1].text.includes('runtime hand-over'),
      'Continue must go on in a new conversation of Personal, told to read the work journal');
    await shot('ARP-card-continued');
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
