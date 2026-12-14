set -u
# usage: emit-hash.sh OUTFILE : sha256 of every emitted .js and .d.ts under the devkit's dist (paths relative to dist), sorted; maps hashed separately
O=$1; D=autobyteus-application-devkit/dist
( cd $D && find . -type f \( -name '*.js' -o -name '*.d.ts' \) | LC_ALL=C sort | xargs sha256sum ) > $O
( cd $D && find . -type f -name '*.map' | LC_ALL=C sort | xargs sha256sum ) > $O.maps
echo "emit hashes written: js $(grep -c '\.js$' $O), d.ts $(grep -c '\.d\.ts$' $O), maps $(wc -l < $O.maps)"
