export type TerminalCommand = { file: string; args: string[] };

export interface TerminalSession {
  start(cwd: string, environment?: NodeJS.ProcessEnv, command?: TerminalCommand): Promise<void>;
  write(data: Buffer | string): Promise<void>;
  read(timeout?: number): Promise<Buffer | null>;
  resize(rows: number, cols: number): void;
  close(): Promise<void>;
  readonly isAlive: boolean;
  readonly selectedShell?: string | null;
}

export type TerminalSessionFactory = new (sessionId: string) => TerminalSession;

/** Optional command mode is supported only by the two PTY sessions. */
export interface CommandSession extends TerminalSession {
  readonly programPid: number | null;
  whenEnded(): Promise<void>;
}
export type CommandSessionFactory = new (sessionId: string) => CommandSession;
