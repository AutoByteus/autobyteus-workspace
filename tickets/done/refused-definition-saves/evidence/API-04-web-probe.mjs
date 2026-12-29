// autobyteus-158 API-04: what the user sees in the web app when a save is refused because the definition's file broke.
// Usage: env -i PATH=... HOME=<scratch> node web-probe.mjs <explore|journey> <fresh output dir>
// Real stack owned by this run (as definition-avatars-probe.mjs starts it): the built server on its own data folder,
// `nuxi dev`, headless Chromium with the node credential attached as the desktop main process does.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const W = '/home/autobyteus/workspace/.codex/worktrees/refused-definition-saves';
const serverDir = `${W}/autobyteus-server-ts`;
const webDir = `${W}/autobyteus-web`;
const { attachToBrowserContext, withNodeCredential, ownerHeaders, redactCredentials } = await import(`${webDir}/tests/e2e/fixtures/probe-node-access.mjs`);
const { waitForDevServerReady } = await import(`${webDir}/tests/e2e/fixtures/dev-server-ready.mjs`);
const boot = await import(`${W}/test-support/live-e2e/test-runtime-bootstrap.mjs`);
const { chromium } = createRequire(`${webDir}/package.json`)('playwright-core');

const [mode, outputDir] = process.argv.slice(2);
if (fs.existsSync(outputDir)) throw new Error('the output directory must be fresh');
fs.mkdirSync(outputDir, { recursive: true });
const root = fs.mkdtempSync('/var/tmp/api158/web-');
const dataDir = `${root}/data`;
fs.mkdirSync(dataDir, { recursive: true });
fs.mkdirSync(`${root}/home`, { recursive: true });

const write = (file, content) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); };
write(`${dataDir}/agents/worker/agent.md`, '---\nname: P158 Worker\ndescription: Works\n---\n\nWork.\n');
write(`${dataDir}/agents/worker/agent-config.json`, '{"toolNames":[]}');

const log = (value) => { const line = JSON.stringify(value); console.log(line); fs.appendFileSync(`${outputDir}/observations.jsonl`, `${line}\n`); };
let failures = 0;
const check = (label, ok, detail) => { if (!ok) failures += 1; log({ check: label, ok: Boolean(ok), ...(detail === undefined ? {} : { detail }) }); };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const waitFor = async (label, predicate, timeoutMs) => {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    if (await predicate().catch((error) => { if (/exited/.test(error.message)) throw error; return false; })) return;
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${label}`);
    await sleep(500);
  }
};

const children = [];
const spawnLogged = (cmd, args, cwd, env, name) => {
  const out = fs.createWriteStream(`${root}/${name}.log`);
  const child = spawn(cmd, args, { cwd, env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  child.stdout.on('data', (d) => out.write(d)); child.stderr.on('data', (d) => out.write(d));
  children.push(child);
  return child;
};
const exited = (child) => child.exitCode !== null || child.signalCode !== null;

const backendPort = await boot.reserveLoopbackPort();
const frontendPort = await boot.reserveLoopbackPort();
const baseUrl = `http://127.0.0.1:${backendPort}`;
const frontendUrl = `http://127.0.0.1:${frontendPort}`;

const gql = async (query, variables = {}) => {
  const body = await (await fetch(`${baseUrl}/graphql`, { method: 'POST', headers: ownerHeaders({ 'content-type': 'application/json' }), body: JSON.stringify({ query, variables }) })).json();
  if (body.errors?.length) throw new Error(`GraphQL failed: ${JSON.stringify(body.errors).slice(0, 400)}`);
  return body.data;
};

let browser;
try {
  const env = withNodeCredential({ PATH: process.env.PATH, HOME: `${root}/home`, TMPDIR: process.env.TMPDIR, APP_ENV: 'production',
    AUTOBYTEUS_SERVER_HOST: baseUrl, AUTOBYTEUS_ALLOWED_ORIGINS: frontendUrl });
  fs.writeFileSync(`${dataDir}/.env`, ['APP_ENV', 'AUTOBYTEUS_SERVER_HOST', 'AUTOBYTEUS_ALLOWED_ORIGINS'].map((k) => `${k}=${env[k]}`).join('\n') + '\n', { mode: 0o600 });
  const backend = spawnLogged(process.execPath, [`${serverDir}/dist/app.js`, '--host', '127.0.0.1', '--port', String(backendPort), '--data-dir', dataDir], serverDir, env, 'backend');
  await waitFor('backend health', async () => { if (exited(backend)) throw new Error('backend exited'); return (await fetch(`${baseUrl}/rest/health`, { headers: ownerHeaders() })).ok; }, 200_000);
  const ws = baseUrl.replace(/^http/, 'ws');
  const frontend = spawnLogged('pnpm', ['exec', 'nuxi', 'dev', '--host', '127.0.0.1', '--port', String(frontendPort)], webDir,
    { PATH: process.env.PATH, HOME: `${root}/home`, TMPDIR: process.env.TMPDIR, COREPACK_HOME: '/root/.cache/node/corepack', COREPACK_ENABLE_NETWORK: '0', NODE_ENV: 'development', NUXT_TELEMETRY_DISABLED: '1',
      BACKEND_NODE_BASE_URL: baseUrl, BACKEND_AGENT_WS_ENDPOINT: `${ws}/ws/agent`, BACKEND_TEAM_WS_ENDPOINT: `${ws}/ws/agent-team`,
      BACKEND_GRAPHQL_WS_ENDPOINT: `${ws}/graphql`, BACKEND_TERMINAL_WS_ENDPOINT: `${ws}/ws/terminal`, BACKEND_FILE_EXPLORER_WS_ENDPOINT: `${ws}/ws/file-explorer` }, 'frontend');
  await waitFor('frontend', async () => { if (exited(frontend)) throw new Error('nuxt exited'); return (await fetch(frontendUrl)).ok; }, 250_000);
  await waitForDevServerReady(frontendUrl, { timeoutMs: 250_000 });

  const org = (await gql('mutation($input: CreateAgentOrgDefinitionInput!) { createAgentOrgDefinition(input: $input) { id } }',
    { input: { name: 'Refused Save Org', description: 'Org before the edit', instructions: 'Run.', handoffs: [], members: [{ memberName: 'solo', ref: 'worker', refType: 'AGENT', refScope: 'SHARED' }] } })).createAgentOrgDefinition;
  const team = (await gql('mutation($input: CreateAgentTeamDefinitionInput!) { createAgentTeamDefinition(input: $input) { id } }',
    { input: { name: 'Refused Save Team', description: 'Team before the edit', instructions: 'Run.', coordinatorMemberName: 'lead', nodes: [{ memberName: 'lead', ref: 'worker', refScope: 'SHARED' }] } })).createAgentTeamDefinition;

  browser = await chromium.launch({ headless: true, executablePath: '/usr/bin/chromium', args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  await attachToBrowserContext(context);
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(String(error.message).slice(0, 300)));
  const mutations = [];
  page.on('response', async (response) => {
    const request = response.request();
    if (!request.url().includes('/graphql') || request.method() !== 'POST') return;
    let body; try { body = request.postDataJSON(); } catch { return; }
    if (!/UpdateAgent(Org|Team)Definition/.test(body?.operationName ?? '')) return;
    const record = { operation: body.operationName };
    mutations.push(record);
    const payload = await response.json().catch(() => null);
    record.code = payload?.errors?.[0]?.extensions?.code ?? null;
  });

  const orgUrl = `${frontendUrl}/agent-orgs?view=org-edit&id=${encodeURIComponent(org.id)}`;
  const teamUrl = `${frontendUrl}/agent-teams?view=team-edit&id=${encodeURIComponent(team.id)}`;
  const orgName = page.locator('form input[required]').first();
  const orgDescription = page.locator('form textarea').first();
  const open = async (url, ready) => { await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 180_000 }); await ready(); };
  const orgReady = () => waitFor('the Org edit form', async () => (await orgName.inputValue({ timeout: 2000 })) === 'Refused Save Org', 180_000);
  const teamReady = () => waitFor('the Team edit form', async () => (await page.locator('#team-name').inputValue({ timeout: 2000 })) === 'Refused Save Team', 180_000);
  // A cold dev server re-optimises and reloads: visit both pages once before asserting anything.
  await open(orgUrl, orgReady); await sleep(4000);
  await open(teamUrl, teamReady); await sleep(4000);

  if (mode === 'explore') {
    for (const [name, url, ready] of [['org', orgUrl, orgReady], ['team', teamUrl, teamReady]]) {
      await open(url, ready); await sleep(3000);
      await page.screenshot({ path: `${outputDir}/explore-${name}.png`, fullPage: true });
      log({ label: `${name} page`, value: {
        text: (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 900),
        buttons: await page.locator('button[type=submit]').evaluateAll((items) => items.map((b) => ({ text: b.innerText, disabled: b.disabled }))),
        textareas: await page.locator('form textarea').evaluateAll((items) => items.map((t) => ({ id: t.id, value: t.value.slice(0, 40) }))),
      } });
    }
  } else {
    // ---------------------------------------------------------------- Org
    const orgFile = (name) => `${dataDir}/agent-orgs/${org.id}/${name}`;
    const banner = page.locator('section[role=alert]');
    const saveButton = page.locator('form button[type=submit]');
    const orgStays = async (label, file, reason, typed) => {
      await banner.waitFor({ timeout: 20_000 });
      const text = await banner.innerText();
      check(`Org, ${label}: the page shows the refusal with the file's path and reason`, text.includes('The definition\'s files cannot be read, so nothing was saved.') && text.includes(`${file}: ${reason}`), text);
      check(`Org, ${label}: the typed description is still in the form`, (await orgDescription.inputValue()) === typed, await orgDescription.inputValue());
      await sleep(6000); // the change feed's list reload has arrived by now
      check(`Org, ${label}: after the list reload the message and the draft are still there`, (await banner.count()) === 1 && (await banner.innerText()) === text && (await orgDescription.inputValue()) === typed && (await orgName.inputValue()) === 'Refused Save Org',
        { banner: await banner.count(), draft: await orgDescription.inputValue() });
    };
    const orgSaves = async (label, typed) => {
      await saveButton.click();
      await page.locator('section[role=status]').waitFor({ timeout: 20_000 });
      check(`Org, ${label}: with the file repaired, the same draft saves`, (await banner.count()) === 0 && fs.readFileSync(orgFile('org.md'), 'utf8').includes(typed), { status: await page.locator('section[role=status]').innerText() });
    };

    await open(orgUrl, orgReady); await sleep(3000);
    let original = fs.readFileSync(orgFile('org.md'), 'utf8');
    await orgDescription.fill('Edited in the browser');
    fs.writeFileSync(orgFile('org.md'), '---\ndescription: hand edit\n---\n\nRun.\n'); // the user edits the file and drops its name
    await sleep(3500);
    await saveButton.click();
    await orgStays('file broken before Save', orgFile('org.md'), 'org.md frontmatter requires name.', 'Edited in the browser');
    await page.screenshot({ path: `${outputDir}/org-md-broken-refused.png`, fullPage: true });
    fs.writeFileSync(orgFile('org.md'), original);
    await sleep(2500);
    await orgSaves('file broken before Save', 'Edited in the browser');

    await sleep(2500);
    original = fs.readFileSync(orgFile('org-config.json'), 'utf8');
    await orgDescription.fill('Edited again in the browser');
    fs.writeFileSync(orgFile('org-config.json'), '{ broken');
    await saveButton.click(); // at once: the refusal's own re-read is what announces the change
    await orgStays('config broken at the moment of Save', orgFile('org-config.json'), 'Invalid JSON', 'Edited again in the browser');
    await page.screenshot({ path: `${outputDir}/org-config-broken-refused.png`, fullPage: true });
    fs.writeFileSync(orgFile('org-config.json'), original);
    await sleep(2500);
    await orgSaves('config broken at the moment of Save', 'Edited again in the browser');

    // ---------------------------------------------------------------- Team
    const teamFile = (name) => `${dataDir}/agent-teams/${team.id}/${name}`;
    const teamDescription = page.locator('#team-description');
    const toast = page.locator('div.fixed.bottom-5.right-5');
    const teamRefused = async (label, file, reason, typed, shot) => {
      await toast.waitFor({ timeout: 20_000 });
      const shownAt = Date.now();
      const text = await toast.innerText();
      await page.screenshot({ path: `${outputDir}/${shot}` });
      check(`Team, ${label}: the toast shows the refusal with the file's path and reason`, text.includes('The definition\'s files cannot be read, so nothing was saved.') && text.includes(`${file}: ${reason}`), text);
      await toast.waitFor({ state: 'detached', timeout: 15_000 });
      log({ label: `Team, ${label}: the toast closed after (ms)`, value: Date.now() - shownAt });
      await sleep(4000);
      check(`Team, ${label}: the typed description is still in the form`, (await teamDescription.inputValue()) === typed && (await page.locator('#team-name').inputValue()) === 'Refused Save Team', await teamDescription.inputValue());
    };
    const teamSaves = async (label, typed) => {
      await page.locator('button[type=submit]').click();
      await toast.waitFor({ timeout: 20_000 });
      const text = await toast.innerText();
      await waitFor('the Team detail page', async () => page.url().includes('view=team-detail'), 20_000);
      check(`Team, ${label}: with the file repaired, the same draft saves`, fs.readFileSync(teamFile('team.md'), 'utf8').includes(typed), { toast: text });
    };

    await open(teamUrl, teamReady); await sleep(3000);
    original = fs.readFileSync(teamFile('team.md'), 'utf8');
    await teamDescription.fill('Edited in the browser');
    fs.writeFileSync(teamFile('team.md'), '---\ndescription: hand edit\n---\n\nRun.\n');
    await sleep(3500);
    await page.locator('button[type=submit]').click();
    await teamRefused('file broken before Save', teamFile('team.md'), 'team.md frontmatter missing required \'name\' field', 'Edited in the browser', 'team-md-broken-refused.png');
    fs.writeFileSync(teamFile('team.md'), original);
    await sleep(2500);
    await teamSaves('file broken before Save', 'Edited in the browser');

    await open(teamUrl, teamReady); await sleep(3000);
    original = fs.readFileSync(teamFile('team-config.json'), 'utf8');
    await teamDescription.fill('Edited again in the browser');
    fs.writeFileSync(teamFile('team-config.json'), '{ broken');
    await page.locator('button[type=submit]').click();
    await teamRefused('config broken at the moment of Save', teamFile('team-config.json'), 'Invalid JSON', 'Edited again in the browser', 'team-config-broken-refused.png');
    fs.writeFileSync(teamFile('team-config.json'), original);
    await sleep(2500);
    await teamSaves('config broken at the moment of Save', 'Edited again in the browser');

    check('the update mutations answered as expected, in order', JSON.stringify(mutations.map((m) => m.code)) === JSON.stringify(['DEFINITION_CONTRACT_INVALID', null, 'DEFINITION_CONTRACT_INVALID', null, 'DEFINITION_CONTRACT_INVALID', null, 'DEFINITION_CONTRACT_INVALID', null]), mutations);
    check('no staging or backup folder is left', fs.readdirSync(`${dataDir}/agent-orgs`).length === 1 && fs.readdirSync(`${dataDir}/agent-teams`).length === 1,
      { orgs: fs.readdirSync(`${dataDir}/agent-orgs`), teams: fs.readdirSync(`${dataDir}/agent-teams`) });
  }
  check('no uncaught page error', pageErrors.length === 0, pageErrors);
  log({ label: 'done', value: { mode, failures } });
} catch (error) {
  log({ label: 'PROBE FAILED', value: redactCredentials(String(error?.stack ?? error)) });
  process.exitCode = 1;
} finally {
  await browser?.close().catch(() => undefined);
  for (const child of children.reverse()) {
    if (exited(child)) continue;
    try { process.kill(-child.pid, 'SIGTERM'); } catch { /* gone */ }
    await waitFor('owned process exit', async () => exited(child), 20_000).catch(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch { /* gone */ } });
  }
  for (const name of ['backend', 'frontend']) if (fs.existsSync(`${root}/${name}.log`)) fs.writeFileSync(`${outputDir}/${name}.log`, redactCredentials(fs.readFileSync(`${root}/${name}.log`, 'utf8')));
  fs.rmSync(root, { recursive: true, force: true });
  log({ label: 'cleanup', value: { processes: children.map((c) => exited(c)), dataRemoved: !fs.existsSync(root) } });
}
