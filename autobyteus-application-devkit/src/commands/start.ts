import path from 'node:path';
import { resolveAutoByteusInstallation } from '../engine/autobyteus-installation.js';
import {
  ENGINE_COMMAND_SHUTDOWN_BUDGET_MS,
  startEngineHost,
} from '../engine/autobyteus-engine-controller.js';
import { loadApplicationDevkitConfig } from '../config/load-application-devkit-config.js';
import { readApplicationSourceManifest } from '../package/package-assembler.js';
import { validateApplicationPackage } from '../validation/package-validator.js';
import { formatValidationDiagnostics } from '../validation/validation-result.js';
import { waitForDevelopmentShutdown } from '../development/development-process-lifetime.js';
import {
  parseCommandOptions,
  readPortFlag,
  readStringFlag,
} from './command-options.js';

export const runStartCommand = async (args: string[]): Promise<void> => {
  const options = parseCommandOptions(args);
  const projectRoot = path.resolve(
    readStringFlag(options, 'project-root') ?? process.cwd(),
  );
  const config = await loadApplicationDevkitConfig(projectRoot);
  if (!config.config.standalone.enabled) {
    throw new Error(
      'Standalone start is disabled. Set standalone.enabled to true in autobyteus-app.config.mjs.',
    );
  }
  const manifest = await readApplicationSourceManifest(projectRoot);
  const packageRoot = path.resolve(
    readStringFlag(options, 'package-root')
    ?? path.join(projectRoot, config.config.output.packageRoot),
  );
  const validation = await validateApplicationPackage(packageRoot);
  if (!validation.valid) {
    throw new Error(
      `The existing application build is invalid. Run pnpm build first.\n`
      + formatValidationDiagnostics(validation),
    );
  }
  const installation = await resolveAutoByteusInstallation({
    explicitPath: readStringFlag(options, 'autobyteus'),
  });
  const host = await startEngineHost(installation, {
    packageRoot,
    localApplicationId: manifest.id,
    appDataDir: path.resolve(
      readStringFlag(options, 'data-dir')
      ?? path.join(projectRoot, '.autobyteus', 'standalone-data'),
    ),
    host: readStringFlag(options, 'host'),
    port: readPortFlag(options, 'port') ?? config.config.dev.port,
    publicBaseUrl: readStringFlag(options, 'public-base-url'),
  });
  console.log(`Standalone application ready: ${host.url}`);
  // An engine that stops without a requested stop ends `start` with an error (exit 1).
  await Promise.race([
    waitForDevelopmentShutdown(host.stop, ENGINE_COMMAND_SHUTDOWN_BUDGET_MS),
    host.exited.then((error) => { throw error; }),
  ]);
};
