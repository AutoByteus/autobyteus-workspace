import { spawn } from 'node:child_process';

type PackageManager = 'npm' | 'pnpm';
type Project = { projectRoot: string; packageManager: PackageManager };
type Script = 'install:app';
type Arguments = ['install'] | ['run', Script];

export const readStartingPackageManager = (environment: NodeJS.ProcessEnv): PackageManager =>
  environment.npm_config_user_agent?.startsWith('pnpm/') ? 'pnpm' : 'npm';

export const packageManagerCommand = ({ packageManager, args, platform }: {
  packageManager: PackageManager;
  args: Arguments;
  platform: NodeJS.Platform;
}) => platform === 'win32'
  ? { command: [packageManager, ...args].join(' '), args: [], shell: true }
  : { command: packageManager, args, shell: false };

const run = ({ projectRoot, packageManager }: Project, args: Arguments): Promise<boolean> =>
  new Promise((resolve) => {
    const launch = packageManagerCommand({ packageManager, args, platform: process.platform });
    const child = spawn(launch.command, launch.args, { cwd: projectRoot, shell: launch.shell, stdio: 'inherit' });
    child.once('error', (error) => { console.error(error.message); resolve(false); });
    child.once('close', (code) => resolve(code === 0));
  });

export const installProjectPackages = (project: Project) => run(project, ['install']);
export const runProjectScript = (project: Project & { script: Script }) => run(project, ['run', project.script]);
