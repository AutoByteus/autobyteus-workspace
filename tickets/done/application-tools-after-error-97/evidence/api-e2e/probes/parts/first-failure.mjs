// API-24: the text of a single agent's failure, on fresh runs: the first failure of each run, then (where the run is
// reported again) a second one after it worked. Fresh runs one after another; `ab97-runs.json` in the temp folder may
// set `{ "runs": n, "second": false }`.
import fs from 'node:fs';
import os from 'node:os';
export default async (ctx) => {
  const { cli, standin, node, model, folder, note, sleep, until, stored } = ctx;
  const config = `${os.tmpdir()}/ab97-runs.json`;
  const { runs = 10, second: wantSecond = true } = fs.existsSync(config) ? JSON.parse(fs.readFileSync(config, 'utf8')) : {};
  const tally = { first: { text: 0, none: 0 }, second: { text: 0, none: 0, notReported: 0 } };
  const stamp = Date.now();
  for (let k = 1; k <= runs; k += 1) {
    const name = `ff${stamp}-${k}`;
    const { bindingId } = await node.q('startSolo', { launchRequestId: name, runtimeKind: cli.runtimeKind, model, workspace: `${folder}/workspace` });
    await node.say(bindingId, `AFT:record#${name}-hello`);
    await stored(`${name}-hello`);
    const failures = async () => (await node.told(bindingId)).filter((event) => event.family === 'RUN_FAILED');
    await node.say(bindingId, `AFT:refuse#${name}-one`);
    const first = await until('the first RUN_FAILED', async () => (await failures())[0], Boolean, 60_000);
    tally.first[first.errorMessage ? 'text' : 'none'] += 1;
    await sleep(500);
    if (!wantSecond) {
      note(`run ${k}: first ${first.errorMessage ? 'with text' : 'WITHOUT text'}`);
      await node.q('stop', { bindingId });
      await node.bindingReads(bindingId, 'TERMINATED');
      continue;
    }
    await sleep(1_000);
    await node.say(bindingId, `AFT:record#${name}-ok`);
    await stored(`${name}-ok`);
    await sleep(1_000);
    await node.say(bindingId, `AFT:refuse#${name}-two`);
    const second = await until('the second RUN_FAILED', async () => (await failures())[1], Boolean, 8_000).catch(() => null);
    if (!second) tally.second.notReported += 1;
    else tally.second[second.errorMessage ? 'text' : 'none'] += 1;
    await sleep(1_000);
    note(`run ${k}: first ${first.errorMessage ? 'with text' : 'WITHOUT text'}; second ${second ? (second.errorMessage ? 'with text' : 'WITHOUT text') : 'not reported'}; binding ${JSON.stringify(await node.binding(bindingId))}`);
    await node.q('stop', { bindingId });
    await node.bindingReads(bindingId, 'TERMINATED');
  }
  console.log(`TALLY first failures: ${JSON.stringify(tally.first)}; second failures: ${JSON.stringify(tally.second)}`);
  return [];
};
