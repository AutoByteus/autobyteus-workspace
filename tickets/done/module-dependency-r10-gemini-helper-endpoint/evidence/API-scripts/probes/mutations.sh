set -u
# my own mutants of the two source files; each: one exact single-occurrence edit, the 12 named test files, the failing tests, then revert.
H=autobyteus-ts/src/utils/gemini-helper.ts; L=autobyteus-ts/src/llm/api/gemini-llm.ts
FILES="tests/unit/utils/gemini-helper.test.ts tests/unit/llm/api/llm-endpoint-requests.test.ts tests/unit/llm/api/gemini-llm.test.ts tests/unit/llm/api/compaction-single-attempt-transport.test.ts tests/unit/llm/api/gemini-llm-helper-transport.test.ts tests/unit/secrets/vault-module-graph.test.ts tests/unit/multimedia/audio/api/gemini-audio-client.test.ts tests/unit/multimedia/audio/audio-client-factory.test.ts tests/unit/multimedia/image/api/gemini-image-client.test.ts tests/unit/multimedia/image/image-client-factory.test.ts tests/unit/multimedia/video/api/gemini-video-client.test.ts tests/unit/multimedia/video/video-client-factory.test.ts"
git checkout -q -- autobyteus-ts/src
GOOGLE="'https://generativelanguage.googleapis.com'"
run() {
  pnpm -C autobyteus-ts exec vitest run $FILES --no-watch --reporter=verbose > $TMPDIR/mt.out 2>&1; local rc=$?
  echo "   result: exit $rc; $(grep -E '^\s*(Test Files|Tests)\s' $TMPDIR/mt.out | sed -E 's/^\s+//' | tr '\n' ' ')"
  grep -E "^\s*×|^ FAIL " $TMPDIR/mt.out | sed -E 's/^\s*//; s/ [0-9]+ms$//' | sort -u | sed -E 's/^/   KILLED BY: /' | cut -c1-210 | head -8
  if [ $rc -eq 0 ]; then echo "   SURVIVED (no case failed)"; fi
}
mut() { # id desc file old new
  echo; echo "=== $1: $2"
  python3 /tmp/api105r10/probes/mutate.py "$3" "$4" "$5" || { echo "   (not applied)"; return; }
  echo "   diff: $(git diff -U0 -- $3 | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-300)"
  run
  git checkout -q -- autobyteus-ts/src; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
}
echo "=== control: unmutated, same command"; run
mut H1 "helper: the refusal uses truthiness (an empty base is not refused on Vertex)" $H "transport.baseUrl !== undefined && selection.kind !== 'aiStudio'" "transport.baseUrl && selection.kind !== 'aiStudio'"
mut H2 "helper: the AI Studio options use truthiness (an empty base is dropped)" $H "const studioHttpOptions = transport.baseUrl !== undefined" "const studioHttpOptions = transport.baseUrl"
mut H3 "helper: the refusal is dropped" $H "throw new Error('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');" "void 0;"
mut H4 "helper: only Vertex Express is refused (Project and unconfigured go on)" $H "selection.kind !== 'aiStudio') throw" "selection.kind === 'vertexExpress') throw"
mut H5 "helper: the refusal hits AI Studio instead of the Vertex kinds" $H "selection.kind !== 'aiStudio') throw" "selection.kind === 'aiStudio') throw"
mut H6 "helper: AI Studio ignores the base URL" $H "? { ...retry, baseUrl: transport.baseUrl }" "? { ...retry }"
mut H7 "helper: the retry options are dropped next to a base URL" $H "? { ...retry, baseUrl: transport.baseUrl }" "? { baseUrl: transport.baseUrl }"
mut H8 "helper: single attempt never sets retry options" $H "const retry = transport.singleAttempt ? { retryOptions: { attempts: 1 } } : {};" "const retry = {};"
mut H9 "helper: single attempt without a base URL is ignored" $H "const httpOptions = transport.singleAttempt ? retry : undefined;" "const httpOptions = undefined;"
mut H10 "helper: the retry count is 2" $H "{ retryOptions: { attempts: 1 } }" "{ retryOptions: { attempts: 2 } }"
mut H11 "helper: the helper appends a slash to the base it was given" $H "baseUrl: transport.baseUrl }" "baseUrl: String(transport.baseUrl) + '/' }"
echo; echo "=== H12: helper: Vertex Express is refused only AFTER its key is resolved (two edits)"
python3 /tmp/api105r10/probes/mutate.py $H "selection.kind !== 'aiStudio') throw" "selection.kind !== 'aiStudio' && selection.kind !== 'vertexExpress') throw" && python3 /tmp/api105r10/probes/mutate.py $H "const secret = await resolver.resolve('GEMINI', 'geminiVertexExpressApiKey');" "const secret = await resolver.resolve('GEMINI', 'geminiVertexExpressApiKey'); if (transport.baseUrl !== undefined) throw new Error('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');" && { echo "   diff: $(git diff -U0 -- $H | grep -E '^[-+][^-+]' | tr '\n' ' ' | cut -c1-400)"; run; }
git checkout -q -- autobyteus-ts/src; echo "   reverted; tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
mut L1 "GeminiLLM: passes no base URL" $L "baseUrl: this.endpoint ? providerAddressThrough($GOOGLE, this.endpoint) : undefined," "baseUrl: undefined,"
mut L2 "GeminiLLM: passes the raw base URL (no address computation, no trailing-slash trimming)" $L "providerAddressThrough($GOOGLE, this.endpoint)" "this.endpoint.baseUrl"
mut L3 "GeminiLLM: an empty base is dropped (truthiness on the base string)" $L "baseUrl: this.endpoint ? providerAddressThrough(" "baseUrl: this.endpoint?.baseUrl ? providerAddressThrough("
mut L4 "GeminiLLM: passes Google's own address when it has no endpoint" $L "baseUrl: this.endpoint ? providerAddressThrough($GOOGLE, this.endpoint) : undefined," "baseUrl: providerAddressThrough($GOOGLE, this.endpoint),"
mut L5 "GeminiLLM: the Google literal carries a path" $L "providerAddressThrough($GOOGLE, this.endpoint)" "providerAddressThrough('https://generativelanguage.googleapis.com/v1beta', this.endpoint)"
mut L6 "GeminiLLM: the single-attempt flag is not forwarded" $L "initializeGeminiClientWithRuntime(selection, this.apiKeyResolver, {
      singleAttempt," "initializeGeminiClientWithRuntime(selection, this.apiKeyResolver, {
      singleAttempt: false,"
mut L7 "informational (equivalent by design): another host in the literal; providerAddressThrough keeps only the provider URL's path" $L "providerAddressThrough($GOOGLE, this.endpoint)" "providerAddressThrough('https://example.invalid', this.endpoint)"
mut L8 "GeminiLLM: the base is built from the model value instead of the endpoint" $L "providerAddressThrough($GOOGLE, this.endpoint)" "providerAddressThrough($GOOGLE, { baseUrl: this.model.value })"
echo; echo "=== restore: the unmutated control again"; git checkout -q -- autobyteus-ts/src; run
echo "final: HEAD $(git rev-parse HEAD); tracked changes $(git status --porcelain --untracked-files=no | wc -l)"
