// The runner: the devkit script that runs INSIDE the engine process (the installation's
// executable in Node mode, or the developer's Node for a server folder). It reports which
// AutoByteus runs the work, waits for the devkit's `run` command, calls the engine entry
// (`<serverRoot>/dist/index.js`: validateStandaloneApplicationPackage,
// startStandaloneApplicationHost and configureStandaloneApplication, DESIGN.md rule 9, third
// exception), and reports the result.
//
// Started for configure (`--operation configure --server-root <path>`), it loads the entry
// before its `engine` event and reports there whether the entry can configure, so `config`
// refuses an engine that cannot before it asks for a secret. For validate and host the entry is
// loaded only at `run`, after the devkit's minimum-version check (autobyteus-39 N-B6). The runner
// never logs or echoes a request: a configure request can carry a secret. It stays plain ESM with Node built-ins only, because Node 22 and the Node inside
// the desktop app's Electron both run it.
//
// Stop rule: one idempotent closeOnce() closes the host, within the server's own 10 s
// shutdown budget, and exits. IPC `stop`, SIGINT, SIGTERM, SIGHUP (terminal close) and a lost
// IPC channel (the devkit died) all start it, so a host never outlives its devkit command on
// any operating system.
//
// Output never ends a stop: stdout and stderr are the developer's terminal, and once that is
// gone every write fails (EIO, EPIPE). Node raises such a failure as an unhandled error that
// ends the process, and the host logs through process.stdout, so the first log line of close()
// would end this process mid-close. The runner ignores write errors on both streams from its
// start.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import type {
  EngineCommand,
  EngineConfigureRequest,
  EngineEvent,
  EngineHostRequest,
  EngineKind,
  EngineRunCommand,
  EngineValidateRequest,
} from './engine-protocol.js';

// The first of the stop rule's budgets (see ENGINE_STOP_TIMEOUT_MS in the controller): this one
// is the shortest, so a host that will not close ends the runner before the controller force-kills.
const CLOSE_BUDGET_MS = 10_000;

type EngineHostHandle = { url: string; close: () => Promise<void> };

type EngineEntry = {
  validateStandaloneApplicationPackage: (input: {
    packageRoot: string;
    localApplicationId: string;
  }) => Promise<void>;
  startStandaloneApplicationHost: (input: {
    packageRoot: string;
    localApplicationId: string;
    appDataDir: string;
    host: string | null;
    port: number | null;
    publicBaseUrl: string | null;
  }) => Promise<EngineHostHandle>;
  // From autobyteus-39 on; an older engine has no such export.
  configureStandaloneApplication?: (input: {
    packageRoot: string;
    localApplicationId: string;
    appDataDir: string;
    changes: EngineConfigureRequest['changes'];
  }) => Promise<unknown>;
};

// The devkit's controller and `config` refuse with the same line when the `engine` event says
// the entry cannot configure; this is the runner's own second guard at `run`.
const CANNOT_CONFIGURE = 'This AutoByteus cannot configure standalone applications. Update AutoByteus.';

const canConfigure = (entry: EngineEntry): boolean => typeof entry.configureStandaloneApplication === 'function';

const describeError = (error: unknown): string => (
  error instanceof Error ? error.message : String(error)
);

const send = (event: EngineEvent): Promise<void> => new Promise((resolve) => {
  if (!process.connected || !process.send) {
    resolve();
    return;
  }
  try {
    process.send(event, () => resolve());
  } catch {
    resolve();
  }
});

const readArgument = (name: string): string | undefined => {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
};

const readKind = (): EngineKind => {
  const value = readArgument('--kind');
  if (value === 'installation' || value === 'serverFolder') {
    return value;
  }
  throw new Error("The engine runner needs --kind 'installation' or 'serverFolder'.");
};

// The installation's AutoByteus version: the desktop app's own package.json inside its asar.
const readInstalledVersion = (): string => {
  const resourcesPath = (process as NodeJS.Process & { resourcesPath?: string }).resourcesPath;
  if (!resourcesPath) {
    throw new Error('process.resourcesPath is not set');
  }
  const parsed = JSON.parse(
    fs.readFileSync(path.join(resourcesPath, 'app.asar', 'package.json'), 'utf8'),
  ) as { version?: unknown };
  if (typeof parsed.version !== 'string' || !parsed.version) {
    throw new Error('app.asar/package.json has no version');
  }
  return parsed.version;
};

let hostStart: Promise<EngineHostHandle> | null = null;
let operationStarted = false;
let closing: Promise<never> | null = null;

const exitAfterSend = async (code: number, event: EngineEvent | null): Promise<never> => {
  if (event) {
    await send(event);
  }
  process.exit(code);
};

const withinBudget = async (work: Promise<void>): Promise<void> => {
  let timer: NodeJS.Timeout | null = null;
  try {
    await Promise.race([
      work,
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(
          () => reject(new Error(`closing the host took longer than ${CLOSE_BUDGET_MS}ms`)),
          CLOSE_BUDGET_MS,
        );
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

// Closes the host once, whichever trigger arrives first (and again). A stop that arrives
// while the host is still starting waits for the start to settle, then closes it.
const closeOnce = (): Promise<never> => {
  closing ??= (async () => {
    let handle: EngineHostHandle | null = null;
    if (hostStart) {
      handle = await hostStart.catch(() => null);
    }
    if (!handle) {
      return exitAfterSend(0, null);
    }
    try {
      await withinBudget(handle.close());
    } catch (error) {
      console.error(`The AutoByteus engine could not close the host: ${describeError(error)}`);
      return exitAfterSend(1, null);
    }
    return exitAfterSend(0, { event: 'closed' });
  })();
  return closing;
};

const fail = async (error: unknown): Promise<void> => {
  if (closing) {
    return;
  }
  await exitAfterSend(1, { event: 'failed', message: describeError(error) });
};

const loadEngineEntry = async (serverRoot: string): Promise<EngineEntry> => {
  try {
    return await import(pathToFileURL(path.join(serverRoot, 'dist', 'index.js')).href) as EngineEntry;
  } catch (error) {
    throw new Error(`Could not load the AutoByteus engine from ${serverRoot}: ${describeError(error)}`);
  }
};

const runValidate = async (request: EngineValidateRequest): Promise<void> => {
  const entry = await loadEngineEntry(request.serverRoot);
  await entry.validateStandaloneApplicationPackage({
    packageRoot: request.packageRoot,
    localApplicationId: request.localApplicationId,
  });
  await exitAfterSend(0, { event: 'valid' });
};

const runConfigure = async (request: EngineConfigureRequest): Promise<void> => {
  const entry = await loadEngineEntry(request.serverRoot);
  if (!canConfigure(entry)) {
    throw new Error(CANNOT_CONFIGURE);
  }
  const result = await entry.configureStandaloneApplication!({
    packageRoot: request.packageRoot,
    localApplicationId: request.localApplicationId,
    appDataDir: request.appDataDir,
    changes: request.changes,
  });
  await exitAfterSend(0, { event: 'configured', result: result as Extract<EngineEvent, { event: 'configured' }>['result'] });
};

const runHost = async (request: EngineHostRequest): Promise<void> => {
  const entry = await loadEngineEntry(request.serverRoot);
  hostStart = entry.startStandaloneApplicationHost({
    packageRoot: request.packageRoot,
    localApplicationId: request.localApplicationId,
    appDataDir: request.appDataDir,
    host: request.host,
    port: request.port,
    publicBaseUrl: request.publicBaseUrl,
  });
  const handle = await hostStart;
  if (!closing) {
    await send({ event: 'ready', url: handle.url });
  }
};

const run = async (command: EngineRunCommand): Promise<void> => {
  if (operationStarted) {
    return;
  }
  operationStarted = true;
  try {
    if (command.operation === 'validate') {
      await runValidate(command);
    } else if (command.operation === 'configure') {
      await runConfigure(command);
    } else {
      await runHost(command);
    }
  } catch (error) {
    await fail(error);
  }
};

// (The devkit's shutdown helper has the same few lines for the devkit's own output: the runner
// imports no devkit module, only Node built-ins and the engine entry.)
const ignoreOutputErrors = (): void => {
  for (const stream of [process.stdout, process.stderr]) {
    stream.on('error', () => undefined);
  }
};

const main = async (): Promise<void> => {
  ignoreOutputErrors();
  const kind = readKind();
  if (!process.send) {
    throw new Error('The engine runner is started by the AutoByteus devkit, with an IPC channel.');
  }
  process.on('message', (message: unknown) => {
    const command = message as EngineCommand | null;
    if (command?.command === 'stop') {
      void closeOnce();
    } else if (command?.command === 'run') {
      void run(command);
    }
  });
  process.on('disconnect', () => void closeOnce());
  process.on('SIGINT', () => void closeOnce());
  process.on('SIGTERM', () => void closeOnce());
  // `on`, never `once`: SIGHUP can arrive twice (the shell forwards it and the hang-up follows),
  // and a second one with no listener would take the default action, which kills this process.
  process.on('SIGHUP', () => void closeOnce());
  let autobyteusVersion: string | null = null;
  if (kind === 'installation') {
    try {
      autobyteusVersion = readInstalledVersion();
    } catch (error) {
      await fail(new Error(`Could not read the AutoByteus version of this installation: ${describeError(error)}`));
      return;
    }
  }
  if (readArgument('--operation') !== 'configure') {
    await send({ event: 'engine', autobyteusVersion });
    return;
  }
  const serverRoot = readArgument('--server-root');
  if (!serverRoot) {
    throw new Error('The engine runner needs --server-root for --operation configure.');
  }
  let entry: EngineEntry;
  try {
    entry = await loadEngineEntry(serverRoot);
  } catch (error) {
    await fail(error);
    return;
  }
  await send({ event: 'engine', autobyteusVersion, canConfigure: canConfigure(entry) });
};

main().catch((error: unknown) => {
  console.error(describeError(error));
  process.exit(1);
});
