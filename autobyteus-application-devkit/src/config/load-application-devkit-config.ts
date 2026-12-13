import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  resolveApplicationDevkitConfig,
  type ApplicationDevkitConfig,
  type ResolvedApplicationDevkitConfig,
} from './application-devkit-config.js';
import { importTypeScriptConfigModule } from './load-typescript-config-module.js';

const TYPESCRIPT_CONFIG_FILE_NAME = 'autobyteus-app.config.ts';
const MODULE_CONFIG_FILE_NAME = 'autobyteus-app.config.mjs';

/** Both places a project's devkit config may be (the watcher watches both). */
export const resolveApplicationDevkitConfigCandidatePaths = (projectRoot: string): readonly string[] => [
  path.join(path.resolve(projectRoot), TYPESCRIPT_CONFIG_FILE_NAME),
  path.join(path.resolve(projectRoot), MODULE_CONFIG_FILE_NAME),
];

const fileExists = async (filePath: string): Promise<boolean> => {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
};

/** The project's config file: `autobyteus-app.config.ts` or `.mjs`, `null` without one; both is an error. */
export const resolveApplicationDevkitConfigFile = async (projectRoot: string): Promise<string | null> => {
  const candidates = resolveApplicationDevkitConfigCandidatePaths(projectRoot);
  const present = (await Promise.all(candidates.map(async (candidate) => (
    await fileExists(candidate) ? candidate : null
  )))).filter((candidate): candidate is string => candidate !== null);
  if (present.length > 1) {
    throw new Error(
      `Both ${TYPESCRIPT_CONFIG_FILE_NAME} and ${MODULE_CONFIG_FILE_NAME} are in ${path.resolve(projectRoot)}. Keep one of them.`,
    );
  }
  return present[0] ?? null;
};

const isObjectRecord = (value: unknown): value is Record<string, unknown> => (
  Boolean(value) && typeof value === 'object' && !Array.isArray(value)
);

const readConfigModuleValue = async (configPath: string): Promise<ApplicationDevkitConfig> => {
  const imported = (configPath.endsWith('.ts')
    ? await importTypeScriptConfigModule(configPath)
    : await import(`${pathToFileURL(configPath).href}?mtime=${Date.now()}`)) as { default?: unknown };
  if (!isObjectRecord(imported.default)) {
    throw new Error(`${path.basename(configPath)} must export a default config object.`);
  }
  return imported.default as ApplicationDevkitConfig;
};

export type LoadedApplicationDevkitConfig = {
  configPath: string | null;
  config: ResolvedApplicationDevkitConfig;
};

export const loadApplicationDevkitConfig = async (
  projectRoot: string,
): Promise<LoadedApplicationDevkitConfig> => {
  const configPath = await resolveApplicationDevkitConfigFile(projectRoot);
  const config = configPath ? await readConfigModuleValue(configPath) : null;

  return {
    configPath,
    config: resolveApplicationDevkitConfig(config),
  };
};

/** The config file to name in a message: the project's own, or the starter's name when it has none. */
export const applicationDevkitConfigFileName = (loaded: LoadedApplicationDevkitConfig): string => (
  loaded.configPath ? path.basename(loaded.configPath) : TYPESCRIPT_CONFIG_FILE_NAME
);
