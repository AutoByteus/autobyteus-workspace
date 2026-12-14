#!/bin/bash
# E-08: everything a push of the two public branches publishes, commit by commit: added lines, file names, messages,
# identities. Host and account names are read from this Mac and are never written to the output.
S=/private/tmp/api839.6Qy2FV
HOSTS="$(hostname -s)|$(scutil --get LocalHostName 2>/dev/null)|$(scutil --get ComputerName 2>/dev/null)"
ACCOUNTS="$(id -un)|ryan|zheng"
for spec in "lr 93fdd25 bba0c63" "pl bed662f 8197053"; do
  set -- $spec
  R="$S/work/$1"; OUT="$S/logs/e08-$1"; mkdir -p "$OUT"
  git -C "$R" log -p -M --no-color --format='' "$2..$3" | grep -E '^\+' | grep -vE '^\+\+\+ ' > "$OUT/added"
  git -C "$R" log --name-only --format='' "$2..$3" | sed '/^$/d' | sort -u > "$OUT/names"
  git -C "$R" log --format='%B' "$2..$3" > "$OUT/messages"
  git -C "$R" log --format='%an <%ae>%n%cn <%ce>' "$2..$3" | sort -u > "$OUT/identities"
  echo "== $1 $2..$3: $(git -C "$R" rev-list --count "$2..$3") commits, $(wc -l < "$OUT/added" | tr -d ' ') added lines, $(wc -l < "$OUT/names" | tr -d ' ') file names, $(git -C "$R" log --numstat --format='' "$2..$3" | grep -c '^-') binary entries"
  echo "  identities: $(tr '\n' ';' < "$OUT/identities")"
  for what in added names messages identities; do
    scan() { n=$(grep -ciE -- "$2" "$OUT/$what"); [ "$n" != 0 ] && echo "  $what: $1: $n line(s)"; echo "$n" >> "$OUT/counts"; }
    scan 'a home or temporary path' '/Users/|/home/[a-z]|/var/folders/|/private/tmp'
    scan 'this Mac'"'"'s host names' "$HOSTS"
    scan 'a tailnet name' '\.ts\.net|tailscale'
    scan 'an account name' "(^|[^a-z])($ACCOUNTS)([^a-z]|$)|@gmail\."
    scan 'a private or sibling repository' 'autobyteus-com|autobyteus-workspace|superrepo|autobyteus_org|autobyteus-worktrees'
    scan 'an internal ticket id or path' 'autobyteus-[0-9]{2,}|project_a[0-9a-f]{7}|tickets/(in-progress|done)/autobyteus'
    scan 'a key shape' 'tvly-[a-z0-9]{2,}-?[a-z0-9]{8,}|sk-[a-z0-9_-]{20,}|gh[pousr]_[a-z0-9]{20,}|AKIA[0-9A-Z]{16}|BEGIN [A-Z ]*PRIVATE KEY|v1\.[A-Za-z0-9_-]{60,}'
  done
  echo "  pattern checks: $(wc -l < "$OUT/counts" | tr -d ' '), with a match: $(grep -vc '^0$' "$OUT/counts")"
done
echo "== control: the same patterns find a planted path and ticket id"
printf '+/Users/x/autobyteus_org\n+autobyteus-839\n' | grep -cE '/Users/|autobyteus-[0-9]{2,}'
