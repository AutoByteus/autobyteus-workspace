set -u
# usage: layers.sh GROUP   (ts-llm | ts-other): the catalog's own file list, run as one vitest command in autobyteus-ts
g=$1
files=$(node scripts/test-catalog/files.mjs $g | grep '^  autobyteus-ts/' | sed 's#^  autobyteus-ts/##')
echo "group $g: $(echo "$files" | wc -l) files (the catalog's list)"
cd autobyteus-ts
echo "\$ ./node_modules/.bin/vitest run <$g files> --no-watch"
./node_modules/.bin/vitest run $files --no-watch
