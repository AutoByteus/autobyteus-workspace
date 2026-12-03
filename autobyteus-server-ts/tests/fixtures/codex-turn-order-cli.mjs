// Provider-free, test-owned JSON-RPC child for the turn-order gate (autobyteus-688 C-3). No Codex binary, model or
// credentials. `turn/start` answers its turn and sends `turn/started` before its reply (the run's claim still active) or,
// after `test/startedAfterResult`, after it (the result applied first). `test/notify` sends any notification the test
// scripts (the turn's output and its completion). `turn/steer` answers the turn it steered into.
import readline from 'node:readline';
let nextThread = 1;
let startedAfterResult = false;
const requests = [];
const send = value => process.stdout.write(`${JSON.stringify(value)}\n`);
const notify = (method, params) => send({ method, params });
for await (const line of readline.createInterface({ input: process.stdin })) {
  const { id, method, params = {} } = JSON.parse(line);
  if (id === undefined) continue;
  requests.push({ method, params });
  let result = {};
  if (method === 'thread/start') result = { thread: { id: `order-thread-${nextThread++}` } };
  if (method === 'test/startedAfterResult') startedAfterResult = true;
  if (method === 'test/notify') notify(params.method, params.params);
  if (method === 'test/requests') result = requests;
  if (method === 'turn/steer') result = { turnId: params.expectedTurnId };
  if (method === 'turn/start') {
    const turn = { id: `${params.threadId}-turn-${requests.filter((r) => r.method === 'turn/start').length}`, status: 'inProgress' };
    if (startedAfterResult) {
      // Late enough that the run has applied the result: its input waits forwarded for its turn's start.
      send({ id, result: { turn } });
      setTimeout(() => notify('turn/started', { threadId: params.threadId, turn }), 100);
      continue;
    }
    notify('turn/started', { threadId: params.threadId, turn });
    result = { turn };
  }
  send({ id, result });
}
