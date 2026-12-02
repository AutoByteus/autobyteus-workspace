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

export type EngineRunCommand = Readonly<{ command: 'run' }> & (EngineValidateRequest | EngineHostRequest);

export type EngineStopCommand = Readonly<{ command: 'stop' }>;

export type EngineCommand = EngineRunCommand | EngineStopCommand;

export type EngineEvent =
  | Readonly<{ event: 'engine'; autobyteusVersion: string | null }>
  | Readonly<{ event: 'valid' }>
  | Readonly<{ event: 'ready'; url: string }>
  | Readonly<{ event: 'failed'; message: string }>
  | Readonly<{ event: 'closed' }>;
