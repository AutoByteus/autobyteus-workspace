export type ApplicationStorageLayout = {
  applicationId: string;
  rootPath: string;
  dbDir: string;
  appDatabasePath: string;
  platformDatabasePath: string;
  logsDir: string;
  workerStdoutLogPath: string;
  workerStderrLogPath: string;
  /** The engine's files and the app backend's own files (SDK `storage.runtimePath`). */
  runtimeDir: string;
  engineLockPath: string;
  engineStatusPath: string;
  /** The default folder of every agent and team run the app starts (autobyteus-732). */
  workspaceDir: string;
};
