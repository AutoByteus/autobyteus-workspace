#!/bin/bash
# autobyteus-46: sets up the AutoByteus applications repository and its listing signing key.
# Adapted from the extensions repository setup of autobyteus-657. Run on the founder's word, with no questions, by whoever
# he gave it to, on his Mac or in the team's environment:
#
#   bash <path of this ticket folder>/founder-setup-applications-repository.sh --visibility public [--local-repo <dir>]
#
# The workspace repository is found from this ticket folder (its superproject, else the main checkout of the worktree it
# is in); its origin gives the push address, SSH or https, and only AutoByteus/autobyteus-applications is accepted. The
# local applications repository is created beside the workspace repository, or at --local-repo <dir>.
#
# RULES FOR WHOEVER RUNS IT (an agent included):
#   - Do not open, read, copy, print, upload or move the private key file. Do not run `cat`, `less`, `open`, `pbcopy`,
#     an editor or any other tool on it or on its folder. Only this script touches it.
#   - Report only what the script prints: the public key, its fingerprint, and OK / STOPPED lines.
#
# What it does:
#   1. creates the GitHub repository AutoByteus/autobyteus-applications (public: see below);
#   2. creates the Ed25519 key pair on the machine that runs it; the private key goes into a private folder in the home
#      folder (folder 700, file 600, outside every repository) and stays there only until the founder backs it up in
#      his password manager and deletes it; the public key goes into the repository as listing-public-key.pem;
#   3. checks locally that the pair signs and verifies, and that the repository's own tests pass;
#   4. stores the private key as the repository secret APPLICATIONS_LISTING_SIGNING_KEY (from the file, by stdin);
#   5. creates the local repository from `applications-repository/` of this ticket folder (README, the empty
#      applications-listing.json, scripts, tests, workflows), commits it with the public key, and pushes main;
#   6. runs the workflow "Check the signing key" on GitHub: it signs with the SECRET and verifies with the PUBLIC key,
#      publishing nothing;
#   7. prints the self-check, the public key, its fingerprint and where the private key file is.
# It does not release the listing: "Release the listing" is started by a maintainer later.
# Nothing it prints contains the private key. Safe to run again after a stop: it reuses what is already done.
set -euo pipefail
umask 077

REPO="AutoByteus/autobyteus-applications"
SECRET_NAME="APPLICATIONS_LISTING_SIGNING_KEY"
KEYDIR="$HOME/autobyteus-applications-listing-key"
PRIVATE="$KEYDIR/listing-signing-key.pem"
TICKET_DIR="$(cd "$(dirname "$0")" && pwd)"
CONTENT="$TICKET_DIR/applications-repository"

ok() { printf 'OK: %s\n' "$1"; }
fail() { printf 'STOPPED: %s\n(No secret was shown. Fix the cause and run the script again.)\n' "$1" >&2; exit 1; }
# The physical path of a folder that need not exist yet, so that two spellings of one place compare equal.
physical() {
  local path="$1" rest="" base
  while [ ! -d "$path" ]; do rest="/$(basename "$path")$rest"; path="$(dirname "$path")"; done
  base="$(cd "$path" && pwd -P)"
  printf '%s%s' "${base%/}" "$rest"
}

VISIBILITY=""
LOCAL=""
while [ $# -gt 0 ]; do
  case "$1" in
    --visibility) VISIBILITY="${2:-}"; shift 2 ;;
    --local-repo) [ -n "${2:-}" ] || fail "--local-repo needs a folder"; LOCAL="$2"; shift 2 ;;
    *) fail "unknown argument $1" ;;
  esac
done
# Only public works: every AutoByteus downloads the signed listing from this repository's releases without signing in
# to GitHub, and a private repository's release files cannot be downloaded that way.
[ "$VISIBILITY" = "public" ] || fail "run with --visibility public (the founder's decision; a private repository would block every download)"

# 0. Checks before anything changes
command -v gh >/dev/null || fail "the GitHub CLI (gh) is not installed"
command -v node >/dev/null || fail "Node is not installed"
command -v git >/dev/null || fail "git is not installed"
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ] || fail "Node 22 or newer is needed (the repository's scripts and tests use it)"
gh auth status >/dev/null 2>&1 || fail "gh is not signed in"
ok "gh signed in as $(gh api user --jq .login)"
[ -d "$CONTENT/.github/workflows" ] && [ -f "$CONTENT/applications-listing.json" ] && [ -f "$CONTENT/scripts/sign-listing.mjs" ] || fail "missing the repository content in $CONTENT"
SUPERREPO="$(git -C "$TICKET_DIR" rev-parse --show-superproject-working-tree 2>/dev/null || true)"
[ -n "$SUPERREPO" ] || SUPERREPO="$(git -C "$TICKET_DIR" worktree list --porcelain 2>/dev/null | sed -n '1s/^worktree //p' || true)"
[ -n "$SUPERREPO" ] && [ -e "$SUPERREPO/.git" ] || fail "the workspace repository is missing: $TICKET_DIR is not in a checkout of it"
SUPERREPO="$(physical "$SUPERREPO")"
TICKET_TREE="$(physical "$(git -C "$TICKET_DIR" rev-parse --show-toplevel)")"
LOCAL="$(physical "${LOCAL:-$(dirname "$SUPERREPO")/autobyteus-applications}")"
ORIGIN_SUPER="$(git -C "$SUPERREPO" config --get remote.origin.url || true)"
PUSH_URL="${ORIGIN_SUPER%/*}/autobyteus-applications.git"
case "$PUSH_URL" in
  git@*:AutoByteus/autobyteus-applications.git | https://github.com/AutoByteus/autobyteus-applications.git) ;;
  # (an https address can carry a token: it is taken out of what is printed)
  *) fail "could not derive the push address from '$(printf '%s' "$ORIGIN_SUPER" | sed -E 's#//[^/@]*@#//#')'" ;;
esac
# Outside every repository: the new one, the workspace repository, this checkout, and the folder that holds the repositories.
for tree in "$LOCAL" "$SUPERREPO" "$TICKET_TREE" "$(dirname "$SUPERREPO")"; do
  case "$(physical "$KEYDIR")/" in "$tree"/*) fail "the key folder must be outside every repository ($KEYDIR is inside $tree)" ;; esac
done
# What is in the local repository gets published: an existing folder is used only if it is empty or is this repository.
if [ -e "$LOCAL/.git" ]; then
  LOCAL_ORIGIN="$(git -C "$LOCAL" config --get remote.origin.url || true)"
  [ -z "$LOCAL_ORIGIN" ] || [ "$LOCAL_ORIGIN" = "$PUSH_URL" ] || fail "$LOCAL is another repository (its origin is not $PUSH_URL)"
elif [ -e "$LOCAL" ] && { [ ! -d "$LOCAL" ] || [ -n "$(ls -A "$LOCAL")" ]; }; then
  fail "$LOCAL exists and is neither an empty folder nor a git repository"
fi
# The commit identity, as the workspace repository has it (its own configuration or the global one).
GIT_NAME="$(git -C "$SUPERREPO" config --get user.name || true)"
GIT_EMAIL="$(git -C "$SUPERREPO" config --get user.email || true)"
[ -n "$GIT_NAME" ] && [ -n "$GIT_EMAIL" ] || fail "git has no commit identity (user.name and user.email) for $SUPERREPO"
ok "workspace repository $SUPERREPO; local applications repository $LOCAL; push address $PUSH_URL"

# 1. The GitHub repository
if gh repo view "$REPO" >/dev/null 2>&1; then
  [ "$(gh repo view "$REPO" --json visibility --jq .visibility)" = "PUBLIC" ] || fail "$REPO exists and is not public"
  ok "repository $REPO exists and is public (reused)"
else
  gh repo create "$REPO" --public --description "AutoByteus applications: the signed list of applications and its checks" >/dev/null
  ok "repository $REPO created, public"
fi

# 2. The local repository, from the ticket's content (created once; a later run reuses it)
if [ ! -d "$LOCAL/.git" ]; then
  mkdir -p "$LOCAL"
  git -C "$LOCAL" init -q -b main
  ok "local repository $LOCAL created"
fi
cd "$LOCAL"
[ "$(git symbolic-ref --short HEAD)" = "main" ] || fail "the local repository is not on main"
# Where the identity is only in the workspace repository's own configuration, the new repository needs it too.
git config --get user.name >/dev/null || git config user.name "$GIT_NAME"
git config --get user.email >/dev/null || git config user.email "$GIT_EMAIL"
if ! git rev-parse --verify -q HEAD >/dev/null; then
  cp -R "$CONTENT/." "$LOCAL/"
  ok "repository content copied from $CONTENT"
fi

# 3. The key pair (the private key is written by Node straight to its file; it is never on a command line or printed)
mkdir -p "$KEYDIR"; chmod 700 "$KEYDIR"
if [ -f "$PRIVATE" ]; then
  ok "private key file already exists from an earlier run (reused, not shown)"
else
  KEY_FILE="$PRIVATE" node -e '
    const { generateKeyPairSync } = require("node:crypto");
    const fs = require("node:fs");
    const { privateKey } = generateKeyPairSync("ed25519");
    fs.writeFileSync(process.env.KEY_FILE, privateKey.export({ type: "pkcs8", format: "pem" }), { mode: 0o600, flag: "wx" });
  '
  ok "private key created in $KEYDIR (not shown)"
fi
chmod 600 "$PRIVATE"
KEY_FILE="$PRIVATE" OUT="listing-public-key.pem" node -e '
  const { createPrivateKey, createPublicKey } = require("node:crypto");
  const fs = require("node:fs");
  const privateKey = createPrivateKey(fs.readFileSync(process.env.KEY_FILE));
  if (privateKey.asymmetricKeyType !== "ed25519") { console.error("not an Ed25519 key"); process.exit(1); }
  fs.writeFileSync(process.env.OUT, createPublicKey(privateKey).export({ type: "spki", format: "pem" }), { mode: 0o644 });
' || fail "the private key file is not a readable Ed25519 key"
chmod 644 listing-public-key.pem
ok "public key written to listing-public-key.pem"

# 4. Local checks: the pair signs and verifies (Node reads the file; nothing is printed); the repository's own tests pass
KEY_FILE="$PRIVATE" node -e '
  const { createPrivateKey, createPublicKey, sign, verify } = require("node:crypto");
  const fs = require("node:fs");
  const data = fs.readFileSync("applications-listing.json");
  const signature = sign(null, data, createPrivateKey(fs.readFileSync(process.env.KEY_FILE)));
  process.exit(verify(null, data, createPublicKey(fs.readFileSync("listing-public-key.pem")), signature) ? 0 : 1);
' || fail "the private key and listing-public-key.pem do not match"
ok "local check: a signature made with the private key verifies with listing-public-key.pem"
node --test "tests/*.test.mjs" >/dev/null 2>&1 || fail "the repository's tests fail (run: cd $LOCAL && node --test \"tests/*.test.mjs\")"
ok "the repository's tests pass"
node scripts/check-listing.mjs --listing applications-listing.json >/dev/null || fail "the empty listing does not pass its own check"
ok "the empty listing passes its check"

# 5. The repository secret, from the file by stdin
gh secret set "$SECRET_NAME" --repo "$REPO" < "$PRIVATE" >/dev/null
SECRET_LINE="$(gh secret list --repo "$REPO" | grep "^$SECRET_NAME[[:space:]]" || true)"
[ -n "$SECRET_LINE" ] || fail "the secret $SECRET_NAME is not listed"
ok "secret set: $(printf '%s' "$SECRET_LINE" | tr '\t' ' ')"

# 6. Commit and push main
git add -A
if ! git diff --cached --quiet; then
  git commit -q -m "feat: the applications listing, its checks and the listing public key (autobyteus-46)"
fi
git ls-files --error-unmatch listing-signing-key.pem >/dev/null 2>&1 && fail "a private key file is tracked"
[ -z "$(git status --porcelain)" ] || fail "the local repository has uncommitted changes"
if [ -z "$(git remote)" ]; then git remote add origin "$PUSH_URL"; fi
[ "$(git config --get remote.origin.url)" = "$PUSH_URL" ] || fail "the local repository's origin is not $PUSH_URL"
git push -q -u origin main
[ "$(git ls-remote origin refs/heads/main | cut -f1)" = "$(git rev-parse HEAD)" ] || fail "GitHub's main differs from the local main"
ok "pushed main at $(git rev-parse --short HEAD); GitHub's main equals the local main"

# 7. The check on GitHub: sign with the SECRET, verify with the PUBLIC key
started=""
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12; do
  if gh workflow run check-signing-key.yml --repo "$REPO" --ref main >/dev/null 2>&1; then started=yes; break; fi
  sleep 5
done
[ -n "$started" ] || fail "could not start the workflow \"Check the signing key\" (are Actions enabled for $REPO?)"
sleep 5
RUN_ID=""
for attempt in 1 2 3 4 5 6 7 8 9 10 11 12; do
  RUN_ID="$(gh run list --repo "$REPO" --workflow check-signing-key.yml --limit 1 --json databaseId --jq '.[0].databaseId' 2>/dev/null || true)"
  [ -n "$RUN_ID" ] && break
  sleep 5
done
[ -n "$RUN_ID" ] || fail "the workflow run did not appear"
CONCLUSION=""
for attempt in $(seq 1 120); do
  STATUS="$(gh run view "$RUN_ID" --repo "$REPO" --json status --jq .status)"
  if [ "$STATUS" = "completed" ]; then CONCLUSION="$(gh run view "$RUN_ID" --repo "$REPO" --json conclusion --jq .conclusion)"; break; fi
  sleep 5
done
[ "$CONCLUSION" = "success" ] || fail "GitHub check \"Check the signing key\" run $RUN_ID: ${CONCLUSION:-did not finish in 10 minutes}"
ok "GitHub check passed (run $RUN_ID): a signature made with the SECRET verifies with listing-public-key.pem"

# 8. Summary (public information only)
gh api "repos/$REPO/contents/listing-public-key.pem" --jq .name >/dev/null || fail "listing-public-key.pem is not on GitHub"
ok "listing-public-key.pem is on GitHub"
FINGERPRINT="$(node -e '
  const { createPublicKey, createHash } = require("node:crypto");
  const der = createPublicKey(require("node:fs").readFileSync("listing-public-key.pem")).export({ type: "spki", format: "der" });
  console.log("SHA256:" + createHash("sha256").update(der).digest("hex"));
')"
printf '\nPublic key (safe to share):\n'
cat listing-public-key.pem
printf 'Public key fingerprint: %s\n' "$FINGERPRINT"
printf '\nFOR THE FOUNDER ONLY: the private key file is %s\n' "$PRIVATE"
printf 'Back it up in your own password manager (as a file attachment or secure note), then delete the folder %s.\n' "$KEYDIR"
printf 'Until then nobody else opens it. GitHub cannot show the secret again: without your backup, a lost key means a new key and a new app for everybody.\n'
printf '\nNEXT: give the public key above to the Solution Designer of autobyteus-46: it goes into APPLICATIONS_LISTING_PUBLIC_KEY_PEM in application-listing-source.ts.\n'
printf '\nDONE\n'
