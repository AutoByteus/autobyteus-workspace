// A host process the message-channel test can kill: the built supervisor and client with one backend loaded.
// Prints `loaded` when the backend is ready, then stays alive. Arguments: the backend entry module and a data folder.
import path from "node:path";
import { pathToFileURL } from "node:url";

const [entryModulePath, dataDir] = process.argv.slice(2);
const runtimeDir = path.resolve(import.meta.dirname, "../../../dist/application-engine/runtime");
const load = (file) => import(pathToFileURL(path.join(runtimeDir, file)).href);
const { ApplicationWorkerSupervisor } = await load("application-worker-supervisor.js");
const { ApplicationEngineClient } = await load("application-engine-client.js");

const child = new ApplicationWorkerSupervisor().start({
  cwd: dataDir,
  stdoutLogPath: path.join(dataDir, "logs", "worker.stdout.log"),
  stderrLogPath: path.join(dataDir, "logs", "worker.stderr.log"),
  stderrEcho: null,
});
const client = new ApplicationEngineClient();
client.attach(child);
await client.request("loadApplicationDefinition", {
  applicationId: "pkg::message-channel",
  entryModulePath,
  supportedExposures: {
    queries: true, commands: false, routes: false, graphql: false, notifications: true, eventHandlers: false, webSockets: true,
  },
  storage: { rootPath: dataDir },
  declaredAgentToolNames: [],
});
process.stdout.write("loaded\n");
