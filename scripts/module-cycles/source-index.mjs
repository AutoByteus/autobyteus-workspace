// Source model of the module-cycles check (autobyteus-98): which committed paths are inputs, which package roots own
// them, and what a parsed import literal points at. It owns the path policy that git-snapshot.mjs uses to discard
// unrelated tree entries and to find uncommitted inputs, so there is one rule for "what the check reads".
//
// It reads tracked paths and manifest text only: no live file system, no AST, no product code. The reviewed rules below
// are the tool's, never a candidate's: a package layout this file does not know stops the check (a coverage diagnostic)
// instead of being skipped. Run the tests: node --test scripts/module-cycles/*.test.mjs
import { posix } from 'node:path';

const SOURCE_SUFFIX = /\.(?:[cm]?[jt]sx?|vue)$/;
const ASSET_SUFFIX = /\.(?:css|scss|sass|less|json|svg|png|jpe?g|gif|webp|avif|ico|woff2?|ttf|otf|eot|mp3|wav|mp4|webm|html|md|txt|ya?ml|wasm|graphql|gql|csv)$/i;
const DECLARATION_OR_TEST = /(?:\.d\.[cm]?ts|\.(?:spec|test)\.[^/]+)$/;
const CONFIG_OR_CODEGEN = /(?:^|\/)(?:[^/]*\.config|codegen)\.[^/]+$/;
const SOURCE_EXCLUDED_DIRECTORIES = new Set([
  '__tests__', 'test', 'tests', '__mocks__', 'tickets', 'dist', 'test-support', 'ui-prototypes', 'scripts', 'dist-scripts',
  'build', 'fixtures',
]);
const MANIFEST_EXCLUDED_DIRECTORIES = new Set([
  'tickets', 'examples', 'fixtures', 'tests', '__tests__', 'node_modules', 'dist', 'build', 'test-support', 'ui-prototypes',
]);
// Build and install output: never an input, so a build next to the check cannot make a clean tree look dirty.
const GENERATED_DIRECTORIES = new Set(['dist', 'node_modules', '.nuxt', '.output']);
const RESOLVE_EXTENSIONS = ['ts', 'tsx', 'mts', 'cts', 'js', 'jsx', 'mjs', 'cjs', 'vue'];
const WEB_ALIAS = /^(?:@{1,2}|~{1,2})\//;
const REGULAR_FILE_MODES = new Set(['100644', '100755']);

// Reviewed package layout. A manifest that none of these rules classifies stops the check.
const WEB_ROOT = 'autobyteus-web';
const PACKAGE_FOLDER_ROOTS = new Set([WEB_ROOT, 'applications/brief-studio', 'applications/socratic-math-teacher']);
const isNestedSourcePackage = (dir) => dir === 'autobyteus-message-gateway/tools/wechaty-sidecar'
  || /^autobyteus-application-devkit\/templates\/[^/]+$/.test(dir);
const INTERNAL_MARKERS = new Set(['autobyteus-web/modules/electron']);
const MANIFESTLESS_ROOTS = ['autobyteus-server-ts/docker/starter'];
// The roots the pinned measurement (a8d348cd22) found. A snapshot without one of them cannot be compared.
export const REQUIRED_ROOTS = [
  'applications/brief-studio', 'applications/computer-desk/src', 'applications/socratic-math-teacher',
  'autobyteus-agent-presentation-contracts/src', 'autobyteus-application-backend-sdk/src', 'autobyteus-application-devkit/src',
  'autobyteus-application-frontend-sdk/src',
  'autobyteus-application-sdk-contracts/src', 'autobyteus-collaboration-stream-contracts/src', 'autobyteus-message-gateway/src',
  'autobyteus-message-gateway/tools/wechaty-sidecar/src', 'autobyteus-server-ts/docker/starter', 'autobyteus-server-ts/src',
  'autobyteus-team-stream-contracts/src', 'autobyteus-ts/src', 'autobyteus-web',
];

const directoriesOf = (path) => path.split('/').slice(0, -1);
const inPerimeter = (path) => path.startsWith('applications/') || path.startsWith('autobyteus-');

export function isManifestPath(path) {
  return (path === 'package.json' || path.endsWith('/package.json')) && !directoriesOf(path).some((d) => MANIFEST_EXCLUDED_DIRECTORIES.has(d));
}

/** A path a package root can own as source: suffix, not a declaration, test, configuration or tooling file. */
export function isSourceCandidate(path) {
  return inPerimeter(path) && SOURCE_SUFFIX.test(path) && !DECLARATION_OR_TEST.test(path) && !CONFIG_OR_CODEGEN.test(path)
    && !directoriesOf(path).some((d) => SOURCE_EXCLUDED_DIRECTORIES.has(d));
}

/** A tracked path an import may name that is not code: a stylesheet, image, JSON or other asset outside build output. */
export function isAssetPath(path) {
  return inPerimeter(path) && ASSET_SUFFIX.test(path) && !directoriesOf(path).some((d) => GENERATED_DIRECTORIES.has(d));
}

/**
 * Every path the check reads or that can change what it reads (the inventory's and the dirty check's one rule): manifests,
 * source candidates and asset paths. A test, declaration, configuration or build-output file is none of these.
 */
export function isCheckInput(path) {
  return isManifestPath(path) || isSourceCandidate(path) || isAssetPath(path);
}

function classifyManifest(dir) {
  if (dir === '') return { kind: 'runner' };
  if (INTERNAL_MARKERS.has(dir)) return { kind: 'marker' };
  if (PACKAGE_FOLDER_ROOTS.has(dir)) return { kind: 'root', root: dir };
  if (isNestedSourcePackage(dir) || /^autobyteus-[^/]+$/.test(dir) || /^applications\/[^/]+$/.test(dir)) return { kind: 'root', root: `${dir}/src` };
  return null;
}

function readManifest(path, text) {
  if (text.trim() === '') throw new Error(`${path}: the package manifest is empty`);
  let manifest;
  try { manifest = JSON.parse(text); } catch (error) { throw new Error(`${path}: the package manifest is not valid JSON (${error.message})`); }
  if (manifest === null || typeof manifest !== 'object' || Array.isArray(manifest)) throw new Error(`${path}: the package manifest is not an object`);
  if (manifest.name !== undefined && typeof manifest.name !== 'string') throw new Error(`${path}: the package name is not a string`);
  return manifest;
}

/**
 * The inventory of one revision. `entries` are the tree entries `isCheckInput` kept ({ path, mode, type, oid });
 * `readTexts(manifestEntries)` returns Map(path -> text) of the manifests, which are all regular files by then.
 * Throws a coverage diagnostic for anything the reviewed rules do not cover.
 */
export function buildInventory(entries, readTexts) {
  const roots = new Map();
  const packages = new Map();
  const addRoot = (id, packageDir, origin) => {
    if (roots.has(id)) throw new Error(`${origin}: the scope ${id} is already owned by ${roots.get(id).origin}`);
    roots.set(id, { id, packageDir, origin, files: [] });
  };
  const manifestEntries = entries.filter((e) => isManifestPath(e.path));
  for (const entry of manifestEntries) {
    if (!REGULAR_FILE_MODES.has(entry.mode)) throw new Error(`${entry.path}: a package manifest must be a regular file (mode ${entry.mode})`);
  }
  const texts = readTexts(manifestEntries);
  for (const entry of manifestEntries) {
    const dir = posix.dirname(entry.path) === '.' ? '' : posix.dirname(entry.path);
    const rule = classifyManifest(dir);
    if (!rule) throw new Error(`${entry.path}: no reviewed rule classifies this package; a new package layout needs a reviewed update of scripts/module-cycles/source-index.mjs`);
    const manifest = readManifest(entry.path, texts.get(entry.path));
    if (rule.kind === 'root') addRoot(rule.root, dir, entry.path);
    if (typeof manifest.name === 'string' && !/^__.+__$/.test(manifest.name) && rule.kind === 'root') {
      if (packages.has(manifest.name)) throw new Error(`${entry.path}: the package name ${manifest.name} is already used by ${packages.get(manifest.name)}`);
      packages.set(manifest.name, dir);
    }
  }
  for (const id of MANIFESTLESS_ROOTS) if (!roots.has(id)) addRoot(id, id, 'a reviewed rule');

  const byDepth = [...roots.keys()].sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  const fileRoot = new Map();
  const sources = [];
  const assets = new Set();
  for (const entry of entries) {
    if (isSourceCandidate(entry.path)) {
      const root = byDepth.find((id) => entry.path.startsWith(`${id}/`));
      if (!root) continue;
      if (!REGULAR_FILE_MODES.has(entry.mode)) throw new Error(`${entry.path}: a source file must be a regular file (mode ${entry.mode}, ${entry.type})`);
      fileRoot.set(entry.path, root);
      roots.get(root).files.push(entry.path);
      sources.push({ path: entry.path, oid: entry.oid, root });
    } else if (isAssetPath(entry.path)) assets.add(entry.path);
  }
  for (const id of REQUIRED_ROOTS) {
    if (!roots.has(id)) throw new Error(`the required scope ${id} is missing: its package manifest or sources are gone from this revision`);
  }
  for (const root of roots.values()) {
    if (root.files.length === 0) throw new Error(`the scope ${root.id} (from ${root.origin}) has no source files; if its sources moved, the reviewed rules need an update`);
    root.files.sort();
  }
  sources.sort((a, b) => (a.path < b.path ? -1 : 1));
  return { roots, fileRoot, sources, packages, assets };
}

/** Resolves a parsed import literal against one inventory only (tracked paths, never the disk). */
export function createResolver(inventory) {
  const names = [...inventory.packages.keys()].sort((a, b) => b.length - a.length || (a < b ? -1 : 1));
  return {
    /** `{ type: 'file', file, root }`, `{ type: 'package', package }`, `{ type: 'asset', path }` or `{ type: 'external' }`; throws when local code is missing or an alias has no reviewed rule. */
    resolve(importer, specifier) {
      let base;
      if (specifier.startsWith('.')) base = posix.join(posix.dirname(importer), specifier);
      else if (WEB_ALIAS.test(specifier)) {
        // No npm package name looks like this ('@' needs a scope), so it is a local alias: measure it or stop, never drop it.
        if (inventory.fileRoot.get(importer) !== WEB_ROOT) {
          throw new Error(`unsupported alias '${specifier}' outside ${WEB_ROOT}: a new alias convention needs a reviewed update of scripts/module-cycles/source-index.mjs`);
        }
        base = posix.join(WEB_ROOT, specifier.replace(WEB_ALIAS, ''));
      } else {
        const name = names.find((n) => specifier === n || specifier.startsWith(`${n}/`));
        return name ? { type: 'package', package: inventory.packages.get(name) } : { type: 'external' };
      }
      const clean = base.split(/[?#]/)[0].replace(/\/+$/, '');
      const candidates = [clean, clean.replace(/\.([cm]?)js(x?)$/, '.$1ts$2')];
      for (const ext of RESOLVE_EXTENSIONS) candidates.push(`${clean}.${ext}`, `${clean}/index.${ext}`);
      const file = candidates.find((c) => inventory.fileRoot.has(c));
      if (file) return { type: 'file', file, root: inventory.fileRoot.get(file) };
      if (inventory.assets.has(clean)) return { type: 'asset', path: clean };
      throw new Error(`unresolved local import '${specifier}': no tracked source or asset at ${clean}`);
    },
  };
}
