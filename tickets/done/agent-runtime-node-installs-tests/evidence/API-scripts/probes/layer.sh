# usage: layer.sh <layer-key> -> prints the files of the others group for that key (from pnpm test-catalog:files others)
pnpm -s test-catalog:files others 2>/dev/null | awk -v key="$1" '/^[^ ]/ { cur=$1; next } /^  / { if (cur==key) print $1 }'
