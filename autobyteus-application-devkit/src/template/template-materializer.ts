import { readApplicationTemplateName, type ApplicationTemplateName } from './application-templates.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeLocalApplicationId } from '../validation/local-application-id.js';

export type ApplicationTemplateOptions = {
  template: ApplicationTemplateName;
  targetDirectory: string;
  applicationId: string;
  applicationName: string;
  packageName?: string | null;
  force?: boolean | null;
};

export type ApplicationTemplateResult = {
  projectRoot: string;
  applicationId: string;
  applicationName: string;
  packageName: string;
};

// npm and pnpm never put a file named `.gitignore` in a package, so the starter keeps it as
// `gitignore` and the starter written for the user gets the real name.
const TEMPLATE_FILE_NAMES: ReadonlyMap<string, string> = new Map([['gitignore', '.gitignore']]);

const isTextTemplateFile = (filePath: string): boolean => {
  const extension = path.extname(filePath).toLowerCase();
  return ['.json', '.mjs', '.ts', '.tsx', '.vue', '.sql', '.html', '.css', '.md', '.svg', '.yaml', ''].includes(extension);
};

const toSafePackageName = (applicationId: string): string => (
  applicationId
    .toLowerCase()
    .replace(/[^a-z0-9._~-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    || 'custom-autobyteus-application'
);

export const assertTargetDirectoryReady = async (targetDirectory: string, force: boolean): Promise<void> => {
  let entries: string[] = [];
  try {
    entries = await fs.readdir(targetDirectory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    return;
  }
  if (entries.length > 0 && !force) {
    throw new Error(`Target directory is not empty: ${targetDirectory}`);
  }
};

const renderTemplateContent = (content: string, file: string, variables: Record<string, string>): string =>
  content.replace(/__(APPLICATION_ID|APPLICATION_NAME|PACKAGE_NAME)__/g, (_, key: string) => {
    const value = variables[key];
    if (file.endsWith('.json')) return JSON.stringify(value).slice(1, -1);
    if (file.endsWith('.html')) return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
    return value;
  });

const copyTemplateTree = async (input: {
  sourceRoot: string;
  targetRoot: string;
  variables: Record<string, string>;
  currentSourceRoot?: string;
}): Promise<void> => {
  const sourceRoot = input.currentSourceRoot ?? input.sourceRoot;
  const entries = await fs.readdir(sourceRoot, { withFileTypes: true });
  for (const entry of entries) {
    const sourcePath = path.join(sourceRoot, entry.name);
    const relativePath = path.relative(input.sourceRoot, sourcePath);
    const targetName = entry.isFile() ? TEMPLATE_FILE_NAMES.get(entry.name) ?? entry.name : entry.name;
    const targetPath = path.join(input.targetRoot, path.dirname(relativePath), targetName);
    if (entry.isDirectory()) {
      await fs.mkdir(targetPath, { recursive: true });
      await copyTemplateTree({ ...input, currentSourceRoot: sourcePath });
      continue;
    }
    if (!entry.isFile()) {
      continue;
    }
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    if (!isTextTemplateFile(sourcePath)) {
      await fs.copyFile(sourcePath, targetPath);
      continue;
    }
    const content = await fs.readFile(sourcePath, 'utf8');
    await fs.writeFile(targetPath, renderTemplateContent(content, sourcePath, input.variables), 'utf8');
  }
};

export const materializeApplicationTemplate = async (
  options: ApplicationTemplateOptions,
): Promise<ApplicationTemplateResult> => {
  const template = readApplicationTemplateName(options.template);
  const applicationId = normalizeLocalApplicationId(options.applicationId, 'Application id');
  const applicationName = options.applicationName.trim();
  if (!applicationName) {
    throw new Error('Application name is required.');
  }
  const projectRoot = path.resolve(options.targetDirectory);
  const packageName = options.packageName?.trim() || `@autobyteus-custom/${toSafePackageName(applicationId)}`;
  await assertTargetDirectoryReady(projectRoot, Boolean(options.force));
  await fs.mkdir(projectRoot, { recursive: true });

  const sourceRoot = fileURLToPath(new URL(`../../templates/${template}/`, import.meta.url));
  await copyTemplateTree({
    sourceRoot,
    targetRoot: projectRoot,
    variables: {
      APPLICATION_ID: applicationId,
      APPLICATION_NAME: applicationName,
      PACKAGE_NAME: packageName,
    },
  });

  return { projectRoot, applicationId, applicationName, packageName };
};
