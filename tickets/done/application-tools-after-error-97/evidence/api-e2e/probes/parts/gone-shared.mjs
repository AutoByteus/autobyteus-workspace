// API-25: two agent runs share one Codex app-server (same workspace); it dies while a child of its own is still alive.
// Is each run's next message accepted? Run the host with `ab97-lingering-child` in the temp folder.
export default async (ctx) => {
  const { cli, node, model, folder, note, sleep, until, stored, cliPids } = ctx;
  const stamp = Date.now();
  const runs = [];
  for (const letter of ['a', 'b']) {
    const name = `gs${stamp}-${letter}`;
    const { bindingId } = await node.q('startSolo', { launchRequestId: name, runtimeKind: cli.runtimeKind, model, workspace: `${folder}/workspace` });
    await node.say(bindingId, `AFT:record#${name}-hello`);
    await stored(`${name}-hello`);
    runs.push({ letter, name, bindingId });
  }
  await sleep(1_500);
  const pids = cliPids(node.server.child.pid);
  for (const pid of pids) process.kill(pid, 'SIGKILL');
  await until('the CLI processes are gone', () => cliPids(node.server.child.pid), (now) => !pids.some((pid) => now.includes(pid)), 20_000);
  await sleep(6_000);
  note(`killed ${JSON.stringify(pids)} holding ${runs.length} runs`);
  for (const { letter, name, bindingId } of runs) {
    const sends = [];
    for (let i = 0; i < 3; i += 1) {
      const sent = await node.say(bindingId, `AFT:record#${name}-back${i}`);
      sends.push(sent.error ?? 'accepted');
      if (!sent.error) break;
      await sleep(5_000);
    }
    note(`run ${letter}: sends ${JSON.stringify(sends)}; binding ${(await node.binding(bindingId)).status}`);
  }
  const count = (pattern) => node.server.output().split(pattern).length - 1;
  console.log(`node log: CODEX_THREAD_RELEASE_FAILED ${count('CODEX_THREAD_RELEASE_FAILED')}, "client is not started" ${count('client is not started')}`);
  return [];
};
