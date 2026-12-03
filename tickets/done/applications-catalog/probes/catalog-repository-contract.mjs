// autobyteus-46 (S6): the catalog repository's scripts and the node agree. A real package file (the configuration fixture
// application, packed as the repository README says), an entry whose `requires` come from the node's own supported
// versions, the repository's check-listing, sign-listing, and the built node's own `SignedList` and entry reader.
//   node probes/catalog-repository-contract.mjs <worktree root>
import { createHash, generateKeyPairSync } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const worktree = path.resolve(process.argv[2] ?? '.');
const ticket = path.dirname(new URL(import.meta.url).pathname) + '/..';
const server = path.join(worktree, 'autobyteus-server-ts');
const load = file => import(pathToFileURL(file).href);
const { checkListing } = await load(path.join(ticket, 'applications-repository/scripts/check-listing.mjs'));
const { signListing } = await load(path.join(ticket, 'applications-repository/scripts/sign-listing.mjs'));
const { buildConfigurationProbePackage } = await load(path.join(server, 'tests/fixtures/application-configuration/build-package.mjs'));
const { SignedList } = await load(path.join(server, 'dist/distribution/signed-list.js'));
const { readApplicationListingEntry, isRunnableHere } = await load(path.join(server, 'dist/application-packages/listing/application-listing-entry.js'));
const { ApplicationPackageArchiveInstaller } = await load(path.join(server, 'dist/application-packages/installers/application-package-archive-installer.js'));
const contracts = await load(path.join(server, 'node_modules/@autobyteus/application-sdk-contracts/dist/index.js'));

const out = (name, value) => console.log(name.padEnd(62), value);
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-contract-'));
try {
  const root = path.join(work, 'importable-package');
  buildConfigurationProbePackage({ destination: root, applicationId: 'configuration-probe' });
  const file = path.join(work, 'configuration-probe-1.0.0.tar.gz');
  execFileSync('tar', ['-C', root, '-czf', file, '.']);
  const bytes = fs.readFileSync(file);
  const entry = {
    id: 'acme/configuration-probe', name: 'Configuration Probe', description: 'Fixture.', publisher: 'Acme', version: '1.0.0',
    icon: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    requires: {
      manifestVersion: contracts.APPLICATION_MANIFEST_VERSION,
      frontendSdkContractVersion: contracts.APPLICATION_FRONTEND_SDK_CONTRACT_VERSION,
      backendDefinitionContractVersion: contracts.APPLICATION_BACKEND_DEFINITION_CONTRACT_VERSION,
    },
    packageUrl: 'https://example.test/configuration-probe-1.0.0.tar.gz', sha256: createHash('sha256').update(bytes).digest('hex'),
  };
  out('node supports', JSON.stringify(entry.requires));
  const listing = { applications: [entry] };
  const checked = await checkListing(listing, async () => bytes);
  out('repository check-listing problems', JSON.stringify(checked.problems));
  const node = readApplicationListingEntry(entry);
  out('node entry reader reads it; runnable here', `${node.id}; ${isRunnableHere(node)}`);

  // the node's installer stages the very file the README tells publishers to build (`tar -C <root> -czf <file> .`, so `./`-prefixed names)
  out('first archive member', execFileSync('tar', ['-tzf', file], { encoding: 'utf8' }).split('\n')[0]);
  const installer = new ApplicationPackageArchiveInstaller({ dataDir: path.join(work, 'data'), fetchUrl: async () => new Response(bytes, { status: 200 }) });
  const staged = await installer.stageListed(node);
  out('node installer stages it as application', `${staged.applicationId}`);

  const listingBytes = Buffer.from(JSON.stringify(listing, null, 2) + '\n');
  const { privateKey, publicKey } = generateKeyPairSync('ed25519');
  const publicKeyPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const signature = signListing({ listingBytes, privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), publicKeyPem });
  const serve = (body, sig) => async url => new Response(String(url).endsWith('.sig') ? sig : body, { status: 200 });
  const make = (body, sig) => new SignedList({ url: 'https://example.test/applications-listing.json', publicKeyPem, listField: 'applications', readEntry: readApplicationListingEntry, logName: 'APPLICATIONS_LISTING' }, serve(body, sig));
  const verified = await make(listingBytes, signature).fetch();
  out('node SignedList on the repository-signed listing', `${verified.status}; ${verified.entries.map(item => item.id).join(',')}`);
  const tampered = Buffer.from(listingBytes); tampered[5] ^= 1;
  out('node SignedList after one flipped byte', (await make(tampered, signature).fetch()).status);

  // the empty listing the repository starts with
  const empty = fs.readFileSync(path.join(ticket, 'applications-repository/applications-listing.json'));
  const emptySignature = signListing({ listingBytes: empty, privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }).toString(), publicKeyPem });
  const emptyView = await make(empty, emptySignature).fetch();
  out('node SignedList on the starting empty listing', `${emptyView.status}; ${emptyView.entries.length} entries`);

  // the repository check refuses what the node would not install
  const wrong = { ...entry, requires: { ...entry.requires, manifestVersion: '99' } };
  out('check-listing on requires that differ from the package', (await checkListing({ applications: [wrong] }, async () => bytes)).problems.join(' | '));
  out('node on that entry', `runnable here: ${isRunnableHere(readApplicationListingEntry(wrong))}`);
} finally {
  fs.rmSync(work, { recursive: true, force: true });
}
