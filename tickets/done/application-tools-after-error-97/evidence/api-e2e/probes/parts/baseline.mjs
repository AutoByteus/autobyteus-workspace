// The application tool works on fresh runs, so a later refusal would be the error's doing.
export default async (ctx) => {
  const { which, cli, standin, node, solo, pair, checks, note, sleep, until, subjects, cliPids, stored, answered, failureEntries, families, attachedClean, folder } = ctx;
  const allFailed = [];
  for (const { name, bindingId } of subjects) {
    const t = checks(which === 'codex' ? 'API-10' : 'API-14');
    await node.say(bindingId, `AFT:record#${name}-hello`);
    t.check(`${name}: baseline tool call reaches the application`, answered(await stored(`${name}-hello`), `${name}-hello`), standin.outputsOf(`${name}-hello`));
    allFailed.push(...t.failed);
  }
  return allFailed;
};
