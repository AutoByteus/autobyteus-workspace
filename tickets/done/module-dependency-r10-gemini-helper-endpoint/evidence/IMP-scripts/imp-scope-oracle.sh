#!/bin/bash
D=$(cat /tmp/98r10-D.txt); export D; source "$D/lib"; cd $W
BASE=1100d70291
fail=0
ok()  { echo "PASS  $*"; }
bad() { echo "FAIL  $*"; fail=1; }
expected_product=$(printf '%s\n' autobyteus-ts/src/llm/api/gemini-llm.ts autobyteus-ts/src/utils/gemini-helper.ts autobyteus-ts/tests/unit/llm/api/gemini-llm-helper-transport.test.ts autobyteus-ts/tests/unit/llm/api/llm-endpoint-requests.test.ts autobyteus-ts/tests/unit/utils/gemini-helper.test.ts | LC_ALL=C sort)
actual_product=$(git diff --name-only $BASE HEAD -- . ':!tickets' | LC_ALL=C sort)
[ "$expected_product" = "$actual_product" ] && ok "the product diff against $BASE is exactly the five expected files" || { bad "product diff differs"; diff <(echo "$expected_product") <(echo "$actual_product"); }
expected_src=$(printf '%s\n' autobyteus-ts/src/llm/api/gemini-llm.ts autobyteus-ts/src/utils/gemini-helper.ts | LC_ALL=C sort)
actual_src=$(git diff --name-only $BASE HEAD -- autobyteus-ts/src | LC_ALL=C sort)
[ "$expected_src" = "$actual_src" ] && ok "the diff under autobyteus-ts/src is exactly utils/gemini-helper.ts and llm/api/gemini-llm.ts" || { bad "src diff differs"; echo "$actual_src"; }
for f in llm-endpoint.ts index.ts; do [ -z "$(git diff --name-only $BASE HEAD -- autobyteus-ts/src | grep "/$f$")" ] && ok "$f untouched" || bad "$f changed"; done
[ -z "$(git diff --name-only $BASE HEAD -- autobyteus-ts/src/multimedia autobyteus-ts/src/llm/llm-factory.ts autobyteus-ts/src/llm/models.ts)" ] && ok "multimedia clients, factory and models untouched" || bad "multimedia, factory or models changed"
[ -z "$(git diff --name-only $BASE HEAD | grep -v '^tickets/' | grep -E 'package\.json$|pnpm-lock|\.md$|\.github/|RELEASE|DESIGN|TESTING|AGENTS')" ] && ok "no package.json, lockfile, Markdown, workflow or rule-file change outside tickets/" || bad "manifest, doc or rule-file change"
git grep -n "/llm/" -- autobyteus-ts/src/utils >/dev/null && bad "utils still imports llm" || ok "git grep -n \"/llm/\" -- autobyteus-ts/src/utils finds nothing"
[ "$(git grep -c "GEMINI_ENDPOINT_NEEDS_AI_STUDIO" -- autobyteus-ts/src | wc -l)" = "1" ] && ok "the refusal text still has one home in src: $(git grep -n GEMINI_ENDPOINT_NEEDS_AI_STUDIO -- autobyteus-ts/src)" || bad "refusal text count"
[ "$(git show $BASE:autobyteus-ts/src/utils/gemini-helper.ts | grep -c GEMINI_ENDPOINT_NEEDS_AI_STUDIO)" = "1" ] && ok "same single refusal at the base"
for f in autobyteus-ts/src/utils/gemini-helper.ts autobyteus-ts/src/llm/api/gemini-llm.ts; do
  b=$(git show $BASE:$f | grep -c .); n=$(grep -c . $f)
  echo "INFO  $f non-empty lines base $b -> now $n"
done
echo "INFO  numstat src: $(git diff --numstat $BASE HEAD -- autobyteus-ts/src | tr '\t' ' ' | tr '\n' ';')"
echo "INFO  numstat tests: $(git diff --numstat $BASE HEAD -- autobyteus-ts/tests | tr '\t' ' ' | tr '\n' ';')"
[ -z "$(git ls-files -o --exclude-standard autobyteus-ts)" ] && ok "no untracked file under autobyteus-ts (build output is ignored)" || bad "untracked files under autobyteus-ts: $(git ls-files -o --exclude-standard autobyteus-ts)"
echo "INFO  untracked outside autobyteus-ts (build output of the typechecks, never staged): $(git ls-files -o --exclude-standard | cut -d/ -f1-2 | sort | uniq -c | tr '\n' ';')"
echo "INFO  tracked-file diff in the working tree: $(git diff --stat | tail -1)"
echo "INFO  origin/personal $(git rev-parse origin/personal) merge-base $(git merge-base HEAD origin/personal)"
[ $fail = 0 ] && echo "RESULT all checks pass" || echo "RESULT failures above"
exit $fail
