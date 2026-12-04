// Fakes for the AutoByteus engine, for tests of the devkit's engine boundary.
// They are real folders and real processes: the devkit's runner imports the fake
// `dist/index.js` exactly as it imports an installation's.
import fs from 'node:fs/promises';
import path from 'node:path';

const ENGINE_STUB = `import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const serverRoot = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const behavior = JSON.parse(fs.readFileSync(path.join(serverRoot, 'behavior.json'), 'utf8'));
const log = (line) => fs.appendFileSync(path.join(serverRoot, 'events.log'), line + '\\n');
// What a real entry might print when it loads; the runner's stdout is the developer's terminal.
if (behavior.printOnLoad) process.stdout.write(behavior.printOnLoad + '\\n');
export const validateStandaloneApplicationPackage = async (input) => {
  log('validate ' + input.localApplicationId + ' pid=' + process.pid);
  if (behavior.validateError) throw new Error(behavior.validateError);
};
export const startStandaloneApplicationHost = async (input) => {
  log('start pid=' + process.pid + ' port=' + input.port + ' data=' + input.appDataDir);
  if (behavior.exitBeforeReady) process.exit(3);
  if (behavior.crashAfterReady) setTimeout(() => process.exit(5), 300);
  return {
    url: 'http://127.0.0.1:' + (input.port ?? 1234),
    close: async () => {
      log('close pid=' + process.pid);
      // The real host logs while it closes (to process.stdout). With the terminal gone each of
      // these writes fails; the runner must keep closing.
      if (behavior.writeOnClose) {
        for (let index = 0; index < 20; index += 1) {
          process.stdout.write('closing the host, line ' + index + '\\n');
          await new Promise((resolve) => setTimeout(resolve, 20));
        }
      }
      if (behavior.hangOnClose) await new Promise(() => {});
      // A close that never yields: the engine's event loop is blocked, so only a kill ends it.
      if (behavior.blockOnClose) { const end = Date.now() + 120000; while (Date.now() < end) {} }
    },
  };
};
`;

// configureStandaloneApplication (autobyteus-39), left out for an engine from before it
// (behavior.noConfigure). It records the changes it received in received.json, the fake's own
// file, so a test can prove a secret reached the engine and appeared in no output.
const CONFIGURE_STUB = `
const DEFAULT_RESULT = {
  fields: [
    { key: 'greeting', kind: 'text', required: false, value: 'hello', valueSource: 'DEFAULT', secretState: null, issue: null },
    { key: 'apiKey', kind: 'secret', required: true, value: null, valueSource: null, secretState: 'NOT_SET', issue: null },
  ],
  ready: false,
  issues: [{ fieldKey: 'apiKey', message: 'API key is not set.' }],
};
export const configureStandaloneApplication = async (input) => {
  log('configure ' + input.localApplicationId + ' pid=' + process.pid + ' changes='
    + input.changes.map((change) => change.key + ':' + change.action).join(','));
  fs.writeFileSync(path.join(serverRoot, 'received.json'), JSON.stringify(input));
  if (behavior.printOnConfigure) process.stdout.write(behavior.printOnConfigure + '\\n');
  if (behavior.configureError) throw new Error(behavior.configureError);
  return behavior.configureResult ?? DEFAULT_RESULT;
};
`;

const writeEngine = async (serverRoot, packageName, behavior) => {
  await fs.mkdir(path.join(serverRoot, 'dist'), { recursive: true });
  await fs.writeFile(
    path.join(serverRoot, 'package.json'),
    `${JSON.stringify({ name: packageName, type: 'module' })}\n`,
  );
  await fs.writeFile(
    path.join(serverRoot, 'dist', 'index.js'),
    behavior.noConfigure ? ENGINE_STUB : ENGINE_STUB + CONFIGURE_STUB,
  );
  await fs.writeFile(path.join(serverRoot, 'behavior.json'), JSON.stringify(behavior));
  return serverRoot;
};

// A built `autobyteus-server-ts` folder (the repository case): run by the developer's Node.
export const createFakeServerFolder = async (root, behavior = {}) => {
  await writeEngine(root, 'autobyteus-server-ts', behavior);
  return { location: root, serverRoot: root, logPath: path.join(root, 'events.log') };
};

// A macOS-shaped installation. Its executable is a Node script that sets
// `process.resourcesPath` as the desktop's Electron does, then runs the script it is given.
// The default version is above any minimum the devkit records, so a test that is not about
// the minimum never meets it.
export const FAKE_INSTALLATION_VERSION = '99.0.0';

export const createFakeInstallation = async (
  root,
  { version = FAKE_INSTALLATION_VERSION, behavior = {} } = {},
) => {
  const appRoot = path.join(root, 'AutoByteus.app');
  const resources = path.join(appRoot, 'Contents', 'Resources');
  const executable = path.join(appRoot, 'Contents', 'MacOS', 'AutoByteus');
  await fs.mkdir(path.dirname(executable), { recursive: true });
  // Explicit ESM, wherever the folder is (the nearest package.json decides how Node reads the file).
  await fs.writeFile(path.join(path.dirname(executable), 'package.json'), '{"type":"module"}\n');
  await fs.writeFile(
    executable,
    `#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
process.resourcesPath = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'Resources');
await import(pathToFileURL(process.argv[2]).href);
`,
    { mode: 0o755 },
  );
  await fs.mkdir(path.join(resources, 'app.asar'), { recursive: true });
  await fs.writeFile(
    path.join(resources, 'app.asar', 'package.json'),
    `${JSON.stringify({ name: 'autobyteus', version })}\n`,
  );
  const serverRoot = path.join(resources, 'server');
  await writeEngine(serverRoot, 'autobyteus-server-ts', behavior);
  return { location: appRoot, executable, serverRoot, logPath: path.join(serverRoot, 'events.log') };
};

// The changes the fake configure export received, or null when it was never called.
export const readReceivedConfigure = async (serverRoot) => {
  try {
    return JSON.parse(await fs.readFile(path.join(serverRoot, 'received.json'), 'utf8'));
  } catch {
    return null;
  }
};

export const readEngineLog = async (logPath) => {
  try {
    return (await fs.readFile(logPath, 'utf8')).split('\n').filter(Boolean);
  } catch {
    return [];
  }
};

export const isProcessAlive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

export const pidFromLog = (lines, prefix) => {
  const line = lines.find((candidate) => candidate.startsWith(prefix));
  const match = line?.match(/pid=(\d+)/);
  return match ? Number(match[1]) : null;
};
