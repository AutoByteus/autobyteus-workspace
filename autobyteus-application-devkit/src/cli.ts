#!/usr/bin/env node
import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import type { InstallationLookupOptions } from './engine/autobyteus-installation.js';

import { APPLICATION_TEMPLATES } from './template/application-templates.js';

const HELP = `Usage: autobyteus-app <command> [options]

Commands:
  create <dir> [--template <${APPLICATION_TEMPLATES.map(({ value }) => value).join('|')}>] [--id <id>] [--name <name>]
                                               Ask and install, or just write with --template
  install [--project-root <path>] [--autobyteus-data <folder>]
                                               Build and install or reload in the local AutoByteus
  typecheck [--project-root <path>]            Type-check the project (tsc or vue-tsc)
  pack [--project-root <path>] [--out <path>] [--source-maps]
                                               Type-check (with a tsconfig.json), then build
                                               dist/importable-package; --source-maps adds inline maps
  release [--project-root <path>]              Type-check and write dist/<app-id>-<version>.tar.gz, the package
                                               file to share, and print its listing entry; publishes nothing
  validate [--package-root <path>] [--target package|standalone] [--autobyteus <path>]
                                               Validate a generated package root
  dev [--host standalone|studio] [--autobyteus <path>] [options]
                                               Watch and rebuild with esbuild or the project's Vite.
  dev --host studio [--autobyteus-data <folder>]  Install at the start and after each change
  start [--project-root <path>] [--autobyteus <path>] [options]
                                               Run an existing build standalone
  config <list|set|set-secret|clear> [--autobyteus <path>] [options]
                                               Configure a standalone app (start data dir, or --dev)

dev also type-checks in the background (it never blocks a reload) and builds with inline source maps.

validate (standalone check), dev (standalone), start and config run the engine of an AutoByteus
installation. The devkit finds it from --autobyteus <path>, then the AUTOBYTEUS_INSTALLATION
environment variable, then the standard desktop install location. <path> is an installed
AutoByteus app, an extracted Linux AppImage folder (squashfs-root), or a built
autobyteus-server-ts folder. typecheck, pack, release and validate --target package need no installation.
`;

// `lookup` is where the installation lookup looks after --autobyteus and AUTOBYTEUS_INSTALLATION;
// the `autobyteus-app` command leaves it out (the standard install locations).
export const runCli = async (
  argv: string[] = process.argv.slice(2),
  lookup: InstallationLookupOptions = {},
): Promise<void> => {
  const [command, ...args] = argv;
  if (!command || command === '--help' || command === '-h' || command === 'help') {
    console.log(HELP);
    return;
  }
  switch (command) {
    case 'create':
      const { runCreateCommand } = await import('./commands/create.js');
      await runCreateCommand(args);
      return;
    case 'install':
      const { runInstallCommand } = await import('./commands/install.js');
      await runInstallCommand(args);
      return;
    case 'typecheck':
      const { runTypecheckCommand } = await import('./commands/typecheck.js');
      await runTypecheckCommand(args);
      return;
    case 'pack':
      const { runPackCommand } = await import('./commands/pack.js');
      await runPackCommand(args);
      return;
    case 'release':
      const { runReleaseCommand } = await import('./commands/release.js');
      await runReleaseCommand(args);
      return;
    case 'validate':
      const { runValidateCommand } = await import('./commands/validate.js');
      await runValidateCommand(args, lookup);
      return;
    case 'dev':
      const { runDevCommand } = await import('./commands/dev.js');
      await runDevCommand(args, lookup);
      return;
    case 'start':
      const { runStartCommand } = await import('./commands/start.js');
      await runStartCommand(args, lookup);
      return;
    case 'config':
      const { runConfigCommand } = await import('./commands/config.js');
      await runConfigCommand(args, undefined, lookup);
      return;
    default:
      throw new Error(`Unknown command '${command}'.\n\n${HELP}`);
  }
};

const invokedModuleUrl = process.argv[1]
  ? pathToFileURL(realpathSync(process.argv[1])).href
  : '';
// The process: a failure prints its message alone (no stack trace) and exits 1.
export const runCliProcess = (argv: string[], lookup: InstallationLookupOptions = {}): Promise<void> => (
  runCli(argv, lookup).catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
);

if (import.meta.url === invokedModuleUrl) {
  void runCliProcess(process.argv.slice(2));
}
