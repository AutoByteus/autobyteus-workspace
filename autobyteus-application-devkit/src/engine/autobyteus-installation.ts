import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import type { EngineKind } from './engine-protocol.js';

// An AutoByteus installation: a place on the developer's machine that carries a built
// AutoByteus server (the engine) the devkit can run.
//   installation: a desktop app (macOS .app, Windows install folder, extracted Linux
//                 AppImage). Its executable runs the engine in Node mode and it has a version.
//   serverFolder: a built `autobyteus-server-ts` folder (a repository checkout). The
//                 developer's own Node runs the engine; there is no version.
export type AutoByteusInstallation = Readonly<{
  kind: EngineKind;
  location: string;
  executable: string;
  serverRoot: string;
}>;

export const AUTOBYTEUS_INSTALLATION_ENVIRONMENT_VARIABLE = 'AUTOBYTEUS_INSTALLATION';

const RELEASES_URL = 'https://github.com/AutoByteus/autobyteus-workspace/releases';
const SERVER_PACKAGE_NAME = 'autobyteus-server-ts';
const MAC_APP_NAME = 'AutoByteus.app';
const MAC_EXECUTABLE_NAME = 'AutoByteus';
const WINDOWS_EXECUTABLE_NAME = 'AutoByteus.exe';
const LINUX_EXECUTABLE_NAME = 'autobyteus';

const HOW_TO_POINT = `Install AutoByteus (${RELEASES_URL}) or point to one with --autobyteus <path> `
  + `or the ${AUTOBYTEUS_INSTALLATION_ENVIRONMENT_VARIABLE} environment variable `
  + '(Linux: extract the AppImage with --appimage-extract and pass the squashfs-root folder).';

export class AutoByteusInstallationNotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AutoByteusInstallationNotFoundError';
  }
}

type PathKind = 'file' | 'directory';

const pathKind = async (target: string): Promise<PathKind | null> => {
  try {
    const stats = await fs.stat(target);
    return stats.isDirectory() ? 'directory' : 'file';
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === 'ENOENT' || code === 'ENOTDIR') {
      return null;
    }
    throw error;
  }
};

const readServerPackageName = async (folder: string): Promise<string | null> => {
  try {
    const parsed = JSON.parse(await fs.readFile(path.join(folder, 'package.json'), 'utf8')) as unknown;
    const name = (parsed as { name?: unknown } | null)?.name;
    return typeof name === 'string' ? name : null;
  } catch {
    return null;
  }
};

const installedApp = async (input: {
  location: string;
  executable: string;
  resourcesRoot: string;
}): Promise<AutoByteusInstallation> => {
  const serverRoot = path.join(input.resourcesRoot, 'server');
  if (await pathKind(path.join(serverRoot, 'dist', 'index.js')) !== 'file') {
    throw new AutoByteusInstallationNotFoundError(
      `The AutoByteus installation at '${input.location}' has no engine: `
      + `${path.join(serverRoot, 'dist', 'index.js')} is missing.`,
    );
  }
  return { kind: 'installation', location: input.location, executable: input.executable, serverRoot };
};

const serverFolder = async (location: string, origin: string): Promise<AutoByteusInstallation> => {
  if (await pathKind(path.join(location, 'dist', 'index.js')) !== 'file') {
    throw new AutoByteusInstallationNotFoundError(
      `${origin} '${location}' is an AutoByteus server folder without a build. `
      + 'Build the server first (pnpm -C <that folder> build).',
    );
  }
  return { kind: 'serverFolder', location, executable: process.execPath, serverRoot: location };
};

const fromExecutable = async (location: string): Promise<AutoByteusInstallation> => {
  const executableFolder = path.dirname(location);
  if (path.basename(executableFolder) === 'MacOS') {
    return installedApp({
      location,
      executable: location,
      resourcesRoot: path.join(path.dirname(executableFolder), 'Resources'),
    });
  }
  return installedApp({
    location,
    executable: location,
    resourcesRoot: path.join(executableFolder, 'resources'),
  });
};

const fromFolder = async (location: string, origin: string): Promise<AutoByteusInstallation> => {
  if (path.extname(location).toLowerCase() === '.app') {
    return installedApp({
      location,
      executable: path.join(location, 'Contents', 'MacOS', MAC_EXECUTABLE_NAME),
      resourcesRoot: path.join(location, 'Contents', 'Resources'),
    });
  }
  if (await readServerPackageName(location) === SERVER_PACKAGE_NAME) {
    return serverFolder(location, origin);
  }
  for (const executableName of [WINDOWS_EXECUTABLE_NAME, LINUX_EXECUTABLE_NAME]) {
    const executable = path.join(location, executableName);
    if (await pathKind(executable) === 'file') {
      return installedApp({ location, executable, resourcesRoot: path.join(location, 'resources') });
    }
  }
  throw new AutoByteusInstallationNotFoundError(
    `${origin} '${location}' is not an AutoByteus installation. Pass an installed AutoByteus app `
    + '(macOS AutoByteus.app, the Windows install folder, an extracted Linux AppImage folder) '
    + 'or a built autobyteus-server-ts folder.',
  );
};

const noWindowsEngine = () => new AutoByteusInstallationNotFoundError(
  'AutoByteus for Windows has no engine for the devkit: on Windows, AutoByteus runs in its own Linux. '
  + 'Use an AutoByteus on macOS or Linux, or `--autobyteus <a built autobyteus-server-ts folder>`.',
);

const classifyLocation = async (location: string, origin: string, platform: NodeJS.Platform): Promise<AutoByteusInstallation> => {
  const kind = await pathKind(location);
  if (kind === null) {
    throw new AutoByteusInstallationNotFoundError(`${origin} '${location}' does not exist. ${HOW_TO_POINT}`);
  }
  if (platform === 'win32') {
    if (kind === 'directory' && await readServerPackageName(location) === SERVER_PACKAGE_NAME) {
      return serverFolder(location, origin);
    }
    throw noWindowsEngine();
  }
  if (kind === 'file') {
    if (path.extname(location).toLowerCase() === '.appimage') {
      throw new AutoByteusInstallationNotFoundError(
        `${origin} '${location}' is a packed AppImage. Extract it first `
        + `(${location} --appimage-extract) and pass the squashfs-root folder.`,
      );
    }
    return fromExecutable(location);
  }
  return fromFolder(location, origin);
};

// Where the desktop installers put AutoByteus: macOS `/Applications` or `~/Applications`;
// Windows the per-user default of the NSIS installer (`perMachine: false`). Linux has none
// (an AppImage is given by path after extraction).
export const standardAutoByteusInstallLocations = (input: {
  platform: NodeJS.Platform;
  environment: NodeJS.ProcessEnv;
  homeDirectory: string;
}): string[] => {
  if (input.platform === 'darwin') {
    return [
      path.join('/Applications', MAC_APP_NAME),
      path.join(input.homeDirectory, 'Applications', MAC_APP_NAME),
    ];
  }
  if (input.platform === 'win32') {
    const localAppData = input.environment.LOCALAPPDATA?.trim()
      || path.join(input.homeDirectory, 'AppData', 'Local');
    return [path.join(localAppData, 'Programs', 'AutoByteus')];
  }
  return [];
};

// Where the lookup looks after --autobyteus and AUTOBYTEUS_INSTALLATION. A command leaves
// `standardLocations` out and gets this machine's standard install locations, in their order;
// a test passes its own, so it never finds the AutoByteus installed on the machine running it.
export type InstallationLookupOptions = Readonly<{
  standardLocations?: readonly string[];
}>;

// Finds the AutoByteus installation, in this order: the explicit path (--autobyteus), the
// AUTOBYTEUS_INSTALLATION environment variable, then the first standard location that exists.
// An explicit location that is wrong is refused; it never falls through to a standard one.
export const resolveAutoByteusInstallation = async (input: InstallationLookupOptions & {
  explicitPath: string | null;
  environment?: NodeJS.ProcessEnv;
  platform?: NodeJS.Platform;
  homeDirectory?: string;
}): Promise<AutoByteusInstallation> => {
  const environment = input.environment ?? process.env;
  const platform = input.platform ?? process.platform;
  if (input.explicitPath) {
    return classifyLocation(path.resolve(input.explicitPath), '--autobyteus', platform);
  }
  const fromEnvironment = environment[AUTOBYTEUS_INSTALLATION_ENVIRONMENT_VARIABLE]?.trim();
  if (fromEnvironment) {
    return classifyLocation(
      path.resolve(fromEnvironment),
      `The ${AUTOBYTEUS_INSTALLATION_ENVIRONMENT_VARIABLE} environment variable`, platform,
    );
  }
  if (platform === 'win32') throw noWindowsEngine();
  const candidates = input.standardLocations ?? standardAutoByteusInstallLocations({
    platform,
    environment,
    homeDirectory: input.homeDirectory ?? os.homedir(),
  });
  for (const candidate of candidates) {
    if (await pathKind(candidate) !== null) {
      return classifyLocation(candidate, 'The standard install location', platform);
    }
  }
  throw new AutoByteusInstallationNotFoundError(`No AutoByteus installation found. ${HOW_TO_POINT}`);
};
