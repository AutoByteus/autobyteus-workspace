// Loaded only by the --settings=settle probe in its disposable Studio child.
// Simulate a listener that never creates a state. Leave detection, turn storage,
// fallback lookup, clocks, streams and GraphQL untouched.
import { UsageLimitListener } from '../../../../autobyteus-server-ts/dist/run-events/listeners/usage-limit-listener.js';

UsageLimitListener.prototype.handle = async function (event) {
  // The host's WARN level suppresses console.info. Record the intercepted run for the probe.
  process.stderr.write('AC-030 held listener for ' + event.agentRunId + '\n');
};
