import fs from "node:fs";
import path from "node:path";
import type { ApplicationStorageLayout } from "../domain/models.js";

export type ApplicationStoragePathConfig = {
  getAppDataDir(): string;
};

/** The paths of one application's folder `applications/<folderName>/`; the folder name comes from record A. */
export const buildApplicationStorageLayout = (
  appConfig: ApplicationStoragePathConfig,
  applicationId: string,
  folderName: string,
): ApplicationStorageLayout => {
  const rootPath = path.join(appConfig.getAppDataDir(), "applications", folderName);
  const dbDir = path.join(rootPath, "db");
  const logsDir = path.join(rootPath, "logs");
  const runtimeDir = path.join(rootPath, "runtime");

  return {
    applicationId,
    rootPath,
    dbDir,
    appDatabasePath: path.join(dbDir, "app.sqlite"),
    platformDatabasePath: path.join(dbDir, "platform.sqlite"),
    logsDir,
    workerStdoutLogPath: path.join(logsDir, "worker.stdout.log"),
    workerStderrLogPath: path.join(logsDir, "worker.stderr.log"),
    runtimeDir,
    engineLockPath: path.join(runtimeDir, "engine.lock"),
    engineStatusPath: path.join(runtimeDir, "engine-status.json"),
    workspaceDir: path.join(rootPath, "workspace"),
  };
};

/** The folders runs and the engine work in: `runtime/` (engine and app backend) and `workspace/` (agents). */
export const ensureApplicationWorkingDirectories = (layout: ApplicationStorageLayout): void => {
  fs.mkdirSync(layout.runtimeDir, { recursive: true });
  fs.mkdirSync(layout.workspaceDir, { recursive: true });
};

export const ensureApplicationStorageDirectories = (layout: ApplicationStorageLayout): void => {
  fs.mkdirSync(layout.rootPath, { recursive: true });
  fs.mkdirSync(layout.dbDir, { recursive: true });
  fs.mkdirSync(layout.logsDir, { recursive: true });
  ensureApplicationWorkingDirectories(layout);
};
