// SDV-08 of `stopped-delegator-views-probe.mjs` (autobyteus-704, from autobyteus-696 FU-001): an Org's lookups of its
// member's and workers' runs, on the Workspace page (desktop). Its manager delegated an Agent worker and a Team worker, each
// a Project Task; an Agent run was started under the same Project (the Projects view's listed run).
//   L-2 (REQ-001): opening the Org, its manager's row, each worker's row and each Task's card adds no top-level row: the Runs
//       view never lists the manager's unit run or a worker (the phone's is MSP-704-1).
//   L-3 (REQ-002): "Show Task in Projects" on each worker's row in the Org's tree chooses the Task's Project in the Projects
//       panel and highlights its card.
//   L-1 (REQ-003): after the Org is stopped from its row and after it is deleted from its row (its workers stopped first: a
//       delete waits for the runs it delegated), the Projects view lists the Project's Agent run as the server does and never
//       the Org (no Org run carries a Project), and each Task's line on the Projects page still opens its worker.
// Every part runs, and the case fails with each part that failed. `h` is the probe's helpers.
// test-catalog-run: --cases SDV-08
import { randomUUID } from 'node:crypto';

export const orgLookupsCase = (h) => async () => {
  const { definitions, gql, createTask, createRoot, managerInput, callTool, segment, until, taskRootOf, newPage, sleep, stack, centerText,
    openRoot, childRow, shot, isActive, assert, config } = h;
  const out = { parts: {} };
  const failed = [];
  const part = async (name, fn) => {
    try { out.parts[name] = { result: 'Pass', details: await fn() }; }
    catch (error) { out.parts[name] = { result: 'Fail', message: error.message, details: error.details ?? null }; failed.push(`${name}: ${error.message}`); }
  };
  const { ids, names } = await definitions('Lk');
  const projectName = `Lookups ${randomUUID().slice(0, 6)}`;
  const projectId = (await gql('mutation($input:CreateProjectInput!){createProject(input:$input){projectId}}', { input: { name: projectName } })).createProject.projectId;
  const tasks = { agent: await createTask(projectId, 'Agent work.', 'Agent work.'), team: await createTask(projectId, 'Team work.', 'Team work.') };
  // The Project's own listed run (the Projects view lists it): the helper, started under the Project.
  const listed = (await gql('mutation($input:CreateAgentRunInput!){createAgentRun(input:$input){success message runId}}',
    { input: { agentDefinitionId: ids.helper, ...config(), projectId } })).createAgentRun;
  assert(listed.success, `the Project's agent run: ${listed.message}`);
  const root = await createRoot('org', ids);
  const input = await managerInput(root);
  try {
    for (const [taskId, recipient] of [[tasks.agent, names.worker], [tasks.team, names.squad]]) {
      input.send(callTool('delegate_task', { recipient_address: `/${segment(recipient)}`, task_id: taskId }));
      await until(`org: ${taskId} started`, async () => (await taskRootOf(projectId, taskId))?.start === 'started', 90000);
    }
  } finally { input.close(); }
  const workers = { agent: (await taskRootOf(projectId, tasks.agent)).ingressAgentRunId, team: (await taskRootOf(projectId, tasks.team)).ingressAgentRunId };
  // Runs that are never a top-level row: the Org's unit run and the runs it delegated.
  const inOrg = new Set([root.managerRunId, workers.agent, workers.team]);
  out.ids = { orgRunId: root.rootId, managerRunId: root.managerRunId, workers, listedAgentRunId: listed.runId, projectId, tasks };
  const { page, errors, context } = await newPage();
  // A worker's own row in the Org's tree: the Agent worker by its run; the Team worker by its Team row (its coordinator,
  // the Task root's ingress run, is a member row under it).
  const workerRowOf = (label) => label === 'agent' ? page.locator(childRow('org', workers.agent)).first()
    : page.locator('[data-test="workspace-team-transient-execution-row"][data-delegated-run-kind="task_team"]', { hasText: new RegExp(names.squad, 'i') }).first();
  /** Navigates once the page's own requests settled, so no request of the page being left is cut (a page error). */
  const goto = async (url) => { await page.waitForLoadState('networkidle').catch(() => undefined); await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 }); };
  const viewMode = async (mode) => {
    await page.locator('[data-test="run-section-view-menu"]').click();
    await page.locator(`[data-test="run-section-view-${mode}"]`).click();
    await sleep(1000);
  };
  /** The Runs view's top-level rows (the desktop's flat run list from `topLevelRunSources`), then back to Workspaces. */
  const topLevelRows = async () => {
    await viewMode('runs');
    await until('the Runs view lists rows', async () => (await page.locator('[data-test="run-list-row"]').count()) > 0, 30000);
    await sleep(2000);
    const rows = await page.locator('[data-test="run-list-row"]').evaluateAll((els) => els
      .filter((el) => !el.parentElement?.closest('[data-test="run-list-row"]'))
      .map((el) => ({ kind: el.getAttribute('data-kind'), runId: el.getAttribute('data-run-id') })));
    await viewMode('workspaces');
    return rows;
  };
  const openTaskLine = async (surface, taskId, text) => {
    let line;
    if (surface === 'workspace') {
      await goto(`${stack.frontendUrl}/workspace`);
      await page.locator('[data-test="right-side-tab-list"] [data-tab-name="projects"]').click();
      const panel = page.locator('[data-test="right-side-projects-panel"]');
      await panel.getByTestId('projects-panel-picker-select').selectOption(`project:${projectId}`);
      line = panel.locator(`[data-testid="project-task-row-${taskId}"] [data-testid^="project-task-root-"][data-openable="true"]`).first();
    } else {
      await goto(`${stack.frontendUrl}/projects/${projectId}`);
      line = page.locator(`[data-testid="project-task-row-${taskId}"] [data-testid^="project-task-root-"][data-openable="true"]`).first();
    }
    await line.waitFor({ state: 'visible', timeout: 60000 });
    await line.click();
    await until(`${surface}: the Task's worker opens`, async () => {
      const center = await centerText(page).catch(() => ''); return center.includes(text) && /You have a new task from/.test(center); }, 30000);
  };
  try {
    await part('L-2', async () => {
      const seen = {};
      const strays = [];
      const check = async (label) => {
        seen[label] = await topLevelRows();
        const stray = seen[label].filter((row) => inOrg.has(row.runId));
        if (stray.length) { strays.push({ label, stray }); await shot(page, `sdv-08-l2-stray-${label.replace(/[^a-z0-9]+/gi, '-')}`); }
      };
      await openRoot(page, root, names);
      await check('the Org opened');
      await page.locator(`[data-test="agent-org-agent-row-${root.managerRunId}"]`).first().click(); await sleep(2500);
      await check("the manager's row");
      for (const label of Object.keys(workers)) {
        await workerRowOf(label).click(); await sleep(2500);
        await check(`the ${label} worker's row`);
      }
      for (const [label, text] of [['agent', 'Agent work.'], ['team', 'Team work.']]) {
        await openTaskLine('workspace', tasks[label], text);
        await check(`the ${label} Task's card`);
      }
      await shot(page, 'sdv-08-l2-runs-view');
      assert(strays.length === 0, "an Org's member or worker became a top-level row", strays);
      return seen;
    });
    await part('L-3', async () => {
      const located = {};
      for (const label of Object.keys(workers)) {
        await openRoot(page, root, names);
        const row = workerRowOf(label);
        await row.waitFor({ state: 'visible', timeout: 30000 });
        const summary = row.locator('[data-test="workspace-task-worker-task-summary"]');
        const shown = await until(`the ${label} worker's Task summary`, async () => (await summary.count()) > 0, 15000).then(() => true, () => false);
        if (!shown) {
          await shot(page, `sdv-08-l3-${label}-no-summary`);
          throw Object.assign(new Error(`the ${label} worker's row in the Org's tree has no Task summary ("Show Task in Projects")`), { details: { label, located } });
        }
        await summary.first().click();
        const panel = page.locator('[data-test="right-side-projects-panel"]');
        await until(`${label}: the Task's card located`, async () => (await panel.locator(`[data-testid="project-task-row-${tasks[label]}"][data-located="true"]`).count()) > 0, 10000);
        located[label] = { board: await panel.getByTestId('projects-panel-picker-select').inputValue() };
        await shot(page, `sdv-08-l3-${label}-located`);
        assert(located[label].board === `project:${projectId}`, `${label}: the Task's Project is chosen`, located);
      }
      return located;
    });
    await part('L-1', async () => {
      const states = {};
      const projectsState = async (label) => {
        const server = (await gql('query($id:String!){projectRunHistory(projectId:$id){agentDefinitions{runs{runId}} teamDefinitions{runs{teamRunId}}}}', { id: projectId })).projectRunHistory;
        const serverRuns = [...server.agentDefinitions.flatMap((g) => g.runs.map((r) => r.runId)), ...server.teamDefinitions.flatMap((g) => g.runs.map((r) => r.teamRunId))];
        await viewMode('projects');
        await until(`${label}: the Projects view`, async () => (await page.locator('[data-test="projects-runs-tree"]').count()) > 0, 30000);
        await sleep(3000);
        // The Project's section, unfolded, and its agent group: the listed run's own row by its ID.
        const tree = page.locator('[data-test="projects-runs-tree"]');
        const disclosure = tree.locator('[data-test="project-row"]', { hasText: projectName }).locator('[data-test="project-row-disclosure"]');
        if (await disclosure.count() && await disclosure.first().getAttribute('aria-expanded') === 'false') { await disclosure.first().click(); await sleep(800); }
        const runRow = tree.locator(`[data-test="workspace-agent-run-row"][data-run-id="${listed.runId}"]`);
        if (!(await runRow.count())) { await tree.locator('[data-test="workspace-agent-row"]', { hasText: names.helper }).first().click().catch(() => undefined); await sleep(800); }
        const text = await tree.innerText();
        await shot(page, `sdv-08-l1-projects-view-${label}`);
        const state = { serverRuns, projectShown: text.includes(projectName), listedRunShown: (await runRow.count()) > 0, orgShown: text.includes(names.org) };
        await viewMode('workspaces');
        states[label] = state;
        assert(serverRuns.includes(listed.runId) && !serverRuns.includes(root.rootId), `${label}: the server lists the Project's agent run and no Org`, state);
        assert(state.projectShown && state.listedRunShown && !state.orgShown, `${label}: the Projects view lists the Project's agent run and no Org`, state);
      };
      const linesOpen = async (label) => {
        for (const [kind, text] of [['agent', 'Agent work.'], ['team', 'Team work.']]) await openTaskLine('projects', tasks[kind], text);
        states[`${label}: Task lines`] = 'each opens its worker';
      };
      await projectsState('before');
      // Stop the Org from its row (the Workspaces tree), as the user does.
      await openRoot(page, root, names);
      await page.locator('[data-test="workspace-agent-orgs"]').getByRole('button', { name: 'Stop Agent Org' }).first().click();
      await until('the Org stopped', async () => !(await isActive(root)), 60000);
      await projectsState('after the stop');
      await linesOpen('after the stop');
      // Delete the Org's history from its row. A delete waits for the runs the Org delegated (REQ-007, contract §6), so its
      // workers are stopped first, as the user would.
      const teamWorkerRunId = (await taskRootOf(projectId, tasks.team)).teamRunId;
      for (const [mutation, id] of [['mutation($id:String!){terminateAgentRun(agentRunId:$id){success message}}', workers.agent],
        ['mutation($id:String!){terminateAgentTeamRun(teamRunId:$id){success message}}', teamWorkerRunId]]) {
        const stopped = Object.values(await gql(mutation, { id }))[0];
        assert(stopped.success, `stop the worker ${id}: ${stopped.message}`);
      }
      await until('the workers stopped', async () => {
        const agent = (await gql('query($id:String!){getAgentRunResumeConfig(runId:$id){isActive}}', { id: workers.agent })).getAgentRunResumeConfig?.isActive;
        const team = (await gql('query($id:String!){getTeamRunResumeConfig(teamRunId:$id){isActive}}', { id: teamWorkerRunId })).getTeamRunResumeConfig?.isActive;
        return !agent && !team;
      }, 60000);
      await goto(`${stack.frontendUrl}/workspace`);
      const deleteButton = page.locator(`[data-test="agent-org-run-delete-${root.rootId}"]`);
      if (!(await deleteButton.isVisible().catch(() => false))) await openRoot(page, root, names);
      await deleteButton.click();
      // The row's icon has the same name as the dialog's confirm button: the dialog's own button.
      await page.getByRole('dialog').getByRole('button', { name: 'Delete Agent Org history permanently' }).click();
      await sleep(1500);
      await shot(page, 'sdv-08-l1-after-the-delete-confirm');
      await until('the Org row leaves', async () => (await page.locator(`[data-test="agent-org-run-open-${root.rootId}"]`).count()) === 0, 60000)
        .catch(async (error) => {
          await shot(page, 'sdv-08-l1-org-row-stays');
          const server = await gql('query($id:String!){getAgentOrgRootHistory(orgRunId:$id){is_active}}', { id: root.rootId }).catch((e) => ({ error: e.message }));
          throw Object.assign(error, { details: { server, alerts: await page.locator('[role="alert"]').allInnerTexts().catch(() => []) } });
        });
      await projectsState('after the deletion');
      await linesOpen('after the deletion');
      states.topLevelAfterDeletion = await topLevelRows();
      return states;
    });
    await part('browser', async () => { assert(errors.length === 0, 'browser errors', errors); return 'none'; });
  } finally { await context.close(); }
  if (failed.length) throw Object.assign(new Error(failed.join(' | ')), { details: out });
  return out;
};

