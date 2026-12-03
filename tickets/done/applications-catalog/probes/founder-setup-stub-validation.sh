#!/bin/bash
# autobyteus-46 (S6): validates founder-setup-applications-repository.sh against a stub `gh` and local bare repositories,
# as autobyteus-657 validated its script. Nothing here touches GitHub, a real checkout or a real home folder: the script
# runs unchanged, from a copy of the ticket folder inside temporary repositories that are laid out like
#   - the founder's Mac:          <home>/autobyteus_org/autobyteus-workspace-superrepo, SSH origin, global git identity
#   - the team's environment:     <workspace>/autobyteus-workspace with a linked worktree under <workspace>/.codex/worktrees,
#                                 https origin, git identity only in the repository's own configuration, home elsewhere
#   - a superproject:             the ticket folder inside a submodule
# with a fake `gh` first on PATH that keeps its "GitHub" state in files (and runs the workflow's own `run:` command on a
# checkout of what was pushed), git redirected to a local bare repository and allowed to use only local files. The keys
# it creates are test keys in the temporary folder.
#
#   bash probes/founder-setup-stub-validation.sh        (from the ticket folder; prints PASS/FAIL lines, exit 0 on all pass)
set -uo pipefail
TICKET="$(cd "$(dirname "$0")/.." && pwd)"
ROOT="$(cd "$(mktemp -d /tmp/founder-setup-validation-XXXXXX)" && pwd -P)"
trap 'rm -rf "$ROOT"' EXIT
FAILS=0
pass() { printf 'PASS: %s\n' "$1"; }
fail() { printf 'FAIL: %s\n' "$1"; FAILS=$((FAILS+1)); [ -n "${M:-}" ] && [ -f "$M/out.txt" ] && { echo "--- script output:"; cat "$M/out.txt" "$M/err.txt"; echo "---"; }; }
check() { if eval "$2"; then pass "$1"; else fail "$1"; fi; }

# git is real, but reads no configuration of this machine and reaches only local files; a real `gh`, if one were ever
# reached, would be signed out
export GIT_CONFIG_NOSYSTEM=1 GIT_ALLOW_PROTOCOL=file GH_CONFIG_DIR="$ROOT/gh-config"
unset GH_TOKEN GITHUB_TOKEN

# the stub gh
BIN="$ROOT/bin"; mkdir -p "$BIN"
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
export PATH="$BIN:$PATH"

SSH_ORIGIN="git@github.com:AutoByteus/autobyteus-workspace.git"
HTTPS_ORIGIN="https://github.com/AutoByteus/autobyteus-workspace.git"
SSH_PUSH="git@github.com:AutoByteus/autobyteus-applications.git"
HTTPS_PUSH="https://github.com/AutoByteus/autobyteus-applications.git"

# one temporary "machine": its own git configuration, fake GitHub and remote
machine() { # name
  M="$ROOT/$1"; STATE="$M/ghstate"; REMOTE="$M/remote"
  mkdir -p "$STATE" "$REMOTE"
  export GIT_CONFIG_GLOBAL="$M/gitconfig" GH_STATE="$STATE" GH_REMOTE="$REMOTE"
  git config --global init.defaultBranch main
  git config --global url."file://$REMOTE/".insteadOf "git@github.com:AutoByteus/"
  git config --global --add url."file://$REMOTE/".insteadOf "https://github.com/AutoByteus/"
  git init -q --bare "$REMOTE/autobyteus-applications.git"
}
ticket_into() { # checkout root: puts a copy of the ticket folder there; the script finds everything from it
  T="$1/tickets/in-progress/applications-catalog"
  mkdir -p "$T"
  cp "$TICKET/founder-setup-applications-repository.sh" "$T/"
  cp -R "$TICKET/applications-repository" "$T/"
  SCRIPT="$T/founder-setup-applications-repository.sh"
}
mac_machine() { # name, workspace origin
  machine "$1"
  git config --global user.name "Founder Test"; git config --global user.email "founder@example.test"
  export HOME="$M/Users/normy"
  WS="$HOME/autobyteus_org/autobyteus-workspace-superrepo"
  git init -q "$WS"; git -C "$WS" remote add origin "$2"
  ticket_into "$WS"
  LOCAL="$HOME/autobyteus_org/autobyteus-applications"
}
team_machine() { # name, workspace origin
  machine "$1"
  export HOME="$M/root"; mkdir -p "$HOME"
  REPOS="$M/home/autobyteus/workspace"; WS="$REPOS/autobyteus-workspace"
  git init -q "$WS"
  git -C "$WS" config user.name "Team Test"; git -C "$WS" config user.email "team@example.test"
  git -C "$WS" commit -q --allow-empty -m base
  [ -z "$2" ] || git -C "$WS" remote add origin "$2"
  git -C "$WS" worktree add -q "$REPOS/.codex/worktrees/applications-catalog" -b ticket
  ticket_into "$REPOS/.codex/worktrees/applications-catalog"
  LOCAL="$REPOS/autobyteus-applications"
}

run() { ( cd "$M" && bash "$SCRIPT" "$@" ) > "$M/out.txt" 2> "$M/err.txt"; echo $? > "$M/status"; }
status() { cat "$M/status"; }
remote() { git --git-dir="$REMOTE/autobyteus-applications.git" "$@"; }
mode() { stat -c %a "$1" 2>/dev/null || stat -f %Lp "$1"; }
stopped() { [ "$(status)" = 1 ] && grep -qF "STOPPED: $1" "$M/err.txt"; }
untouched() { [ ! -f "$STATE/repo-created" ] && [ ! -e "$HOME/autobyteus-applications-listing-key" ] && [ ! -e "$LOCAL" ] && [ -z "$(remote for-each-ref)" ]; }

# a complete run and everything it must leave behind
full_run() { # label, expected push address, expected commit author, script arguments...
  local label="$1" push="$2" author="$3"; shift 3
  KEY="$HOME/autobyteus-applications-listing-key/listing-signing-key.pem"
  run "$@"
  check "$label: exit 0 and DONE" '[ "$(status)" = 0 ] && grep -q "^DONE" "$M/out.txt"'
  check "$label: the repository was created public" 'grep -q "repo create AutoByteus/autobyteus-applications --public" "$STATE/calls.log"'
  check "$label: the key folder is in the home folder, 700, the key file 600" '[ "$(mode "$HOME/autobyteus-applications-listing-key")" = 700 ] && [ "$(mode "$KEY")" = 600 ]'
  check "$label: the secret stored on the fake GitHub is the private key file" 'cmp -s "$KEY" "$STATE/secret.pem"'
  check "$label: the local repository is $LOCAL" '[ -d "$LOCAL/.git" ] && grep -qF "local applications repository $LOCAL; push address $push" "$M/out.txt"'
  check "$label: its origin is $push" '[ "$(git -C "$LOCAL" config --get remote.origin.url)" = "$push" ]'
  check "$label: main was pushed with the repository content and the public key" '[ "$(remote ls-tree -r --name-only main | grep -cxF -e listing-public-key.pem -e applications-listing.json -e README.md -e scripts/check-listing.mjs -e scripts/sign-listing.mjs -e .github/workflows/release-listing.yml -e .github/workflows/check-signing-key.yml)" = 7 ]'
  check "$label: the commit author is $author" '[ "$(remote log -1 --format="%an <%ae>" main)" = "$author" ]'
  check "$label: no private key in the pushed repository" '! remote grep -q "PRIVATE KEY" main --'
  check "$label: the workflow's own command signed with the secret and verified with the public key" '[ "$(cat "$STATE/conclusion")" = success ] && grep -q "the signature verifies with listing-public-key.pem" "$STATE/workflow.log"'
  check "$label: nothing it printed contains the private key" '! grep -q "PRIVATE KEY" "$M/out.txt" "$M/err.txt" && ! grep -qF "$(sed -n 2p "$KEY")" "$M/out.txt" "$M/err.txt"'
  check "$label: it printed the public key that is in the repository and a fingerprint" '[ "$(sed -n "/BEGIN PUBLIC KEY/,/END PUBLIC KEY/p" "$M/out.txt")" = "$(remote show main:listing-public-key.pem)" ] && grep -q "^Public key fingerprint: SHA256:[0-9a-f]\{64\}$" "$M/out.txt"'
  check "$label: it printed the next step for the Solution Designer" 'grep -q "APPLICATIONS_LISTING_PUBLIC_KEY_PEM" "$M/out.txt"'
}

echo "== the founder's Mac: refusals before anything changes"
mac_machine mac "$SSH_ORIGIN"
run; check "no --visibility stops" 'stopped "run with --visibility public"'
run --visibility private; check "--visibility private stops" 'stopped "run with --visibility public"'
run --visibility public --local-repo; check "--local-repo without a folder stops" 'stopped "--local-repo needs a folder"'
run --visibility public --elsewhere; check "an unknown argument stops" 'stopped "unknown argument --elsewhere"'
touch "$STATE/signed-out"; run --visibility public
check "gh signed out stops" 'stopped "gh is not signed in"'
rm "$STATE/signed-out"
check "nothing was created by the refusals (no repository, key folder, local repository or push)" untouched

echo "== the founder's Mac: the full run (SSH origin, the Mac's folder layout)"
full_run "Mac" "$SSH_PUSH" "Founder Test <founder@example.test>" --visibility public
check "Mac: the new repository relies on the global identity (none written into its own configuration)" '! git -C "$LOCAL" config --local --get user.name >/dev/null'

echo "== the team's environment: the full run (https origin, linked worktree, identity only in the repository)"
team_machine team "$HTTPS_ORIGIN"
full_run "team" "$HTTPS_PUSH" "Team Test <team@example.test>" --visibility public
check "team: the identity was taken from the workspace repository" '[ "$(git -C "$LOCAL" config --local --get user.email)" = "team@example.test" ]'
check "team: it did not print the identity's email" '! grep -q "team@example.test" "$M/out.txt" "$M/err.txt"'
SHA1="$(remote rev-parse main)"; KEY1="$(sha256sum "$KEY" | cut -d' ' -f1)"

echo "== a second run reuses what exists"
run --visibility public
check "second run: exit 0, DONE, reused repository and key" '[ "$(status)" = 0 ] && grep -q "^DONE" "$M/out.txt" && grep -q "exists and is public (reused)" "$M/out.txt" && grep -q "private key file already exists" "$M/out.txt"'
check "second run: the key and the pushed main are unchanged" '[ "$(sha256sum "$KEY" | cut -d" " -f1)" = "$KEY1" ] && [ "$(remote rev-parse main)" = "$SHA1" ]'

echo "== a private key file in the repository folder is not committed"
cp "$KEY" "$LOCAL/listing-signing-key.pem"
run --visibility public
check "the ignored private key file is not committed (gitignore) and the run still ends DONE" '[ "$(status)" = 0 ] && ! git -C "$LOCAL" ls-files --error-unmatch listing-signing-key.pem >/dev/null 2>&1'

echo "== --local-repo (given relative to where the script is run from)"
team_machine option "$HTTPS_ORIGIN"
DEFAULT_LOCAL="$LOCAL"; LOCAL="$M/elsewhere/apps"
full_run "--local-repo" "$HTTPS_PUSH" "Team Test <team@example.test>" --visibility public --local-repo elsewhere/apps
check "--local-repo: nothing at the default place" '[ ! -e "$DEFAULT_LOCAL" ]'

echo "== a superproject: the ticket folder inside a submodule"
machine super
export HOME="$M/home"; mkdir -p "$HOME"
git config --global user.name "Founder Test"; git config --global user.email "founder@example.test"
git init -q "$M/part"; git -C "$M/part" commit -q --allow-empty -m part
git init -q "$M/org/superrepo"; git -C "$M/org/superrepo" remote add origin "$HTTPS_ORIGIN"
git -C "$M/org/superrepo" -c protocol.file.allow=always submodule --quiet add "$M/part" part
ticket_into "$M/org/superrepo/part"
LOCAL="$M/org/autobyteus-applications"
full_run "superproject" "$HTTPS_PUSH" "Founder Test <founder@example.test>" --visibility public

echo "== push addresses that are refused (nothing created)"
n=0
for origin in "https://github.com/someone-else/autobyteus-workspace.git" "git@github.com:someone-else/autobyteus-workspace.git" \
  "https://example.com/AutoByteus/autobyteus-workspace.git" "http://github.com/AutoByteus/autobyteus-workspace.git" ""; do
  n=$((n+1)); team_machine "origin$n" "$origin"
  run --visibility public
  check "origin '${origin:-none}' is refused" 'stopped "could not derive the push address from" && untouched'
done
made_up="uXq7-made-up-value"   # put into the URL at run time, so no address with a password is written in this file
team_machine token "https://x-access-token:${made_up}@github.com/AutoByteus/autobyteus-workspace.git"
run --visibility public
check "an origin with a token in it is refused and the token is not printed" 'stopped "could not derive the push address from" && untouched && ! grep -qF "$made_up" "$M/out.txt" "$M/err.txt"'

echo "== places for the key or the local repository that are refused (nothing created)"
team_machine keyinws "$HTTPS_ORIGIN"; export HOME="$WS/home"; mkdir -p "$HOME"
run --visibility public
check "a home folder inside the workspace repository is refused" 'stopped "the key folder must be outside every repository" && untouched'
team_machine keyinrepos "$HTTPS_ORIGIN"; export HOME="$REPOS/home"; mkdir -p "$HOME"
run --visibility public
check "a home folder inside the folder that holds the repositories is refused" 'stopped "the key folder must be outside every repository" && untouched'
team_machine keyintree "$HTTPS_ORIGIN"
git -C "$WS" worktree add -q "$M/outside" -b outside; ticket_into "$M/outside"; export HOME="$M/outside/home"; mkdir -p "$HOME"
run --visibility public
check "a home folder inside the ticket's checkout is refused" 'stopped "the key folder must be outside every repository" && untouched'
team_machine keyinlocal "$HTTPS_ORIGIN"; mkdir -p "$M/real-home"; ln -s "$M/real-home" "$M/linked-home"
export HOME="$M/linked-home"; run --visibility public --local-repo "$M/real-home"
check "a local repository that would contain the key folder is refused (also through a symbolic link)" 'stopped "the key folder must be outside every repository" && [ -z "$(remote for-each-ref)" ] && [ ! -e "$M/real-home/.git" ]'

team_machine notempty "$HTTPS_ORIGIN"; mkdir -p "$M/stuff"; echo "private notes" > "$M/stuff/notes.txt"
run --visibility public --local-repo "$M/stuff"
check "a folder with other files is refused and left as it was" 'stopped "$M/stuff exists and is neither an empty folder nor a git repository" && [ ! -f "$STATE/repo-created" ] && [ "$(ls -A "$M/stuff")" = notes.txt ]'
run --visibility public --local-repo "$M/stuff/notes.txt"
check "a file as the local repository is refused" 'stopped "$M/stuff/notes.txt exists and is neither an empty folder nor a git repository" && [ ! -f "$STATE/repo-created" ]'
WS_HEAD="$(git -C "$WS" rev-parse HEAD)"
run --visibility public --local-repo "$WS"
check "another repository (the workspace) is refused and left as it was" 'stopped "$WS is another repository" && [ ! -f "$STATE/repo-created" ] && [ "$(git -C "$WS" rev-parse HEAD)" = "$WS_HEAD" ] && [ ! -e "$WS/listing-public-key.pem" ]'

echo "== an empty folder is used"
team_machine emptydir "$HTTPS_ORIGIN"; mkdir -p "$LOCAL"
full_run "empty folder" "$HTTPS_PUSH" "Team Test <team@example.test>" --visibility public

echo "== other missing things (nothing created)"
team_machine noidentity "$HTTPS_ORIGIN"; git -C "$WS" config --unset user.name; git -C "$WS" config --unset user.email
run --visibility public
check "no git identity anywhere stops before anything is created" 'stopped "git has no commit identity" && untouched'
team_machine noworkspace "$HTTPS_ORIGIN"; mkdir -p "$M/loose"; cp "$SCRIPT" "$M/loose/"; cp -R "$TICKET/applications-repository" "$M/loose/"; SCRIPT="$M/loose/founder-setup-applications-repository.sh"
run --visibility public
check "a ticket folder outside any checkout stops" 'stopped "the workspace repository is missing" && untouched'

echo
[ "$FAILS" = 0 ] && echo "ALL PASS" || echo "$FAILS FAILED"
exit "$FAILS"
