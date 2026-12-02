import path from 'node:path';
import { startStandaloneApplicationHost } from 'autobyteus-server-ts';
import { loadApplicationDevkitConfig } from '../config/load-application-devkit-config.js';
import { resolveStandaloneApplicationTarget } from '../standalone/standalone-application-target.js';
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
  const target = await resolveStandaloneApplicationTarget({
    projectRoot,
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
  const handle = await startStandaloneApplicationHost({
    packageRoot: target.packageRoot,
    localApplicationId: target.localApplicationId,
    appDataDir: target.appDataDir,
    host: readStringFlag(options, 'host'),
    port: readPortFlag(options, 'port') ?? config.config.dev.port,
    publicBaseUrl: readStringFlag(options, 'public-base-url'),
  });
  console.log(`Standalone application ready: ${handle.url}`);
  await waitForDevelopmentShutdown(handle.close);
};
