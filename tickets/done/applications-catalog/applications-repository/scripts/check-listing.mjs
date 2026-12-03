#!/usr/bin/env node
// Checks applications-listing.json the way every AutoByteus reads it, and proves each entry's released package before the
// listing is signed (autobyteus-46, design-spec C-1 and C-2). Node 22 and the system `tar`; no other dependency.
//
//   node scripts/check-listing.mjs [--listing applications-listing.json]
//
// For each entry: the fields AutoByteus reads, then the package file at `packageUrl`: its SHA-256 is the entry's,
// it holds exactly one application folder named like the application part of the entry's `id`, only files and folders,
// and the versions the entry `requires` are the ones its manifest and backend bundle declare.
// The check fails with every problem it finds, naming the entry's `id`; it prints nothing secret.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export const PACKAGE_MAX_BYTES = 100 * 1024 * 1024;
export const ICON_MAX_LENGTH = 65_536;
const LISTING_ID = /^([a-z0-9][a-z0-9-]*)\/([a-z0-9][a-z0-9-]*)$/;
const VERSION = /^\d+\.\d+\.\d+$/;
const SHA256 = /^[0-9a-f]{64}$/;
const ICON = /^data:image\/(?:png|svg\+xml|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/;
/** The requirements AutoByteus knows today, and where the package declares each (the entry's value must equal it). */
const REQUIREMENT_KEYS = ['manifestVersion', 'frontendSdkContractVersion', 'backendDefinitionContractVersion'];

const text = value => typeof value === 'string' && value.trim() !== '';
const isRecord = value => typeof value === 'object' && value !== null && !Array.isArray(value);

/** The problems of one entry's own fields (what the node's reader requires), before its package is looked at. */
export const entryFieldProblems = entry => {
  if (!isRecord(entry)) return ['it is not an object'];
  const problems = [];
  if (!text(entry.id) || !LISTING_ID.test(entry.id)) problems.push('its id is not <publisher>/<application> (lowercase letters, digits and dashes)');
  for (const field of ['name', 'description', 'publisher']) if (!text(entry[field])) problems.push(`its ${field} is missing`);
  if (!text(entry.version) || !VERSION.test(entry.version)) problems.push('its version is not x.y.z');
  if (!text(entry.icon) || entry.icon.length > ICON_MAX_LENGTH || !ICON.test(entry.icon)) problems.push(`its icon is not a base64 png, svg, webp or jpeg data URL of at most ${ICON_MAX_LENGTH} characters`);
  if (!isRecord(entry.requires) || Object.values(entry.requires).some(value => typeof value !== 'string')) problems.push('its requires is not a map of text');
  else for (const key of Object.keys(entry.requires)) if (!REQUIREMENT_KEYS.includes(key)) problems.push(`its requires names ${key}, which this check does not know: add it to the check together with the AutoByteus release that understands it`);
  if (!text(entry.packageUrl) || !entry.packageUrl.startsWith('https://')) problems.push('its packageUrl is not an https URL');
  if (!text(entry.sha256) || !SHA256.test(entry.sha256)) problems.push('its sha256 is not 64 lowercase hex characters');
  if (entry.translations !== undefined && !isRecord(entry.translations)) problems.push('its translations is not a map of languages');
  return problems;
};

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));

/** What the unpacked package declares: the versions its manifest and backend bundle name. */
const declaredRequirements = applicationRoot => {
  const manifest = readJson(path.join(applicationRoot, 'application.json'));
  const declared = {};
  if (manifest.manifestVersion !== undefined) declared.manifestVersion = String(manifest.manifestVersion);
  if (manifest.ui?.frontendSdkContractVersion !== undefined) declared.frontendSdkContractVersion = String(manifest.ui.frontendSdkContractVersion);
  const bundleManifest = manifest.backend?.bundleManifest;
  if (typeof bundleManifest === 'string') {
    const bundle = readJson(path.join(applicationRoot, bundleManifest));
    const backend = bundle.sdkCompatibility?.backendDefinitionContractVersion;
    if (backend !== undefined) declared.backendDefinitionContractVersion = String(backend);
  }
  return { manifest, declared };
};

const walk = (folder, onEntry, relative = '') => {
  for (const item of fs.readdirSync(folder, { withFileTypes: true })) {
    const full = path.join(folder, item.name);
    const rel = path.posix.join(relative, item.name);
    const stat = fs.lstatSync(full);
    onEntry(rel, stat);
    if (stat.isDirectory()) walk(full, onEntry, rel);
  }
};

/** The problems of the package file's bytes for one entry: [] when it installs as listed. */
export const packageProblems = (entry, bytes) => {
  const problems = [];
  if (bytes.length > PACKAGE_MAX_BYTES) return [`its package file is larger than ${PACKAGE_MAX_BYTES / (1024 * 1024)} MiB`];
  const actual = createHash('sha256').update(bytes).digest('hex');
  if (actual !== entry.sha256) return [`its sha256 is ${entry.sha256}, but the package file at its packageUrl hashes to ${actual}`];
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'applications-listing-check-'));
  try {
    const archive = path.join(work, 'package.tar.gz');
    const root = path.join(work, 'root');
    fs.writeFileSync(archive, bytes);
    fs.mkdirSync(root);
    let names;
    try { names = execFileSync('tar', ['-tzf', archive], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).split('\n').filter(Boolean); }
    catch { return ['its package file is not a readable .tar.gz']; }
    for (const name of names) {
      if (name.startsWith('/') || name.split('/').includes('..')) problems.push(`its package holds an unsafe path: ${name}`);
    }
    if (problems.length > 0) return problems;
    execFileSync('tar', ['-xzf', archive, '-C', root, '--no-same-owner', '--no-same-permissions'], { stdio: 'ignore' });
    walk(root, (rel, stat) => {
      if (stat.isSymbolicLink() || (!stat.isFile() && !stat.isDirectory())) problems.push(`its package holds ${rel}, which is not a file or a folder`);
      else if (stat.isFile() && stat.nlink > 1) problems.push(`its package holds ${rel}, a hard link`);
    });
    if (problems.length > 0) return problems;
    const applicationsDir = path.join(root, 'applications');
    const folders = fs.existsSync(applicationsDir) ? fs.readdirSync(applicationsDir, { withFileTypes: true }) : [];
    if (folders.length !== 1 || !folders[0].isDirectory()) return [`its package must hold exactly one folder under applications/, and holds ${folders.length === 0 ? 'none' : folders.map(item => item.name).join(', ')}`];
    const applicationId = LISTING_ID.exec(entry.id)?.[2];
    if (folders[0].name !== applicationId) return [`its package holds applications/${folders[0].name}/, but its id ends in ${applicationId}`];
    const applicationRoot = path.join(applicationsDir, applicationId);
    if (!fs.existsSync(path.join(applicationRoot, 'application.json'))) return ['its package has no application.json'];
    let loaded;
    try { loaded = declaredRequirements(applicationRoot); }
    catch (error) { return [`its package's manifest or backend bundle cannot be read: ${error.message}`]; }
    if (loaded.manifest.id !== applicationId) problems.push(`its application.json says id ${JSON.stringify(loaded.manifest.id)}, not ${applicationId}`);
    for (const key of REQUIREMENT_KEYS) {
      const declared = loaded.declared[key];
      const listed = entry.requires?.[key];
      if (declared !== undefined && listed === undefined) problems.push(`its package declares ${key} ${declared}, but its requires does not list it`);
      else if (declared === undefined && listed !== undefined) problems.push(`its requires lists ${key} ${listed}, which its package does not declare`);
      else if (declared !== undefined && declared !== listed) problems.push(`its requires says ${key} ${listed}, but its package declares ${declared}`);
    }
    return problems;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
};

/**
 * Checks a parsed listing. `fetchBytes(url)` returns the package file's bytes. Returns `{ problems }`, each problem a
 * sentence naming the entry; an empty list means the listing may be signed.
 */
export const checkListing = async (listing, fetchBytes) => {
  const problems = [];
  if (!isRecord(listing) || !Array.isArray(listing.applications)) return { problems: ['the listing has no "applications" array'] };
  const seen = new Set();
  for (const [index, entry] of listing.applications.entries()) {
    const label = isRecord(entry) && text(entry.id) ? entry.id : `entry ${index + 1}`;
    const own = entryFieldProblems(entry);
    if (isRecord(entry) && text(entry.id) && seen.has(entry.id)) own.push('its id is listed twice');
    if (isRecord(entry) && text(entry.id)) seen.add(entry.id);
    if (own.length === 0) {
      let bytes;
      try { bytes = await fetchBytes(entry.packageUrl); }
      catch (error) { own.push(`its package cannot be downloaded from ${entry.packageUrl}: ${error.message}`); }
      if (bytes) own.push(...packageProblems(entry, bytes));
    }
    for (const problem of own) problems.push(`${label}: ${problem}`);
  }
  return { problems };
};

const download = async url => {
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(120_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (bytes.length > PACKAGE_MAX_BYTES) throw new Error(`larger than ${PACKAGE_MAX_BYTES / (1024 * 1024)} MiB`);
  return bytes;
};

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const flag = process.argv.indexOf('--listing');
  const file = flag >= 0 ? process.argv[flag + 1] : 'applications-listing.json';
  let listing;
  try { listing = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (error) { console.error(`STOPPED: ${file} is not readable JSON: ${error.message}`); process.exit(1); }
  const { problems } = await checkListing(listing, download);
  if (problems.length > 0) {
    console.error(`STOPPED: ${problems.length} problem${problems.length === 1 ? '' : 's'} in ${file}:`);
    for (const problem of problems) console.error(`  - ${problem}`);
    process.exit(1);
  }
  console.log(`OK: ${file} lists ${listing.applications.length} application${listing.applications.length === 1 ? '' : 's'}; every package checks out.`);
}
