set -u
echo "=== layers of the always-run group others (catalog: pnpm -s test-catalog:files others)"
pnpm -s test-catalog:files others 2>/dev/null | awk '/^[^ ]/ {cur=$1; next} /^  / {c[cur]++; f[cur]=f[cur] " " $1} END {for (k in c) print "  " k ": " c[k] " files"}' | LC_ALL=C sort
