import path from 'node:path';
import { askCreateQuestions } from '../create/create-questions.js';
import { installProjectPackages, readStartingPackageManager, runProjectScript } from '../create/project-package-install.js';
import { readApplicationTemplateName } from '../template/application-templates.js';
import { assertTargetDirectoryReady, materializeApplicationTemplate } from '../template/template-materializer.js';
import { writeApplicationDeclarations } from '../type-check/application-declarations-writer.js';
import { normalizeLocalApplicationId } from '../validation/local-application-id.js';
import { parseCommandOptions, readBooleanFlag, readStringFlag } from './command-options.js';

const cdCommand = (folder: string) => {
  if (process.platform === 'win32') return `cd "${folder}"`;
  return /^[\w./-]+$/.test(folder) ? `cd ${folder}` : `cd '${folder.replaceAll("'", "'\\''")}'`;
};

export const runCreateCommand = async (args: string[]): Promise<void> => {
  const options = parseCommandOptions(args);
  const targetDirectory = options.positionals[0];
  if (!targetDirectory) throw new Error('Usage: autobyteus-app create <dir> [--template react|vue] [--id <id>] [--name <name>]');
  const force = readBooleanFlag(options, 'force');
  await assertTargetDirectoryReady(path.resolve(targetDirectory), force);
  const interactive = !('template' in options.flags);
  if (interactive && (!process.stdin.isTTY || !process.stdout.isTTY)) {
    throw new Error('create needs --template react or --template vue (the framework of the page) when it cannot ask.');
  }

  const folder = path.basename(path.resolve(targetDirectory));
  const slug = folder.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const id = readStringFlag(options, 'id') ?? slug;
  if (!id) throw new Error(`The folder name ${folder} gives no application id. Add --id <id> (letters, digits, - and _).`);
  const applicationId = normalizeLocalApplicationId(id, 'Application id');
  const suggestedName = readStringFlag(options, 'name') ??
    (slug || id).split(/[-_]+/).map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  const windows = process.platform === 'win32';
  const answers = interactive
    ? await askCreateQuestions({ suggestedName, askInstall: !windows })
    : { template: readApplicationTemplateName(readStringFlag(options, 'template')), name: suggestedName, installInAutoByteus: false };
  if (!answers) throw new Error('Cancelled. Nothing was written.');

  const { projectRoot } = await materializeApplicationTemplate({
    template: answers.template, targetDirectory, applicationId, applicationName: answers.name,
    packageName: readStringFlag(options, 'package-name'), force,
  });
  await writeApplicationDeclarations(projectRoot);
  console.log(`Created ${targetDirectory}.`);

  const packageManager = readStartingPackageManager(process.env);
  const project = { projectRoot, packageManager };
  const cd = cdCommand(targetDirectory);
  const packages = interactive && await installProjectPackages(project);
  const installed = packages && answers.installInAutoByteus && await runProjectScript({ ...project, script: 'install:app' });
  const steps = [cd];
  if (!packages) steps.push(`${packageManager} install`);
  if (windows) steps.push(`${packageManager} run release   Install the file on the Applications page in AutoByteus.`);
  else {
    if (!installed) steps.push(`${packageManager} run install:app    Put it into AutoByteus`);
    steps.push(`${packageManager} run dev:studio     AutoByteus gets every saved change`);
  }
  steps.push(`${packageManager} run dev            Try it in a browser window of its own`);
  console.log(`Next:\n  ${steps.join('\n  ')}`);
  if (interactive && !packages) {
    throw new Error(`The project is in ${targetDirectory}, but its packages are not installed. Run: ${cd} && ${packageManager} install`);
  }
  if (answers.installInAutoByteus && !installed) {
    throw new Error(`The project is in ${targetDirectory}. To try again: ${cd} && ${packageManager} run install:app`);
  }
};
