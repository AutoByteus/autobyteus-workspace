// A stand-in devkit command, run as its own process: resolves the installation given by
// --autobyteus, starts the engine host as `start` does, prints READY, and waits for a
// Ctrl-C (SIGINT) or SIGTERM like the real commands. Used to prove the stop rules with real
// signals and a real engine process.
import { resolveAutoByteusInstallation } from '../../dist/engine/autobyteus-installation.js';
import { startEngineHost } from '../../dist/engine/autobyteus-engine-controller.js';
import { waitForDevelopmentShutdown } from '../../dist/development/development-process-lifetime.js';

const location = process.argv[2];
const installation = await resolveAutoByteusInstallation({ explicitPath: location });
const host = await startEngineHost(installation, {
  packageRoot: '/unused/package',
  localApplicationId: 'sample-app',
  appDataDir: '/unused/data',
  host: '127.0.0.1',
  port: 4321,
  publicBaseUrl: null,
});
console.log(`READY ${host.url}`);
await Promise.race([
  waitForDevelopmentShutdown(host.stop),
  host.exited.then((error) => { throw error; }),
]);
console.log('STOPPED');
