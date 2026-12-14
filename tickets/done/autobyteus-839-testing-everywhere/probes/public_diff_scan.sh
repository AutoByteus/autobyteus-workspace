#!/bin/bash
# AC-006 / REQ-007: nothing private added to a public repository. Searches what the branch adds over its base: added
# lines, file names and commit messages, for local paths, the account, the private workspace's names, internal ticket
# ids and key shapes; then the repository's own key scan and gitleaks over the branch's commits.
# usage: public_diff_scan.sh <repo> <base> <key-scan command...>
repo="$1"; base="$2"; shift 2
cd "$repo" || exit 2
pat='/Users/|/home/[a-z]|normy|ryan|gmail|autobyteus_org|superrepo|autobyteus-com-workspace|autobyteus-worktrees|autobyteus-8[0-9][0-9]|autobyteus-839|ab839|tickets/in-progress/autobyteus|test-vault|\.autobyteus-test|sk-[A-Za-z0-9_-]{16,}|tvly-[A-Za-z0-9]{8,}|nvapi-|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY'
echo "# Public-diff scan (AC-006) of $(basename "$repo") $base..$(git rev-parse --short HEAD)"
echo "date: $(date -u +%Y-%m-%dT%H:%M:%SZ); commits: $(git rev-list --count "$base"..HEAD)"
echo "pattern: $pat"
echo
echo "== added lines (git diff $base..HEAD, '+' lines)"
n=$(git diff "$base"..HEAD | grep '^+' | grep -v '^+++' | grep -ciE "$pat")
echo "matches: $n"
git diff "$base"..HEAD | grep '^+' | grep -v '^+++' | grep -iE "$pat" | cut -c1-200 | head -20
echo "== file names"
git diff --name-only "$base"..HEAD | grep -iE "$pat"; echo "matches: $(git diff --name-only "$base"..HEAD | grep -ciE "$pat")"
echo "== commit messages"
git log --format='%H %B' "$base"..HEAD | grep -iE "$pat" | grep -v 'noreply@anthropic.com'
echo "matches (besides the Co-Authored-By trailer): $(git log --format='%B' "$base"..HEAD | grep -iE "$pat" | grep -cv 'noreply@anthropic.com')"
echo "== commit authors and emails"
git log --format='%an <%ae> | %cn <%ce>' "$base"..HEAD | sort | uniq -c
echo "== the repository's key scan: $*"
"$@" 2>&1 | tail -3; echo "exit $?"
echo "== gitleaks git --redact --log-opts=$base..HEAD"
if command -v gitleaks > /dev/null; then gitleaks git --redact --no-banner --log-opts="$base..HEAD" . 2>&1 | tail -4; echo "exit $?"; else echo "gitleaks not installed"; fi
