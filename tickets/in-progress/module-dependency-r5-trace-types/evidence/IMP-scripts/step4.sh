set -u
D=/tmp/98r5-imp-zKEmTVFz
. $D/lib
export D
rm -rf $D/fresh
git clone -q --no-local "$W" $D/fresh
git -C $D/fresh checkout -q $(cat $D/product-commit)
CW=$D/fresh
cd $CW
echo "clone at $(git rev-parse --short=10 HEAD)"
ST="--store-dir /root/.local/share/pnpm/store"
run IMP-12a-fresh-install iso pnpm install --offline --frozen-lockfile $ST || true
run IMP-12b-fresh-server-typecheck iso sh $D/gate.sh || true
run IMP-12c-fresh-server-build iso pnpm -C autobyteus-server-ts build || true
cp $D/built-probe.mjs autobyteus-server-ts/zz-built-probe.mjs
run IMP-12d-fresh-built-probe iso sh -c 'cd autobyteus-server-ts && node ./zz-built-probe.mjs' || true
rm -f autobyteus-server-ts/zz-built-probe.mjs
run IMP-12e-fresh-web-typecheck iso pnpm -C autobyteus-web typecheck || true
run IMP-12f-core-tsc-product iso sh -c 'cd autobyteus-ts && pnpm exec tsc -p tsconfig.json --noEmit | grep -c "error TS"' || true
git checkout -q $B
run IMP-12g-core-tsc-base iso sh -c 'cd autobyteus-ts && pnpm exec tsc -p tsconfig.json --noEmit | grep -c "error TS"' || true
git checkout -q $(cat $D/product-commit)
echo STEP4-DONE
