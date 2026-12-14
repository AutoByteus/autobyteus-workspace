set -u
# usage: pack-list.sh <label>; packs the devkit (pnpm pack resolves workspace: ranges) into $TMPDIR/pack-<label> and lists the tarball
L=${1:-head}
D=$TMPDIR/pack-$L; rm -rf "$D"; mkdir -p "$D"
echo "HEAD $(git rev-parse HEAD)"
echo "=== pnpm -C autobyteus-application-devkit pack --pack-destination $D"
pnpm -C autobyteus-application-devkit pack --pack-destination "$D"; echo "pack exit $?"
T=$(ls $D/*.tgz); echo "tarball: $(basename $T) $(stat -c %s $T) bytes"
tar -tzf "$T" | sort > "$D/list.txt"
echo "files in the tarball: $(wc -l < $D/list.txt)"
echo "--- engine and development entries:"; grep -E "dist/(engine|development)/(close-within-timeout|development-process-lifetime|autobyteus-engine-controller)" "$D/list.txt"
mkdir -p "$D/x"; tar -xzf "$T" -C "$D/x"
echo "--- package.json fields in the tarball: version=$(node -p "require('$D/x/package/package.json').version") name=$(node -p "require('$D/x/package/package.json').name") exports=$(node -p "JSON.stringify(require('$D/x/package/package.json').exports)") files=$(node -p "JSON.stringify(require('$D/x/package/package.json').files)")"
echo "--- sha256 of the packed built module: $(sha256sum < $D/x/package/dist/engine/close-within-timeout.js | cut -c1-64)"
cp "$D/list.txt" "$TMPDIR/list-$L.txt"
