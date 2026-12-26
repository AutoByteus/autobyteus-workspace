// API-15, API-16: a team member on the scripted Antigravity CLI. Its program ends in its turn (CR-001); then a message
// that is not sent: the person stops a turn, the sign-in expires, he sends, signs in again and sends.
import fs from 'node:fs';

export default async (ctx) => {
  const { cli, node, pair, checks, note, sleep, until, families, failureEntries } = ctx;
  const member = '/helper';
  const rows = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : []);
  const launches = () => rows(cli.processLog).filter((row) => row.event === 'launch');
  const ended = (pid) => rows(cli.processLog).some((row) => row.pid === pid && row.event === 'exit');
  const call = (id) => `CALL_TOOL:{"name":"record_result","arguments":{"note":"${id}"}}`;
  const outcome = async (id) => until(`the tool outcome of ${id}`, () => rows(cli.toolLog).find((row) => row.arguments?.note === id), Boolean, 90_000);
  const ran = async (t, label, id) => {
    const sent = await node.say(pair, call(id), member);
    const result = await outcome(id);
    t.check(`${label}: the application's tool ran`, JSON.stringify(result.result ?? result.error).includes(`APP result ${id} stored`), { sent, result: result.result ?? result.error });
  };
  const failedCount = () => families(pair).filter((family) => family === 'RUN_FAILED').length;
  const told = async () => (await node.told(pair)).filter((event) => event.family === 'RUN_FAILED').map((event) => event.errorMessage);
  const page = () => node.conversation(pair, member);
  const holding = async () => {
    await node.say(pair, 'HOLD_TURN', member);
    await until('the member is working', page, (now) => now.working === true, 60_000);
    await sleep(1_500);
  };
  const attachedAgain = async (t, label, failures) => {
    const binding = await until('binding ATTACHED', () => node.binding(pair), (now) => now.status === 'ATTACHED', 30_000).catch(() => node.binding(pair));
    t.check(`${label}: binding ATTACHED, last error cleared`, binding.status === 'ATTACHED' && binding.lastErrorMessage === null, binding);
    t.check(`${label}: one RUN_STARTED, ${failures} RUN_FAILED in all`, families(pair).filter((family) => family === 'RUN_STARTED').length === 1 && failedCount() === failures, families(pair));
    t.check(`${label}: the conversation no longer reads ended`, (await page()).ended === false);
  };
  const all = [];

  const first = checks('API-15');
  await ran(first, 'baseline', 'agy-hello');
  await holding();
  const live = launches().filter((row) => !ended(row.pid)).map((row) => row.pid);
  first.check('a CLI process of the member is running its turn', live.length > 0, live);
  const pid = live.at(-1);
  process.kill(pid, 'SIGKILL');
  await until('RUN_FAILED after the program ended', failedCount, (count) => count >= 1, 60_000);
  await sleep(2_500);
  const afterDeath = await node.binding(pair);
  first.check('program ended in the turn: FAILED with a text', afterDeath.status === 'FAILED' && Boolean(afterDeath.lastErrorMessage), afterDeath);
  first.check('one RUN_FAILED, told with a text', failedCount() === 1 && (await told()).length === 1 && Boolean((await told())[0]), await told());
  note(`conversation after the program ended: ${JSON.stringify({ cards: failureEntries(await page()).map((entry) => entry.message), ended: (await page()).ended, working: (await page()).working })}`);
  await ran(first, 'the next message', 'agy-back');
  await attachedAgain(first, 'after the next message', 1);
  all.push(...first.failed);

  const second = checks('API-16');
  await holding();
  const interrupted = await node.rest('POST', `${await node.pagePath()}/agent-conversations/${encodeURIComponent(pair)}/interrupt?member=${encodeURIComponent(member)}`);
  second.check('the Stop of the turn is accepted', interrupted.status === 200, interrupted);
  await until('the member stopped', page, (now) => now.working === false, 60_000);
  await sleep(3_000);
  second.check('a Stop is no failure', failedCount() === 1 && (await node.binding(pair)).status !== 'FAILED', families(pair));
  const before = launches().length;
  fs.writeFileSync(cli.signedOut, '');
  const sent = await node.say(pair, call('agy-unsent'), member);
  await until('RUN_FAILED for the message that was not sent', failedCount, (count) => count >= 2, 60_000);
  await sleep(2_500);
  second.check('the message started a new CLI process, which was signed out', launches().length > before && !rows(cli.toolLog).some((row) => row.arguments?.note === 'agy-unsent'), { sent, launches: launches().length - before });
  const afterUnsent = await node.binding(pair);
  second.check('message not sent: FAILED with a text', afterUnsent.status === 'FAILED' && Boolean(afterUnsent.lastErrorMessage), afterUnsent);
  second.check('one more RUN_FAILED, told with a text', failedCount() === 2 && (await told()).length === 2 && (await told()).every(Boolean), await told());
  note(`conversation after the unsent message: ${JSON.stringify({ cards: failureEntries(await page()).map((entry) => entry.message), ended: (await page()).ended, working: (await page()).working })}`);
  fs.rmSync(cli.signedOut);
  await ran(second, 'signed in again, the next message', 'agy-after');
  await attachedAgain(second, 'after signing in', 2);
  all.push(...second.failed);
  return all;
};
