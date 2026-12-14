set -u
T=$TMPDIR/tarballs; W=$TMPDIR/packed-extracted; rm -rf $W; mkdir -p $W; cd $W
tar -xzf $T/autobyteus-application-devkit-0.4.2.tgz
# The packed devkit's third-party dependencies are the workspace devkit's own node_modules (same lockfile, same store): the registry is not needed to load what the tarball ships.
ln -s /tmp/api101r8/gate/clone/autobyteus-application-devkit/node_modules package/node_modules
echo "packed package: $(node -p "require('$W/package/package.json').name + '@' + require('$W/package/package.json').version")"
echo "packed dist/engine/close-within-timeout.js sha256: $(sha256sum < package/dist/engine/close-within-timeout.js | cut -c1-64)"
echo "workspace built dist/engine/close-within-timeout.js sha256: $(sha256sum < /tmp/api101r8/gate/clone/autobyteus-application-devkit/dist/engine/close-within-timeout.js | cut -c1-64)"
echo "--- the packed CLI (no args):"
node package/dist/cli.js 2>&1 | head -14; echo "exit ${PIPESTATUS[0]}"
echo "--- load the packed modules as an importer would:"
node --input-type=module -e "
const m = await import('$W/package/dist/engine/close-within-timeout.js');
const c = await import('$W/package/dist/engine/autobyteus-engine-controller.js');
const d = await import('$W/package/dist/development/development-process-lifetime.js');
const idx = await import('$W/package/dist/index.js');
console.log('close-within-timeout exports:', Object.keys(m).sort().join(','));
console.log('controller startEngineHost:', typeof c.startEngineHost, '| development waitForDevelopmentShutdown:', typeof d.waitForDevelopmentShutdown);
console.log('development module re-exports the moved names? closeWithinTimeout=' + ('closeWithinTimeout' in d) + ' ProcessShutdownTimeoutError=' + ('ProcessShutdownTimeoutError' in d));
console.log('package index (the only public export) exposes the moved names? closeWithinTimeout=' + ('closeWithinTimeout' in idx) + ' ProcessShutdownTimeoutError=' + ('ProcessShutdownTimeoutError' in idx));
try { await m.closeWithinTimeout(() => new Promise(() => {}), 'The probe', 30); } catch (e) { console.log('timeout error:', e.name, '|', e.message, '| instanceof:', e instanceof m.ProcessShutdownTimeoutError); }
"
echo "--- create a starter with the packed CLI:"
node package/dist/cli.js create starter --id probe-app --name "Probe App" 2>&1 | tail -4; echo "create exit ${PIPESTATUS[0]}"
