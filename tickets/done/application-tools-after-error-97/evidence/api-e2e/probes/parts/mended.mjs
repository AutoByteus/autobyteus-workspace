// API-10 (Codex) / API-14 (Claude): an error the CLI mends by itself in the middle of a turn, then the application tool.
export default async (ctx) => {
  const { which, cli, standin, node, solo, pair, checks, note, sleep, until, subjects, cliPids, stored, answered, failureEntries, families, attachedClean, folder } = ctx;
  const allFailed = [];
  // API-10 / API-14: the CLI meets an error it mends by itself in the middle of a turn, then the application's tool.
  for (const { name, bindingId } of subjects) {
    const t = checks(which === 'codex' ? 'API-10' : 'API-14');
    const id = `${name}-mend`;
    const since = Date.now();
    await node.say(bindingId, `AFT:mend#${id}`);
    const outputs = await stored(id);
    await sleep(1_500);
    t.check(`${name}: the provider interrupted the answer once`, cli.interrupted(id));
    if (cli.retryReported) {
      const notices = cli.notices(since).filter((each) => each.method === 'error');
      t.check(`${name}: the CLI reported it as an error it retries (willRetry)`, cli.retryReported(notices), notices.map((each) => [each.willRetry, each.message]));
    }
    t.check(`${name}: the application's tool ran after the error`, answered(outputs, id), outputs);
    const binding = await node.binding(bindingId);
    t.check(`${name}: binding ATTACHED, no last error`, attachedClean(binding), binding);
    t.check(`${name}: no RUN_FAILED journalled`, !families(bindingId).includes('RUN_FAILED'), families(bindingId));
    t.check(`${name}: the application was told no failure`, !(await node.told(bindingId)).some((event) => event.family === 'RUN_FAILED'));
    allFailed.push(...t.failed);
  }
  return allFailed;
};
