#!/usr/bin/env node
// Versioning of the five application SDK packages (RELEASE.md, "Application SDK packages (npm)").
//
//   node scripts/application-sdk/application-sdk-release.mjs version <X.Y.Z>
//       Release step. Sets the one shared version of the five packages, all template ranges
//       (^X.Y.Z) and MINIMUM_AUTOBYTEUS_VERSION in the devkit. Refuses, writing nothing, when no
//       AutoByteus `v*` release carries the SDK sources yet.
//   node scripts/application-sdk/application-sdk-release.mjs verify [--tag application-sdk-vX.Y.Z]
//       Every run: the five versions are equal and all template ranges match them.
//       With --tag (the tag-push run only): also the tag names that version, and the committed
//       minimum equals the recomputed one. A branch has no minimum to check until an AutoByteus
//       release carries its SDK changes, so only the tag run checks it.
//
// The minimum AutoByteus version (DEC-008) is the earliest AutoByteus release (`v*` tag, beta
// or stable) that contains the last change to the three SDK packages' `src` (contracts,
// frontend SDK, backend SDK). The devkit's own `src` is not compared: it writes the package
// format only through the contracts' types and versions.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const TAG_PREFIX = 'application-sdk-v';

export const SDK_PACKAGES = [
  { name: '@autobyteus/application-sdk-contracts', directory: 'autobyteus-application-sdk-contracts' },
  { name: '@autobyteus/application-frontend-sdk', directory: 'autobyteus-application-frontend-sdk' },
  { name: '@autobyteus/application-backend-sdk', directory: 'autobyteus-application-backend-sdk' },
  { name: '@autobyteus/application-devkit', directory: 'autobyteus-application-devkit' },
  { name: '@autobyteus/create-app', directory: 'autobyteus-create-app' },
];

const MINIMUM_VERSION_FILE = 'autobyteus-application-devkit/src/engine/minimum-autobyteus-version.ts';
const templatesRoot = (root) => path.join(root, 'autobyteus-application-devkit', 'templates');
export const templateNames = (root) => {
  const names = fs.readdirSync(templatesRoot(root), { withFileTypes: true })
    .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
  if (!names.length) throw new Error('No application templates found.');
  return names;
};
const templateFile = (root, name) => path.join(templatesRoot(root), name, 'package.json');
const MINIMUM_SOURCE_DIRECTORIES = [
  'autobyteus-application-sdk-contracts/src',
  'autobyteus-application-frontend-sdk/src',
  'autobyteus-application-backend-sdk/src',
];
const MINIMUM_PATTERN = /(MINIMUM_AUTOBYTEUS_VERSION = ')([^']+)(')/;
const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;
const AUTOBYTEUS_RELEASE_TAG_PATTERN = /^v(\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?)$/;

export const defaultRepositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const gitInRepository = (root) => (args) => execFileSync('git', args, {
  cwd: root,
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'pipe'],
});

const parseVersion = (text) => {
  const match = VERSION_PATTERN.exec(text);
  if (!match) {
    throw new Error(`'${text}' is not a version (expected X.Y.Z or X.Y.Z-prerelease).`);
  }
  return {
    core: [Number(match[1]), Number(match[2]), Number(match[3])],
    prerelease: match[4] ? match[4].split('.') : [],
  };
};

const comparePrereleaseIdentifier = (left, right) => {
  const leftNumeric = /^\d+$/.test(left);
  const rightNumeric = /^\d+$/.test(right);
  if (leftNumeric && rightNumeric) return Math.sign(Number(left) - Number(right));
  if (leftNumeric) return -1;
  if (rightNumeric) return 1;
  return left < right ? -1 : left > right ? 1 : 0;
};

// Semantic version order: 1.5.15-beta.9 < 1.5.15-beta.10 < 1.5.15.
export const compareVersions = (leftText, rightText) => {
  const left = parseVersion(leftText);
  const right = parseVersion(rightText);
  for (let index = 0; index < 3; index += 1) {
    if (left.core[index] !== right.core[index]) return Math.sign(left.core[index] - right.core[index]);
  }
  if (left.prerelease.length === 0 || right.prerelease.length === 0) {
    return Math.sign(right.prerelease.length - left.prerelease.length);
  }
  const length = Math.max(left.prerelease.length, right.prerelease.length);
  for (let index = 0; index < length; index += 1) {
    if (left.prerelease[index] === undefined) return -1;
    if (right.prerelease[index] === undefined) return 1;
    const order = comparePrereleaseIdentifier(left.prerelease[index], right.prerelease[index]);
    if (order !== 0) return order;
  }
  return 0;
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const writeJson = (file, value) => fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

const packageFile = (root, directory) => path.join(root, directory, 'package.json');

export const readSdkVersions = (root) => SDK_PACKAGES.map(({ name, directory }) => ({
  name,
  directory,
  version: readJson(packageFile(root, directory)).version,
}));

// One template's dependency ranges on the published packages, by package name.
export const readTemplateRanges = (root, templateName) => {
  const template = readJson(templateFile(root, templateName));
  const ranges = {};
  for (const section of ['dependencies', 'devDependencies']) {
    for (const [name, range] of Object.entries(template[section] ?? {})) {
      if (SDK_PACKAGES.some((sdkPackage) => sdkPackage.name === name)) ranges[name] = range;
    }
  }
  return ranges;
};

export const readCommittedMinimum = (root) => {
  const match = MINIMUM_PATTERN.exec(fs.readFileSync(path.join(root, MINIMUM_VERSION_FILE), 'utf8'));
  if (!match) throw new Error(`${MINIMUM_VERSION_FILE} has no MINIMUM_AUTOBYTEUS_VERSION.`);
  return match[2];
};

// The earliest AutoByteus `v*` release that contains the last change to the three SDK `src`
// folders on this history. Throws when none does: nothing released carries these sources.
export const computeMinimumAutobyteusVersion = ({ root, git = gitInRepository(root) }) => {
  const uncommitted = git(['status', '--porcelain', '--', ...MINIMUM_SOURCE_DIRECTORIES]).trim();
  if (uncommitted) {
    throw new Error(`The SDK sources have uncommitted changes; commit or discard them first:\n${uncommitted}`);
  }
  const lastChange = git(['log', '-1', '--format=%H', 'HEAD', '--', ...MINIMUM_SOURCE_DIRECTORIES]).trim();
  if (!lastChange) {
    throw new Error('No commit changes the SDK sources on this history.');
  }
  const releases = git(['tag', '--list', 'v*', '--contains', lastChange, '--merged', 'HEAD'])
    .split('\n')
    .map((tag) => tag.trim())
    .filter((tag) => AUTOBYTEUS_RELEASE_TAG_PATTERN.test(tag))
    .map((tag) => ({ tag, version: AUTOBYTEUS_RELEASE_TAG_PATTERN.exec(tag)[1] }))
    .sort((left, right) => compareVersions(left.version, right.version));
  if (releases.length === 0) {
    throw new Error(
      `No AutoByteus release (a v* tag) carries the application SDK sources yet: they last changed in `
      + `${lastChange.slice(0, 10)}. Release AutoByteus first, then run this again.`,
    );
  }
  const earliest = releases[0];
  const changedSince = git(['diff', '--name-only', earliest.tag, 'HEAD', '--', ...MINIMUM_SOURCE_DIRECTORIES]).trim();
  if (changedSince) {
    throw new Error(`The SDK sources differ between ${earliest.tag} and HEAD:\n${changedSince}`);
  }
  return earliest.version;
};

export const setVersion = ({ root, version, git = gitInRepository(root) }) => {
  parseVersion(version);
  // Computed first: when no release carries the SDK sources, nothing is written.
  const templates = templateNames(root);
  const minimum = computeMinimumAutobyteusVersion({ root, git });
  for (const { directory } of SDK_PACKAGES) {
    const file = packageFile(root, directory);
    writeJson(file, { ...readJson(file), version });
  }
  for (const templateName of templates) {
    const file = templateFile(root, templateName);
    const template = readJson(file);
    for (const section of ['dependencies', 'devDependencies']) {
      for (const name of Object.keys(template[section] ?? {})) {
        if (SDK_PACKAGES.some((sdkPackage) => sdkPackage.name === name)) template[section][name] = `^${version}`;
      }
    }
    writeJson(file, template);
  }
  const minimumFile = path.join(root, MINIMUM_VERSION_FILE);
  fs.writeFileSync(
    minimumFile,
    fs.readFileSync(minimumFile, 'utf8').replace(MINIMUM_PATTERN, `$1${minimum}$3`),
  );
  return { version, minimum };
};

// Returns the list of problems; empty means the release state is consistent.
export const verifyRelease = ({ root, tag = null, git = gitInRepository(root) }) => {
  const problems = [];
  const versions = readSdkVersions(root);
  const distinct = [...new Set(versions.map((entry) => entry.version))];
  if (distinct.length !== 1) {
    problems.push(
      `The five packages must share one version: ${versions.map((entry) => `${entry.name}@${entry.version}`).join(', ')}.`,
    );
    return problems;
  }
  const [version] = distinct;
  try {
    parseVersion(version);
  } catch (error) {
    problems.push(error.message);
    return problems;
  }
  for (const templateName of templateNames(root)) {
    for (const [name, range] of Object.entries(readTemplateRanges(root, templateName))) {
      if (range !== `^${version}`) {
        problems.push(`The ${templateName} template's range for ${name} is '${range}', expected '^${version}'.`);
      }
    }
  }
  if (tag !== null) {
    if (tag !== `${TAG_PREFIX}${version}`) {
      problems.push(`The tag '${tag}' does not name the package version ${version} (expected '${TAG_PREFIX}${version}').`);
    }
    try {
      const minimum = computeMinimumAutobyteusVersion({ root, git });
      const committed = readCommittedMinimum(root);
      if (committed !== minimum) {
        problems.push(
          `MINIMUM_AUTOBYTEUS_VERSION is ${committed}, but the earliest AutoByteus release carrying the SDK sources is ${minimum}. `
          + 'Run application-sdk:version again.',
        );
      }
    } catch (error) {
      problems.push(error.message);
    }
  }
  return problems;
};

const USAGE = 'Usage: application-sdk-release.mjs version <X.Y.Z> | verify [--tag application-sdk-vX.Y.Z]';

export const runCli = (argv, root = defaultRepositoryRoot) => {
  const [command, ...rest] = argv;
  if (command === 'version' && rest.length === 1) {
    const { version, minimum } = setVersion({ root, version: rest[0] });
    console.log(`The five packages and all template ranges are at ${version}; the minimum AutoByteus version is ${minimum}.`);
    return 0;
  }
  if (command === 'verify' && (rest.length === 0 || (rest.length === 2 && rest[0] === '--tag'))) {
    const problems = verifyRelease({ root, tag: rest.length === 2 ? rest[1] : null });
    if (problems.length > 0) {
      for (const problem of problems) console.error(`application-sdk:verify: ${problem}`);
      return 1;
    }
    console.log('Application SDK versions are consistent.');
    return 0;
  }
  console.error(USAGE);
  return 2;
};

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    process.exitCode = runCli(process.argv.slice(2));
  } catch (error) {
    console.error(`application-sdk-release: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
