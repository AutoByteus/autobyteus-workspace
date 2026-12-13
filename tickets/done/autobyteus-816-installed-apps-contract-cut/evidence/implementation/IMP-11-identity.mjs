// IMP-11 | d56545353b / AutoByteus | 2026-12-13 | macOS arm64, Node 22 | from autobyteus-server-ts: node ../<ticket>/evidence/implementation/IMP-11-identity.mjs
// One synthetic folder; real identity builders and resolver, injected service result. No node or user data.
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const fromServer = file => import(pathToFileURL(path.resolve('dist', file)));
createRequire(path.resolve('package.json'))('reflect-metadata');
const { buildLocalApplicationPackageId } = await fromServer('application-packages/utils/application-package-root-summary.js');
const { buildCanonicalApplicationId, parseCanonicalApplicationId } = await fromServer('application-bundles/utils/application-bundle-identity.js');
const { ApplicationResolver } = await fromServer('api/graphql/types/application.js');
const root = '/synthetic/folder';
const packageId = buildLocalApplicationPackageId(root);
const applicationId = buildCanonicalApplicationId(packageId, 'sample');
const row = { applicationId, packageId, sourceKind: 'LOCAL_PATH', name: 'Sample', removable: true,
  listingId: null, fileName: null, installedVersion: null, refusal: 'INVALID', detail: 'Damaged: ' + root };
const resolver = new ApplicationResolver();
Object.defineProperty(resolver, 'service', { value: { listUnavailableApplications: async () => [row] } });
const decode = id => decodeURIComponent(id.replace(/^application-local:/, ''));
for (const kind of ['owner', 'phone']) {
  const [result] = await resolver.listUnavailableApplications({ clientIdentity: { kind } });
  console.log(kind, { detail: result.detail, packageId: result.packageId,
    rootInPackageId: decode(result.packageId) === root,
    rootInApplicationId: decode(parseCanonicalApplicationId(result.applicationId)?.packageId ?? '') === root });
}
