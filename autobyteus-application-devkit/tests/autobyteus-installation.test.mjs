import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  AutoByteusInstallationNotFoundError,
  resolveAutoByteusInstallation,
  standardAutoByteusInstallLocations,
} from '../dist/engine/autobyteus-installation.js';
import { createFakeInstallation, createFakeServerFolder } from './helpers/fake-autobyteus.mjs';

const tempDirectory = async (name) => fs.mkdtemp(path.join(os.tmpdir(), `abx-installation-${name}-`));

const makeFile = async (target, content = '') => {
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, content);
};

// Linux AppImage extraction layout: squashfs-root/autobyteus + resources/server/dist/index.js
const createExtractedAppImage = async (root) => {
  const squashfsRoot = path.join(root, 'squashfs-root');
  await makeFile(path.join(squashfsRoot, 'autobyteus'));
  await makeFile(path.join(squashfsRoot, 'resources', 'server', 'dist', 'index.js'));
  return squashfsRoot;
};

// Windows installer layout: <install folder>/AutoByteus.exe + resources/server/dist/index.js
const createWindowsInstall = async (root) => {
  const installRoot = path.join(root, 'AutoByteus');
  await makeFile(path.join(installRoot, 'AutoByteus.exe'));
  await makeFile(path.join(installRoot, 'resources', 'server', 'dist', 'index.js'));
  return installRoot;
};

test('an explicit .app path is an installation run in Node mode', async () => {
  const root = await tempDirectory('app');
  const fake = await createFakeInstallation(root);
  const installation = await resolveAutoByteusInstallation({ explicitPath: fake.location, environment: {} });
  assert.deepEqual(installation, {
    kind: 'installation',
    location: fake.location,
    executable: path.join(fake.location, 'Contents', 'MacOS', 'AutoByteus'),
    serverRoot: path.join(fake.location, 'Contents', 'Resources', 'server'),
  });
});

test('an extracted Linux AppImage folder is an installation', async () => {
  const root = await tempDirectory('appimage');
  const squashfsRoot = await createExtractedAppImage(root);
  const installation = await resolveAutoByteusInstallation({ explicitPath: squashfsRoot, environment: {} });
  assert.equal(installation.kind, 'installation');
  assert.equal(installation.executable, path.join(squashfsRoot, 'autobyteus'));
  assert.equal(installation.serverRoot, path.join(squashfsRoot, 'resources', 'server'));
});

test('non-Windows lookup preserves recognition of explicit older installation layouts', async () => {
  const root = await tempDirectory('windows');
  const installRoot = await createWindowsInstall(root);
  const installation = await resolveAutoByteusInstallation({ explicitPath: installRoot, environment: {}, platform: 'darwin' });
  assert.equal(installation.kind, 'installation');
  assert.equal(installation.executable, path.join(installRoot, 'AutoByteus.exe'));
  assert.equal(installation.serverRoot, path.join(installRoot, 'resources', 'server'));
});

test('an executable path finds its resources folder, on macOS and elsewhere', async () => {
  const root = await tempDirectory('executable');
  const fake = await createFakeInstallation(root);
  const mac = await resolveAutoByteusInstallation({ explicitPath: fake.executable, environment: {} });
  assert.equal(mac.kind, 'installation');
  assert.equal(mac.serverRoot, fake.serverRoot);

  const squashfsRoot = await createExtractedAppImage(root);
  const linux = await resolveAutoByteusInstallation({
    explicitPath: path.join(squashfsRoot, 'autobyteus'),
    environment: {},
  });
  assert.equal(linux.serverRoot, path.join(squashfsRoot, 'resources', 'server'));
});

test('a built server folder is run by the developer Node and has no version source', async () => {
  const root = await tempDirectory('server');
  const fake = await createFakeServerFolder(path.join(root, 'autobyteus-server-ts'));
  const installation = await resolveAutoByteusInstallation({ explicitPath: fake.location, environment: {} });
  assert.deepEqual(installation, {
    kind: 'serverFolder',
    location: fake.location,
    executable: process.execPath,
    serverRoot: fake.location,
  });
});

test('a server folder without a build says to build it', async () => {
  const root = await tempDirectory('server-unbuilt');
  await makeFile(path.join(root, 'package.json'), JSON.stringify({ name: 'autobyteus-server-ts' }));
  await assert.rejects(
    () => resolveAutoByteusInstallation({ explicitPath: root, environment: {} }),
    (error) => error instanceof AutoByteusInstallationNotFoundError && /Build the server first/.test(error.message),
  );
});

test('a packed AppImage is refused with the extraction command', async () => {
  const root = await tempDirectory('packed');
  const image = path.join(root, 'AutoByteus_linux-x64-1.5.15.AppImage');
  await makeFile(image);
  await assert.rejects(
    () => resolveAutoByteusInstallation({ explicitPath: image, environment: {} }),
    (error) => /--appimage-extract/.test(error.message) && /squashfs-root/.test(error.message),
  );
});

test('a folder that is no installation and a missing path are refused with a fix', async () => {
  const root = await tempDirectory('wrong');
  await assert.rejects(
    () => resolveAutoByteusInstallation({ explicitPath: root, environment: {} }),
    /is not an AutoByteus installation/,
  );
  await assert.rejects(
    () => resolveAutoByteusInstallation({ explicitPath: path.join(root, 'nothing'), environment: {} }),
    /does not exist.*Install AutoByteus/s,
  );
});

test('an installation without an engine is refused', async () => {
  const root = await tempDirectory('no-engine');
  const installRoot = path.join(root, 'AutoByteus');
  await makeFile(path.join(installRoot, 'AutoByteus.exe'));
  await assert.rejects(
    () => resolveAutoByteusInstallation({ explicitPath: installRoot, environment: {} }),
    /has no engine/,
  );
});

test('the order is --autobyteus, then AUTOBYTEUS_INSTALLATION, then the standard location', async () => {
  const root = await tempDirectory('order');
  const first = await createFakeInstallation(path.join(root, 'first'));
  const second = await createFakeInstallation(path.join(root, 'second'));
  const environment = { AUTOBYTEUS_INSTALLATION: second.location };

  const explicit = await resolveAutoByteusInstallation({ explicitPath: first.location, environment });
  assert.equal(explicit.location, first.location);

  const fromEnvironment = await resolveAutoByteusInstallation({ explicitPath: null, environment });
  assert.equal(fromEnvironment.location, second.location);
});

test('a wrong explicit location is refused and never falls through to the environment', async () => {
  const root = await tempDirectory('no-fallthrough');
  const fromEnvironment = await createFakeInstallation(root);
  await assert.rejects(
    () => resolveAutoByteusInstallation({
      explicitPath: path.join(root, 'nothing'),
      environment: { AUTOBYTEUS_INSTALLATION: fromEnvironment.location },
    }),
    /--autobyteus .* does not exist/,
  );
  await assert.rejects(
    () => resolveAutoByteusInstallation({
      explicitPath: null,
      environment: { AUTOBYTEUS_INSTALLATION: path.join(root, 'nothing') },
    }),
    /AUTOBYTEUS_INSTALLATION environment variable .* does not exist/,
  );
});

test('standard install locations per operating system', () => {
  assert.deepEqual(
    standardAutoByteusInstallLocations({ platform: 'darwin', environment: {}, homeDirectory: '/Users/dev' }),
    ['/Applications/AutoByteus.app', '/Users/dev/Applications/AutoByteus.app'],
  );
  const [windowsLocation, ...otherWindowsLocations] = standardAutoByteusInstallLocations({
    platform: 'win32',
    environment: { LOCALAPPDATA: 'C:\\Users\\dev\\AppData\\Local' },
    homeDirectory: 'C:\\Users\\dev',
  });
  assert.deepEqual(otherWindowsLocations, []);
  assert.match(windowsLocation, /^C:\\Users\\dev\\AppData\\Local.Programs.AutoByteus$/);
  assert.deepEqual(
    standardAutoByteusInstallLocations({ platform: 'linux', environment: {}, homeDirectory: '/home/dev' }),
    [],
  );
});

// The macOS standard locations are /Applications first, then ~/Applications (pinned above). These
// tests give the lookup their own locations in that order: a test must never find the AutoByteus
// installed on the machine running it (/Applications/AutoByteus.app on a developer's Mac).
const macStandardLocationsUnder = (root) => [
  path.join(root, 'system', 'Applications', 'AutoByteus.app'),
  path.join(root, 'home', 'Applications', 'AutoByteus.app'),
];

test('the first standard location that exists is used, in order', async () => {
  const root = await tempDirectory('standard-order');
  const [systemLocation, userLocation] = macStandardLocationsUnder(root);
  // createFakeInstallation puts AutoByteus.app directly under its root.
  await createFakeInstallation(path.dirname(userLocation));
  const onlyUser = await resolveAutoByteusInstallation({
    explicitPath: null,
    environment: {},
    standardLocations: [systemLocation, userLocation],
  });
  assert.equal(onlyUser.location, userLocation, 'a missing standard location is skipped');

  await createFakeInstallation(path.dirname(systemLocation));
  const both = await resolveAutoByteusInstallation({
    explicitPath: null,
    environment: {},
    standardLocations: [systemLocation, userLocation],
  });
  assert.equal(both.location, systemLocation, 'the earlier standard location wins');
});

test('--autobyteus and AUTOBYTEUS_INSTALLATION come before an existing standard location', async () => {
  const root = await tempDirectory('before-standard');
  const standardLocations = macStandardLocationsUnder(root);
  await createFakeInstallation(path.dirname(standardLocations[0]));
  const explicit = await createFakeInstallation(path.join(root, 'explicit'));
  const fromEnvironment = await createFakeInstallation(path.join(root, 'environment'));
  const environment = { AUTOBYTEUS_INSTALLATION: fromEnvironment.location };

  assert.equal(
    (await resolveAutoByteusInstallation({ explicitPath: explicit.location, environment, standardLocations })).location,
    explicit.location,
  );
  assert.equal(
    (await resolveAutoByteusInstallation({ explicitPath: null, environment, standardLocations })).location,
    fromEnvironment.location,
  );
  assert.equal(
    (await resolveAutoByteusInstallation({ explicitPath: null, environment: {}, standardLocations })).location,
    standardLocations[0],
  );
});

test('no standard location finds nothing, even with AutoByteus installed on this machine', async () => {
  await assert.rejects(
    () => resolveAutoByteusInstallation({ explicitPath: null, environment: {}, standardLocations: [] }),
    (error) => error instanceof AutoByteusInstallationNotFoundError
      && /No AutoByteus installation found/.test(error.message),
  );
});

// Without `standardLocations` the lookup uses standardAutoByteusInstallLocations for the platform,
// as the real command does: shown on Windows and Linux, whose locations follow the given
// environment and home and so never reach this machine's own installation.
test('Windows refuses installed and missing engines, but not a built server; Linux keeps its message', async () => {
  const windowsHome = await tempDirectory('win-home');
  const localAppData = path.join(windowsHome, 'AppData', 'Local');
  const windows = { explicitPath: null, environment: { LOCALAPPDATA: localAppData }, platform: 'win32', homeDirectory: windowsHome };
  const expected = /AutoByteus for Windows has no engine for the devkit:.*macOS or Linux.*--autobyteus/;
  await assert.rejects(resolveAutoByteusInstallation(windows), expected);
  const location = await createWindowsInstall(path.join(localAppData, 'Programs'));
  await assert.rejects(resolveAutoByteusInstallation(windows), expected);
  await assert.rejects(resolveAutoByteusInstallation({ ...windows, explicitPath: location }), expected);
  await assert.rejects(resolveAutoByteusInstallation({ ...windows, environment: { AUTOBYTEUS_INSTALLATION: location } }), expected);
  const fake = await createFakeServerFolder(path.join(windowsHome, 'autobyteus-server-ts'));
  const built = await resolveAutoByteusInstallation({ ...windows, explicitPath: fake.location });
  assert.equal(built.kind, 'serverFolder');

  await assert.rejects(
    () => resolveAutoByteusInstallation({
      explicitPath: null,
      environment: {},
      platform: 'linux',
      homeDirectory: windowsHome,
    }),
    (error) => error instanceof AutoByteusInstallationNotFoundError
      && /No AutoByteus installation found/.test(error.message)
      && /--autobyteus <path>/.test(error.message)
      && /AUTOBYTEUS_INSTALLATION/.test(error.message)
      && /--appimage-extract/.test(error.message),
  );
});
