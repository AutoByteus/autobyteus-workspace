import path from 'node:path';
import { runStandaloneDevelopmentSession } from '../development/standalone-development-session.js';
import { runStudioDevelopmentSession } from '../development/studio-development-session.js';
import {
  parseCommandOptions,
  readBooleanFlag,
  readPortFlag,
  readStringFlag,
} from './command-options.js';
import type { InstallationLookupOptions } from '../engine/autobyteus-installation.js';

export const runDevCommand = async (
  args: string[],
  lookup: InstallationLookupOptions = {},
): Promise<void> => {
  const options = parseCommandOptions(args);
  const projectRoot = path.resolve(
    readStringFlag(options, 'project-root') ?? process.cwd(),
  );
  const hostMode = readStringFlag(options, 'host') ?? 'standalone';
  if ('studio-url' in options.flags) {
    throw new Error('--studio-url is gone: dev --host studio uses the AutoByteus on this computer.');
  }
  if (hostMode === 'studio') {
    const dataFolder = readStringFlag(options, 'autobyteus-data');
    if ('autobyteus-data' in options.flags && !dataFolder) throw new Error('--autobyteus-data needs a folder.');
    await runStudioDevelopmentSession({
      projectRoot,
      dataFolder,
    });
    return;
  }
  if (hostMode !== 'standalone') {
    throw new Error("--host must be 'standalone' or 'studio'.");
  }
  await runStandaloneDevelopmentSession({
    projectRoot,
    host: readStringFlag(options, 'listen-host') ?? '127.0.0.1',
    portOverride: readPortFlag(options, 'port'),
    publicBaseUrl: readStringFlag(options, 'public-base-url'),
    autobyteusPath: readStringFlag(options, 'autobyteus'),
    openBrowser: !readBooleanFlag(options, 'no-open'),
    lookup,
  });
};
