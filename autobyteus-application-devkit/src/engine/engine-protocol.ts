// The messages between the engine controller (in the devkit command's process) and the
// runner (in the engine process), carried over the child process's IPC channel. Types only:
// the runner imports nothing at run time but Node built-ins and the engine entry.

export type EngineKind = 'installation' | 'serverFolder';

export type EngineValidateRequest = Readonly<{
  operation: 'validate';
  serverRoot: string;
  packageRoot: string;
  localApplicationId: string;
}>;

export type EngineHostRequest = Readonly<{
  operation: 'host';
  serverRoot: string;
  packageRoot: string;
  localApplicationId: string;
  appDataDir: string;
  host: string | null;
  port: number | null;
  publicBaseUrl: string | null;
}>;

/**
 * The devkit's own copy of the frozen `configureStandaloneApplication` shapes (DESIGN.md rule 9, third exception). The
 * normative text is `autobyteus-server-ts/docs/modules/applications.md`, "`configureStandaloneApplication`"; the devkit
 * declares them itself because it does not depend on the server, and `test:engine-config` proves the two agree.
 */
export type StandaloneConfigurationChange =
  | { key: string; action: 'SET_VALUE'; value: string | number | boolean | string[] }
  | { key: string; action: 'SET_SECRET'; secret: string }
  | { key: string; action: 'CLEAR' };

/**
 * The result as the devkit reads it. Word fields (`kind`, `valueSource`, `secretState`) are open words: a newer engine
 * may send one this devkit does not know, and the reader shows it as given. Optional here, because a reader treats a
 * missing property as none.
 */
export type StandaloneConfigurationResult = {
  fields: Array<{
    key: string;
    kind: string;
    required?: boolean;
    value?: string | number | boolean | string[] | null;
    valueSource?: string | null;
    secretState?: string | null;
    issue?: string | null;
  }>;
  ready: boolean;
  issues?: Array<{ fieldKey: string; message: string }>;
};

export type EngineConfigureRequest = Readonly<{
  operation: 'configure';
  serverRoot: string;
  packageRoot: string;
  localApplicationId: string;
  appDataDir: string;
  // A SET_SECRET change carries the secret: this request travels only over the IPC channel, never argv or a log.
  changes: readonly StandaloneConfigurationChange[];
}>;

export type EngineRunCommand = Readonly<{ command: 'run' }>
  & (EngineValidateRequest | EngineHostRequest | EngineConfigureRequest);

export type EngineStopCommand = Readonly<{ command: 'stop' }>;

export type EngineCommand = EngineRunCommand | EngineStopCommand;

export type EngineEvent =
  // `canConfigure` only from a runner started for configure (`--operation configure`): whether the engine entry
  // exports `configureStandaloneApplication`.
  | Readonly<{ event: 'engine'; autobyteusVersion: string | null; canConfigure?: boolean }>
  | Readonly<{ event: 'valid' }>
  | Readonly<{ event: 'configured'; result: StandaloneConfigurationResult }>
  | Readonly<{ event: 'ready'; url: string }>
  | Readonly<{ event: 'failed'; message: string }>
  | Readonly<{ event: 'closed' }>;
