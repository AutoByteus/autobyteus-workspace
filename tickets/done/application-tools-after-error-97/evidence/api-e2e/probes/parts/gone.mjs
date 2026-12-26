// API-13 (Codex) / API-14 (Claude): after a failed turn the run's CLI program ends; the next message starts it again.
export default async (ctx) => {
  const { which, cli, standin, node, solo, pair, checks, note, sleep, until, subjects, cliPids, stored, answered, failureEntries, families, attachedClean, folder } = ctx;
  const allFailed = [];
  // API-13: after a failed turn the run's CLI program ends; the next message starts it again.
  {
    const t = checks(which === 'codex' ? 'API-13' : 'API-14');
    for (const { name, bindingId } of subjects) {
      await node.say(bindingId, `AFT:refuse#${name}-gone`);
      await node.bindingReads(bindingId, 'FAILED');
    }
    await sleep(2_500);
    const before = Object.fromEntries(subjects.map(({ name, bindingId }) => [name, families(bindingId)]));
    const pids = cliPids(node.server.child.pid);
    t.check('the node runs its own CLI processes', pids.length > 0, pids);
    for (const pid of pids) process.kill(pid, 'SIGKILL');
    await until('the CLI processes are gone', () => cliPids(node.server.child.pid), (now) => !pids.some((pid) => now.includes(pid)), 20_000);
    await sleep(6_000);
    for (const { name, bindingId } of subjects) {
      const binding = await node.binding(bindingId);
      note(`${name}: after the program ended, idle: ${JSON.stringify(binding)}; journal ${JSON.stringify(families(bindingId))}`);
      t.check(`${name}: still FAILED (not reported ended)`, binding.status === 'FAILED' && !families(bindingId).includes('RUN_TERMINATED'), binding);
      // A single agent that has not worked since its told failure tells nothing new. A team also tells an error that names
      // no turn, each time (design SR-005; the team reporter of base a7fef927d4 told every member ERROR).
      const added = families(bindingId).slice(before[name].length);
      const allowed = name === 'team' ? added.length === 0 || (added.join() === 'RUN_FAILED' && /closed/i.test(binding.lastErrorMessage ?? '')) : added.length === 0;
      t.check(`${name}: what the program's end while at rest told: ${added.join() || 'nothing'}`, allowed, { added, lastErrorMessage: binding.lastErrorMessage });
    }
    for (const { name, bindingId, member } of subjects) {
      const id = `${name}-back`;
      const sent = await node.say(bindingId, `AFT:record#${id}`);
      t.check(`${name}: the next message is accepted`, sent.error === null, sent);
      const outputs = await stored(id);
      t.check(`${name}: a new CLI process runs the application's tool`, answered(outputs, id) && cliPids(node.server.child.pid).some((pid) => !pids.includes(pid)), outputs);
      const binding = await until('binding ATTACHED again', () => node.binding(bindingId), attachedClean, 30_000).catch(() => node.binding(bindingId));
      t.check(`${name}: ATTACHED again, last error cleared`, attachedClean(binding), binding);
      t.check(`${name}: conversation reads live`, (await node.conversation(bindingId, member)).ended === false);
    }
    allFailed.push(...t.failed);
  }
  return allFailed;
};
