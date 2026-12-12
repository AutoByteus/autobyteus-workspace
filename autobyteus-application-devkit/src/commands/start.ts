import path from 'node:path';
import { resolveAutoByteusInstallation, type InstallationLookupOptions } from '../engine/autobyteus-installation.js';
import {
  ENGINE_COMMAND_SHUTDOWN_BUDGET_MS,
  startEngineHost,
} from '../engine/autobyteus-engine-controller.js';
import { applicationDevkitConfigFileName } from '../config/load-application-devkit-config.js';
import { resolveApplicationDevelopmentProjectState } from '../development/application-development-project-state.js';
import { resolveStandaloneApplicationTarget } from '../standalone/standalone-application-target.js';
import { validateApplicationPackage } from '../validation/package-validator.js';
import { formatValidationDiagnostics } from '../validation/validation-result.js';
import { waitForDevelopmentShutdown } from '../development/development-process-lifetime.js';
import {
  parseCommandOptions,
  readPortFlag,
  readStringFlag,
} from './command-options.js';

export const runStartCommand = async (
  args: string[],
  lookup: InstallationLookupOptions = {},
): Promise<void> => {
  const options = parseCommandOptions(args);
  const projectRoot = path.resolve(
    readStringFlag(options, 'project-root') ?? process.cwd(),
  );
  // The config and the manifest are read once for this start.
  const state = await resolveApplicationDevelopmentProjectState(projectRoot);
  if (!state.config.config.standalone.enabled) {
    throw new Error(
      `Standalone start is disabled. Set standalone.enabled to true in ${applicationDevkitConfigFileName(state.config)}.`,
    );
  }
  const target = resolveStandaloneApplicationTarget({
    projectRoot,
    state,
    mode: 'start',
    packageRoot: readStringFlag(options, 'package-root'),
    dataDir: readStringFlag(options, 'data-dir'),
  });
  const validation = await validateApplicationPackage(target.packageRoot);
  if (!validation.valid) {
    throw new Error(
      `The existing application build is invalid. Run pnpm build first.\n`
      + formatValidationDiagnostics(validation),
    );
  }
  const installation = await resolveAutoByteusInstallation({
    ...lookup,
    explicitPath: readStringFlag(options, 'autobyteus'),
  });
  const host = await startEngineHost(installation, {
    packageRoot: target.packageRoot,
    localApplicationId: target.localApplicationId,
    appDataDir: target.appDataDir,
    host: readStringFlag(options, 'host'),
    port: readPortFlag(options, 'port') ?? state.config.config.dev.port,
    publicBaseUrl: readStringFlag(options, 'public-base-url'),
  });
  console.log(`Standalone application ready: ${host.url}`);
  // An engine that stops without a requested stop ends `start` with an error (exit 1).
  await Promise.race([
    waitForDevelopmentShutdown(host.stop, ENGINE_COMMAND_SHUTDOWN_BUDGET_MS),
    host.exited.then((error) => { throw error; }),
  ]);
};
