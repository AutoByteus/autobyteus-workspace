// API-12 (Codex) / API-14 (Claude): turns that really fail, each followed by a turn that works.
export default async (ctx) => {
  const { which, cli, standin, node, solo, pair, checks, note, sleep, until, subjects, cliPids, stored, answered, failureEntries, families, attachedClean, folder } = ctx;
  const allFailed = [];
  // API-12: a turn really fails (refused, then a usage limit), and the next message works.
  for (const { name, bindingId, member } of subjects) {
    const t = checks(which === 'codex' ? 'API-12' : 'API-14');
    const before = families(bindingId).filter((each) => each === 'RUN_FAILED').length;
    const toldBefore = (await node.told(bindingId)).filter((event) => event.family === 'RUN_FAILED').length;
    const failuresBefore = failureEntries(await node.conversation(bindingId, member)).length;
    let failures = 0;
    for (const [index, what] of cli.rounds.entries()) {
      const round = index + 1;
      const id = `${name}-${what}${round}`;
      const since = Date.now();
      await node.say(bindingId, `AFT:${what}#${id}`);
      const failed = await node.bindingReads(bindingId, 'FAILED');
      failures += 1;
      await sleep(2_500);
      const notices = cli.notices(since);
      if (notices.length) note(`${name} ${what}: CLI notices ${JSON.stringify(notices.map((each) => [each.method, each.willRetry, each.turnStatus ?? each.threadStatus ?? each.info]))}`);
      t.check(`${name} round ${round} (${what}): binding FAILED with a text`, Boolean(failed.lastErrorMessage), failed);
      t.check(`${name} round ${round}: one RUN_FAILED for this turn (${failures} in all)`, families(bindingId).filter((each) => each === 'RUN_FAILED').length === before + failures, families(bindingId));
      const page = await node.conversation(bindingId, member);
      t.check(`${name} round ${round}: the conversation shows the failed turn and reads ended`, failureEntries(page).length === failuresBefore + failures && page.ended === true && page.working === false,
        { failures: failureEntries(page).map((entry) => entry.message), ended: page.ended, working: page.working });

      const ok = `${id}-ok`;
      await node.say(bindingId, `AFT:record#${ok}`);
      const outputs = await stored(ok);
      t.check(`${name} round ${round}: the next turn's application tool runs`, answered(outputs, ok), outputs);
      const binding = await until('binding ATTACHED again', () => node.binding(bindingId), attachedClean, 30_000).catch(() => node.binding(bindingId));
      t.check(`${name} round ${round}: ATTACHED again, last error cleared`, attachedClean(binding), binding);
      t.check(`${name} round ${round}: conversation no longer ended`, (await node.conversation(bindingId, member)).ended === false);
      t.check(`${name} round ${round}: no second RUN_STARTED, no extra RUN_FAILED`,
        families(bindingId).filter((each) => each === 'RUN_STARTED').length === 1 && families(bindingId).filter((each) => each === 'RUN_FAILED').length === before + failures, families(bindingId));
    }
    const told = (await node.told(bindingId)).filter((event) => event.family === 'RUN_FAILED');
    t.check(`${name}: the application's backend was told ${failures} failures, each with a text`, told.length === toldBefore + failures && told.every((event) => event.errorMessage), told.map((event) => event.errorMessage));
    allFailed.push(...t.failed);
  }
  return allFailed;
};
