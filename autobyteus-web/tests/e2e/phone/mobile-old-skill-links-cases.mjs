// Old workspace skill links on the phone (autobyteus-7): the card and "Use new location" on the production phone bundle
// against a real node. A case of `pnpm -C autobyteus-web test:e2e:mobile-shell`, run by `mobile-shell-probe.mjs`
// (`--cases=MSP-7-1` runs only this one).
//
// Stack (owned by the case, removed at its end, inside the probe's temp root):
// - sk7, one more node from this worktree's `autobyteus-server-ts/dist/app.js`, with two copies of one agent package
//   (the second is imported) and a workspace whose skill links still lead to the first, as a release before autobyteus-7
//   left them when a package was removed. Its Codex is the scripted app server
//   (`tests/fixtures/codex-usage-limit-app-server.mjs`): no model, no credentials.
// - The phone: a headless Chrome that maps 192.168.77.21 to 127.0.0.1 and loads the production phone bundle sk7 serves
//   at /mobile, paired through Phone Access. 390×844, locale en-US.
//
// Case:
//   MSP-7-1  AC-004, AC-006. New run on the phone, first message: the run is refused with ONE card (its title, both
//            locations, the skills, Use new location) that fits the screen, and nothing runs or changes; Use new location:
//            the old links are gone and the card says to send the message again; the message sent again is answered and
//            the links lead to the new copy.
import path from 'node:path';
import { existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const PHONE_HOST = '192.168.77.21';
const CODEX_MODEL = 'gpt-e2e';
const AGENT = 'a7-reviewer';
const AGENT_NAME = 'A7 Reviewer';
const SKILLS = ['a7-alpha', 'a7-beta'];
const MESSAGE = 'Please review the draft.';
const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const serverDir = path.join(path.dirname(webDir), 'autobyteus-server-ts');
const codexFake = path.join(serverDir, 'tests', 'fixtures', 'codex-usage-limit-app-server.mjs');

/**
 * @param probe the probe's helpers: `runCase`, `serverAt`, `freePort`, `chromium`, `executablePath`, `outputDir`, `evidence`,
 *   `selected`, `sleep`, `waitFor`, `assert`, `redact`.
 */
export const runOldSkillLinksCases = async (probe) => {
  const { runCase, serverAt, freePort, chromium, executablePath, outputDir, evidence, sleep, waitFor, assert, redact } = probe;
  if (probe.selected && !probe.selected.has('MSP-7-1')) return;

  await runCase('MSP-7-1', async () => {
    const turnLog = path.join(outputDir, `old-links-codex-turns-${randomUUID().slice(0, 6)}.jsonl`);
    const turns = async () => existsSync(turnLog) ? (await fs.readFile(turnLog, 'utf8')).split('\n').filter(Boolean).map(line => JSON.parse(line)) : [];
    const node = await serverAt('sk7', await freePort(), { CODEX_APP_SERVER_COMMAND: codexFake, CODEX_FAKE_LOG: turnLog, CODEX_FAKE_MODEL: CODEX_MODEL,
      ANTIGRAVITY_CLI_COMMAND: path.join(outputDir, 'no-such-antigravity-cli') });
    let browser;
    try {
      const base = await fs.realpath(path.join(node.dataDir, '..'));
      const from = copy => path.join(base, `from-${copy}`);
      const skill = (copy, name) => path.join(from(copy), 'agents', AGENT, 'skills', name);
      for (const copy of ['a', 'b']) {
        const folder = path.join(from(copy), 'agents', AGENT);
        await fs.mkdir(folder, { recursive: true });
        await fs.writeFile(path.join(folder, 'agent.md'), `---\nname: ${AGENT_NAME}\ndescription: Invented agent.\nrole: assistant\n---\n\nReview.\n`);
        await fs.writeFile(path.join(folder, 'agent-config.json'), JSON.stringify({ toolNames: [], skillNames: SKILLS }));
        for (const name of SKILLS) {
          await fs.mkdir(skill(copy, name), { recursive: true });
          await fs.writeFile(path.join(skill(copy, name), 'SKILL.md'), `---\nname: ${name}\ndescription: Invented notes.\n---\n${name} of copy ${copy}.\n`);
        }
      }
      await node.gql('mutation($input: ImportAgentPackageInput!) { importAgentPackage(input: $input) { packageId } }',
        { input: { sourceKind: 'LOCAL_PATH', source: from('b') } });
      const workspace = path.join(base, 'old-links-workspace');
      const skillsFolder = path.join(workspace, '.codex', 'skills');
      await fs.mkdir(skillsFolder, { recursive: true });
      for (const name of SKILLS) await fs.symlink(skill('a', name), path.join(skillsFolder, name));
      await node.gql('mutation($input: CreateWorkspaceInput!) { createWorkspace(input: $input) { workspaceId } }', { input: { rootPath: workspace } });
      const links = async () => Object.fromEntries(await Promise.all((await fs.readdir(skillsFolder)).sort()
        .map(async name => [name, await fs.readlink(path.join(skillsFolder, name))])));
      const linksTo = copy => Object.fromEntries(SKILLS.map(name => [name, skill(copy, name)]));

      const settings = await node.rest('PUT', '/remote-access/settings', { phoneAccessEnabled: true });
      assert(settings.status === 200, 'sk7 Phone Access on', settings);
      const phoneOrigin = `http://${PHONE_HOST}:${node.port}`;
      browser = await chromium.launch({ headless: true, executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage', `--host-resolver-rules=MAP ${PHONE_HOST} 127.0.0.1`] });
      const pairing = await node.rest('POST', '/remote-access/pairing-sessions', { connectionWay: 'local_network', serverBaseUrl: phoneOrigin, serverName: 'Skill Links Test Node', trustedPrivateHttpAcknowledged: true });
      assert(pairing.status === 201 && pairing.body.mobileUrl, 'sk7 pairing session', pairing.status);
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US', timezoneId: 'UTC' });
      const page = await context.newPage();
      const browserError = (text, sourceUrl = '') => {
        const line = redact(`phone-sk7 console: ${text}`);
        const known = /status of 401 \(Unauthorized\)$/.test(line) && sourceUrl.startsWith(phoneOrigin) && new URL(sourceUrl).pathname === '/favicon.ico';
        evidence.browserErrors.push({ case: 'MSP-7-1', line, known, ...(known ? { cause: 'the browser\'s favicon request at the origin root (401, no credential)' } : {}) });
      };
      page.on('console', message => { if (message.type() === 'error') browserError(message.text(), message.location()?.url ?? ''); });
      page.on('pageerror', error => browserError(`pageerror ${error.message}`));
      await page.goto(pairing.body.mobileUrl, { waitUntil: 'domcontentloaded', timeout: 120_000 });
      await page.locator('[data-testid="mobile-pair-button"]').click({ timeout: 60_000 });
      await page.locator('[data-testid="mobile-pair-button"]').waitFor({ state: 'detached', timeout: 60_000 });

      // New run, as on the phone: agent, folder, runtime, model, Create run.
      const byId = id => page.locator(`[data-testid="${id}"]`);
      await byId('mobile-new-run-button').click();
      await byId('mobile-new-run').waitFor();
      const choose = async (id, text) => {
        await byId(`${id}-toggle`).click();
        await byId(`${id}-sheet`).waitFor();
        await byId(`${id}-option`).filter({ hasText: text }).first().click();
        await byId(`${id}-sheet`).waitFor({ state: 'hidden' });
      };
      await choose('mobile-run-target-select', AGENT_NAME);
      await choose('mobile-run-workspace-select', 'old-links-workspace');
      await choose('mobile-run-runtime-select', /Codex/);
      await choose('mobile-run-model-select', /GPT E2E/);
      await waitFor('Create run enabled', async () => !(await byId('mobile-run-launch').isDisabled()), 20_000);
      await byId('mobile-run-launch').click();
      await byId('mobile-run-conversation').waitFor({ timeout: 30_000 });

      const box = page.locator('[data-testid="mobile-run-conversation"] textarea').last();
      const sendButton = page.locator('[data-testid="mobile-run-conversation"] button[aria-label="Send message"]').last();
      const send = async () => {
        await waitFor('Send enabled', async () => {
          if (!(await box.inputValue())) await box.fill(MESSAGE);
          return sendButton.isEnabled();
        }, 60_000);
        await sendButton.click();
      };
      const conversation = () => byId('mobile-run-conversation').innerText();
      const shot = name => page.screenshot({ path: path.join(outputDir, `${name}.png`) });

      await send();
      await byId('old-skill-links-replace').waitFor({ timeout: 60_000 });
      await sleep(1_500);
      const refusedText = await conversation();
      const boxAfterRefusal = await box.inputValue();
      await shot('MSP-7-1-card');
      // Every error card counts, also one without the button: `old-skill-links-action` is only on the card that has it.
      const cards = byId('mobile-run-conversation').locator('.error-segment');
      assert(await cards.count() === 1, 'one card', await cards.allInnerTexts());
      for (const line of ['Old skill links are in the way', 'This workspace still gets 2 skills from an old location, so the agent could not start.',
        `Old location: ${from('a')}`, `New location: ${from('b')}`, 'Skills: a7-alpha, a7-beta']) {
        // A long path wraps on the phone; the text is the same with its line breaks taken out.
        assert(refusedText.replace(/\n/g, '').includes(line), `the card says: ${line.slice(0, 40)}`, refusedText);
      }
      const layout = await byId('old-skill-links-replace').evaluate(button => {
        const card = button.closest('.error-segment');
        const box_ = card.getBoundingClientRect();
        const press = button.getBoundingClientRect();
        return { viewport: document.documentElement.clientWidth, page: document.documentElement.scrollWidth,
          card: { left: box_.left, right: box_.right, scrollWidth: card.scrollWidth, clientWidth: card.clientWidth },
          button: { left: press.left, right: press.right, width: press.width, height: press.height, text: button.textContent.trim() } };
      });
      assert(layout.page <= layout.viewport && layout.card.left >= 0 && layout.card.right <= layout.viewport && layout.card.scrollWidth <= layout.card.clientWidth,
        'the card fits the phone screen', layout);
      assert(layout.button.text === 'Use new location' && layout.button.height >= 32 && layout.button.left >= 0 && layout.button.right <= layout.viewport,
        'the button reads Use new location and can be pressed', layout);
      assert((await turns()).length === 0, 'nothing ran', await turns());
      assert(JSON.stringify(await links()) === JSON.stringify(linksTo('a')), 'nothing changed', await links());

      await byId('old-skill-links-replace').click();
      await byId('old-skill-links-done').waitFor({ timeout: 30_000 });
      const done = (await byId('old-skill-links-done').innerText()).trim();
      await shot('MSP-7-1-done');
      assert(done === 'Done. Send your message again.', 'the card says to send again', done);
      assert(Object.keys(await links()).length === 0, 'the old links are gone', await links());
      assert((await turns()).length === 0, 'the message is not sent again by itself', await turns());

      await send();
      await waitFor('the answer', async () => (await conversation()).includes('CODEX_OK'), 90_000);
      await sleep(1_000);
      await shot('MSP-7-1-answered');
      const sent = await turns();
      assert(sent.length === 1 && sent[0].text.includes(MESSAGE), 'one turn, with the message', sent);
      assert(JSON.stringify(await links()) === JSON.stringify(linksTo('b')), 'the links lead to the new copy', await links());
      return { done, button: layout.button, boxAfterRefusal, turns: sent.length };
    } finally {
      await browser?.close().catch(() => undefined);
      await node.stop();
    }
  });
};
