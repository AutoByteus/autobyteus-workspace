#!/bin/bash
# usage: emit.sh before|after
D=$(cat /tmp/98r11-D.txt); export D; source "$D/lib"; cd $W
rm -rf $D/emit-$1
iso pnpm -C autobyteus-server-ts exec tsc -p tsconfig.build.json --outDir $D/emit-$1 --declarationMap false --incremental false; echo "tsc-exit $?"
cd $D/emit-$1 && find . \( -name '*.js' -o -name '*.d.ts' \) | LC_ALL=C sort | xargs sha256sum > $D/emit-$1.sha
echo "files: js $(grep -c '\.js$' $D/emit-$1.sha), d.ts $(grep -c '\.d\.ts$' $D/emit-$1.sha)"
grep 'private-network/node-visibility' $D/emit-$1.sha
