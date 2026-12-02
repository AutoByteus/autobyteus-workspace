#!/usr/bin/env node
// The packed-package check for the four application SDK packages (RELEASE.md, "Application SDK
// packages (npm)"; AC-001, AC-002). Run it after building the four packages.
//
//   node scripts/application-sdk/verify-packed-packages.mjs [--keep <dir>]
//       Packs the four packages (`pnpm pack`, which resolves `workspace:` ranges), inspects each
//       tarball, then installs them from the tarballs into empty folders with npm and with pnpm,
//       creates a starter with the packed devkit, and runs `pack` and `validate --target package`
//       in it. Publishes nothing. `--keep <dir>` leaves the four tarballs in <dir> (the publish
//       job publishes exactly these files).
//   node scripts/application-sdk/verify-packed-packages.mjs --registry
//       The same install and starter steps against the registry, after publishing (AC-011).
//
// The starter is installed in a folder outside the repository: nothing here uses a checkout.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SDK_PACKAGES, defaultRepositoryRoot, readSdkVersions } from './application-sdk-release.mjs';

const CONTRACTS = '@autobyteus/application-sdk-contracts';
const DEVKIT = '@autobyteus/application-devkit';
const SMOKE_APPLICATION_ID = 'smoke-app';
const DEPENDENCY_SECTIONS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];
const SERVER_IMPORT = /(?:from|import\s*\(|require\s*\()\s*['"]autobyteus-server-ts['"]/;

const log = (message) => console.log(`[verify-packed] ${message}`);

// NODE_ENV=production makes npm and pnpm skip devDependencies (the starter's devkit): the check
// stands for a developer's own install, so it does not inherit the caller's NODE_ENV.
const childEnvironment = () => {
  const environment = { ...process.env };
  delete environment.NODE_ENV;
  return environment;
};

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, {
    env: childEnvironment(),
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
    maxBuffer: 64 * 1024 * 1024,
    ...options,
  });
  if (result.status !== 0) {
    throw new Error(
      `${command} ${args.join(' ')} failed (exit ${result.status}) in ${options.cwd ?? process.cwd()}:\n`
      + `${result.stdout ?? ''}${result.stderr ?? ''}`,
    );
  }
  return result.stdout;
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

const allowedTarballEntry = (entry, name) => {
  if (['package/package.json', 'package/LICENSE', 'package/README.md'].includes(entry)) return true;
  if (entry.startsWith('package/dist/')) return true;
  return name === DEVKIT && entry.startsWith('package/templates/');
};

const packPackages = (root, outputDirectory, version) => {
  const tarballs = {};
  for (const { name, directory } of SDK_PACKAGES) {
    const packageRoot = path.join(root, directory);
    if (!fs.existsSync(path.join(packageRoot, 'dist', 'index.js'))) {
      throw new Error(`${name} is not built (${directory}/dist/index.js is missing). Build the four packages first.`);
    }
    const packed = JSON.parse(run('pnpm', ['pack', '--json', '--pack-destination', outputDirectory], { cwd: packageRoot }));
    tarballs[name] = path.resolve(outputDirectory, path.basename(packed.filename));
    if (!tarballs[name].endsWith(`-${version}.tgz`)) {
      throw new Error(`${name}: the packed file ${tarballs[name]} does not carry version ${version}.`);
    }
  }
  return tarballs;
};

// Rejects a tarball that is not what we publish: a `workspace:` range or a server dependency, a
// file outside dist/templates/README/LICENSE, a missing license, a wrong version, or a license
// that differs from the package's source (scripts/check_licensing.py owns which license that is).
const inspectTarball = (name, tarball, version, scratch, sourceLicense) => {
  const problems = [];
  const entries = run('tar', ['-tzf', tarball]).split('\n').map((line) => line.trim()).filter(Boolean);
  for (const entry of entries) {
    if (!allowedTarballEntry(entry, name)) problems.push(`${name}: unexpected file in the tarball: ${entry}`);
  }
  for (const required of ['package/LICENSE', 'package/dist/index.js']) {
    if (!entries.includes(required)) problems.push(`${name}: the tarball has no ${required}.`);
  }
  if (name === DEVKIT) {
    for (const required of [
      'package/dist/cli.js',
      'package/dist/engine/autobyteus-engine-runner.js',
      'package/templates/basic/package.json',
    ]) {
      if (!entries.includes(required)) problems.push(`${name}: the tarball has no ${required}.`);
    }
  }
  const extractRoot = fs.mkdtempSync(path.join(scratch, 'inspect-'));
  run('tar', ['-xzf', tarball, '-C', extractRoot]);
  const manifest = readJson(path.join(extractRoot, 'package', 'package.json'));
  if (manifest.name !== name) problems.push(`${name}: the packed manifest is named ${manifest.name}.`);
  if (manifest.version !== version) problems.push(`${name}: the packed version is ${manifest.version}, expected ${version}.`);
  if (!sourceLicense || manifest.license !== sourceLicense) {
    problems.push(`${name}: the packed license is ${manifest.license}, the source's is ${sourceLicense}.`);
  }
  if (manifest.publishConfig?.access !== 'public') problems.push(`${name}: publishConfig.access is not public.`);
  for (const section of DEPENDENCY_SECTIONS) {
    for (const [dependency, range] of Object.entries(manifest[section] ?? {})) {
      if (String(range).startsWith('workspace:')) problems.push(`${name}: ${section} ${dependency} is still '${range}'.`);
      if (dependency === 'autobyteus-server-ts') problems.push(`${name}: ${section} depends on autobyteus-server-ts.`);
    }
  }
  const scan = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) scan(file);
      else if (/\.(?:js|mjs|cjs)$/.test(entry.name) && SERVER_IMPORT.test(fs.readFileSync(file, 'utf8'))) {
        problems.push(`${name}: ${path.relative(extractRoot, file)} imports autobyteus-server-ts.`);
      }
    }
  };
  scan(path.join(extractRoot, 'package', 'dist'));
  return problems;
};

// How a project depends on the four packages: tarballs (before publishing; the contracts
// package is overridden so the devkit's own range resolves to the tarball too), or the registry.
const dependencySpecs = (tarballs, version) => Object.fromEntries(SDK_PACKAGES.map(({ name }) => [
  name,
  tarballs ? `file:${tarballs[name]}` : version,
]));

const withPackedDependencies = (manifest, specs, packageManager, tarballs) => {
  const next = { ...manifest };
  for (const section of ['dependencies', 'devDependencies']) {
    next[section] = { ...(manifest[section] ?? {}) };
    for (const name of Object.keys(next[section])) {
      if (specs[name]) next[section][name] = specs[name];
    }
  }
  if (tarballs) {
    const overrides = { [CONTRACTS]: specs[CONTRACTS] };
    if (packageManager === 'pnpm') next.pnpm = { ...(manifest.pnpm ?? {}), overrides };
    else next.overrides = overrides;
  }
  return next;
};

const installAndBuildStarter = ({ packageManager, scratch, tarballs, version }) => {
  const specs = dependencySpecs(tarballs, version);
  const folder = fs.mkdtempSync(path.join(scratch, `${packageManager}-`));
  const tools = path.join(folder, 'tools');
  fs.mkdirSync(tools);
  writeJson(path.join(tools, 'package.json'), withPackedDependencies(
    { name: 'smoke-tools', version: '0.0.0', private: true, dependencies: { [DEVKIT]: specs[DEVKIT] } },
    specs,
    packageManager,
    tarballs,
  ));
  log(`${packageManager}: installing the devkit into an empty folder`);
  run(packageManager, ['install'], { cwd: tools });

  const project = path.join(folder, SMOKE_APPLICATION_ID);
  log(`${packageManager}: create a starter with the installed devkit`);
  run(process.execPath, [
    path.join(tools, 'node_modules', '@autobyteus', 'application-devkit', 'dist', 'cli.js'),
    'create', project, '--id', SMOKE_APPLICATION_ID, '--name', 'SmokeApp',
  ], { cwd: folder });
  const starterManifestFile = path.join(project, 'package.json');
  const starterManifest = readJson(starterManifestFile);
  if (tarballs) {
    writeJson(starterManifestFile, withPackedDependencies(starterManifest, specs, packageManager, tarballs));
  } else {
    for (const [name, range] of Object.entries({ ...starterManifest.dependencies, ...starterManifest.devDependencies })) {
      if (specs[name] && range !== `^${version}`) {
        throw new Error(`The starter pins ${name} to '${range}', expected '^${version}'.`);
      }
    }
  }
  log(`${packageManager}: installing the starter`);
  run(packageManager, ['install'], { cwd: project });

  const problems = [];
  // The starter depends on three of the packages directly; the contracts package is the devkit's
  // and the SDKs' own dependency, so it sits next to the devkit (flat for npm, in the store for pnpm).
  const devkitFolder = fs.realpathSync(path.join(project, 'node_modules', '@autobyteus', 'application-devkit'));
  for (const { name } of SDK_PACKAGES) {
    const installed = name === CONTRACTS
      ? path.join(path.dirname(devkitFolder), 'application-sdk-contracts', 'package.json')
      : path.join(project, 'node_modules', ...name.split('/'), 'package.json');
    if (!fs.existsSync(installed)) problems.push(`${packageManager}: ${name} is not installed for the starter.`);
    else if (readJson(installed).version !== version) problems.push(`${packageManager}: ${name} is not at ${version} in the starter.`);
  }
  log(`${packageManager}: pack (no AutoByteus installation)`);
  run(packageManager, ['run', 'build'], { cwd: project });
  const manifestFile = path.join(project, 'dist', 'importable-package', 'applications', SMOKE_APPLICATION_ID, 'application.json');
  if (!fs.existsSync(manifestFile)) problems.push(`${packageManager}: pack did not produce ${manifestFile}.`);
  log(`${packageManager}: validate --target package (no AutoByteus installation)`);
  const exec = packageManager === 'pnpm' ? ['exec'] : ['exec', '--no-install', '--'];
  run(packageManager, [...exec, 'autobyteus-app', 'validate', '--package-root', 'dist/importable-package', '--target', 'package'], {
    cwd: project,
  });
  return problems;
};

const parseArguments = (argv) => {
  const options = { keep: null, registry: false };
  for (let index = 0; index < argv.length; index += 1) {
    if (argv[index] === '--registry') options.registry = true;
    else if (argv[index] === '--keep' && argv[index + 1]) options.keep = path.resolve(argv[++index]);
    else throw new Error('Usage: verify-packed-packages.mjs [--keep <dir>] | --registry');
  }
  if (options.registry && options.keep) throw new Error('--registry and --keep do not combine.');
  return options;
};

const main = () => {
  const options = parseArguments(process.argv.slice(2));
  const root = defaultRepositoryRoot;
  const versions = new Set(readSdkVersions(root).map((entry) => entry.version));
  if (versions.size !== 1) throw new Error('The four packages must share one version (run application-sdk:verify).');
  const [version] = versions;
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'abx-verify-packed-'));
  const problems = [];
  try {
    let tarballs = null;
    if (!options.registry) {
      const tarballDirectory = options.keep ?? path.join(scratch, 'tarballs');
      fs.mkdirSync(tarballDirectory, { recursive: true });
      log(`packing the four packages at ${version}`);
      tarballs = packPackages(root, tarballDirectory, version);
      for (const { name, directory } of SDK_PACKAGES) {
        const sourceLicense = readJson(path.join(root, directory, 'package.json')).license;
        problems.push(...inspectTarball(name, tarballs[name], version, scratch, sourceLicense));
      }
    }
    if (problems.length === 0) {
      for (const packageManager of ['npm', 'pnpm']) {
        problems.push(...installAndBuildStarter({ packageManager, scratch, tarballs, version }));
      }
    }
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
  if (problems.length > 0) {
    for (const problem of problems) console.error(`verify-packed: ${problem}`);
    return 1;
  }
  log(options.registry
    ? `the registry packages at ${version} install, create a starter, pack and validate`
    : `the packed packages at ${version} install, create a starter, pack and validate`);
  return 0;
};

try {
  process.exitCode = main();
} catch (error) {
  console.error(`verify-packed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
