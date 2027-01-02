// Runs in Chrome via page.evaluate. Keep click and frame sampling together: a Playwright round trip
// after a click can miss the first frame. Sample both lists, including unrelated rows pushed down.
export async function measureBuilderRows(id) {
  const root = document.querySelector(`li[data-run-id="${id}"]`);
  const click = (selector) => () => root.querySelector(selector).click();
  const arrow = click('[data-test=builder-work-arrow]');
  const row = click('[data-test=builder-work-row]');
  const disclosure = '[data-test=workspace-team-transient-disclosure]';
  const team = click(`[data-delegated-run-kind=task_team] ${disclosure}`);
  const member = click(`[data-agent-run-id="${id}-lead"] ${disclosure}`);
  const keys = new Map();
  const results = [];
  function sample() {
    const rows = document.querySelectorAll('.builder-rows [role=tree] > *, [data-test=builder-work-row]');
    return [...rows].filter(el => el.getClientRects().length).map(el => {
      if (!keys.has(el)) keys.set(el, keys.size);
      const style = getComputedStyle(el);
      return {
        key: keys.get(el), top: el.getBoundingClientRect().top, transform: style.transform,
        opacity: Number(style.opacity), duration: style.transitionDuration,
        leaving: el.classList.contains('tree-row-leave-active'),
        missingTask: el.dataset.delegatedRunKind === 'task_team'
          && !el.querySelector('[data-test=workspace-task-worker-task-summary]')?.textContent.trim(),
        child: root.contains(el) && !el.matches('[data-test=builder-work-row]'),
      };
    });
  }

  async function check(action, trigger, count, fade = false) {
    const frames = [];
    const start = performance.now();
    trigger();
    do {
      await new Promise(resolve => requestAnimationFrame(resolve));
      const ms = performance.now() - start;
      if (ms > 5000) throw new Error(`${id} ${action}: rows did not settle`);
      frames.push({ ms, rows: sample() });
    } while (frames.at(-1).ms < 360 || frames.length < 6 || root.querySelector('.tree-row-leave-active'));

    const final = frames.at(-1).rows;
    const issues = new Set();
    const order = rows => rows.map(r => r.key).join();
    let delta = 0;
    let fading = false;
    for (const { rows } of frames) {
      if (!fade && order(rows) !== order(final)) issues.add('visible rows changed');
      for (const r of rows) {
        const end = final.find(last => last.key === r.key);
        if (!fade && end) delta = Math.max(delta, Math.abs(r.top - end.top));
        if (!r.leaving && r.transform !== 'none') issues.add('transformed');
        if (!r.leaving && r.missingTask) issues.add('missing Task line');
        if (r.child && r.leaving && r.opacity > 0 && r.opacity < 1 && r.duration.split(', ').includes('0.2s')) fading = true;
      }
    }
    if (delta > (id === 'design' && action === 'first' ? 2 : 0)) issues.add('position changed');
    if (final.filter(r => r.child).length !== count) issues.add('wrong row count');
    if (fade && !fading) issues.add('missing 200ms fade');
    results.push({ action, delta, fading, issues: [...issues], frames });
  }

  const teamRoot = id === 'design';
  const children = teamRoot ? 1 : 2;
  await check('first', arrow, children);
  await check('fold', arrow, 0);
  await check('again', arrow, children);
  if (!teamRoot) {
    await check('team-unfold', team, 5);
    await check('outer-fold', arrow, 0);
    await check('outer-unfold', arrow, 5);
    await check('team-fold', team, 2);
    await check('team-again', team, 5);
    await check('member-fold', member, 4);
    await check('member-unfold', member, 5);
  }
  await check('before-click', arrow, 0);
  await check('row-click', row, teamRoot ? 1 : 5);
  if (!teamRoot) {
    await check('finish-helper', () => window.builderProbe.finish(id, 'helper'), 4, true);
    await check('plain-team-fold', team, 2);
    await check('plain-team-unfold', team, 4);
    await check('finish-team', () => window.builderProbe.finish(id, 'team'), 1, true);
  }
  return results;
}
