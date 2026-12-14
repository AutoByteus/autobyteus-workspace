set -u
BASE=1100d70291c82896d3e051a2c9c9ba0439d86be2
H=autobyteus-ts/src/utils/gemini-helper.ts; L=autobyteus-ts/src/llm/api/gemini-llm.ts
echo "=== HEAD $(git rev-parse HEAD); base $BASE"
echo
echo "== 1. utils imports nothing from llm (AC-001, REQ-001, UC-001)"
echo "-- the task's own grep: git grep -n \"/llm/\" -- autobyteus-ts/src/utils"; git grep -n "/llm/" -- autobyteus-ts/src/utils; echo "grep exit $? (1 = nothing found)"
echo "-- wider: any import/export-from/require/dynamic import in src/utils naming llm (any quoting), then the helper's imports:"
git grep -n -i -E "(from|import\(|require\()\s*['\"][^'\"]*llm" -- autobyteus-ts/src/utils; echo "grep exit $? (1 = nothing found)"
git grep -n -E "^\s*(import|export) .* from |^\s*import '|require\(|import\(" -- $H
echo "-- at the base, the helper's imports:"; git grep -n -E "^\s*(import|export) .* from " $BASE -- $H
echo "-- base: lines in src/utils naming /llm/ : $(git grep -c '/llm/' $BASE -- autobyteus-ts/src/utils | tr '\n' ' ')"
echo
echo "== 2. the source diff is exactly two files, with exactly these changed lines (U0)"
git diff --name-status $BASE HEAD -- autobyteus-ts/src
git diff -U0 $BASE HEAD -- autobyteus-ts/src | grep -E '^(\+\+\+|[-+][^-+])'
echo
echo "== 3. the helper's option: 'endpoint' is gone, 'baseUrl' is a plain string, no alias, no LLMEndpoint type left in utils"
echo "transport type line(s):"; grep -n "transport:" $H
echo "mentions of 'endpoint' (any case) in the helper: $(grep -c -i endpoint $H) :"; grep -n -i endpoint $H
echo "LLMEndpoint / providerAddressThrough mentions in src/utils: $(git grep -n -E 'LLMEndpoint|providerAddressThrough' -- autobyteus-ts/src/utils | wc -l)"
echo "presence tests on baseUrl in the helper:"; grep -n "transport.baseUrl" $H
echo
echo "== 4. GeminiLLM computes its relay address with the Google origin (DEC-002)"
grep -n -B1 -A8 "initializeClient(singleAttempt" $L
echo "-- the import line:"; grep -n "llm-endpoint" $L
echo "-- the other nine clients' own computation (inline provider literal), for comparison:"
git grep -n "providerAddressThrough(" -- autobyteus-ts/src/llm/api | cut -c1-200
echo
echo "== 5. users of the helper (callers by name) and who passes a transport"
git grep -n "initializeGeminiClientWithRuntime" -- . ':!tickets' ':!*.md' | cut -c1-190
echo "-- diff of multimedia, index, llm-endpoint, factory, package manifests against the base: $(git diff --name-only $BASE HEAD -- autobyteus-ts/src/multimedia autobyteus-ts/src/index.ts autobyteus-ts/src/llm/llm-endpoint.ts autobyteus-ts/src/llm/llm-factory.ts autobyteus-ts/package.json package.json pnpm-lock.yaml | wc -l) files (0 = untouched)"
echo "-- outside autobyteus-ts, any mention of the helper, GeminiLLM, LLMEndpoint or providerAddressThrough in source (not tickets, not md): $(git grep -l -E 'initializeGeminiClientWithRuntime|GeminiLLM|LLMEndpoint|providerAddressThrough' -- . ':!tickets' ':!*.md' ':!autobyteus-ts' | wc -l) files"
echo "-- docs naming the helper module or its option: $(git grep -n -E 'gemini-helper|initializeGeminiClientWithRuntime' -- '*.md' ':!tickets' | wc -l) (0 = none)"
echo
echo "== 6. scope and manifests"
git diff -M --name-status $BASE HEAD -- . ':!tickets'
echo "paths: $(git diff --name-only $BASE HEAD -- . ':!tickets' | wc -l)"
echo "package.json / lockfile / tsconfig / workflow / script / doc paths changed: $(git diff --name-only $BASE HEAD -- . ':!tickets' | grep -c -E 'package\.json|pnpm-lock|tsconfig|\.github/|^scripts/|\.md$')"
echo "all five product paths under autobyteus-ts: $(git diff --name-only $BASE HEAD -- . ':!tickets' | grep -c '^autobyteus-ts/')"
echo "autobyteus-ts version at HEAD: $(grep -m1 '"version"' autobyteus-ts/package.json)  base: $(git show $BASE:autobyteus-ts/package.json | grep -m1 '"version"')"
echo "tags created by the ticket: n/a (no tag command ran in the clone); local tags in the clone: $(git tag | wc -l)"
echo
echo "== 7. test files: deleted lines in existing tests (U0) -- existing cases untouched"
git diff -U0 $BASE HEAD -- autobyteus-ts/tests | grep -E '^(-[^-]|\+\+\+ b/)' ; echo "(only +++ file headers above = no existing test line was deleted)"
git diff --numstat $BASE HEAD -- autobyteus-ts/tests
