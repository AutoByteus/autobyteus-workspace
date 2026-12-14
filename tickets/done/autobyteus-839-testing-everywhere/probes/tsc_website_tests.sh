#!/bin/bash
# Type-check the website's new test files with the temporary tsconfig its TESTING.md ("Test Layers", Type check row)
# prescribes, since `yarn typecheck` does not include tests/. usage: tsc_website_tests.sh <worktree> <out-file> <files...>
wt="$1"; out="$2"; shift 2
d=$(mktemp -d /tmp/ab839-tsc.XXXXXX)
python3 -I - "$wt" "$d" "$@" <<'EOF'
import json, sys
wt, d, files = sys.argv[1], sys.argv[2], sys.argv[3:]
json.dump({"compilerOptions": {"noEmit": True, "strict": True, "noUncheckedIndexedAccess": True, "module": "esnext",
           "moduleResolution": "bundler", "target": "es2022", "types": ["node"], "typeRoots": [wt + "/node_modules/@types"],
           "skipLibCheck": True, "esModuleInterop": True, "baseUrl": wt, "paths": {"#shared/*": ["shared/*"]}},
           "files": [wt + "/" + f for f in files]}, open(d + "/tsconfig.json", "w"), indent=1)
EOF
cd "$wt" || exit 2
{
  echo "# Website: the new test files type-checked as TESTING.md prescribes (temporary tsconfig, strict, noUncheckedIndexedAccess)"
  echo "command: npx tsc -p <temp>/tsconfig.json; commit $(git rev-parse --short HEAD); date: $(date -u +%Y-%m-%dT%H:%M:%SZ); files: $*"
  npx tsc -p "$d/tsconfig.json"; echo "exit $?"
} > "$out" 2>&1
rm -rf "$d"
cat "$out"
