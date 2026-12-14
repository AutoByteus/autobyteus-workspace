# usage: layer2.sh <group> <layer-key>
pnpm -s test-catalog:files "$1" 2>/dev/null | awk -v key="$2" '/^[^ ]/ { cur=$1; next } /^  / { if (cur==key) print $1 }'
