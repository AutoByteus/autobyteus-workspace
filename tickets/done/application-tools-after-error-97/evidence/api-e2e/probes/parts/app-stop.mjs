// API-21: the application stops a run that is FAILED and one that failed and worked again. Run last.
export default async (ctx) => {
  const { which, cli, standin, node, solo, pair, checks, note, sleep, until, subjects, cliPids, stored, answered, failureEntries, families, attachedClean, folder } = ctx;
  const allFailed = [];
  // API-21: the application stops a run that failed and worked again, and one that is FAILED.
  {
    const t = checks('API-21');
    // The team fails and works again first, so it is a recovered run when it is stopped.
    await node.say(pair, 'AFT:refuse#team-stop');
    await node.bindingReads(pair, 'FAILED');
    await sleep(1_500);
    await node.say(pair, 'AFT:record#team-stop-ok');
    t.check('team: worked again before the Stop', answered(await stored('team-stop-ok'), 'team-stop-ok'));
    await node.bindingReads(pair, 'ATTACHED');
    await sleep(1_500);
    t.check('team: journal holds the failure before the Stop', families(pair).join() === 'RUN_STARTED,RUN_FAILED', families(pair));
    await node.say(solo, 'AFT:refuse#single-stop');
    await node.bindingReads(solo, 'FAILED');
    await sleep(1_500);
    for (const [name, bindingId, state] of [['single (FAILED)', solo, 'FAILED'], ['team (recovered)', pair, 'ATTACHED']]) {
      t.check(`${name}: state before the Stop`, (await node.binding(bindingId)).status === state);
      await node.q('stop', { bindingId });
      await node.bindingReads(bindingId, 'TERMINATED');
      await sleep(5_000);
      const binding = await node.binding(bindingId);
      t.check(`${name}: stays TERMINATED`, binding.status === 'TERMINATED', binding);
      t.check(`${name}: RUN_TERMINATED is the last thing journalled`, families(bindingId).at(-1) === 'RUN_TERMINATED', families(bindingId));
    }
    allFailed.push(...t.failed);
  }
  return allFailed;
};
