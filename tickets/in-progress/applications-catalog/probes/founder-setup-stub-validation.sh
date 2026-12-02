#!/bin/bash
# autobyteus-46 (S6): validates founder-setup-applications-repository.sh against a stub `gh` and a local bare repository,
# as autobyteus-657 validated its script. Nothing here touches GitHub or the founder's Mac: the script runs from a copy
# whose three /Users/normy paths point into a temporary folder, with HOME in it, a fake `gh` first on PATH that keeps its
# "GitHub" state in files (and runs the workflow's own `run:` command on a checkout of what was pushed), and git
# redirected to a local bare repository. The key it creates is a test key in the temporary folder.
#
#   bash probes/founder-setup-stub-validation.sh        (from the ticket folder; prints PASS/FAIL lines, exit 0 on all pass)
set -uo pipefail
TICKET="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="$(mktemp -d /tmp/founder-setup-validation-XXXXXX)"
trap 'rm -rf "$ROOT"' EXIT
FAILS=0
pass() { printf 'PASS: %s\n' "$1"; }
fail() { printf 'FAIL: %s\n' "$1"; FAILS=$((FAILS+1)); }
check() { if eval "$2"; then pass "$1"; else fail "$1"; fi; }

ORG="$ROOT/org"; HOMEDIR="$ROOT/home"; STATE="$ROOT/ghstate"; BIN="$ROOT/bin"; REMOTE="$ROOT/remote"
mkdir -p "$ORG" "$HOMEDIR" "$STATE" "$BIN" "$REMOTE"
sed -e "s#/Users/normy/autobyteus_org#$ORG#g" "$TICKET/founder-setup-applications-repository.sh" > "$ROOT/script.sh"
cp -R "$TICKET/applications-repository" "$ROOT/applications-repository"   # the script finds its content next to itself

# git: real, but pushes to git@github.com:AutoByteus/<repo> go to a local bare repository
export GIT_CONFIG_GLOBAL="$ROOT/gitconfig"
git config --global user.name "Founder Test"; git config --global user.email "founder@example.test"
git config --global init.defaultBranch main
git config --global url."file://$REMOTE/".insteadOf "git@github.com:AutoByteus/"
git init -q --bare "$REMOTE/autobyteus-applications.git"
git init -q "$ORG/autobyteus-workspace-superrepo"
git -C "$ORG/autobyteus-workspace-superrepo" remote add origin git@github.com:AutoByteus/autobyteus-workspace.git

# the stub gh
cat > "$BIN/gh" <<'STUB'
#!/bin/bash
S="$GH_STATE"; echo "gh $*" >> "$S/calls.log"
case "$1 $2" in
  "auth status") [ -f "$S/signed-out" ] && exit 1; exit 0 ;;
  "api user") echo "founder-stub" ;;
  "repo view")
    [ -f "$S/repo-created" ] || exit 1
    case "$*" in *visibility*) echo PUBLIC ;; esac ;;
  "repo create") case "$*" in *--public*) touch "$S/repo-created" ;; *) echo "stub: repo create without --public" >&2; exit 1 ;; esac ;;
  "secret set") cat > "$S/secret.pem" ;;
  "secret list") [ -f "$S/secret.pem" ] && printf 'APPLICATIONS_LISTING_SIGNING_KEY\tUpdated now\n' ;;
  "workflow run")
    # runs the workflow's own command on a checkout of the pushed main, with the stored secret in its environment
    W="$S/workflow-checkout"; rm -rf "$W"; git clone -q "$GH_REMOTE/autobyteus-applications.git" "$W"
    CMD="$(sed -n 's/^ *run: //p' "$W/.github/workflows/$3" | head -1)"
    ( cd "$W" && APPLICATIONS_LISTING_SIGNING_KEY="$(cat "$S/secret.pem")" RUNNER_TEMP="$S/runner" bash -c "$CMD" > "$S/workflow.log" 2>&1 ) \
      && echo success > "$S/conclusion" || echo failure > "$S/conclusion" ;;
  "run list") echo 4242 ;;
  "run view") case "$*" in *conclusion*) cat "$S/conclusion" ;; *) echo completed ;; esac ;;
  "api repos/AutoByteus/autobyteus-applications/contents/listing-public-key.pem") git --git-dir="$GH_REMOTE/autobyteus-applications.git" cat-file -e main:listing-public-key.pem && echo listing-public-key.pem ;;
  *) echo "stub gh: unhandled: $*" >&2; exit 1 ;;
esac
STUB
chmod +x "$BIN/gh"
export GH_STATE="$STATE" GH_REMOTE="$REMOTE" HOME="$HOMEDIR" PATH="$BIN:$PATH"
run() { bash "$ROOT/script.sh" "$@" > "$ROOT/out.txt" 2> "$ROOT/err.txt"; echo $? > "$ROOT/status"; }
show() { [ "$(cat "$ROOT/status")" = 0 ] || { echo "--- script output:"; cat "$ROOT/out.txt" "$ROOT/err.txt"; echo "---"; }; }
KEY="$HOMEDIR/autobyteus-applications-listing-key/listing-signing-key.pem"

echo "== refusals before anything changes"
run; check "no --visibility stops" "[ \$(cat $ROOT/status) = 1 ] && grep -q 'run with --visibility public' $ROOT/err.txt"
run --visibility private; check "--visibility private stops" "[ \$(cat $ROOT/status) = 1 ]"
touch "$STATE/signed-out"; run --visibility public
check "gh signed out stops" "[ \$(cat $ROOT/status) = 1 ] && grep -q 'gh is not signed in' $ROOT/err.txt"
check "nothing was created by the refusals (no repository, no key folder, no local repository)" "[ ! -f $STATE/repo-created ] && [ ! -d $HOMEDIR/autobyteus-applications-listing-key ] && [ ! -d $ORG/autobyteus-applications ]"
rm "$STATE/signed-out"

echo "== the full run"
run --visibility public; show
check "exit 0 and DONE" "[ \$(cat $ROOT/status) = 0 ] && grep -q '^DONE' $ROOT/out.txt"
check "the repository was created public" "grep -q 'repo create AutoByteus/autobyteus-applications --public' $STATE/calls.log"
check "the key folder is 700 and the key file 600" "[ \$(stat -c %a $HOMEDIR/autobyteus-applications-listing-key 2>/dev/null || stat -f %Lp $HOMEDIR/autobyteus-applications-listing-key) = 700 ] && [ \$(stat -c %a $KEY 2>/dev/null || stat -f %Lp $KEY) = 600 ]"
check "the secret stored on 'GitHub' is the private key file" "cmp -s $KEY $STATE/secret.pem"
check "main was pushed with the repository content and the public key" "git --git-dir=$REMOTE/autobyteus-applications.git ls-tree -r --name-only main | sort | tr '\n' ' ' | grep -q 'listing-public-key.pem' && git --git-dir=$REMOTE/autobyteus-applications.git ls-tree -r --name-only main | grep -qx 'scripts/check-listing.mjs' && git --git-dir=$REMOTE/autobyteus-applications.git ls-tree -r --name-only main | grep -qx '.github/workflows/release-listing.yml' && git --git-dir=$REMOTE/autobyteus-applications.git ls-tree -r --name-only main | grep -qx '.github/workflows/check-signing-key.yml' && git --git-dir=$REMOTE/autobyteus-applications.git ls-tree -r --name-only main | grep -qx 'applications-listing.json'"
check "no private key in the pushed repository" "! git --git-dir=$REMOTE/autobyteus-applications.git grep -q 'PRIVATE KEY' main --"
check "the workflow's own command signed with the secret and verified with the public key" "[ \$(cat $STATE/conclusion) = success ] && grep -q 'the signature verifies with listing-public-key.pem' $STATE/workflow.log"
check "nothing it printed contains the private key" "! grep -q 'PRIVATE KEY' $ROOT/out.txt $ROOT/err.txt && ! grep -qF \"\$(sed -n 2p $KEY)\" $ROOT/out.txt $ROOT/err.txt"
check "it printed the public key that is in the repository and a fingerprint" "grep -q 'BEGIN PUBLIC KEY' $ROOT/out.txt && grep -q '^Public key fingerprint: SHA256:[0-9a-f]\{64\}' $ROOT/out.txt"
check "it printed the next step for the Solution Designer" "grep -q 'APPLICATIONS_LISTING_PUBLIC_KEY_PEM' $ROOT/out.txt"
SHA1="$(git --git-dir="$REMOTE/autobyteus-applications.git" rev-parse main)"; KEY1="$(sha256sum "$KEY" | cut -d' ' -f1)"

echo "== a second run reuses what exists"
run --visibility public
check "second run: exit 0, DONE, reused repository and key" "[ \$(cat $ROOT/status) = 0 ] && grep -q '^DONE' $ROOT/out.txt && grep -q 'exists and is public (reused)' $ROOT/out.txt && grep -q 'private key file already exists' $ROOT/out.txt"
check "second run: the key and the pushed main are unchanged" "[ \$(sha256sum $KEY | cut -d' ' -f1) = $KEY1 ] && [ \$(git --git-dir=$REMOTE/autobyteus-applications.git rev-parse main) = $SHA1 ]"

echo "== a private key file in the repository folder is not committed"
cp "$KEY" "$ORG/autobyteus-applications/listing-signing-key.pem"
run --visibility public
check "the ignored private key file is not committed (gitignore) and the run still ends DONE" "[ \$(cat $ROOT/status) = 0 ] && ! git -C $ORG/autobyteus-applications ls-files --error-unmatch listing-signing-key.pem >/dev/null 2>&1"
rm "$ORG/autobyteus-applications/listing-signing-key.pem"

echo
[ "$FAILS" = 0 ] && echo "ALL PASS" || echo "$FAILS FAILED"
exit "$FAILS"
