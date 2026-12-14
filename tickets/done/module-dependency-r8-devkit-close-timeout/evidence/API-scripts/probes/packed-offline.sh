set -u
T=$TMPDIR/tarballs
test -f $T/autobyteus-application-devkit-0.4.2.tgz || { echo "no tarballs from API-05g"; exit 2; }
W=$TMPDIR/offline-install; rm -rf $W; mkdir -p $W; cd $W
cat > package.json <<JSON
{
  "name": "packed-offline-probe",
  "private": true,
  "version": "0.0.0",
  "pnpm": { "overrides": {
    "@autobyteus/application-sdk-contracts": "file:$T/autobyteus-application-sdk-contracts-0.4.2.tgz",
    "@autobyteus/application-frontend-sdk": "file:$T/autobyteus-application-frontend-sdk-0.4.2.tgz",
    "@autobyteus/application-backend-sdk": "file:$T/autobyteus-application-backend-sdk-0.4.2.tgz",
    "@autobyteus/application-devkit": "file:$T/autobyteus-application-devkit-0.4.2.tgz"
  } }
}
JSON
echo "=== pnpm add --offline <the four packed tarballs> into an empty folder (the store holds the third-party packages)"
pnpm add --offline "file:$T/autobyteus-application-devkit-0.4.2.tgz" 2>&1 | tail -15; echo "pnpm add exit ${PIPESTATUS[0]}"
echo "--- installed bin:"; ls -la node_modules/.bin/autobyteus-app 2>&1
echo "--- installed engine module and its importers resolved from the tarball:"
ls node_modules/@autobyteus/application-devkit/dist/engine/close-within-timeout.js && sha256sum < node_modules/@autobyteus/application-devkit/dist/engine/close-within-timeout.js | cut -c1-64
echo "--- autobyteus-app (no args) from the installed package:"
node_modules/.bin/autobyteus-app 2>&1 | head -12; echo "exit ${PIPESTATUS[0]}"
echo "--- load the installed modules as an importer would (the two moved names and both callers):"
node --input-type=module -e "
import * as t from '@autobyteus/application-devkit/dist/engine/close-within-timeout.js';
" 2>&1 | head -5
node --input-type=module -e "
const m = await import('$W/node_modules/@autobyteus/application-devkit/dist/engine/close-within-timeout.js');
const c = await import('$W/node_modules/@autobyteus/application-devkit/dist/engine/autobyteus-engine-controller.js');
const d = await import('$W/node_modules/@autobyteus/application-devkit/dist/development/development-process-lifetime.js');
console.log('close-within-timeout exports:', Object.keys(m).sort().join(','));
console.log('controller exports startEngineHost:', typeof c.startEngineHost, ' development exports waitForDevelopmentShutdown:', typeof d.waitForDevelopmentShutdown);
console.log('development module re-exports the moved names? closeWithinTimeout=' + ('closeWithinTimeout' in d) + ' ProcessShutdownTimeoutError=' + ('ProcessShutdownTimeoutError' in d));
try { await m.closeWithinTimeout(() => new Promise(() => {}), 'The probe', 30); } catch (e) { console.log('timeout error:', e.name, '|', e.message, '| instanceof:', e instanceof m.ProcessShutdownTimeoutError); }
"
echo "--- create a starter with the installed CLI, then its typecheck (the starter resolves the installed devkit):"
node_modules/.bin/autobyteus-app create starter --id probe-app --name "Probe App" 2>&1 | tail -4; echo "create exit ${PIPESTATUS[0]}"
