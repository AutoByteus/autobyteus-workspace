set -u
# negative controls for the journey: two mutated copies of the HEAD build output (inside the clone), journey subset, diff against HEAD's observations for the same scenarios
K=autobyteus-ts; HEADLOG=$1
ONLY=S1,S3,S8,S12
sed -n '/^## S1$/,/^## S2$/p;/^## S3$/,/^## S4$/p;/^## S8$/,/^## S9$/p;/^## S12$/,/^## S6$/p' $HEADLOG | grep '^OBS' > $TMPDIR/head-subset.txt
echo "HEAD observations for $ONLY: $(wc -l < $TMPDIR/head-subset.txt)"
ctl() { # id desc file old new
  rm -rf $K/dist-mut; cp -r $K/dist $K/dist-mut
  python3 /tmp/api105r10/probes/mutate.py $K/dist-mut/$3 "$4" "$5" || { echo "   (not applied)"; return; }
  echo; echo "=== $1: $2"
  DIST=$PWD/$K/dist-mut SHAPE=head ONLY=$ONLY timeout 120 node /tmp/api105r10/probes/journey.mjs > $TMPDIR/mut.out 2>&1; echo "journey exit $?"
  grep '^OBS' $TMPDIR/mut.out > $TMPDIR/mut-obs.txt
  # compare only the scenarios that ran (the same four)
  diff $TMPDIR/head-subset.txt $TMPDIR/mut-obs.txt > $TMPDIR/mut.diff; echo "observations that differ from HEAD's: $(grep -c '^>' $TMPDIR/mut.diff) (the control must differ)"
  grep '^>' $TMPDIR/mut.diff | head -4 | cut -c1-230
  rm -rf $K/dist-mut
}
ctl N1 "GeminiLLM passes no base URL (the request goes to Google's address, which a loopback-only namespace cannot reach)" llm/api/gemini-llm.js "baseUrl: this.endpoint ? providerAddressThrough('https://generativelanguage.googleapis.com', this.endpoint) : undefined," "baseUrl: undefined,"
ctl N2 "GeminiLLM raw base (no trailing-slash trimming)" llm/api/gemini-llm.js "providerAddressThrough('https://generativelanguage.googleapis.com', this.endpoint)" "this.endpoint.baseUrl"
ctl N3 "the helper no longer refuses a base URL on Vertex" utils/gemini-helper.js "throw new Error('GEMINI_ENDPOINT_NEEDS_AI_STUDIO');" "void 0;"
ctl N4 "GeminiLLM's Google literal carries a path" llm/api/gemini-llm.js "providerAddressThrough('https://generativelanguage.googleapis.com', this.endpoint)" "providerAddressThrough('https://generativelanguage.googleapis.com/v1beta', this.endpoint)"
echo; echo "dist-mut removed: $(test -e $K/dist-mut && echo NO || echo yes); tracked changes: $(git status --porcelain --untracked-files=no | wc -l)"
