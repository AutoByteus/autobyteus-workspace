// The compaction card on the phone (autobyteus-60 AC-007). A case of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run
// by `mobile-shell-probe.mjs` (`--cases=MSP-60-1` runs only this). No model: a node of its own (`kappa`, this worktree's
// built server) runs the Claude backend and SDK against the scripted Claude CLI
// (autobyteus-server-ts/tests/fixtures/claude-compaction/claude-scripted-turn-cli.mjs). A phone of the node's pairing
// (the production bundle, 390×844).
//   MSP-60-1  One turn compacted twice between its texts and tool calls.
//             (a) Both compactions succeed. The phone opens the running turn after the first one, watches the second
//             live and the turn end: each card is drawn between the output before and after it. Reopened after the turn,
//             it shows what the node keeps: the last card, above the output after it.
//             (b) Both compactions fail (the node keeps the whole turn). The phone opens the finished run: each card is
//             drawn between the output before and after it.
import fs from 'node:fs/promises';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { ownerSocketUrl } from '../fixtures/probe-node-access.mjs';

const PHONE_HOST = '192.168.77.82';
const SCRIPTED_CLI = path.resolve(path.dirname(fileURLToPath(import.meta.url)),
  '../../../../autobyteus-server-ts/tests/fixtures/claude-compaction/claude-scripted-turn-cli.mjs');

const TEXTS = ['Alpha, before any compaction.', 'Bravo, between the two.', 'Charlie, after both.', 'Delta, closing.'];
const TOOLS = ['echo alpha-one', 'echo bravo-two', 'echo charlie-three'];
const BLOCK = (n) => `agent[${TEXTS[n]} | ${TOOLS[n]}]`;
const LAST_BLOCK = `agent[${TEXTS[2]} | ${TOOLS[2]} | ${TEXTS[3]}]`;

export const runCompactionCardCases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, root, waitFor, assert, selected, shot, sendOver, openRow } = probe;
  if (selected && !selected.has('MSP-60-1')) return;
  const node = await serverAt('kappa', await freePort(), { CLAUDE_CODE_EXECUTABLE_PATH: SCRIPTED_CLI });
  const phoneOrigin = `http://${PHONE_HOST}:${node.port}`;
  const browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
  try {
    await runCase('MSP-60-1', async () => {
      const workspace = path.join(root, 'kappa', 'workspace');
      await fs.mkdir(workspace, { recursive: true });
      const agentDefinitionId = (await node.gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
        { input: { name: 'Compaction Writer', role: 'assistant', description: 'Compaction Writer (probe)', instructions: 'Run the job.', toolNames: [] } })).createAgentDefinition.id;
      const newRun = async () => {
        const created = (await node.gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: {
          agentDefinitionId, runtimeKind: 'claude_agent_sdk', llmModelIdentifier: 'claude-fake-sonnet', autoExecuteTools: true,
          workspaceRootPath: workspace, llmConfig: null } })).createAgentRun;
        assert(created.success, created.message);
        return created.runId;
      };
      /** Starts the run's turn; `end` ends both compactions, gates hold it where the phone looks. */
      const startTurn = async (runId, end, gated) => {
        const dir = path.join(root, 'kappa', 'turns', runId);
        await fs.mkdir(dir, { recursive: true });
        const gate = (name) => (gated ? [{ gate: name }] : []);
        const part = (n) => [{ text: TEXTS[n] }, { tool: TOOLS[n] }];
        await fs.writeFile(path.join(dir, 'script.json'), JSON.stringify({ gates: dir, steps: [
          ...part(0), { compacting: true }, end, ...part(1), ...gate('second'), { compacting: true }, ...gate('compacting'), end,
          ...part(2), ...gate('closing'), { text: TEXTS[3] }] }));
        await sendOver(`${node.baseUrl.replace(/^http/, 'ws')}/ws/agent/${runId}`, { agent_run_id: runId, message_id: randomUUID(),
          dedupe_key: `probe:${randomUUID()}`, content: `Run the long job. SCRIPT_FILE:${path.join(dir, 'script.json')}`, context_file_paths: [], image_urls: [] });
        return {
          reached: (name) => waitFor(`the runtime at ${name}`, () => existsSync(path.join(dir, `${name}.reached`)), 60_000),
          open: (name) => fs.writeFile(path.join(dir, name), ''),
        };
      };
      /** The frames a view that opens the run now is given: the node's connect snapshot. */
      const connectSnapshot = async (runId) => {
        const socket = new WebSocket(ownerSocketUrl(`${node.baseUrl.replace(/^http/, 'ws')}/ws/agent/${runId}`));
        let frames = null;
        socket.onmessage = (event) => { const message = JSON.parse(String(event.data)); if (message.type === 'AGENT_STREAM_SNAPSHOT') frames = message.payload.frames; };
        try {
          await waitFor('the connect snapshot', () => frames !== null, 10_000);
          return frames;
        } finally { socket.close(); }
      };
      /**
       * Waits until the node serves the run's finished turn from storage, which is what a reopen then shows: the turn's
       * closing text is in the connect snapshot and no frame there is a live (numbered) one. The history query cannot
       * tell this: it closes every stored turn with TURN_COMPLETED, also one that is still running.
       */
      const turnStored = (runId) => waitFor(`the node serving the turn of ${runId} from storage`, async () => {
        const frames = await connectSnapshot(runId);
        return JSON.stringify(frames).includes(TEXTS[3]) && frames.every((frame) => frame.sequence === undefined);
      }, 60_000);

      const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
      assert(settings.status === 200, 'kappa: Phone Access on', settings.status);
      const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Kappa Test Node', trustedPrivateHttpAcknowledged: true });
      assert(pairing.status === 201 && pairing.body.mobileUrl, 'kappa: a pairing session', pairing.status);
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
      const phone = await context.newPage();
      await phone.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await phone.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
      await phone.locator('[data-testid="mobile-run-list"]').waitFor({ timeout: 60_000 });
      const open = async (runId) => {
        await phone.goto(`${phoneOrigin}/mobile/`, { waitUntil: 'domcontentloaded', timeout: 120_000 });
        await waitFor('the run in the phone\'s list', async () => (await phone.locator(`[data-testid="mobile-run-row-agent:${runId}"]`).count()) > 0, 60_000);
        await openRow(phone, `agent:${runId}`);
        await phone.locator('[data-testid="mobile-run-conversation"]').waitFor({ timeout: 30_000 });
      };

      /** The phone's drawn rows: who speaks and what the agent's block holds, in reading order; a card with its state. */
      const rows = () => phone.evaluate((markers) => [...document.querySelectorAll('[data-testid="mobile-run-conversation"] .conv-row')].map((row) => {
        const card = row.querySelector('[data-testid="compaction-status-row"]');
        const text = (card ?? row).textContent.replace(/\s+/g, ' ').trim();
        if (card) return `card(${/boundary recorded/i.test(text) ? 'completed' : /started/i.test(text) ? 'compacting' : /failed/i.test(text) ? 'failed' : text})`;
        const speaker = row.getAttribute('data-speaker');
        if (speaker === 'user') return 'user';
        return `${speaker}[${markers.map((marker) => [text.indexOf(marker), marker]).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0]).map(([, marker]) => marker).join(' | ')}]`;
      }), [...TEXTS, ...TOOLS]);
      const seen = {};
      const expectRows = async (when, expected) => {
        let shown = [];
        await waitFor(when, async () => JSON.stringify(shown = await rows()) === JSON.stringify(expected), 45_000).catch(() => undefined);
        seen[when] = shown;
        await shot(phone, `MSP-60-1-${Object.keys(seen).length}`);
        assert(JSON.stringify(shown) === JSON.stringify(expected), `${when}: the phone's rows differ`, { shown, expected });
      };

      // (a) Both compactions succeed.
      const done = 'card(completed)';
      const succeeded = await newRun();
      const turn = await startTurn(succeeded, { compacted: true }, true);
      await turn.reached('second');
      await open(succeeded);
      await expectRows('opened after the first compaction', ['user', BLOCK(0), done, BLOCK(1)]);
      await turn.open('second'); await turn.reached('compacting');
      await expectRows('compacting live', ['user', BLOCK(0), done, BLOCK(1), 'card(compacting)']);
      await turn.open('compacting'); await turn.reached('closing');
      await expectRows('after the live compaction', ['user', BLOCK(0), done, BLOCK(1), done, BLOCK(2)]);
      await turn.open('closing');
      await expectRows('the turn ended live', ['user', BLOCK(0), done, BLOCK(1), done, LAST_BLOCK]);
      await turnStored(succeeded);
      await open(succeeded);
      await expectRows('reopened after the turn', [done, LAST_BLOCK]);

      // (b) Both compactions fail: the node's history keeps the whole turn.
      const failed = await newRun();
      await startTurn(failed, { compactionFailed: true }, false);
      await turnStored(failed);
      await open(failed);
      await expectRows('opened with the failed compactions stored', ['user', BLOCK(0), 'card(failed)', BLOCK(1), 'card(failed)', LAST_BLOCK]);

      await context.close();
      return { rows: seen };
    });
  } finally {
    await browser.close().catch(() => undefined);
    await node.stop();
  }
};
