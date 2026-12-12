#!/bin/bash
# API-05: the packed starter (npm 10): AC-010 (the example test passes; a broken assertion fails `test`) and AC-001
# (type errors in backend and shared code, and `document` in backend code, fail `typecheck` and `build` naming file:line;
# the page case is verify-packed's). Each edit is undone with `git checkout` before the next.
set -uo pipefail
P=/private/tmp/ab810-api/starter/ts-journey
cd "$P"
echo "# API-05 $(date); node $(node -v); npm $(npm -v); project $P"
step() { echo; echo "== $1"; }
expect_rc() { local want=$1; shift; "$@" > /tmp/ab810-api-step.out 2>&1; local rc=$?; cat /tmp/ab810-api-step.out; echo "-> exit $rc (expected $want)"; if [ "$want" = 0 ] && [ $rc -ne 0 ]; then echo "UNEXPECTED"; fi; if [ "$want" = nonzero ] && [ $rc -eq 0 ]; then echo "UNEXPECTED"; fi; }
step "1 npm test on the fresh starter"; expect_rc 0 npm test
step "2 a broken assertion: toEqual length 5 -> 6"
sed -i '' 's/length: 5 })/length: 6 })/' src/backend/index.test.ts; grep -n "length: 6" src/backend/index.test.ts
expect_rc nonzero npm test
git checkout -q -- .
step "3 a type error in backend code"
printf '\nexport const backendProbe: number = "not a number";\n' >> src/backend/index.ts
expect_rc nonzero npm run typecheck
expect_rc nonzero npm run build
git checkout -q -- .
step "4 document in backend code"
printf '\nexport const title = document.title;\n' >> src/backend/index.ts
expect_rc nonzero npm run typecheck
git checkout -q -- .
step "5 a type error in a shared file imported by backend and page"
mkdir -p src/shared
printf 'export type Greeting = { text: string };\nexport const sharedProbe: Greeting = { text: 42 };\n' > src/shared/greeting.ts
printf '\nexport type { Greeting } from "../shared/greeting.js";\n' >> src/backend/index.ts
printf '\nimport type { Greeting } from "../shared/greeting.js";\nexport const pageGreeting: Greeting = { text: "hi" };\n' >> src/frontend/app.ts
expect_rc nonzero npm run typecheck
expect_rc nonzero npm run build
step "5b the shared file fixed: both pass"
printf 'export type Greeting = { text: string };\nexport const sharedProbe: Greeting = { text: "ok" };\n' > src/shared/greeting.ts
expect_rc 0 npm run typecheck
rm -rf src/shared; git checkout -q -- .
step "6 clean tree again: typecheck passes"; expect_rc 0 npm run typecheck
git status --short
echo "== API-05 done $(date)"
