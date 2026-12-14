set -u
files=$(bash /tmp/api105r10/probes/layer.sh server-unit | sed 's#^autobyteus-server-ts/##')
echo "server-unit files: $(echo "$files" | wc -l)"
cd autobyteus-server-ts
echo "\$ pnpm exec vitest run <34 files> --no-watch"
pnpm exec vitest run $files --no-watch
