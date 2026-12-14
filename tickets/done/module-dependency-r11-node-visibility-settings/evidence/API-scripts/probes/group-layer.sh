set -u
# usage: group-layer.sh GROUP LAYER   e.g. remote-collaboration server-unit : the catalog's own file list for that layer, run as one vitest command in autobyteus-server-ts
g=$1; l=$2
files=$(node scripts/test-catalog/files.mjs $g | awk -v key="$l" '/^[^ ]/ { cur=$1; next } /^  / { if (cur==key) print $1 }' | sed 's#^autobyteus-server-ts/##')
echo "group $g layer $l: $(echo "$files" | wc -l) files (the catalog's list)"; echo "$files" | sed 's/^/  /'
cd autobyteus-server-ts
echo "\$ pnpm exec vitest run <$g $l files> --no-watch --reporter=verbose"
pnpm exec vitest run $files --no-watch --reporter=verbose
