set -u
T=$TMPDIR/tarballs; W=$TMPDIR/packed-extracted; rm -rf $W; mkdir -p $W; cd $W
tar -xzf $T/autobyteus-application-devkit-0.4.2.tgz
# The packed devkit's third-party dependencies are the workspace devkit's own node_modules (same lockfile, same store): the registry is not needed to load what the tarball ships.
ln -s /tmp/api103r9/gate/clone/autobyteus-application-devkit/node_modules package/node_modules
echo "packed package: $(node -p "require('$W/package/package.json').name + '@' + require('$W/package/package.json').version")"
echo "packed dist/standalone/standalone-application-target.js sha256: $(sha256sum < package/dist/standalone/standalone-application-target.js | cut -c1-64)"
echo "workspace built dist/standalone/standalone-application-target.js sha256: $(sha256sum < /tmp/api103r9/gate/clone/autobyteus-application-devkit/dist/standalone/standalone-application-target.js | cut -c1-64)"
echo "--- the packed CLI (no args):"
node package/dist/cli.js 2>&1 | head -14; echo "exit ${PIPESTATUS[0]}"
echo "--- load the packed resolver as an importer would, with a plain-object state:"
node --input-type=module -e "
const m = await import('$W/package/dist/standalone/standalone-application-target.js');
const idx = await import('$W/package/dist/index.js');
console.log('resolver module exports:', Object.keys(m).sort().join(','));
console.log('package index (the only public export) exposes the resolver? ' + ('resolveStandaloneApplicationTarget' in idx));
const state = { manifest: { id: 'probe-app' }, outputPackageRoot: '/p/out/package' };
console.log('start:', JSON.stringify(m.resolveStandaloneApplicationTarget({ projectRoot: '/p', state, mode: 'start' })));
console.log('dev:  ', JSON.stringify(m.resolveStandaloneApplicationTarget({ projectRoot: '/p', state, mode: 'dev' })));
try { m.resolveStandaloneApplicationTarget({ projectRoot: '/p', state, mode: 'dev', dataDir: '/x' }); console.log('NO ERROR (unexpected)'); } catch (e) { console.log('dev + dataDir refusal:', e.message); }
"
echo "--- the packed resolver's .d.ts:"; cat package/dist/standalone/standalone-application-target.d.ts
echo "--- create a starter with the packed CLI:"
node package/dist/cli.js create starter --id probe-app --name "Probe App" 2>&1 | tail -4; echo "create exit ${PIPESTATUS[0]}"
