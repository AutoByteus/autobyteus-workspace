// A starter made inside the devkit's test folder resolves the SDKs, TypeScript and @types/node through the devkit's own
// node_modules. What the devkit's own node_modules cannot hold is linked into the starter's node_modules, as an
// install would put it there: the devkit itself (the type of `autobyteus-app.config.ts`).
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const devkitRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const linkStarterToolchain = async (projectRoot) => {
  const scope = path.join(projectRoot, 'node_modules', '@autobyteus');
  await fs.mkdir(scope, { recursive: true });
  await fs.symlink(devkitRoot, path.join(scope, 'application-devkit'), 'dir');
};
