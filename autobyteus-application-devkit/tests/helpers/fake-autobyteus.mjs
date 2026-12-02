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

const writeEngine = async (serverRoot, packageName, behavior) => {
  await fs.mkdir(path.join(serverRoot, 'dist'), { recursive: true });
  await fs.writeFile(
    path.join(serverRoot, 'package.json'),
    `${JSON.stringify({ name: packageName, type: 'module' })}\n`,
  );
  await fs.writeFile(path.join(serverRoot, 'dist', 'index.js'), ENGINE_STUB);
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
