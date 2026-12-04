import { spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import semver from 'semver';
import {
  closeWithinTimeout,
  ProcessShutdownTimeoutError,
} from '../development/development-process-lifetime.js';
import type { AutoByteusInstallation } from './autobyteus-installation.js';
import type {
  EngineConfigureRequest,
  EngineEvent,
  EngineHostRequest,
  EngineValidateRequest,
  StandaloneConfigurationChange,
  StandaloneConfigurationResult,
} from './engine-protocol.js';
import { MINIMUM_AUTOBYTEUS_VERSION } from './minimum-autobyteus-version.js';

// The engine controller: the one devkit owner that starts, talks to and stops engine
// processes. A command never spawns the runner or reads its events itself.
//
// One engine process per operation. A configure engine's output belongs to stderr: its stdout
// goes to the devkit's stderr and its announcement line too, so the `config` command's stdout
// carries only the command's own lines (autobyteus-39 SR-007, SR-008). It is stopped by the IPC `stop` command, the stop that
// works on every operating system; the controller waits for the process to exit (the runner
// closes the host within 10 s), and only after ENGINE_STOP_TIMEOUT_MS force-kills it. It never
// uses a signal as the graceful stop.

const RUNNER_PATH = fileURLToPath(new URL('./autobyteus-engine-runner.js', import.meta.url));

// The stop rule's budgets, in the order they fire:
//   the runner gives up closing the host         10 s  (autobyteus-engine-runner.ts)
//   < the controller waits, then force-kills     15 s  ENGINE_STOP_TIMEOUT_MS
//   < the command's whole shutdown               30 s  ENGINE_COMMAND_SHUTDOWN_BUDGET_MS
// A command that waits for Ctrl-C passes the last one to waitForDevelopmentShutdown, so its own
// budget can never fire before the force-kill and leave an engine that did not close.
export const ENGINE_STOP_TIMEOUT_MS = 15_000;
export const ENGINE_COMMAND_SHUTDOWN_BUDGET_MS = 2 * ENGINE_STOP_TIMEOUT_MS;

export type EngineOptions = Readonly<{
  // Defaults to the minimum this devkit version records; tests pass their own.
  minimumAutobyteusVersion?: string;
  stopTimeoutMs?: number;
}>;

export type EngineHost = Readonly<{
  url: string;
  autobyteusVersion: string | null;
  // Idempotent. Closes the host in the engine process and waits for that process to exit.
  stop: () => Promise<void>;
  // Resolves only when the engine process ends without a requested stop (a crash).
  exited: Promise<Error>;
}>;

/** An engine started for `config` (autobyteus-39): its capability is known before `config` reads a secret. */
export type ConfigureEngine = Readonly<{
  autobyteusVersion: string | null;
  // Whether the engine entry exports configureStandaloneApplication.
  canConfigure: boolean;
  // One call of the export; the engine process ends after it. A SET_SECRET change's secret travels only over IPC.
  run: (changes: readonly StandaloneConfigurationChange[]) => Promise<StandaloneConfigurationResult>;
  // Idempotent. Waits for the engine process to exit.
  stop: () => Promise<void>;
}>;

/** The line `config` and the runner refuse with when the engine has no configure export. */
export const CANNOT_CONFIGURE_MESSAGE = 'This AutoByteus cannot configure standalone applications. Update AutoByteus.';

type EngineOperation = 'validate' | 'host' | 'configure';

type ExitInfo = Readonly<{ code: number | null; signal: NodeJS.Signals | null }>;

const describeExit = (exit: ExitInfo): string => (
  exit.signal ? `signal ${exit.signal}` : `exit code ${exit.code}`
);

export const checkMinimumAutobyteusVersion = (input: {
  installedVersion: string;
  minimumVersion: string;
  location: string;
}): void => {
  const installed = semver.valid(input.installedVersion);
  if (!installed) {
    throw new Error(
      `Could not understand the AutoByteus version '${input.installedVersion}' of ${input.location}.`,
    );
  }
  if (semver.lt(installed, input.minimumVersion)) {
    throw new Error(
      `This devkit needs AutoByteus ${input.minimumVersion} or later; ${input.location} is ${installed}. `
      + 'Update AutoByteus.',
    );
  }
};

class EngineProcess {
  private readonly child: ChildProcess;
  private readonly ended: Promise<ExitInfo>;
  private endedAlready = false;
  private stopRequested = false;
  private closedEventSeen = false;
  private stopPromise: Promise<void> | null = null;
  private spawnError: Error | null = null;

  constructor(
    private readonly installation: AutoByteusInstallation,
    private readonly options: EngineOptions,
    private readonly operation: EngineOperation,
  ) {
    const configure = operation === 'configure';
    this.child = spawn(
      installation.executable,
      configure
        ? [RUNNER_PATH, '--kind', installation.kind, '--operation', 'configure', '--server-root', installation.serverRoot]
        : [RUNNER_PATH, '--kind', installation.kind],
      {
        stdio: ['ignore', configure ? 2 : 'inherit', 'inherit', 'ipc'],
        env: installation.kind === 'installation'
          ? { ...process.env, ELECTRON_RUN_AS_NODE: '1' }
          : process.env,
      },
    );
    // `closed`: the runner closed the host on a stop it received itself (Ctrl-C reaches both processes).
    this.child.on('message', (raw: unknown) => {
      if ((raw as EngineEvent | null)?.event === 'closed') {
        this.closedEventSeen = true;
      }
    });
    // The process has ended once it exited and its IPC channel is closed: the channel closes
    // after every message it carried was delivered, so a terminal event is never missed.
    this.ended = new Promise<ExitInfo>((resolve) => {
      let exit: ExitInfo | null = null;
      const finishWhenBoth = (): void => {
        if (exit && !this.child.connected) {
          this.endedAlready = true;
          resolve(exit);
        }
      };
      this.child.once('exit', (code, signal) => {
        exit = { code, signal };
        finishWhenBoth();
      });
      this.child.once('disconnect', finishWhenBoth);
      // A process that never started (missing executable) has no exit event.
      this.child.on('error', (error) => {
        if (this.child.pid === undefined) {
          this.spawnError = error;
          this.endedAlready = true;
          resolve({ code: null, signal: null });
        }
      });
    });
  }

  // Resolves at the runner's `engine` event, after the announcement and the minimum-version
  // check; a `failed` event or an early exit rejects with its cause.
  async handshake(): Promise<{ autobyteusVersion: string | null; canConfigure: boolean }> {
    const engine = await this.waitFor('engine', 'was ready');
    this.announceAndCheck(engine.autobyteusVersion);
    return { autobyteusVersion: engine.autobyteusVersion, canConfigure: engine.canConfigure === true };
  }

  // Sends the operation and resolves at its terminal event.
  perform<Terminal extends 'valid' | 'ready' | 'configured'>(
    request: EngineValidateRequest | EngineHostRequest | EngineConfigureRequest,
    expected: Terminal,
  ): Promise<Extract<EngineEvent, { event: Terminal }>> {
    const terminal = this.waitFor(expected, expected === 'configured' ? 'finished' : 'was ready');
    this.child.send({ command: 'run', ...request }, () => undefined);
    return terminal;
  }

  // Starts the operation and resolves at its terminal event: `valid` for validate, `ready`
  // for host. Everything else is a failure that names its cause.
  async execute<Terminal extends 'valid' | 'ready'>(
    request: EngineValidateRequest | EngineHostRequest,
    expected: Terminal,
  ): Promise<{ autobyteusVersion: string | null; terminal: Extract<EngineEvent, { event: Terminal }> }> {
    const { autobyteusVersion } = await this.handshake();
    return { autobyteusVersion, terminal: await this.perform(request, expected) };
  }

  private waitFor<Expected extends EngineEvent['event']>(
    expected: Expected,
    beforeWhat: string,
  ): Promise<Extract<EngineEvent, { event: Expected }>> {
    return new Promise((resolve, reject) => {
      let settled = false;
      const onMessage = (raw: unknown): void => {
        const message = raw as EngineEvent | null;
        if (message?.event === expected) {
          settle(() => resolve(message as Extract<EngineEvent, { event: Expected }>));
        } else if (message?.event === 'failed') {
          settle(() => reject(new Error(message.message)));
        }
      };
      const settle = (outcome: () => void): void => {
        if (!settled) {
          settled = true;
          this.child.off('message', onMessage);
          outcome();
        }
      };
      this.child.on('message', onMessage);
      void this.ended.then((exit) => {
        settle(() => reject(this.spawnError
          ? new Error(
            `Could not start the AutoByteus engine at ${this.installation.location}: ${this.spawnError.message}`,
          )
          : new Error(
            `The AutoByteus engine at ${this.installation.location} exited before it ${beforeWhat} (${describeExit(exit)}).`,
          )));
      });
    });
  }

  // The engine crashed: it ended after `ready` without a requested stop. An exit after the
  // `closed` event is the runner closing on Ctrl-C (the signal reaches both processes).
  unexpectedExit(): Promise<Error> {
    return new Promise((resolve) => {
      void this.ended.then((exit) => {
        if (!this.stopRequested && !this.closedEventSeen) {
          resolve(new Error(`The AutoByteus engine stopped unexpectedly (${describeExit(exit)}).`));
        }
      });
    });
  }

  stop(): Promise<void> {
    this.stopPromise ??= this.stopNow();
    return this.stopPromise;
  }

  private announceAndCheck(autobyteusVersion: string | null): void {
    const announce = this.operation === 'configure' ? console.error : console.log;
    if (autobyteusVersion === null) {
      announce(`Using the AutoByteus server at ${this.installation.location}`);
      return;
    }
    announce(`Using AutoByteus ${autobyteusVersion} at ${this.installation.location}`);
    checkMinimumAutobyteusVersion({
      installedVersion: autobyteusVersion,
      minimumVersion: this.options.minimumAutobyteusVersion ?? MINIMUM_AUTOBYTEUS_VERSION,
      location: this.installation.location,
    });
  }

  private async stopNow(): Promise<void> {
    this.stopRequested = true;
    if (this.endedAlready) {
      return;
    }
    if (this.child.connected) {
      this.child.send({ command: 'stop' }, () => undefined);
    }
    try {
      await closeWithinTimeout(
        async () => { await this.ended; },
        'The AutoByteus engine',
        this.options.stopTimeoutMs ?? ENGINE_STOP_TIMEOUT_MS,
      );
    } catch (error) {
      if (!(error instanceof ProcessShutdownTimeoutError)) {
        throw error;
      }
      console.error(`${error.message} It was force-stopped.`);
      this.child.kill('SIGKILL');
      await this.ended;
    }
  }
}

// Runs the engine's standalone package check for the package; resolves when it passes and
// rejects with the engine's own diagnostic when it does not.
export const validateWithEngine = async (
  installation: AutoByteusInstallation,
  input: { packageRoot: string; localApplicationId: string },
  options: EngineOptions = {},
): Promise<void> => {
  const engine = new EngineProcess(installation, options, 'validate');
  try {
    await engine.execute({
      operation: 'validate',
      serverRoot: installation.serverRoot,
      packageRoot: input.packageRoot,
      localApplicationId: input.localApplicationId,
    }, 'valid');
  } finally {
    await engine.stop();
  }
};

export const startEngineHost = async (
  installation: AutoByteusInstallation,
  input: {
    packageRoot: string;
    localApplicationId: string;
    appDataDir: string;
    host: string | null;
    port: number | null;
    publicBaseUrl: string | null;
  },
  options: EngineOptions = {},
): Promise<EngineHost> => {
  const engine = new EngineProcess(installation, options, 'host');
  try {
    const ready = await engine.execute({
      operation: 'host',
      serverRoot: installation.serverRoot,
      packageRoot: input.packageRoot,
      localApplicationId: input.localApplicationId,
      appDataDir: input.appDataDir,
      host: input.host,
      port: input.port,
      publicBaseUrl: input.publicBaseUrl,
    }, 'ready');
    return {
      url: ready.terminal.url,
      autobyteusVersion: ready.autobyteusVersion,
      stop: () => engine.stop(),
      exited: engine.unexpectedExit(),
    };
  } catch (error) {
    await engine.stop();
    throw error;
  }
};

// Starts an engine for `config` and resolves once its capability is known (and the minimum
// version checked), before `config` reads any secret. `run` calls configureStandaloneApplication
// once; the caller always calls `stop`.
export const openConfigureEngine = async (
  installation: AutoByteusInstallation,
  target: { packageRoot: string; localApplicationId: string; appDataDir: string },
  options: EngineOptions = {},
): Promise<ConfigureEngine> => {
  const engine = new EngineProcess(installation, options, 'configure');
  try {
    const { autobyteusVersion, canConfigure } = await engine.handshake();
    return {
      autobyteusVersion,
      canConfigure,
      run: async (changes) => (await engine.perform({
        operation: 'configure',
        serverRoot: installation.serverRoot,
        packageRoot: target.packageRoot,
        localApplicationId: target.localApplicationId,
        appDataDir: target.appDataDir,
        changes,
      }, 'configured')).result,
      stop: () => engine.stop(),
    };
  } catch (error) {
    await engine.stop();
    throw error;
  }
};
