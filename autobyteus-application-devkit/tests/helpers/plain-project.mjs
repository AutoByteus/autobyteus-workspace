import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// A project without a framework or agent, for tests of the esbuild path and the engine.
export const copyPlainProject = async ({ targetDirectory, applicationId, applicationName }) => {
  const source = fileURLToPath(new URL('../fixtures/plain-project/', import.meta.url));
  await fs.cp(source, targetDirectory, { recursive: true });
  await fs.rename(path.join(targetDirectory, 'gitignore.txt'), path.join(targetDirectory, '.gitignore'));
  const manifest = path.join(targetDirectory, 'application.json');
  const app = JSON.parse(await fs.readFile(manifest, 'utf8'));
  await fs.writeFile(manifest, JSON.stringify({ ...app, id: applicationId, name: applicationName }, null, 2));
};
