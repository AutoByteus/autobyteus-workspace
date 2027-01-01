import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const tools = {
  tsc: { packageName: 'typescript', label: 'TypeScript' },
  'vue-tsc': { packageName: 'vue-tsc', label: 'vue-tsc' },
  vite: { packageName: 'vite', label: 'Vite' },
};

/** Use the project's compiler or builder, not the one used to build the devkit. */
export const resolveProjectTool = (projectRoot: string, tool: keyof typeof tools): string => {
  const { packageName, label } = tools[tool];
  const root = path.resolve(projectRoot);
  const projectRequire = createRequire(path.join(root, 'package.json'));
  let manifest: string;
  try {
    manifest = projectRequire.resolve(`${packageName}/package.json`);
  } catch {
    throw new Error(`${label} is not installed in ${root}: add it with "npm install --save-dev ${packageName}" (or pnpm add -D ${packageName}).`);
  }
  const { bin } = JSON.parse(readFileSync(manifest, 'utf8'));
  const entry = typeof bin === 'string' ? bin : bin?.[tool];
  if (!entry) throw new Error(`${manifest} does not name a ${tool} executable.`);
  return path.resolve(path.dirname(manifest), entry);
};

type ProjectTool = { projectRoot: string; toolPath: string; args: string[] };

export const spawnProjectTool = ({ projectRoot, toolPath, args, stdio }: ProjectTool & {
  stdio: 'pipe' | 'inherit';
}) => spawn(process.execPath, [toolPath, ...args], { cwd: projectRoot, stdio: ['ignore', stdio, stdio] });

export const runProjectTool = (input: ProjectTool): Promise<number | null> =>
  new Promise((resolve, reject) => {
    const child = spawnProjectTool({ ...input, stdio: 'inherit' });
    child.once('error', reject);
    child.once('close', resolve);
  });
