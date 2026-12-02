// api685: lostStopSequence on this run's real (b) recordings, and on copies mutated by hand.
import fs from 'node:fs';
const { lostStopSequence } = await import('/tmp/api685/clone-e/autobyteus-web/tests/e2e/fixtures/stop-generation-wire.mjs');
const L = { stop: 'Stop generation', stopping: 'Stopping…' };
const out = [];
for (const i of [1, 2, 3]) {
  const d = JSON.parse(fs.readFileSync(`/tmp/api685/f-stop-${i}/evidence.json`, 'utf8'));
  for (const id of ['SGD-05', 'SGD-06']) {
    const { button, dropAt } = d.cases[id].b;
    const real = lostStopSequence(button, dropAt, L);
    const offeredEarly = lostStopSequence(button, (real.offeredAt ?? 0) + 1, L);
    const sendBetween = lostStopSequence([button[0], [button[0][0] + 5, 'Send message', false, true], ...button.slice(1)], dropAt, L);
    const neverStopping = lostStopSequence(button.filter(([, l]) => l !== L.stopping), dropAt, L);
    const noDrop = lostStopSequence(button, null, L);
    out.push({ run: i, id, real: real.ok, offeredEarly: offeredEarly.ok, sendBetween: sendBetween.ok, neverStopping: neverStopping.ok, noDrop: noDrop.ok,
      why: { offeredEarly: offeredEarly.why, sendBetween: sendBetween.why, neverStopping: neverStopping.why, noDrop: noDrop.why } });
  }
}
// Round C's falsely failed recording (SGD-06 (b), reconnect at 263 ms): the old fixed 300 ms sample failed it.
const roundC = [[45, 'Stopping…', true, false], [263, 'Stop generation', false, true]];
out.push({ roundC_sgd06_b: lostStopSequence(roundC, 31, L), note: 'dropAt 31 ms taken from the same run\'s (a) drop; (b) did not record its own' });
console.log(JSON.stringify(out, null, 1));
