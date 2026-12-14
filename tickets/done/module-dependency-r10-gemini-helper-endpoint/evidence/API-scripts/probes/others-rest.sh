set -u
echo "=== scripts-node: node --test <8 files>"
files=$(bash /tmp/api105r10/probes/layer.sh scripts-node)
node --test $files
echo "scripts-node exit: $?"
echo
echo "=== package:autobyteus-ts: vitest run the 2 files (not the whole package: the files of this group only)"
tsfiles=$(bash /tmp/api105r10/probes/layer.sh package:autobyteus-ts | sed 's#^autobyteus-ts/##')
( cd autobyteus-ts && ./node_modules/.bin/vitest run $tsfiles ; echo "autobyteus-ts exit: $?" )
echo
echo "=== server-integration (others): vitest run the one file"
srv=$(bash /tmp/api105r10/probes/layer.sh server-integration | sed 's#^autobyteus-server-ts/##')
( cd autobyteus-server-ts && ./node_modules/.bin/vitest run $srv --no-watch ; echo "server-integration exit: $?" )
