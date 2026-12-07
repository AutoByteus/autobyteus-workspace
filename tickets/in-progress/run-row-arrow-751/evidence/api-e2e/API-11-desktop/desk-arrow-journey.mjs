#!/usr/bin/env node
// autobyteus-751 API/E2E API-11 / API-12 (temporary journey probe, kept as evidence; not a repository probe).
// Drives an isolated AutoByteus desktop instance (pnpm isolated-app) over its CDP control port, like a user:
//   --phase=seed   creates, through the window's own requests to its node (the desktop attaches the node credential),
//                  a workspace, agent/Team/Org definitions and runs on the scripted AGY runtime: an Agent run that
//                  delegated an Agent and a Team, a running Team run that delegated a Team, a stopped Team run, and an
//                  Org run with its own Team whose manager delegated an Agent. Writes world.json.
//   --phase=check  in the Runs, Workspaces and Projects views: default-state geometry and screenshots (AC-009), every
//                  arrow kind clicked twice by real mouse (AC-001..AC-006, AC-011), selected and not, running and
//                  stopped, a live update while folded, keyboard Tab/Enter/Space on the arrows (AC-008), row clicks
//                  (AC-007). --variant=ticket asserts the approved behavior; --variant=base records what the base does.
// Usage: node desk-arrow-journey.mjs --worktree=<repo> --cdp=<controlPort> --backend=<backendUrl> --out=<dir>
//          --phase=seed|check --variant=ticket|base [--workspace=<dir>]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.replace(/^--/, '').split('=')).map(([k, ...v]) => [k, v.join('=')]));
const { worktree, cdp, backend, out, phase, variant = 'ticket' } = args;
const require = createRequire(path.join(worktree, 'autobyteus-web/package.json'));
const { chromium } = require('playwright-core');
const { readRunTree, delegatedNodes } = await import(path.join(worktree, 'autobyteus-web/tests/e2e/fixtures/run-tree.mjs'));
fs.mkdirSync(out, { recursive: true });
const TICKET = variant === 'ticket';
const evidence = { variant, phase, startedAt: new Date().toISOString(), checks: {}, failures: [], browserErrors: [] };
const evidencePath = path.join(out, `${phase}-${variant}.json`);
const save = () => fs.writeFileSync(evidencePath, `${JSON.stringify(evidence, null, 2)}\n`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (label, fn, ms = 30000, step = 150) => {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { try { const v = await fn(); if (v) return v; } catch (e) { last = e; } await sleep(step); }
  throw new Error(`Timed out: ${label}${last ? ` (${last.message})` : ''}`);
};
const assert = (c, m, d) => { if (!c) { const e = new Error(m); e.details = d; throw e; } };
const segment = (n) => n.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
const callTool = (name, a) => `CALL_TOOL:${JSON.stringify({ name, arguments: a })}`;
const sel = (t) => `[data-test="${t}"]`;

const browser = await chromium.connectOverCDP(`http://127.0.0.1:${cdp}`);
const page = await until('the instance window', async () => browser.contexts().flatMap((c) => c.pages()).find((p) => /index\.html/.test(p.url())), 30000);
page.setDefaultTimeout(30000);
page.on('pageerror', (e) => evidence.browserErrors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') evidence.browserErrors.push(m.text().slice(0, 300)); });
evidence.window = await page.evaluate(() => ({ w: innerWidth, h: innerHeight, dpr: devicePixelRatio, ua: navigator.userAgent.replace(/\S*@\S*/g, '') }));

const gql = async (query, variables = {}) => {
  const r = await page.evaluate(async ([url, q, v]) => {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: q, variables: v }) });
    return { ok: res.ok, status: res.status, body: await res.json().catch(() => null) };
  }, [`${backend}/graphql`, query, variables]);
  if (!r.ok || r.body?.errors?.length) throw new Error(`GraphQL ${r.status}: ${JSON.stringify(r.body?.errors ?? r.body).slice(0, 500)}`);
  return r.body.data;
};
const wsBase = backend.replace(/^http/, 'ws');
const openSocket = (route) => page.evaluate(async ([url, route]) => {
  window.__d751 ??= {};
  const ws = new WebSocket(url); const frames = [];
  ws.onmessage = (e) => { try { frames.push(JSON.parse(String(e.data))); } catch { /* not JSON */ } };
  window.__d751[route] = { ws, frames };
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error(`socket error ${route}`)); });
  const view = /^agent-(team|org)\//.test(route);
  const deadline = Date.now() + 60000;
  while (!(frames.some((f) => f?.type === 'CONNECTED') && (!view || frames.some((f) => f?.type === 'RUN_TREE_SNAPSHOT')))) {
    if (Date.now() > deadline) throw new Error(`socket not ready ${route}: ${frames.map((f) => f?.type).join(',')}`);
    await new Promise((r) => setTimeout(r, 50));
  }
  await new Promise((r) => setTimeout(r, 300));
  return true;
}, [`${wsBase}/ws/${route}`, route]);
const sendOn = (route, payload) => page.evaluate(([r, p]) => window.__d751[r].ws.send(JSON.stringify({ type: 'SEND_MESSAGE', payload: p })), [route, payload]);
const closeSocket = (route) => page.evaluate((r) => { window.__d751?.[r]?.ws.close(); delete window.__d751?.[r]; }, route);
const agentPayload = (agentRunId, content) => ({ agent_run_id: agentRunId, message_id: `e2e-${randomUUID()}`,
  dedupe_key: `agent_run_input:e2e:${randomUUID()}`, content, context_file_paths: [], image_urls: [] });
const orgPayload = (orgRunId, target, content) => ({ root_subject_kind: 'agent_org', root_run_id: orgRunId, target_agent_run_id: target,
  command_id: randomUUID(), message_id: randomUUID(), dedupe_key: randomUUID(), content, context_file_paths: [], image_urls: [] });
const worldPath = path.join(out, 'world.json');

// ------------------------------------------------------------------------------------------------ seed
const seed = async () => {
  const workspace = args.workspace; fs.mkdirSync(workspace, { recursive: true });
  await gql('mutation($input:CreateWorkspaceInput!){createWorkspace(input:$input){workspaceId}}', { input: { rootPath: workspace } });
  const config = () => ({ workspaceRootPath: workspace, llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null, autoExecuteTools: true, runtimeKind: 'antigravity_cli' });
  const names = { ptm: 'Project Task Manager', lead: 'Campaign Lead', writer: 'Release Notes Writer', checker: 'Fact Checker',
    squad: 'Docs Review Team', team: 'Marketing Team', org: 'Delivery Org' };
  const ids = {};
  const agent = async (name) => (await gql('mutation($input:CreateAgentDefinitionInput!){createAgentDefinition(input:$input){id}}',
    { input: { name, role: 'assistant', description: name, instructions: 'Follow the request.', toolNames: [] } })).createAgentDefinition.id;
  for (const k of ['ptm', 'lead', 'writer', 'checker']) ids[k] = await agent(names[k]);
  const team = async (name, coordinatorMemberName, nodes) => (await gql('mutation($input:CreateAgentTeamDefinitionInput!){createAgentTeamDefinition(input:$input){id}}',
    { input: { name, description: name, instructions: 'Deliver.', coordinatorMemberName, nodes } })).createAgentTeamDefinition.id;
  ids.squad = await team(names.squad, 'reviewer', [{ memberName: 'reviewer', ref: ids.writer, refScope: 'SHARED' }, { memberName: 'editor', ref: ids.checker, refScope: 'SHARED' }]);
  ids.team = await team(names.team, 'lead', [{ memberName: 'lead', ref: ids.lead, refScope: 'SHARED' }, { memberName: 'writer', ref: ids.writer, refScope: 'SHARED' }]);
  ids.org = (await gql('mutation($input:CreateAgentOrgDefinitionInput!){createAgentOrgDefinition(input:$input){id}}',
    { input: { name: names.org, description: names.org, instructions: 'Deliver.', handoffs: [], members: [
      { memberName: 'manager', ref: ids.lead, refType: 'AGENT', refScope: 'SHARED' },
      { memberName: 'writer', ref: ids.writer, refType: 'AGENT', refScope: 'SHARED' },
      { memberName: 'squad', ref: ids.squad, refType: 'AGENT_TEAM', refScope: 'SHARED' }] } })).createAgentOrgDefinition.id;
  const world = { workspace, names, ids };
  // A Project holding the workspace folder, so the same runs show in the Projects view (AC-004).
  world.project = (await gql('mutation($input:CreateProjectInput!){createProject(input:$input){projectId}}',
    { input: { name: 'Docs Site Launch', description: 'autobyteus-751 journey', workspaces: [{ workspaceRootPath: workspace }] } })).createProject.projectId;
  const tree = async (kind, id) => delegatedNodes(await readRunTree(gql, kind, id));

  // Agent run (the founder's Project Task Manager case): delegates an Agent, then a Team.
  const agentRun = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}', { input: { agentDefinitionId: ids.ptm, ...config() } })).createAgentRun;
  assert(agentRun.success, agentRun.message); world.agentRun = agentRun.runId;
  let route = `agent/${agentRun.runId}`; await openSocket(route);
  await sendOn(route, agentPayload(agentRun.runId, callTool('delegate_task', { recipient_address: `/${segment(names.writer)}`, description: 'Draft the release notes.' })));
  await until('agent run delegated an Agent', async () => (await tree('agent', agentRun.runId)).some((n) => n.agentRunId && !n.teamRunId), 120000, 1000);
  await sendOn(route, agentPayload(agentRun.runId, callTool('delegate_task', { recipient_address: `/${segment(names.squad)}`, description: 'Review the docs site.' })));
  const agentTeamCopy = await until('agent run delegated a Team', async () => (await tree('agent', agentRun.runId)).find((n) => n.teamRunId && n.members?.length >= 2), 120000, 1000);
  world.agentTeamCopy = agentTeamCopy.teamRunId; await closeSocket(route);

  // Team run, running (the founder's Marketing Team case): its lead delegates a Team.
  const teamInput = (defId) => ({ teamDefinitionId: defId, teamConfigs: [{ teamAddress: '/', ...config() }],
    memberConfigs: [['/lead', ids.lead], ['/writer', ids.writer]].map(([memberAddress, agentDefinitionId]) => ({ memberAddress, agentDefinitionId, ...config() })) });
  const leadOf = async (teamRunId) => (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: teamRunId }))
    .getTeamRunResumeConfig.executionTree.root_team.members.find((m) => m.address === '/lead').agent_run_id;
  const teamRun = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: teamInput(ids.team) })).createAgentTeamRun;
  assert(teamRun.success, teamRun.message); world.teamRun = teamRun.teamRunId; world.teamLead = await leadOf(teamRun.teamRunId);
  route = `agent-team/${teamRun.teamRunId}`; await openSocket(route);
  await sendOn(route, agentPayload(world.teamLead, callTool('delegate_task', { recipient_address: `/${segment(names.squad)}`, description: 'Check the campaign copy.' })));
  world.teamTeamCopy = (await until('team run delegated a Team', async () => (await tree('team', teamRun.teamRunId)).find((n) => n.teamRunId && n.members?.length >= 2), 120000, 1000)).teamRunId;
  await closeSocket(route);

  // A second Team run, stopped.
  const stopped = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: teamInput(ids.team) })).createAgentTeamRun;
  assert(stopped.success, stopped.message); world.stoppedTeamRun = stopped.teamRunId;
  route = `agent-team/${stopped.teamRunId}`; await openSocket(route);
  await sendOn(route, agentPayload(await leadOf(stopped.teamRunId), 'Plan the launch.'));
  await sleep(4000); await closeSocket(route);
  const term = (await gql('mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}', { id: stopped.teamRunId })).terminateAgentTeamRun;
  assert(term.success, term.message);

  // Org run with its own Team; the manager delegates an Agent.
  const orgRun = (await gql('mutation($input:CreateAgentOrgRunInput!){createAgentOrgRun(input:$input){success message agentOrgRunId}}',
    { input: { agentOrgDefinitionId: ids.org, rootConfiguration: config(), agentOverrides: [], teamOverrides: [] } })).createAgentOrgRun;
  assert(orgRun.success, orgRun.message); world.orgRun = orgRun.agentOrgRunId;
  const orgTree = (await gql('query($id:String!){getAgentOrgRunConfig(orgRunId:$id){executionTree}}', { id: orgRun.agentOrgRunId })).getAgentOrgRunConfig.executionTree;
  const nodes = []; const collect = (v) => { if (Array.isArray(v)) return v.forEach(collect); if (!v || typeof v !== 'object') return;
    if (typeof v.address === 'string' && (v.agentRunId || v.teamRunId)) nodes.push({ address: v.address, agentRunId: v.agentRunId, teamRunId: v.teamRunId });
    Object.values(v).forEach(collect); };
  collect(orgTree.rootOrg);
  world.orgManager = nodes.find((n) => n.address === '/manager').agentRunId;
  world.orgWriter = nodes.find((n) => n.address === '/writer').agentRunId;
  world.orgSquad = nodes.find((n) => n.address === '/squad' && n.teamRunId).teamRunId;
  route = `agent-org/${orgRun.agentOrgRunId}`; await openSocket(route);
  await sendOn(route, orgPayload(orgRun.agentOrgRunId, world.orgManager, callTool('delegate_task', { recipient_address: '/writer', description: 'Collect the changelog links.' })));
  world.orgTask = (await until('org manager delegated an Agent', async () => (await tree('org', orgRun.agentOrgRunId)).find((n) => n.agentRunId && !n.teamRunId), 120000, 1000)).agentRunId;
  await closeSocket(route);
  world.active = {
    agentRun: (await gql('query($id:String!){getAgentRunResumeConfig(runId:$id){isActive}}', { id: world.agentRun })).getAgentRunResumeConfig.isActive,
    teamRun: (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){isActive}}', { id: world.teamRun })).getTeamRunResumeConfig.isActive,
    stoppedTeamRun: (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){isActive}}', { id: world.stoppedTeamRun })).getTeamRunResumeConfig.isActive,
    orgRun: (await gql('query($id:String!){getAgentOrgRootHistory(orgRunId:$id){is_active}}', { id: world.orgRun })).getAgentOrgRootHistory.is_active,
  };
  fs.writeFileSync(worldPath, `${JSON.stringify(world, null, 2)}\n`);
  evidence.world = world;
};

// ------------------------------------------------------------------------------------------------ seed-project
// A run is a Project's run only when started under it (projectId); the Projects view lists Team and Agent runs (its
// projection lists no Org runs). Adds a running and a stopped Team run under the seeded Project.
const seedProject = async () => {
  const world = JSON.parse(fs.readFileSync(worldPath, 'utf8'));
  const config = () => ({ workspaceRootPath: world.workspace, llmModelIdentifier: 'gemini-3.8-flash-low', llmConfig: null, autoExecuteTools: true, runtimeKind: 'antigravity_cli' });
  const teamInput = () => ({ teamDefinitionId: world.ids.team, projectId: world.project, teamConfigs: [{ teamAddress: '/', ...config() }],
    memberConfigs: [['/lead', world.ids.lead], ['/writer', world.ids.writer]].map(([memberAddress, agentDefinitionId]) => ({ memberAddress, agentDefinitionId, ...config() })) });
  const leadOf = async (teamRunId) => (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){executionTree}}', { id: teamRunId }))
    .getTeamRunResumeConfig.executionTree.root_team.members.find((m) => m.address === '/lead').agent_run_id;
  for (const key of ['projectTeamRun', 'projectStoppedTeamRun']) {
    const r = (await gql('mutation($input:CreateAgentTeamRunInput!){createAgentTeamRun(input:$input){success message teamRunId}}', { input: teamInput() })).createAgentTeamRun;
    assert(r.success, r.message); world[key] = r.teamRunId;
    const route = `agent-team/${r.teamRunId}`; await openSocket(route);
    await sendOn(route, agentPayload(await leadOf(r.teamRunId), 'Plan the docs site launch.')); await sleep(4000); await closeSocket(route);
  }
  const term = (await gql('mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}', { id: world.projectStoppedTeamRun })).terminateAgentTeamRun;
  assert(term.success, term.message);
  fs.writeFileSync(worldPath, `${JSON.stringify(world, null, 2)}\n`);
  evidence.world = world;
};

// ------------------------------------------------------------------------------------------------ check
const check = async () => {
  const world = JSON.parse(fs.readFileSync(worldPath, 'utf8'));
  evidence.world = world;
  const shot = async (name, locator) => { const file = path.join(out, `${variant}-${name}.png`); if (locator) await locator.screenshot({ path: file }); else await page.screenshot({ path: file }); return path.basename(file); };
  const mode = () => page.evaluate(() => Object.entries(localStorage).find(([k]) => k.startsWith('autobyteus.leftPanel.runSectionMode.'))?.[1] ?? 'workspaces');
  const chooseView = async (view) => {
    await until('run section header', async () => page.locator(sel('run-section-view-menu')).isVisible(), 60000);
    if ((await mode()) !== view) {
      await page.locator(sel('run-section-view-menu')).click();
      await page.locator(sel(`run-section-view-${view}`)).click();
      await until(`${view} view`, async () => (await mode()) === view, 15000);
    }
    await sleep(1500);
  };
  /** What the user has open and selected: the route, the current and the selected rows. A fold must not change it. */
  const snap = () => page.evaluate(() => ({
    hash: decodeURIComponent(location.hash),
    current: [...document.querySelectorAll('[aria-current="true"]')].map((e) => `${e.getAttribute('data-test')}|${e.getAttribute('data-run-id') ?? ''}`).sort(),
    selected: [...document.querySelectorAll('[aria-selected="true"]')].map((e) => e.getAttribute('data-test')).sort(),
  }));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // While folded, the rows under the arrow leave the DOM, and with them their selected/current marks: a fold keeps what
  // is open when the route is the same, the marks still shown are a subset of before, and unfolding brings all back.
  const keptOpen = (s0, s1, s2) => s0.hash === s1.hash && s1.hash === s2.hash && same(s0, s2)
    && s1.current.every((c) => s0.current.includes(c)) && s1.selected.every((c) => s0.selected.includes(c));
  const visibleItems = (scope) => scope.evaluate((el) => [...el.querySelectorAll('[role="treeitem"]')].filter((n) => n.getClientRects().length > 0 && !n.closest('[aria-hidden="true"]')).length);
  const box = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10, tag: el.tagName.toLowerCase() }; });
  const leftPanel = page.locator(sel('run-section-view-menu')).locator('xpath=ancestor::aside[1] | ancestor::*[contains(@class,"left")][1]').first();
  const record = (id, data) => { evidence.checks[id] = { ...(evidence.checks[id] ?? {}), ...data }; save(); };
  const step = async (id, title, fn) => {
    try { const r = await fn(); record(id, { title, result: 'Pass', ...(r ?? {}) }); }
    catch (e) { record(id, { title, result: 'Fail', error: e.message, details: e.details ?? null }); evidence.failures.push({ id, error: e.message }); }
  };
  /**
   * Clicks an arrow twice (or presses keys on it) and records: fold state and visible rows under it before and after
   * each press, and what the user has open/selected. Ticket: the fold flips and back, nothing else changes. Base: recorded.
   */
  const arrowTwice = async ({ arrow, expanded, rowsUnder, press = async () => arrow.click(), waitMs = 2500 }) => {
    const s0 = await snap(); const e0 = await expanded(); const r0 = await rowsUnder();
    await press();
    await until('first press settles', async () => TICKET ? (await expanded()) !== e0 : true, waitMs).catch(() => undefined);
    await sleep(700);
    const s1 = await snap(); const e1 = await expanded(); const r1 = await rowsUnder();
    await press();
    await until('second press settles', async () => TICKET ? (await expanded()) === e0 : true, waitMs).catch(() => undefined);
    await sleep(700);
    const s2 = await snap(); const e2 = await expanded(); const r2 = await rowsUnder();
    const observed = { expanded: [e0, e1, e2], rowsUnder: [r0, r1, r2], openAndSelectionUnchanged: keptOpen(s0, s1, s2), snaps: [s0, s1, s2] };
    if (TICKET) {
      assert(e1 !== e0 && e2 === e0, 'the arrow did not flip the fold and back', observed);
      assert(r1 !== r0 && r2 === r0 && (e1 === 'true') === (r1 > r0), 'the rows under it did not hide/show', observed);
      assert(observed.openAndSelectionUnchanged, 'the arrow changed what is open or selected', observed);
    }
    return observed;
  };

  // ---------------------------------------------------------------- Runs view
  await chooseView('runs');
  const runRow = (id) => page.locator(`li[data-test="run-list-row"][data-run-id="${id}"]`);
  const runMain = (id) => runRow(id).locator(`:scope > div > button[data-run-id="${id}"]`);
  // Ticket: the arrow button. Base: an Agent run's arrow button, or the Team/Org chevron span (decoration).
  const runArrow = (id) => runRow(id).locator(':scope > div > button[data-test="run-list-disclosure"], :scope > div > span:has(svg)').first();
  const runExpanded = (id, kind) => async () => {
    const a = await runRow(id).locator(':scope > div > button[data-test="run-list-disclosure"]').getAttribute('aria-expanded').catch(() => null);
    return a ?? (kind === 'agent' ? null : await runMain(id).getAttribute('aria-expanded'));
  };
  // The Runs view lists the newest five; the rest are behind "Show older", which a user presses to reach them.
  const older = page.locator(sel('run-list-show-older'));
  if (!(await runRow(world.agentRun).count()) && (await older.count()) && !/fewer/i.test(await older.textContent())) { await older.click(); await sleep(1000); }
  for (const id of [world.agentRun, world.teamRun, world.stoppedTeamRun, world.orgRun]) await until(`Runs view row ${id}`, async () => runRow(id).isVisible(), 60000);

  await step('R-00', 'Runs view default state: arrow geometry and screenshot (AC-009)', async () => {
    const g = {};
    for (const [k, id] of [['agent', world.agentRun], ['team', world.teamRun], ['stoppedTeam', world.stoppedTeamRun], ['org', world.orgRun]]) {
      g[k] = { arrow: await box(runArrow(id)), icon: await box(runArrow(id).locator('svg').first()), main: await box(runMain(id)), row: await box(runRow(id)),
        name: await box(runRow(id).locator(sel('run-list-row-name')).first()), expanded: await runExpanded(id, k === 'agent' ? 'agent' : 'x')() };
    }
    return { geometry: g, screenshot: await shot('runs-default') };
  });

  await step('R-01', 'Runs view, Agent run with delegated work: the arrow folds/unfolds only (AC-003, AC-011)', async () =>
    arrowTwice({ arrow: runArrow(world.agentRun), expanded: runExpanded(world.agentRun, 'agent'), rowsUnder: () => visibleItems(runRow(world.agentRun)) }));
  await step('R-02', 'Runs view, Team run running and not selected: the arrow folds/unfolds only (AC-001, AC-011)', async () =>
    arrowTwice({ arrow: runArrow(world.teamRun), expanded: runExpanded(world.teamRun, 'team'), rowsUnder: () => visibleItems(runRow(world.teamRun)) }));
  await step('R-03', 'Runs view, stopped Team run: the arrow folds/unfolds only (AC-001, AC-011)', async () =>
    arrowTwice({ arrow: runArrow(world.stoppedTeamRun), expanded: runExpanded(world.stoppedTeamRun, 'team'), rowsUnder: () => visibleItems(runRow(world.stoppedTeamRun)) }));
  await step('R-04', 'Runs view, Org run not selected: the arrow folds/unfolds only (AC-002, AC-011)', async () =>
    arrowTwice({ arrow: runArrow(world.orgRun), expanded: runExpanded(world.orgRun, 'org'), rowsUnder: () => visibleItems(runRow(world.orgRun)) }));

  await step('R-05', 'Runs view, row click on the Team run opens it (AC-007), then the arrow of the selected running Team folds/unfolds only (AC-001)', async () => {
    const before = await snap();
    await runMain(world.teamRun).click(); await sleep(2500);
    const opened = await snap();
    const rowClick = { before, opened, selected: (await runMain(world.teamRun).getAttribute('aria-current')) === 'true' };
    if (TICKET) assert(rowClick.selected, 'the Team row click did not open the Team', rowClick);
    const arrow = await arrowTwice({ arrow: runArrow(world.teamRun), expanded: runExpanded(world.teamRun, 'team'), rowsUnder: () => visibleItems(runRow(world.teamRun)) });
    return { rowClick, arrow, screenshot: await shot('runs-team-selected') };
  });
  await step('R-06', 'Runs view, selected Team folded by its arrow stays folded through a live update (SCN-A2, RSK-002 boundary)', async () => {
    const expanded = runExpanded(world.teamRun, 'team');
    if ((await expanded()) === 'true') await runArrow(world.teamRun).click();
    await sleep(800);
    const folded = await expanded();
    const route = `agent-team/${world.teamRun}`; await openSocket(route);
    await sendOn(route, agentPayload(world.teamLead, 'Status update, please.')); await sleep(6000); await closeSocket(route);
    const after = await expanded(); const rows = await visibleItems(runRow(world.teamRun));
    if (TICKET) assert(folded === 'false' && after === 'false' && rows === 0, 'the folded selected Team unfolded on its own', { folded, after, rows });
    await runArrow(world.teamRun).click(); await sleep(800);
    return { folded, afterLiveUpdate: after, rowsUnder: rows, restored: await expanded() };
  });
  await step('R-07', 'Runs view, row click on the Org run opens and unfolds it (AC-007); the selected Org\'s arrow folds it and it stays folded through a live update, then unfolds (AC-002)', async () => {
    const expanded = runExpanded(world.orgRun, 'org');
    const e0 = await expanded();
    await runMain(world.orgRun).click(); await sleep(2500);
    // Open = the route names this Org run (the Org row, or the member it restores, carries the current mark).
    const opened = await snap();
    const rowClick = { expandedBefore: e0, expandedAfter: await expanded(), selected: opened.hash.includes(`orgRunId=${world.orgRun}`), snap: opened };
    if (TICKET) assert(rowClick.selected && rowClick.expandedAfter === 'true', 'the Org row click did not open and unfold', rowClick);
    const s0 = await snap();
    await runArrow(world.orgRun).click(); await sleep(1000);
    const folded = await expanded(); const s1 = await snap();
    const route = `agent-org/${world.orgRun}`; await openSocket(route);
    await sendOn(route, orgPayload(world.orgRun, world.orgManager, 'Status update, please.')); await sleep(6000); await closeSocket(route);
    const afterLive = await expanded(); const rows = await visibleItems(runRow(world.orgRun));
    await runArrow(world.orgRun).click(); await sleep(1000);
    const unfolded = await expanded(); const s2 = await snap();
    const observed = { rowClick, folded, afterLive, rowsWhileFolded: rows, unfolded, unchanged: keptOpen(s0, s1, s2), snaps: [s0, s1, s2] };
    if (TICKET) assert(folded === 'false' && afterLive === 'false' && rows === 0 && unfolded === 'true' && observed.unchanged, 'the selected Org arrow did not fold only / did not stay folded', observed);
    return { ...observed, screenshot: await shot('runs-org-selected') };
  });
  await step('R-08', 'Runs view, an Org\'s own Team row: with an Org member selected, its arrow folds/unfolds only; the member stays selected (AC-005)', async () => {
    const orgLi = runRow(world.orgRun);
    const member = orgLi.locator(sel(`agent-org-agent-row-${world.orgManager}`)).first();
    await until('Org member row', async () => member.isVisible(), 30000);
    await member.click(); await sleep(2000);
    const teamRow = orgLi.locator(sel(`agent-org-team-row-${world.orgSquad}`)).first();
    const arrow = orgLi.locator(`${sel(`agent-org-team-disclosure-${world.orgSquad}`)}, ${sel(`agent-org-team-row-${world.orgSquad}`)} > svg`).first();
    const memberSelected0 = await member.getAttribute('aria-selected');
    const observed = await arrowTwice({ arrow, expanded: () => teamRow.getAttribute('aria-expanded'),
      rowsUnder: () => orgLi.locator(`[data-test^="agent-org-agent-row-"]`).evaluateAll((els) => els.filter((e) => e.getClientRects().length && /\/squad\//.test(e.getAttribute('aria-label') ?? e.textContent ?? '')).length) });
    return { memberSelectedBefore: memberSelected0, memberSelectedAfter: await member.getAttribute('aria-selected'), ...observed };
  });
  await step('R-09', 'Runs view, delegated Team rows (under the Agent run and the Team run): their arrows fold/unfold only (AC-006)', async () => {
    const res = {};
    for (const [k, id] of [['agentRun', world.agentRun], ['teamRun', world.teamRun]]) {
      const row = runRow(id).locator(`[data-test="workspace-team-transient-execution-row"][data-delegated-run-kind="task_team"]`).first();
      await until(`${k} delegated Team row`, async () => row.isVisible(), 20000);
      res[k] = await arrowTwice({ arrow: row.locator(sel('workspace-team-transient-disclosure')), expanded: () => row.getAttribute('aria-expanded'),
        rowsUnder: () => runRow(id).locator('[data-test="workspace-team-transient-execution-row"]:not([data-delegated-run-kind="task_team"])').evaluateAll((els) => els.filter((e) => e.getClientRects().length).length) });
    }
    return res;
  });
  if (TICKET) {
    await step('R-10', 'Runs view keyboard: Shift+Tab from a Team/Org row reaches its arrow; Enter and Space fold/unfold; nothing opens (AC-008)', async () => {
      const res = {};
      for (const [k, id] of [['team', world.stoppedTeamRun], ['org', world.orgRun]]) {
        await runMain(id).focus();
        await page.keyboard.press('Shift+Tab');
        const arrow = runRow(id).locator(':scope > div > button[data-test="run-list-disclosure"]');
        const focused = await arrow.evaluate((el) => document.activeElement === el);
        assert(focused, `${k}: Shift+Tab from the row did not reach its arrow`);
        const ring = await arrow.evaluate((el) => ({ focusVisible: el.matches(':focus-visible'), boxShadow: getComputedStyle(el).boxShadow }));
        const ringShot = await shot(`runs-${k}-arrow-focus`, runRow(id).locator(':scope > div[class*="group/run-row"]'));
        const label = await arrow.getAttribute('aria-label');
        res[k] = { ring, ringShot, label, keys: await arrowTwice({ arrow, expanded: runExpanded(id, k), rowsUnder: () => visibleItems(runRow(id)),
          press: (() => { let n = 0; return async () => page.keyboard.press(n++ % 2 === 0 ? 'Enter' : 'Space'); })() }) };
        assert(ring.focusVisible && ring.boxShadow !== 'none', `${k}: no focus ring`, ring);
      }
      return res;
    });
  }
  await step('R-11', 'Runs view screenshot after the journey', async () => ({ screenshot: await shot('runs-after') }));

  // ---------------------------------------------------------------- Workspaces view
  await chooseView('workspaces');
  const folder = page.locator(`${sel('workspace-row')}[data-workspace-root="${world.workspace}"]`).first();
  await until('workspace folder row', async () => folder.isVisible(), 30000);
  const expandable = folder.locator('xpath=ancestor-or-self::*[@aria-expanded][1]');
  if (await expandable.count() && (await expandable.getAttribute('aria-expanded')) === 'false') { await folder.click(); await sleep(800); }
  for (const t of [`workspace-team-definition-row-${world.ids.team}`, `agent-org-definition-${world.ids.org}`]) {
    const d = page.locator(sel(t)).first();
    await until(`${t} visible`, async () => d.isVisible(), 30000);
    if ((await d.getAttribute('aria-expanded')) === 'false') { await d.click(); await sleep(800); }
  }
  const wsTeamMain = (id) => page.locator(sel(`workspace-team-row-${id}`));
  const wsTeamArrow = (id) => wsTeamMain(id).locator('xpath=..').locator(sel('workspace-team-run-disclosure'));
  const wsTeamMembers = (id) => () => page.locator(`[data-test^="workspace-team-member-${id}-"]`).evaluateAll((els) => els.filter((e) => e.getClientRects().length).length);
  const wsOrgOpen = page.locator(sel(`agent-org-run-open-${world.orgRun}`));
  const wsOrgArrow = page.locator(sel(`agent-org-run-disclosure-${world.orgRun}`));
  const wsOrgExpanded = async () => (await wsOrgArrow.getAttribute('aria-expanded')) ?? (await wsOrgOpen.getAttribute('aria-expanded'));
  const wsOrgRows = () => page.locator(`[data-test="workspace-agent-orgs"] [data-test^="agent-org-agent-row-"]`).evaluateAll((els) => els.filter((e) => e.getClientRects().length).length);
  for (const id of [world.teamRun, world.stoppedTeamRun]) await until(`Workspaces Team row ${id}`, async () => wsTeamMain(id).isVisible(), 30000);
  await until('Workspaces Org row', async () => wsOrgOpen.isVisible(), 30000);

  await step('W-00', 'Workspaces view default state: arrow geometry and screenshot (AC-009)', async () => ({
    geometry: {
      team: { arrow: await box(wsTeamArrow(world.teamRun)), icon: await box(wsTeamArrow(world.teamRun).locator('xpath=self::*[local-name()="svg"] | .//*[local-name()="svg"]').first()), main: await box(wsTeamMain(world.teamRun)) },
      stoppedTeam: { arrow: await box(wsTeamArrow(world.stoppedTeamRun)), main: await box(wsTeamMain(world.stoppedTeamRun)) },
      org: { arrow: await box(wsOrgArrow), icon: await box(wsOrgArrow.locator('xpath=self::*[local-name()="svg"] | .//*[local-name()="svg"]').first()), open: await box(wsOrgOpen) },
    },
    screenshot: await shot('workspaces-default'),
  }));
  await step('W-01', 'Workspaces view, stopped Team run not selected: the arrow folds/unfolds only (AC-004)', async () =>
    arrowTwice({ arrow: wsTeamArrow(world.stoppedTeamRun), expanded: () => wsTeamMain(world.stoppedTeamRun).getAttribute('aria-expanded'), rowsUnder: wsTeamMembers(world.stoppedTeamRun) }));
  await step('W-02', 'Workspaces view, the running Team run (selected from the Runs view): the arrow folds/unfolds only (AC-004)', async () =>
    arrowTwice({ arrow: wsTeamArrow(world.teamRun), expanded: () => wsTeamMain(world.teamRun).getAttribute('aria-expanded'), rowsUnder: wsTeamMembers(world.teamRun) }));
  await step('W-03', 'Workspaces view, Org run: the arrow folds/unfolds only (AC-004)', async () =>
    arrowTwice({ arrow: wsOrgArrow, expanded: wsOrgExpanded, rowsUnder: wsOrgRows }));
  await step('W-04', 'Workspaces view, an Org\'s own Team row: its arrow folds/unfolds only (AC-005)', async () => {
    if ((await wsOrgExpanded()) !== 'true') { await wsOrgArrow.click(); await sleep(1000); }
    const teamRow = page.locator(`[data-test="workspace-agent-orgs"] ${sel(`agent-org-team-row-${world.orgSquad}`)}`).first();
    const arrow = page.locator(`[data-test="workspace-agent-orgs"] ${sel(`agent-org-team-disclosure-${world.orgSquad}`)}, [data-test="workspace-agent-orgs"] ${sel(`agent-org-team-row-${world.orgSquad}`)} > svg`).first();
    return arrowTwice({ arrow, expanded: () => teamRow.getAttribute('aria-expanded'),
      rowsUnder: () => page.locator(`[data-test="workspace-agent-orgs"] [data-test^="agent-org-agent-row-"]`).evaluateAll((els) => els.filter((e) => e.getClientRects().length && /\/squad\//.test(e.getAttribute('aria-label') ?? '')).length) });
  });
  if (TICKET) {
    await step('W-05', 'Workspaces keyboard: Shift+Tab from the Team row reaches its arrow; Enter/Space fold/unfold; nothing opens (AC-008)', async () => {
      const id = world.stoppedTeamRun;
      await wsTeamMain(id).focus(); await page.keyboard.press('Shift+Tab');
      const arrow = wsTeamArrow(id);
      assert(await arrow.evaluate((el) => document.activeElement === el), 'Shift+Tab from the Team row did not reach its arrow');
      const ring = await arrow.evaluate((el) => ({ focusVisible: el.matches(':focus-visible'), boxShadow: getComputedStyle(el).boxShadow }));
      const ringShot = await shot('workspaces-team-arrow-focus', wsTeamMain(id).locator('xpath=..'));
      let n = 0;
      const keys = await arrowTwice({ arrow, expanded: () => wsTeamMain(id).getAttribute('aria-expanded'), rowsUnder: wsTeamMembers(id), press: async () => page.keyboard.press(n++ % 2 === 0 ? 'Enter' : 'Space') });
      assert(ring.focusVisible && ring.boxShadow !== 'none', 'no focus ring', ring);
      return { ring, ringShot, label: await arrow.getAttribute('aria-label'), keys };
    });
  }
  // The Org row click is the same code on base and ticket (fold, then open; opening an unselected Org unfolds it again):
  // the fold outcome is recorded here and compared with the base run (API-12).
  await step('W-06', 'Workspaces view, row clicks: the stopped Team row opens it; the Org row opens it, with the base\'s fold outcome (AC-007)', async () => {
    const s0 = await snap();
    await wsTeamMain(world.stoppedTeamRun).click(); await sleep(2500);
    const teamOpened = await snap();
    const e0 = await wsOrgExpanded();
    await wsOrgOpen.click(); await sleep(2500);
    const orgOpened = await snap(); const e1 = await wsOrgExpanded();
    const observed = { s0, teamOpened, orgOpened, orgExpanded: [e0, e1] };
    if (TICKET) assert(!same(s0, teamOpened) && !same(teamOpened, orgOpened) && orgOpened.hash.includes(`orgRunId=${world.orgRun}`), 'row clicks no longer open', observed);
    return { ...observed, screenshot: await shot('workspaces-after') };
  });

  // ---------------------------------------------------------------- Projects view (RunDefinitionGroups under a Project; no Org runs listed)
  await chooseView('projects');
  const proj = page.locator(sel('projects-runs-tree'));
  const projRow = proj.locator(`${sel('project-row')}[data-project-id="${world.project}"]`);
  await until('Project row', async () => projRow.isVisible(), 30000);
  const projDisclosure = projRow.locator(sel('project-row-disclosure'));
  if ((await projDisclosure.getAttribute('aria-expanded')) === 'false') { await projDisclosure.click(); await sleep(800); }
  const pDef = proj.locator(sel(`workspace-team-definition-row-${world.ids.team}`)).first();
  await until('Projects Team definition row', async () => pDef.isVisible(), 30000);
  if ((await pDef.getAttribute('aria-expanded')) === 'false') { await pDef.click(); await sleep(800); }
  const pTeamMain = (id) => proj.locator(sel(`workspace-team-row-${id}`));
  const pTeamArrow = (id) => pTeamMain(id).locator('xpath=..').locator(sel('workspace-team-run-disclosure'));
  const pTeamMembers = (id) => () => proj.locator(`[data-test^="workspace-team-member-${id}-"]`).evaluateAll((els) => els.filter((e) => e.getClientRects().length).length);
  for (const id of [world.projectTeamRun, world.projectStoppedTeamRun]) await until(`Projects Team row ${id}`, async () => pTeamMain(id).isVisible(), 30000);

  await step('P-00', 'Projects view default state: arrow geometry and screenshot (AC-009); Org runs listed there', async () => ({
    geometry: { team: { arrow: await box(pTeamArrow(world.projectTeamRun)), main: await box(pTeamMain(world.projectTeamRun)) },
      stoppedTeam: { arrow: await box(pTeamArrow(world.projectStoppedTeamRun)), main: await box(pTeamMain(world.projectStoppedTeamRun)) } },
    orgRunsListed: await proj.locator('[data-test^="agent-org-run-open-"]').count(),
    screenshot: await shot('projects-default'),
  }));
  await step('P-01', 'Projects view, stopped Team run: the arrow folds/unfolds only (AC-004)', async () =>
    arrowTwice({ arrow: pTeamArrow(world.projectStoppedTeamRun), expanded: () => pTeamMain(world.projectStoppedTeamRun).getAttribute('aria-expanded'), rowsUnder: pTeamMembers(world.projectStoppedTeamRun) }));
  await step('P-02', 'Projects view, running Team run: the arrow folds/unfolds only (AC-004)', async () =>
    arrowTwice({ arrow: pTeamArrow(world.projectTeamRun), expanded: () => pTeamMain(world.projectTeamRun).getAttribute('aria-expanded'), rowsUnder: pTeamMembers(world.projectTeamRun) }));
  await step('P-03', 'Projects view, row click: the running Team row opens it (AC-007); then its arrow, selected, folds/unfolds only (AC-004)', async () => {
    const s0 = await snap();
    await pTeamMain(world.projectTeamRun).click(); await sleep(2500);
    const s1 = await snap();
    if (TICKET) assert(!same(s0, s1) && s1.current.some((c) => c.includes(world.projectTeamRun)), 'the Team row click did not open the Team', { s0, s1 });
    const arrow = await arrowTwice({ arrow: pTeamArrow(world.projectTeamRun), expanded: () => pTeamMain(world.projectTeamRun).getAttribute('aria-expanded'), rowsUnder: pTeamMembers(world.projectTeamRun) });
    return { rowClick: { s0, s1 }, arrow, screenshot: await shot('projects-after') };
  });

  evidence.browserErrorsCount = evidence.browserErrors.length;
};

try {
  if (phase === 'seed') await seed(); else if (phase === 'seed-project') await seedProject(); else await check();
} catch (e) {
  evidence.failures.push({ id: 'HARNESS', error: e.message, details: e.details ?? null });
  await page.screenshot({ path: path.join(out, `${variant}-${phase}-failure.png`) }).catch(() => undefined);
} finally {
  evidence.finishedAt = new Date().toISOString();
  evidence.result = evidence.failures.length ? 'Fail' : 'Pass';
  save();
}
process.stdout.write(`${phase}/${variant}: ${evidence.result} (${evidence.failures.length} failures) → ${evidencePath}\n`);
// Leave the instance running and untouched: no browser.close() on a CDP connection; exiting drops the connection.
process.exit(evidence.failures.length ? 1 : 0);
